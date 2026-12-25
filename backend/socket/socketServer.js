/**
 * Socket.IO Server Initialization & Connection Management
 *
 * Configures Socket.IO server on top of Node HTTP Server.
 * - Uses @socket.io/redis-adapter when REDIS_URL is configured for horizontal scaling
 *   and cross-instance session revocation (`disconnectUserSockets`).
 * - Falls back gracefully to in-memory single-instance adapter when REDIS_URL is unset.
 * - Enforces JWT + authoritative DB tokenVersion authentication on connection handshake.
 * - Manages user rooms (`user:${userId}`) and authorized loan rooms (`loan:${loanId}`).
 */

const { Server } = require('socket.io');
const mongoose = require('mongoose');
const { createAdapter } = require('@socket.io/redis-adapter');
const socketAuthMiddleware = require('./socketAuth');
const Loan = require('../models/Loan');
const redisConfig = require('../config/redis');
const logger = require('../utils/logger');

let io = null;
let pubClient = null;
let subClient = null;
let adapterMode = 'memory';

const parseOrigins = () => {
    const list = [
        process.env.FRONTEND_URL || 'http://localhost:5173',
        'http://localhost:5173',
        'http://127.0.0.1:5173'
    ];
    if (process.env.CORS_ORIGINS) {
        process.env.CORS_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean).forEach((o) => list.push(o));
    }
    return Array.from(new Set(list));
};

const attachRedisAdapter = async (socketServer) => {
    if (!redisConfig.isRedisConfigured()) {
        adapterMode = 'memory';
        return;
    }

    try {
        pubClient = redisConfig.createRedisClient('socket-pub');
        subClient = pubClient.duplicate();
        subClient.on('error', (err) => {
            logger.warn(`Redis [socket-sub] error: ${err.message}`);
        });

        await Promise.all([pubClient.connect(), subClient.connect()]);
        socketServer.adapter(createAdapter(pubClient, subClient));
        adapterMode = 'redis';
        logger.info('✅ Socket.IO Redis adapter attached (multi-instance enabled)');
    } catch (err) {
        adapterMode = 'memory-fallback';
        logger.warn(`Socket.IO Redis adapter unavailable — falling back to in-memory adapter: ${err.message}`);
        try { if (pubClient) pubClient.disconnect(); } catch {}
        try { if (subClient) subClient.disconnect(); } catch {}
        pubClient = null;
        subClient = null;
    }
};

const initSocket = (httpServer, opts = {}) => {
    io = new Server(httpServer, {
        cors: {
            origin: parseOrigins(),
            methods: ['GET', 'POST'],
            credentials: true
        },
        transports: ['websocket', 'polling']
    });

    // Enforce JWT + DB tokenVersion Authentication on connection handshake
    io.use(socketAuthMiddleware);

    io.on('connection', (socket) => {
        const userId = socket.user.id;
        const userRoom = `user:${userId}`;

        socket.join(userRoom);
        logger.info(`Socket ${socket.id} joined user room: ${userRoom}`);

        socket.on('joinLoan', async (data, ack) => {
            const loanId = typeof data === 'string' ? data : data?.loanId;
            if (!loanId || !mongoose.Types.ObjectId.isValid(loanId)) {
                if (typeof ack === 'function') ack({ status: 'error', message: 'Invalid loan ID format' });
                return;
            }

            try {
                const loan = await Loan.findById(loanId).lean();
                if (!loan) {
                    if (typeof ack === 'function') ack({ status: 'error', message: 'Loan not found' });
                    return;
                }

                const isLender = loan.lenderId.toString() === userId;
                const isBorrower = loan.borrowerId.toString() === userId;

                if (!isLender && !isBorrower) {
                    logger.warn(`Unauthorized room join attempt: User ${userId} tried to join loan room loan:${loanId}`);
                    if (typeof ack === 'function') ack({ status: 'error', message: 'Access denied. You are not a party to this loan.' });
                    return;
                }

                const loanRoom = `loan:${loanId}`;
                socket.join(loanRoom);
                logger.info(`Socket ${socket.id} (User ${userId}) joined loan room: ${loanRoom}`);
                if (typeof ack === 'function') ack({ status: 'ok', room: loanRoom });
            } catch (err) {
                logger.error(`Error in joinLoan handler: ${err.message}`);
                if (typeof ack === 'function') ack({ status: 'error', message: 'Internal server error' });
            }
        });

        socket.on('disconnect', (reason) => {
            logger.info(`Socket ${socket.id} (User ${userId}) disconnected: ${reason}`);
        });
    });

    if (opts.enableRedisAdapter !== false && redisConfig.isRedisConfigured()) {
        io._adapterReady = attachRedisAdapter(io);
    } else {
        adapterMode = 'memory';
        io._adapterReady = Promise.resolve();
    }

    return io;
};

const getIO = () => {
    if (!io) {
        throw new Error('Socket.IO is not initialized!');
    }
    return io;
};

const getSocketAdapterStatus = () => adapterMode;

const getConnectedSocketCount = () => {
    if (!io || !io.engine) return 0;
    return io.engine.clientsCount || 0;
};

const closeSocket = async () => {
    if (io) {
        await io.close();
        io = null;
    }
    if (pubClient) {
        try { await pubClient.quit(); } catch { pubClient.disconnect(); }
        pubClient = null;
    }
    if (subClient) {
        try { await subClient.quit(); } catch { subClient.disconnect(); }
        subClient = null;
    }
    adapterMode = 'memory';
};

/**
 * Disconnect all active sockets belonging to a specific authoritative userId.
 * Propagates across ALL backend instances when @socket.io/redis-adapter is active.
 */
const disconnectUserSockets = (userId, reason = 'session_revoked') => {
    if (!io || !userId) return;
    const room = `user:${userId.toString()}`;
    try {
        io.in(room).disconnectSockets(true);
        logger.info(`Disconnected active Socket.IO sessions in room ${room} (${reason}, adapter=${adapterMode})`);
    } catch (err) {
        logger.error(`Failed disconnecting sockets for ${room}: ${err.message}`);
    }
};

module.exports = {
    initSocket,
    getIO,
    getSocketAdapterStatus,
    getConnectedSocketCount,
    closeSocket,
    disconnectUserSockets
};
