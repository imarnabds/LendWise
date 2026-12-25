/**
 * Lightweight PII-Free Operational Metrics Collector (Phase H-05).
 *
 * Collects:
 *  - Event-loop delay histogram (mean, p50, p95, p99, max) & ELU
 *  - Rolling HTTP request latency percentiles (last 500 requests — no URLs, queries, or IDs)
 *  - HTTP status class counters (total, 4xx, 5xx)
 *  - MongoDB transaction failure & payment error counters
 *  - Process memory & CPU usage
 */

const { performance, monitorEventLoopDelay, eventLoopUtilization } = require('perf_hooks');

const elHistogram = monitorEventLoopDelay({ resolution: 20 });
if (process.env.NODE_ENV !== 'test') {
    elHistogram.enable();
}
const startElu = eventLoopUtilization();

const MAX_SAMPLES = 500;
const latencyRing = [];
let totalRequests = 0;
let clientErrors4xx = 0;
let serverErrors5xx = 0;
let txFailures = 0;
let paymentErrors = 0;

const percentile = (sorted, p) => {
    if (!sorted.length) return 0;
    const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
    return Number(sorted[idx].toFixed(2));
};

const requestMetricsMiddleware = (req, res, next) => {
    const t0 = performance.now();
    res.on('finish', () => {
        const ms = performance.now() - t0;
        totalRequests += 1;
        if (res.statusCode >= 500) serverErrors5xx += 1;
        else if (res.statusCode >= 400) clientErrors4xx += 1;

        latencyRing.push(ms);
        if (latencyRing.length > MAX_SAMPLES) {
            latencyRing.shift();
        }
    });
    next();
};

const recordTxFailure = () => {
    txFailures += 1;
};

const recordPaymentError = () => {
    paymentErrors += 1;
};

const getProcessMetrics = () => {
    const mem = process.memoryUsage();
    const cpu = process.cpuUsage();
    const elu = eventLoopUtilization(startElu);
    const sorted = [...latencyRing].sort((a, b) => a - b);

    return {
        http: {
            totalRequests,
            clientErrors4xx,
            serverErrors5xx,
            errorRate5xx: totalRequests > 0 ? Number((serverErrors5xx / totalRequests).toFixed(5)) : 0,
            sampleCount: sorted.length,
            latencyMs: {
                p50: percentile(sorted, 50),
                p95: percentile(sorted, 95),
                p99: percentile(sorted, 99),
                max: sorted.length ? Number(sorted[sorted.length - 1].toFixed(2)) : 0
            }
        },
        financialOps: {
            transactionFailures: txFailures,
            paymentErrors
        },
        eventLoop: {
            meanMs: Number((elHistogram.mean / 1e6).toFixed(2)) || 0,
            p50Ms: Number((elHistogram.percentile(50) / 1e6).toFixed(2)) || 0,
            p95Ms: Number((elHistogram.percentile(95) / 1e6).toFixed(2)) || 0,
            p99Ms: Number((elHistogram.percentile(99) / 1e6).toFixed(2)) || 0,
            maxMs: Number((elHistogram.max / 1e6).toFixed(2)) || 0,
            utilization: Number(elu.utilization.toFixed(3))
        },
        memory: {
            rssMB: Math.round(mem.rss / 1024 / 1024),
            heapUsedMB: Math.round(mem.heapUsed / 1024 / 1024),
            heapTotalMB: Math.round(mem.heapTotal / 1024 / 1024),
            externalMB: Math.round(mem.external / 1024 / 1024)
        },
        cpu: {
            userMs: Math.round(cpu.user / 1000),
            systemMs: Math.round(cpu.system / 1000)
        }
    };
};

module.exports = {
    requestMetricsMiddleware,
    recordTxFailure,
    recordPaymentError,
    getProcessMetrics
};
