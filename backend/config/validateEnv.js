const logger = require('../utils/logger');
const { INSECURE_SECRETS } = require('./security');
const { validateMongoConfig } = require('./db');

const validateEnv = () => {
    try {
        validateMongoConfig();
    } catch (err) {
        logger.error(`FATAL: ${err.message}`);
        if (process.env.NODE_ENV !== 'test') {
            process.exit(1);
        }
        throw err;
    }

    // Mandatory financial transaction safety: REQUIRE_TRANSACTIONS=false is forbidden in ALL environments.
    const nodeEnv = process.env.NODE_ENV;
    const reqTx = process.env.REQUIRE_TRANSACTIONS;
    if (reqTx === 'false') {
        const msg = 'REQUIRE_TRANSACTIONS=false is forbidden. Every financial write requires MongoDB replica-set/mongos ACID transactions.';
        logger.error(`FATAL: ${msg}`);
        if (nodeEnv !== 'test') {
            process.exit(1);
        }
        throw new Error(msg);
    } else if (!reqTx) {
        logger.info('ℹ️  REQUIRE_TRANSACTIONS not explicitly set; transactions are always mandatory for financial writes.');
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret || jwtSecret.trim().length === 0) {
        logger.error('FATAL: JWT_SECRET environment variable is missing.');
        if (process.env.NODE_ENV !== 'test') {
            process.exit(1);
        }
    } else if (INSECURE_SECRETS.has(jwtSecret.trim())) {
        logger.error('FATAL: Insecure placeholder JWT_SECRET detected.');
        if (process.env.NODE_ENV === 'production') {
            process.exit(1);
        }
    } else if (process.env.NODE_ENV === 'production' && jwtSecret.trim().length < 32) {
        logger.error('FATAL: JWT_SECRET must be at least 32 characters in production.');
        process.exit(1);
    }

    if ((nodeEnv === 'production' || nodeEnv === 'staging') && (!process.env.OTP_SECRET || process.env.OTP_SECRET.trim().length < 16)) {
        logger.error('FATAL: OTP_SECRET (min 16 chars) is required in production/staging.');
        process.exit(1);
    }
};

module.exports = validateEnv;
