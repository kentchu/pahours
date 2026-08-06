export const stores = [
  { id: 'stanford', name: 'PostalAnnex Stanford' },
  { id: 'downtown', name: 'Downtown Store' }
];

export const seedEmployees = [
  { id: 'e1', name: 'Alex Chen', pin: '1234', storeId: 'stanford', paychexId: 'PX-001' },
  { id: 'e2', name: 'Maria Garcia', pin: '2468', storeId: 'stanford', paychexId: 'PX-002' },
  { id: 'e3', name: 'Jordan Lee', pin: '1357', storeId: 'downtown', paychexId: 'PX-003' }
];

export const defaultKiosk = { approved: true, storeId: 'stanford', name: 'Stanford Front Counter Kiosk' };

export function createPunch({ employee, type, device, at = new Date().toISOString(), note = '' }) {
  if (!device?.approved) return { allowed: false, reason: 'Clock-in/out only works from a registered kiosk device.' };
  if (device.storeId !== employee.storeId) return { allowed: false, reason: 'This kiosk is not assigned to the employee assigned store.' };
  return {
    allowed: true,
    id: cryptoRandomId(),
    employeeId: employee.id,
    storeId: employee.storeId,
    type,
    at,
    note,
    method: 'registered_kiosk',
    deviceName: device.name || 'Store kiosk'
  };
}

export function getEmployeeStatus(events = []) {
  const last = [...events].sort((a, b) => new Date(a.at) - new Date(b.at)).at(-1);
  if (!last || last.type === 'clock_out') return 'clocked_out';
  if (last.type === 'break_start') return 'on_break';
  if (last.type === 'clock_in' || last.type === 'break_end') return 'clocked_in';
  return 'clocked_out';
}

export function nextActions(status) {
  if (status === 'clocked_in') return ['break_start', 'clock_out'];
  if (status === 'on_break') return ['break_end'];
  return ['clock_in'];
}

export function summarizeToday(events = [], nowIso = new Date().toISOString()) {
  const day = nowIso.slice(0, 10);
  const todays = events.filter(e => e.at.slice(0, 10) === day).sort((a, b) => new Date(a.at) - new Date(b.at));
  let clockIn = null;
  let breakStart = null;
  let workMs = 0;
  let breakMs = 0;

  for (const event of todays) {
    const t = new Date(event.at).getTime();
    if (event.type === 'clock_in') clockIn = t;
    if (event.type === 'break_start' && clockIn) {
      workMs += t - clockIn;
      breakStart = t;
      clockIn = null;
    }
    if (event.type === 'break_end' && breakStart) {
      breakMs += t - breakStart;
      clockIn = t;
      breakStart = null;
    }
    if (event.type === 'clock_out' && clockIn) {
      workMs += t - clockIn;
      clockIn = null;
    }
  }

  const now = new Date(nowIso).getTime();
  if (clockIn) workMs += now - clockIn;
  if (breakStart) breakMs += now - breakStart;

  return {
    netHours: round2(workMs / 36e5),
    breakHours: round2(breakMs / 36e5),
    eventCount: todays.length
  };
}

export function formatEventType(type) {
  return ({ clock_in: 'Clock In', break_start: 'Start Break', break_end: 'End Break', clock_out: 'Clock Out' })[type] || type;
}

function round2(n) { return Math.round(n * 100) / 100; }
function cryptoRandomId() {
  if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
  return Math.random().toString(36).slice(2);
}
