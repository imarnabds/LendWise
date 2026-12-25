/**
 * Winston Logger — centralized structured logging with sensitive-field redaction.
 *
 * Transports:
 *   - Console (colorized, all levels)
 *   - logs/error.log  (error level only)
 *   - logs/combined.log (all levels)
 */

const winston = require('winston');
const path = require('path');
const { redactSensitive } = require('../config/security');

const logsDir = path.join(__dirname, '..', 'logs');

const redactFormat = winston.format((info) => {
    const sanitized = redactSensitive(info);
    if (typeof sanitized.message === 'string') {
        // Mask accidental Bearer tokens and reset/activation URL tokens in log messages
        sanitized.message = sanitized.message
            .replace(/Bearer\s+[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+/gi, 'Bearer [REDACTED]')
            .replace(/([?&](?:token|resetToken|activationToken)=)[^&\s"'#]+/gi, '$1[REDACTED]');
    }
    return sanitized;
});

const logger = winston.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    format: winston.format.combine(
        redactFormat(),
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        winston.format.errors({ stack: true }),
        winston.format.json()
    ),
    defaultMeta: { service: 'microlend-api' },
    transports: [
        new winston.transports.File({
            filename: path.join(logsDir, 'error.log'),
            level: 'error',
            maxsize: 5 * 1024 * 1024, // 5 MB
            maxFiles: 5
        }),
        new winston.transports.File({
            filename: path.join(logsDir, 'combined.log'),
            maxsize: 10 * 1024 * 1024, // 10 MB
            maxFiles: 5
        })
    ]
});

const consoleFormat = process.env.NODE_ENV === 'production'
    ? winston.format.combine(
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        winston.format.printf(({ timestamp, level, message, stack }) => {
            return stack
                ? `${timestamp} [${level.toUpperCase()}]: ${message}\n${stack}`
                : `${timestamp} [${level.toUpperCase()}]: ${message}`;
        })
    )
    : winston.format.combine(
        winston.format.colorize(),
        winston.format.printf(({ timestamp, level, message, stack }) => {
            return stack
                ? `${timestamp} ${level}: ${message}\n${stack}`
                : `${timestamp} ${level}: ${message}`;
        })
    );

logger.add(new winston.transports.Console({
    format: consoleFormat
}));

module.exports = logger;
