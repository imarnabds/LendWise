/**
 * LendWise Shared Types — Socket.IO Real-Time Events
 */

export interface SocketPaymentEvent {
  paymentId: string;
  loanId: string;
  amount: number;
  remainingBalance: number;
  timestamp: string;
}

export interface SocketLoanEvent {
  loanId: string;
  borrowerName: string;
  principal: number;
  status: string;
  timestamp: string;
}

export interface SocketConnectionState {
  connected: boolean;
  socketId?: string;
  transport?: string;
  lastConnectedAt?: string;
  error?: string;
}
