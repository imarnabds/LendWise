const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const User = require('../models/User');
const { getJwtSecret } = require('../config/security');

const normalizeTokenVersion = (value) => {
    return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : 0;
};

/**
 * Authentication Middleware.
 * 1. Verifies JWT signature & expiration.
 * 2. Loads authoritative role & tokenVersion from MongoDB (minimal _id projection).
 * 3. Rejects revoked token versions, missing users, and deleted users with safe generic 401.
 * 4. Legacy JWTs and legacy users without tokenVersion default safely to version 0.
 */
const auth = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ message: 'Access denied. No token provided.' });
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, getJwtSecret());

        const userId = decoded.sub || decoded.id;
        if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
            return res.status(401).json({ message: 'Invalid token payload.' });
        }

        const claimVersion = decoded.tokenVersion === undefined || decoded.tokenVersion === null
            ? 0
            : decoded.tokenVersion;

        if (typeof claimVersion !== 'number' || !Number.isInteger(claimVersion) || claimVersion < 0) {
            return res.status(401).json({ message: 'Invalid or expired token.' });
        }

        // Authoritative DB check — zero caching so password change/reset revokes immediately
        const user = await User.findById(userId).select('role tokenVersion').lean();
        if (!user) {
            return res.status(401).json({ message: 'Invalid or expired token.' });
        }

        const currentVersion = normalizeTokenVersion(user.tokenVersion);
        if (claimVersion !== currentVersion) {
            return res.status(401).json({ message: 'Invalid or expired token.' });
        }

        req.user = {
            id: user._id.toString(),
            role: user.role
        };
        return next();
    } catch {
        return res.status(401).json({ message: 'Invalid or expired token.' });
    }
};

/**
 * Role-based Authorization Middleware.
 * Ensures the authenticated actor has one of the allowed roles.
 */
const requireRole = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user || !req.user.role) {
            return res.status(401).json({ message: 'Access denied. Unauthenticated.' });
        }

        const normalizedRole = req.user.role.toUpperCase();
        const normalizedAllowed = allowedRoles.map(r => r.toUpperCase());

        if (!normalizedAllowed.includes(normalizedRole)) {
            return res.status(403).json({ message: `Access denied. Requires role: ${allowedRoles.join(' or ')}.` });
        }

        next();
    };
};

module.exports = auth;
module.exports.requireRole = requireRole;
module.exports.normalizeTokenVersion = normalizeTokenVersion;
