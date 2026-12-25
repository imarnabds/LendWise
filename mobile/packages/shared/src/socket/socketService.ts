/**
 * LendWise Shared Socket.IO Service — Real-Time Event Dispatch
 *
 * Requirements:
 * - Uses Socket.IO strictly for real-time notifications (never stores primary ledger state in memory).
 * - JWT token passed in handshake auth for server-side verification.
 * - On reconnect, triggers authoritative synchronization against backend REST API.
 */

import { io, Socket } from 'socket.io-client';
import { getSocketUrl } from '../config/env';
import { getSecureToken } from '../auth/session';
import { SocketConnectionState, SocketPaymentEvent, SocketLoanEvent } from '../types/socket';

type EventCallback<T = any> = (data: T) => void;
type SyncCallback = () => void | Promise<void>;

class SocketService {
  private socket: Socket | null = null;
  private syncCallbacks: Set<SyncCallback> = new Set();
  private paymentListeners: Set<EventCallback<SocketPaymentEvent>> = new Set();
  private loanListeners: Set<EventCallback<SocketLoanEvent>> = new Set();
  private stateListeners: Set<EventCallback<SocketConnectionState>> = new Set();

  private connectionState: SocketConnectionState = {
    connected: false,
  };

  /**
   * Connect to Socket.IO server using current JWT token.
   */
  public async connect(): Promise<void> {
    if (this.socket?.connected) return;

    const token = await getSecureToken();
    if (!token) {
      this.updateState({ connected: false, error: 'Cannot connect Socket.IO: No JWT token found' });
      return;
    }

    const socketUrl = getSocketUrl();

    this.socket = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 10000,
    });

    this.socket.on('connect', () => {
      this.updateState({
        connected: true,
        socketId: this.socket?.id,
        transport: this.socket?.io?.engine?.transport?.name,
        lastConnectedAt: new Date().toISOString(),
        error: undefined,
      });

      // Authoritative State Re-sync on connect/reconnect
      this.triggerAuthoritativeSync();
    });

    this.socket.on('disconnect', (reason) => {
      this.updateState({
        connected: false,
        error: `Disconnected: ${reason}`,
      });
    });

    this.socket.on('connect_error', (err) => {
      this.updateState({
        connected: false,
        error: `Connection error: ${err.message}`,
      });
    });

    // Domain Event Listeners — canonical dot-notation names matching backend socketEvents.js
    this.socket.on('payment.created', (data: SocketPaymentEvent) => {
      this.paymentListeners.forEach((listener) => listener(data));
      this.triggerAuthoritativeSync();
    });

    this.socket.on('payment.updated', (data: SocketPaymentEvent) => {
      this.paymentListeners.forEach((listener) => listener(data));
      this.triggerAuthoritativeSync();
    });

    this.socket.on('loan.created', (data: SocketLoanEvent) => {
      this.loanListeners.forEach((listener) => listener(data));
      this.triggerAuthoritativeSync();
    });

    this.socket.on('loan.updated', (data: SocketLoanEvent) => {
      this.loanListeners.forEach((listener) => listener(data));
      this.triggerAuthoritativeSync();
    });

    this.socket.on('loan.deleted', (data: SocketLoanEvent) => {
      this.loanListeners.forEach((listener) => listener(data));
      this.triggerAuthoritativeSync();
    });
  }

  /**
   * Disconnect the Socket.IO client cleanly.
   */
  public disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.updateState({ connected: false });
  }

  /**
   * Register a callback to re-fetch authoritative financial state from API upon reconnect.
   */
  public onAuthoritativeSync(callback: SyncCallback): () => void {
    this.syncCallbacks.add(callback);
    return () => this.syncCallbacks.delete(callback);
  }

  /**
   * Register listener for payment events.
   */
  public onPaymentEvent(callback: EventCallback<SocketPaymentEvent>): () => void {
    this.paymentListeners.add(callback);
    return () => this.paymentListeners.delete(callback);
  }

  /**
   * Register listener for loan events.
   */
  public onLoanEvent(callback: EventCallback<SocketLoanEvent>): () => void {
    this.loanListeners.add(callback);
    return () => this.loanListeners.delete(callback);
  }

  /**
   * Register listener for socket connectivity state.
   */
  public onStateChange(callback: EventCallback<SocketConnectionState>): () => void {
    this.stateListeners.add(callback);
    callback(this.connectionState);
    return () => this.stateListeners.delete(callback);
  }

  public isConnected(): boolean {
    return !!this.connectionState.connected;
  }

  public on(event: string, callback: EventCallback): () => void {
    if (event.startsWith('payment.') || event.startsWith('payment:')) {
      return this.onPaymentEvent(callback);
    }
    if (event.startsWith('loan.') || event.startsWith('loan:')) {
      return this.onLoanEvent(callback);
    }
    if (this.socket) {
      this.socket.on(event, callback);
      return () => {
        this.socket?.off(event, callback);
      };
    }
    return () => {};
  }

  public getConnectionState(): SocketConnectionState {
    return this.connectionState;
  }

  private triggerAuthoritativeSync() {
    this.syncCallbacks.forEach((cb) => {
      try {
        cb();
      } catch (err) {
        console.warn('[SocketService] Error executing sync callback:', err);
      }
    });
  }

  private updateState(partial: Partial<SocketConnectionState>) {
    this.connectionState = { ...this.connectionState, ...partial };
    this.stateListeners.forEach((listener) => listener(this.connectionState));
  }
}

export const socketService = new SocketService();
