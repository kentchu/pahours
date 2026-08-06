import { describe, expect, it } from 'vitest';
import { createPunch, getEmployeeStatus, summarizeToday } from './timeclock.js';

const emp = { id: 'e1', name: 'Alex Chen', pin: '1234', storeId: 'stanford' };

describe('timeclock rules', () => {
  it('allows punches only from registered kiosk devices', () => {
    const event = createPunch({ employee: emp, type: 'clock_in', device: { approved: true, storeId: 'stanford' }, at: '2026-07-22T09:00:00.000Z' });
    expect(event.allowed).toBe(true);

    const blocked = createPunch({ employee: emp, type: 'clock_in', device: { approved: false, storeId: 'stanford' }, at: '2026-07-22T09:00:00.000Z' });
    expect(blocked.allowed).toBe(false);
    expect(blocked.reason).toMatch(/registered kiosk/i);
  });

  it('blocks a kiosk registered to another store', () => {
    const event = createPunch({ employee: emp, type: 'clock_in', device: { approved: true, storeId: 'downtown' }, at: '2026-07-22T09:00:00.000Z' });
    expect(event.allowed).toBe(false);
    expect(event.reason).toMatch(/assigned store/i);
  });

  it('calculates live status and net hours excluding breaks', () => {
    const events = [
      { employeeId: 'e1', type: 'clock_in', at: '2026-07-22T09:00:00.000Z' },
      { employeeId: 'e1', type: 'break_start', at: '2026-07-22T12:00:00.000Z' },
      { employeeId: 'e1', type: 'break_end', at: '2026-07-22T12:30:00.000Z' },
      { employeeId: 'e1', type: 'clock_out', at: '2026-07-22T17:00:00.000Z' }
    ];
    expect(getEmployeeStatus(events)).toBe('clocked_out');
    expect(summarizeToday(events, '2026-07-22T18:00:00.000Z').netHours).toBe(7.5);
  });
});
