/**
 * Unit Tests: Socket Service & Authoritative Resync Triggers
 */

import { socketService } from '../socket/socketService';

describe('Socket Service', () => {
  afterEach(() => {
    socketService.disconnect();
  });

  it('initially reports disconnected status before connect', () => {
    expect(socketService.isConnected()).toBe(false);
  });

  it('registers and removes authoritative sync callbacks cleanly', () => {
    const callback1 = jest.fn();
    const callback2 = jest.fn();

    const unsubscribe1 = socketService.onAuthoritativeSync(callback1);
    const unsubscribe2 = socketService.onAuthoritativeSync(callback2);

    expect(typeof unsubscribe1).toBe('function');
    expect(typeof unsubscribe2).toBe('function');

    unsubscribe1();
    unsubscribe2();
  });

  it('registers and unbinds event listeners safely', () => {
    const handler = jest.fn();
    const unbind = socketService.on('payment.created', handler);

    expect(typeof unbind).toBe('function');
    unbind();
  });
});
