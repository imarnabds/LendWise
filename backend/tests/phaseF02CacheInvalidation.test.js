/**
 * Phase F-02 — Workstream F02-03: Redis Report Cache Invalidation Integration Tests
 *
 * Uses an in-process RESP (Redis Serialization Protocol) TCP server on 127.0.0.1 so
 * the ACTUAL unmodified backend/config/redis.js ioredis client connects over TCP and
 * executes real GET, SETEX, KEYS, and DEL commands alongside paymentService.getReports
 * and paymentService.recordPayment.
 *
 * NOTE: Native redis-server is not installed on this Windows host; reports explicitly
 * distinguish this RESP TCP integration harness from a live managed Redis daemon.
 */

const net = require('net');
const mongoose = require('mongoose');
const { connectDB, disconnectDB, cleanCollections } = require('./setup');
const User = require('../models/User');
const Loan = require('../models/Loan');
const Payment = require('../models/Payment');
const { INTEREST_MODELS, INTEREST_RATE_UNITS } = require('../utils/money');

/**
 * Minimal RESP2/RESP3-tolerant in-memory Redis protocol server for integration testing.
 */
const startRespServer = () => {
    const store = new Map(); // key -> { value, expiresAt }
    const commandLog = [];
    let forceErrorOn = new Set();

    const isExpired = (key) => {
        const entry = store.get(key);
        if (!entry) return true;
        if (entry.expiresAt && Date.now() > entry.expiresAt) {
            store.delete(key);
            return true;
        }
        return false;
    };

    const globToRegex = (pattern) => {
        const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.');
        return new RegExp(`^${escaped}$`);
    };

    const parseResp = (buffer) => {
        const str = buffer.toString('utf8');
        const cmds = [];
        let idx = 0;

        while (idx < str.length) {
            if (str[idx] === '*') {
                const lineEnd = str.indexOf('\r\n', idx);
                if (lineEnd === -1) break;
                const count = parseInt(str.slice(idx + 1, lineEnd), 10);
                let pos = lineEnd + 2;
                const args = [];
                let complete = true;
                for (let i = 0; i < count; i++) {
                    if (pos >= str.length || str[pos] !== '$') { complete = false; break; }
                    const lenEnd = str.indexOf('\r\n', pos);
                    if (lenEnd === -1) { complete = false; break; }
                    const len = parseInt(str.slice(pos + 1, lenEnd), 10);
                    const valStart = lenEnd + 2;
                    const valEnd = valStart + len;
                    if (valEnd + 2 > str.length) { complete = false; break; }
                    args.push(str.slice(valStart, valEnd));
                    pos = valEnd + 2;
                }
                if (!complete) break;
                cmds.push(args);
                idx = pos;
            } else {
                const lineEnd = str.indexOf('\r\n', idx);
                if (lineEnd === -1) break;
                const line = str.slice(idx, lineEnd).trim();
                if (line) cmds.push(line.split(/\s+/));
                idx = lineEnd + 2;
            }
        }
        return { cmds, rest: Buffer.from(str.slice(idx), 'utf8') };
    };

    const bulk = (val) => val === null ? '$-1\r\n' : `$${Buffer.byteLength(val)}\r\n${val}\r\n`;

    const server = net.createServer((socket) => {
        let buf = Buffer.alloc(0);
        socket.on('data', (chunk) => {
            buf = Buffer.concat([buf, chunk]);
            const { cmds, rest } = parseResp(buf);
            buf = rest;

            for (const args of cmds) {
                const cmd = (args[0] || '').toUpperCase();
                commandLog.push({ cmd, args: args.slice(1) });

                if (forceErrorOn.has(cmd)) {
                    socket.write(`-ERR Simulated ${cmd} failure\r\n`);
                    continue;
                }

                if (cmd === 'PING') {
                    socket.write(args[1] ? bulk(args[1]) : '+PONG\r\n');
                } else if (cmd === 'QUIT') {
                    socket.write('+OK\r\n');
                    socket.end();
                } else if (cmd === 'COMMAND' || cmd === 'CLIENT' || cmd === 'INFO') {
                    socket.write('+OK\r\n');
                } else if (cmd === 'GET') {
                    const key = args[1];
                    socket.write(isExpired(key) ? '$-1\r\n' : bulk(store.get(key).value));
                } else if (cmd === 'SETEX') {
                    const key = args[1];
                    const ttl = parseInt(args[2], 10);
                    const value = args[3];
                    store.set(key, { value, expiresAt: Date.now() + ttl * 1000 });
                    socket.write('+OK\r\n');
                } else if (cmd === 'SCAN') {
                    const cursor = parseInt(args[1] || '0', 10);
                    const matchIdx = args.findIndex((a) => a.toUpperCase() === 'MATCH');
                    const countIdx = args.findIndex((a) => a.toUpperCase() === 'COUNT');
                    const pattern = matchIdx !== -1 ? args[matchIdx + 1] : '*';
                    const pageSize = countIdx !== -1 ? Math.max(1, parseInt(args[countIdx + 1], 10)) : 100;
                    const regex = globToRegex(pattern);
                    const allKeys = Array.from(store.keys()).filter((k) => !isExpired(k));
                    const slice = allKeys.slice(cursor, cursor + pageSize);
                    const nextCursor = cursor + pageSize >= allKeys.length ? '0' : String(cursor + pageSize);
                    const matches = slice.filter((k) => regex.test(k));
                    let resp = `*2\r\n${bulk(nextCursor)}*${matches.length}\r\n`;
                    for (const m of matches) resp += bulk(m);
                    socket.write(resp);
                } else if (cmd === 'KEYS') {
                    const regex = globToRegex(args[1] || '*');
                    const matches = [];
                    for (const k of store.keys()) {
                        if (!isExpired(k) && regex.test(k)) matches.push(k);
                    }
                    let resp = `*${matches.length}\r\n`;
                    for (const m of matches) resp += bulk(m);
                    socket.write(resp);
                } else if (cmd === 'DEL') {
                    let removed = 0;
                    for (const k of args.slice(1)) {
                        if (store.delete(k)) removed++;
                    }
                    socket.write(`:${removed}\r\n`);
                } else {
                    socket.write('+OK\r\n');
                }
            }
        });
    });

    return new Promise((resolve) => {
        server.listen(0, '127.0.0.1', () => {
            resolve({
                server,
                port: server.address().port,
                store,
                commandLog,
                setForceErrors: (cmds) => { forceErrorOn = new Set(cmds); }
            });
        });
    });
};

