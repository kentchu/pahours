import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Clock, ShieldCheck, Users, Download } from 'lucide-react';
import './styles.css';
import { createPunch, defaultKiosk, formatEventType, getEmployeeStatus, nextActions, seedEmployees, stores, summarizeToday } from './timeclock.js';

const load = (key, fallback) => JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback));
const save = (key, value) => localStorage.setItem(key, JSON.stringify(value));

function App() {
  const [employees] = useState(() => load('pahours.employees', seedEmployees));
  const [events, setEvents] = useState(() => load('pahours.events', []));
  const [kiosk, setKiosk] = useState(() => load('pahours.kiosk', defaultKiosk));
  const [selectedId, setSelectedId] = useState(employees[0]?.id || '');
  const [pin, setPin] = useState('');
  const [message, setMessage] = useState('');

  const employee = employees.find(e => e.id === selectedId);
  const employeeEvents = events.filter(e => e.employeeId === selectedId);
  const status = getEmployeeStatus(employeeEvents);
  const summary = summarizeToday(employeeEvents);
  const visibleEvents = [...events].sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 12);

  function punch(type) {
    if (!employee) return;
    if (pin !== employee.pin) return setMessage('Wrong PIN. Try again.');
    const result = createPunch({ employee, type, device: kiosk });
    if (!result.allowed) return setMessage(result.reason);
    const next = [result, ...events];
    setEvents(next); save('pahours.events', next);
    setPin(''); setMessage(`${formatEventType(type)} saved for ${employee.name}.`);
  }

  function exportCsv() {
    const rows = [['Employee','Paychex ID','Store','Event','Time','Method']];
    for (const e of events) {
      const emp = employees.find(x => x.id === e.employeeId);
      rows.push([emp?.name, emp?.paychexId, stores.find(s => s.id === e.storeId)?.name, formatEventType(e.type), e.at, e.method]);
    }
    const csv = rows.map(r => r.map(v => `"${String(v || '').replaceAll('"','""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `pahours-export-${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
  }

  const storeName = stores.find(s => s.id === kiosk.storeId)?.name;

  return <main>
    <section className="hero">
      <div><p className="eyebrow">pahours.com MVP</p><h1>PAHours</h1><p>Registered store-kiosk time clock for payroll prep.</p></div>
      <div className="badge"><ShieldCheck size={18}/> Mobile disabled: kiosk only</div>
    </section>

    <section className="grid">
      <div className="card clock-card">
        <h2><Clock size={22}/> Employee Clock</h2>
        <label>Employee<select value={selectedId} onChange={e => setSelectedId(e.target.value)}>{employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}</select></label>
        <label>PIN<input inputMode="numeric" value={pin} onChange={e => setPin(e.target.value)} placeholder="Enter PIN" type="password" /></label>
        <div className="status"><span>{status.replace('_',' ')}</span><b>{summary.netHours} hrs today</b></div>
        <div className="actions">{nextActions(status).map(a => <button key={a} onClick={() => punch(a)}>{formatEventType(a)}</button>)}</div>
        {message && <p className="message">{message}</p>}
      </div>

      <div className="card">
        <h2><ShieldCheck size={22}/> Kiosk</h2>
        <p><b>{kiosk.name}</b></p><p>Assigned: {storeName}</p>
        <label>Approved kiosk<input type="checkbox" checked={kiosk.approved} onChange={e => { const n = {...kiosk, approved:e.target.checked}; setKiosk(n); save('pahours.kiosk', n); }} /></label>
        <p className="hint">If unchecked, punches are blocked. This simulates unregistered devices/mobile.</p>
      </div>

      <div className="card">
        <h2><Users size={22}/> Manager View</h2>
        {employees.map(emp => {
          const ev = events.filter(e => e.employeeId === emp.id);
          const sum = summarizeToday(ev);
          return <div className="row" key={emp.id}><span>{emp.name}</span><b>{getEmployeeStatus(ev).replace('_',' ')} · {sum.netHours}h</b></div>
        })}
        <button className="secondary" onClick={exportCsv}><Download size={16}/> Export CSV</button>
      </div>

      <div className="card wide">
        <h2>Audit Log</h2>
        {visibleEvents.length === 0 ? <p className="hint">No punches yet.</p> : visibleEvents.map(e => <div className="audit" key={e.id}><b>{employees.find(x => x.id === e.employeeId)?.name}</b><span>{formatEventType(e.type)}</span><time>{new Date(e.at).toLocaleString()}</time></div>)}
      </div>
    </section>
  </main>;
}

createRoot(document.getElementById('root')).render(<App />);
