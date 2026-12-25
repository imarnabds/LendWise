/**
 * Socket.IO Domain Event Dispatcher
 *
 * Listens for committed domain events emitted by the financial engine
 * (`paymentEvents` and `loanEvents`) and broadcasts targeted real-time updates
 * strictly to the two authorized parties of the loan.
 *
 * Canonical event names (shared across backend, web, and mobile):
 *   - payment.created
 *   - loan.created
 *   - loan.updated
 *   - loan.deleted
 */

const { paymentEvents } = require('../services/paymentService');
const { loanEvents } = require('../services/loanService');
const { authEvents } = require('../services/authService');
const { getIO, disconnectUserSockets } = require('./socketServer');
const logger = require('../utils/logger');

const safeGetIO = () => {
    try {
        return getIO();
    } catch {
        return null;
    }
};

const emitLoanEvent = (eventName, loan) => {
    const io = safeGetIO();
    if (!io || !loan) return;

    const lenderRoom = `user:${loan.lenderId.toString()}`;
    const borrowerRoom = `user:${loan.borrowerId.toString()}`;
    const loanRoom = `loan:${loan._id.toString()}`;

    const payload = {
        type: eventName,
        loanId: loan._id.toString(),
        lenderId: loan.lenderId.toString(),
        borrowerId: loan.borrowerId.toString(),
        status: loan.status,
        remainingBalance: loan.remainingBalance,
        amountPaid: loan.amountPaid,
        timestamp: new Date().toISOString()
    };

    io.to(lenderRoom).to(borrowerRoom).to(loanRoom).emit(eventName, payload);
    logger.info(`Socket.IO event ${eventName} dispatched for Loan ${loan._id}`);
};

const registerSocketEvents = () => {
    paymentEvents.on('payment:recorded', ({ payment, loan }) => {
        try {
            const io = safeGetIO();
            if (!io) return;

            const lenderRoom = `user:${loan.lenderId.toString()}`;
            const borrowerRoom = `user:${loan.borrowerId.toString()}`;
            const loanRoom = `loan:${loan._id.toString()}`;

            const payload = {
                type: 'payment.created',
                paymentId: payment._id.toString(),
                loanId: loan._id.toString(),
                amount: payment.amount,
                principalPortion: payment.principalPortion,
                interestPortion: payment.interestPortion,
                amountPaid: loan.amountPaid,
                remainingBalance: loan.remainingBalance,
                status: loan.status,
                paymentDate: payment.paymentDate ? payment.paymentDate.toISOString() : new Date().toISOString(),
                borrowerName: payment.borrowerName,
                mode: payment.mode,
                timestamp: new Date().toISOString()
            };

            io.to(lenderRoom).to(borrowerRoom).to(loanRoom).emit('payment.created', payload);
            logger.info(`Socket.IO event payment.created dispatched for Payment ${payment._id} (Loan: ${loan._id})`);
        } catch (err) {
            logger.error(`Error broadcasting Socket.IO payment event: ${err.message}`);
        }
    });

    loanEvents.on('loan:created', (loan) => {
        try { emitLoanEvent('loan.created', loan); } catch (err) { logger.error(`Error broadcasting loan.created: ${err.message}`); }
    });
    loanEvents.on('loan:updated', (loan) => {
        try { emitLoanEvent('loan.updated', loan); } catch (err) { logger.error(`Error broadcasting loan.updated: ${err.message}`); }
    });
    loanEvents.on('loan:deleted', (loan) => {
        try { emitLoanEvent('loan.deleted', loan); } catch (err) { logger.error(`Error broadcasting loan.deleted: ${err.message}`); }
    });

    authEvents.on('session:revoked', ({ userId, reason }) => {
        try {
            disconnectUserSockets(userId, reason);
        } catch (err) {
            logger.error(`Error handling session:revoked socket disconnect: ${err.message}`);
        }
    });
};

module.exports = registerSocketEvents;
