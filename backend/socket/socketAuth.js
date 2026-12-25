/**
 * Socket.IO JWT Authentication Middleware
 *
 * Verifies JWT signature & expiration AND checks authoritative server-side
 * user `tokenVersion` and existence in MongoDB so revoked sessions cannot
 * establish Socket.IO connections.
 */

const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const logger = require('../utils/logger');
const { getJwtSecret } = require('../config/security');

const normalizeTokenVersion = (value) => {
    return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : 0;
};

const rejectSocket = (next, logMsg) => {
    if (logMsg) logger.warn(logMsg);
    const err = new Error('Authentication error: Invalid or expired token');
    err.data = { code: 'UNAUTHORIZED' };
    return next(err);
};

const socketAuthMiddleware = async (socket, next) => {
    try {
        let token = socket.handshake.auth?.token;

        // Fallback to Authorization header if present
        if (!token && socket.handshake.headers?.authorization) {
            const authHeader = socket.handshake.headers.authorization;
            if (authHeader.startsWith('Bearer ')) {
                token = authHeader.split(' ')[1];
            }
        }

        if (!token) {
            logger.warn('Socket Auth Failure: Missing token in handshake');
            const err = new Error('Authentication error: Token required');
            err.data = { code: 'UNAUTHORIZED' };
            return next(err);
        }

        const decoded = jwt.verify(token, getJwtSecret());

        const userId = (decoded.sub || decoded.id || '').toString();
        if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
            return rejectSocket(next, 'Socket Auth Failure: Invalid user identity in token');
        }

        const claimVersion = decoded.tokenVersion === undefined || decoded.tokenVersion === null
            ? 0
            : decoded.tokenVersion;

        if (typeof claimVersion !== 'number' || !Number.isInteger(claimVersion) || claimVersion < 0) {
            return rejectSocket(next, 'Socket Auth Failure: Invalid token version claim');
        }

        // Authoritative DB check — consistent with REST auth middleware
        const user = await User.findById(userId).select('role tokenVersion').lean();
        if (!user) {
            return rejectSocket(next, `Socket Auth Failure: User not found (${userId})`);
        }

        const currentVersion = normalizeTokenVersion(user.tokenVersion);
        if (claimVersion !== currentVersion) {
            return rejectSocket(next, `Socket Auth Failure: Revoked session for User ${userId}`);
        }

        // Attach trusted identity derived strictly from verified JWT + DB record
        socket.user = {
            id: user._id.toString(),
            role: user.role
        };

        logger.info(`Socket Auth Success: User ${socket.user.id} (${socket.user.role}) connected on socket ${socket.id}`);
        return next();
    } catch (error) {
        return rejectSocket(next, `Socket Auth Failure: ${error.message}`);
    }
};

module.exports = socketAuthMiddleware;