const waitForReady = async (redisConfig, timeoutMs = 4000) => {
    const start = Date.now();
    while (!redisConfig.isReady()) {
        if (Date.now() - start > timeoutMs) throw new Error('ioredis did not connect to RESP test server');
        await new Promise((r) => setTimeout(r, 40));
    }
};

describe('F02-03 — Role-Specific Redis Report Cache Invalidation (Real ioredis over TCP)', () => {
    let resp;
    let redisConfig;
    let paymentService;
    let origRedisUrl;
    let lenderA, lenderB, borrowerA, borrowerB, loanA, loanB;

    beforeAll(async () => {
        await connectDB();
        resp = await startRespServer();
        origRedisUrl = process.env.REDIS_URL;
        process.env.REDIS_URL = `redis://127.0.0.1:${resp.port}`;

        // Reload only redis.js and paymentService.js so they share the SAME connected mongoose instance
        // while still creating a real ioredis TCP client pointing at the RESP test server.
        delete require.cache[require.resolve('../config/redis')];
        delete require.cache[require.resolve('../services/paymentService')];
        redisConfig = require('../config/redis');
        paymentService = require('../services/paymentService');
        await waitForReady(redisConfig);
    });

    afterAll(async () => {
        if (redisConfig && redisConfig.client) {
            try { await redisConfig.client.quit(); } catch { redisConfig.client.disconnect(); }
        }
        if (resp && resp.server) {
            await new Promise((r) => resp.server.close(r));
        }
        if (origRedisUrl === undefined) delete process.env.REDIS_URL;
        else process.env.REDIS_URL = origRedisUrl;
        await cleanCollections('users', 'loans', 'payments');
        await disconnectDB();
    });

    beforeEach(async () => {
        jest.restoreAllMocks();
        resp.store.clear();
        resp.commandLog.length = 0;
        resp.setForceErrors([]);
        await cleanCollections('users', 'loans', 'payments');

        lenderA = await new User({ name: 'Cache Lender A', phone: '9500000001', email: 'cl.a@ira.test', password: 'Password@123', role: 'LENDER', isVerified: true }).save();
        lenderB = await new User({ name: 'Cache Lender B', phone: '9500000002', email: 'cl.b@ira.test', password: 'Password@123', role: 'LENDER', isVerified: true }).save();
        borrowerA = await new User({ name: 'Cache Borrower A', phone: '9500000003', email: 'cb.a@ira.test', password: 'Password@123', role: 'BORROWER', isVerified: true }).save();
        borrowerB = await new User({ name: 'Cache Borrower B', phone: '9500000004', email: 'cb.b@ira.test', password: 'Password@123', role: 'BORROWER', isVerified: true }).save();

        loanA = await new Loan({
            lenderId: lenderA._id, borrowerId: borrowerA._id, borrowerName: borrowerA.name, borrowerPhone: borrowerA.phone,
            principalAmount: 50000, interestRate: 2, interestModel: INTEREST_MODELS.FLAT_MONTHLY_SIMPLE,
            interestRateUnit: INTEREST_RATE_UNITS.PERCENT_PER_MONTH, durationMonths: 6,
            totalInterest: 6000, totalPayable: 56000, amountPaid: 5000, remainingBalance: 51000,
            emi: 9333.33, startDate: new Date('2026-09-01'), status: 'Active'
        }).save();

        loanB = await new Loan({
            lenderId: lenderB._id, borrowerId: borrowerB._id, borrowerName: borrowerB.name, borrowerPhone: borrowerB.phone,
            principalAmount: 20000, interestRate: 1, interestModel: INTEREST_MODELS.FLAT_MONTHLY_SIMPLE,
            interestRateUnit: INTEREST_RATE_UNITS.PERCENT_PER_MONTH, durationMonths: 4,
            totalInterest: 800, totalPayable: 20800, amountPaid: 2000, remainingBalance: 18800,
            emi: 5200, startDate: new Date('2026-10-01'), status: 'Active'
        }).save();

        await Payment.create([
            {
                loanId: loanA._id, lenderId: lenderA._id, borrowerId: borrowerA._id, borrowerName: borrowerA.name,
                amount: 5000, principalPortion: 4000, interestPortion: 1000,
                paymentDate: new Date(), mode: 'UPI', status: 'Completed', reference: 'CACHE-A-1'
            },
            {
                loanId: loanB._id, lenderId: lenderB._id, borrowerId: borrowerB._id, borrowerName: borrowerB.name,
                amount: 2000, principalPortion: 1800, interestPortion: 200,
                paymentDate: new Date(), mode: 'Cash', status: 'Completed', reference: 'CACHE-B-1'
            }
        ]);
    });

    it('Caches lender & borrower reports (120s TTL), invalidates BOTH on payment creation, and isolates unrelated accounts', async () => {
        const actorLA = { id: lenderA._id.toString(), role: 'LENDER' };
        const actorBA = { id: borrowerA._id.toString(), role: 'BORROWER' };
        const actorLB = { id: lenderB._id.toString(), role: 'LENDER' };
        const actorBB = { id: borrowerB._id.toString(), role: 'BORROWER' };

        const aggSpy = jest.spyOn(Payment, 'aggregate');

        // 1-3. First fetch populates caches (2 aggregations per role call)
        const la1 = await paymentService.getReports(actorLA);
        const ba1 = await paymentService.getReports(actorBA);
        const lb1 = await paymentService.getReports(actorLB);
        const bb1 = await paymentService.getReports(actorBB);

        expect(la1.recentTransactions).toHaveLength(1);
        expect(ba1.recentTransactions).toHaveLength(1);
        expect(ba1.recentTransactions[0].relatedParty).toBe('Cache Lender A');
        expect(lb1.revenueTrend[0].principalCollected).toBe(1800);
        expect(bb1.revenueTrend[0].principalCollected).toBe(1800);
        expect(aggSpy).toHaveBeenCalledTimes(8); // 4 users * 2 agg pipelines

        // Verify distinct role-scoped cache keys exist in Redis
        expect(resp.store.has(`reports:${actorLA.id}:LENDER`)).toBe(true);
        expect(resp.store.has(`reports:${actorBA.id}:BORROWER`)).toBe(true);
        expect(resp.store.has(`reports:${actorLB.id}:LENDER`)).toBe(true);
        expect(resp.store.has(`reports:${actorBB.id}:BORROWER`)).toBe(true);

        // Verify SETEX used 120s TTL
        const setexCmds = resp.commandLog.filter((c) => c.cmd === 'SETEX' && c.args[0].startsWith('reports:'));
        expect(setexCmds.length).toBe(4);
        setexCmds.forEach((c) => expect(c.args[1]).toBe('120'));

        // 4. Subsequent reads HIT cache (0 extra DB aggregations!)
        const laCached = await paymentService.getReports(actorLA);
        const baCached = await paymentService.getReports(actorBA);
        expect(aggSpy).toHaveBeenCalledTimes(8);
        expect(laCached).toEqual(la1);
        expect(baCached).toEqual(ba1);

        // 5. Record a new completed payment on Loan A
        const rec = await paymentService.recordPayment(actorLA, {
            loanId: loanA._id.toString(),
            amount: 3000,
            principalPortion: 2500,
            interestPortion: 500,
            paymentDate: new Date().toISOString().split('T')[0],
            mode: 'Bank Transfer',
            idempotencyKey: 'f02-cache-invalidation-loan-a-1'
        });
        expect(rec.payment).toBeDefined();

        // Verify exact-key DEL commands (NO blocking KEYS scan on reports:!)
        const reportKeysCmds = resp.commandLog.filter((c) => c.cmd === 'KEYS' && String(c.args[0] || '').startsWith('reports:'));
        expect(reportKeysCmds).toHaveLength(0);
        const delCmds = resp.commandLog.filter((c) => c.cmd === 'DEL').map((c) => c.args[0]);
        expect(delCmds).toContain(`reports:${actorLA.id}:LENDER`);
        expect(delCmds).toContain(`reports:${actorBA.id}:BORROWER`);
        expect(delCmds).not.toContain(`reports:${actorLB.id}:LENDER`);
        expect(delCmds).not.toContain(`reports:${actorBB.id}:BORROWER`);

        // Both A cache keys removed immediately; B cache keys untouched!
        expect(resp.store.has(`reports:${actorLA.id}:LENDER`)).toBe(false);
        expect(resp.store.has(`reports:${actorBA.id}:BORROWER`)).toBe(false);
        expect(resp.store.has(`reports:${actorLB.id}:LENDER`)).toBe(true);
        expect(resp.store.has(`reports:${actorBB.id}:BORROWER`)).toBe(true);

        // 6-7. Re-fetching A before 120s expiry reflects the new payment (principal 4000+2500=6500, interest 1000+500=1500)
        const la2 = await paymentService.getReports(actorLA);
        const ba2 = await paymentService.getReports(actorBA);
        expect(la2.revenueTrend[0].principalCollected).toBe(6500);
        expect(la2.revenueTrend[0].interestEarned).toBe(1500);
        expect(la2.recentTransactions).toHaveLength(2);
        expect(ba2.revenueTrend[0].principalCollected).toBe(6500);
        expect(ba2.revenueTrend[0].interestEarned).toBe(1500);
        expect(ba2.recentTransactions).toHaveLength(2);
        expect(aggSpy).toHaveBeenCalledTimes(12); // +4 aggs for LA & BA only

        // 8. Unrelated Lender B & Borrower B STILL served from cache with isolated totals
        const lb2 = await paymentService.getReports(actorLB);
        const bb2 = await paymentService.getReports(actorBB);
        expect(aggSpy).toHaveBeenCalledTimes(12); // zero extra aggs for B!
        expect(lb2.revenueTrend[0].principalCollected).toBe(1800);
        expect(bb2.revenueTrend[0].principalCollected).toBe(1800);
    });

    it('Prevents cache key collision between LENDER and BORROWER roles for the same user ID', async () => {
        const dualId = lenderA._id.toString();
        const lenderView = await paymentService.getReports({ id: dualId, role: 'LENDER' });
        const borrowerView = await paymentService.getReports({ id: dualId, role: 'BORROWER' });

        expect(resp.store.has(`reports:${dualId}:LENDER`)).toBe(true);
        expect(resp.store.has(`reports:${dualId}:BORROWER`)).toBe(true);
        expect(lenderView.recentTransactions).toHaveLength(1);
        expect(borrowerView.recentTransactions).toHaveLength(0);
    });

    it('Caches empty reports cleanly and reflects the first payment immediately after recording', async () => {
        const emptyBorrower = await new User({
            name: 'Empty Cache Borrower', phone: '9500000009', email: 'ec.b@ira.test',
            password: 'Password@123', role: 'BORROWER', isVerified: true
        }).save();
        const freshLoan = await new Loan({
            lenderId: lenderA._id, borrowerId: emptyBorrower._id, borrowerName: emptyBorrower.name, borrowerPhone: emptyBorrower.phone,
            principalAmount: 10000, interestRate: 2, interestModel: INTEREST_MODELS.FLAT_MONTHLY_SIMPLE,
            interestRateUnit: INTEREST_RATE_UNITS.PERCENT_PER_MONTH, durationMonths: 5,
            totalInterest: 1000, totalPayable: 11000, amountPaid: 0, remainingBalance: 11000,
            emi: 2200, startDate: new Date(), status: 'Active'
        }).save();

        const actorEmpty = { id: emptyBorrower._id.toString(), role: 'BORROWER' };
        const before = await paymentService.getReports(actorEmpty);
        expect(before.revenueTrend).toEqual([]);
        expect(resp.store.has(`reports:${actorEmpty.id}:BORROWER`)).toBe(true);

        await paymentService.recordPayment({ id: lenderA._id.toString(), role: 'LENDER' }, {
            loanId: freshLoan._id.toString(),
            amount: 1200,
            principalPortion: 1000,
            interestPortion: 200,
            paymentDate: new Date().toISOString().split('T')[0],
            mode: 'UPI',
            idempotencyKey: 'f02-cache-invalidation-empty-1'
        });

        const after = await paymentService.getReports(actorEmpty);
        expect(after.revenueTrend).toHaveLength(1);
        expect(after.revenueTrend[0].principalCollected).toBe(1000);
        expect(after.revenueTrend[0].interestEarned).toBe(200);
    });

    it('Falls back safely to MongoDB without cross-user leakage when Redis commands throw', async () => {
        resp.setForceErrors(['GET', 'SETEX', 'KEYS', 'DEL']);

        const la = await paymentService.getReports({ id: lenderA._id.toString(), role: 'LENDER' });
        const bb = await paymentService.getReports({ id: borrowerB._id.toString(), role: 'BORROWER' });

        expect(la.revenueTrend[0].principalCollected).toBe(4000);
        expect(bb.revenueTrend[0].principalCollected).toBe(1800);
    });
});
