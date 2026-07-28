import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import EntryList, { deleteConfirmMessage } from '../components/EntryList';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function toISODate(year, month, day) {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export default function CalendarPage() {
  const { canEdit } = useAuth();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [days, setDays] = useState({});
  const [selected, setSelected] = useState(null);
  const [entries, setEntries] = useState([]);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const loadCalendar = useCallback(async () => {
    setError('');
    try {
      const data = await api(`/entries/calendar?year=${year}&month=${month}`);
      setDays(data.days || {});
    } catch (err) {
      setError(err.message);
    }
  }, [year, month]);

  const loadDay = useCallback(async (iso) => {
    if (!iso) {
      setEntries([]);
      return;
    }
    const data = await api(`/entries?date=${iso}`);
    setEntries(data.entries);
  }, []);

  useEffect(() => {
    loadCalendar();
  }, [loadCalendar]);

  useEffect(() => {
    if (!selected) {
      setEntries([]);
      return;
    }
    let cancelled = false;
    loadDay(selected)
      .catch((err) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [selected, loadDay]);

  const cells = useMemo(() => {
    const first = new Date(year, month - 1, 1);
    const total = new Date(year, month, 0).getDate();
    const startPad = first.getDay();
    const list = [];
    for (let i = 0; i < startPad; i += 1) list.push(null);
    for (let d = 1; d <= total; d += 1) list.push(d);
    while (list.length % 7 !== 0) list.push(null);
    return list;
  }, [year, month]);

  const news = useMemo(
    () => entries.filter((e) => e.type === 'news'),
    [entries]
  );
  const security = useMemo(
    () => entries.filter((e) => e.type === 'security'),
    [entries]
  );

  function shiftMonth(delta) {
    const d = new Date(year, month - 1 + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth() + 1);
    setSelected(null);
  }

  async function handleStar(entry) {
    setBusyId(entry._id);
    setError('');
    try {
      await api(`/entries/${entry._id}/star`, { method: 'POST' });
      await loadDay(selected);
      await loadCalendar();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(entry) {
    if (!confirm(deleteConfirmMessage(entry))) return;
    setBusyId(entry._id);
    setError('');
    try {
      await api(`/entries/${entry._id}`, { method: 'DELETE' });
      await loadDay(selected);
      await loadCalendar();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  const title = new Date(year, month - 1, 1).toLocaleString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  return (
    <>
      <header className="page-head">
        <h1>Track news</h1>
      </header>

      <section className="panel">
        <div className="calendar-nav">
          <button type="button" className="btn btn-ghost" onClick={() => shiftMonth(-1)}>
            ← Prev
          </button>
          <h2>{title}</h2>
          <button type="button" className="btn btn-ghost" onClick={() => shiftMonth(1)}>
            Next →
          </button>
        </div>
        {error && <div className="error">{error}</div>}
        <div className="calendar-grid">
          {WEEKDAYS.map((d) => (
            <div key={d} className="cal-head">
              {d}
            </div>
          ))}
          {cells.map((day, idx) => {
            if (!day) {
              return <button key={`e-${idx}`} type="button" className="cal-day" disabled />;
            }
            const iso = toISODate(year, month, day);
            const info = days[iso];
            const has = Boolean(info && (info.news || info.security));
            return (
              <button
                key={iso}
                type="button"
                className={`cal-day ${has ? 'has' : ''} ${selected === iso ? 'selected' : ''}`}
                onClick={() => setSelected(iso)}
              >
                <span>{day}</span>
                {has && (
                  <span className="dots">
                    {info.news > 0 && <span className="dot dot-news" />}
                    {info.security > 0 && <span className="dot dot-security" />}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {!selected ? (
        <section className="panel stack-gap">
          <h2>Select a day</h2>
          <p className="empty">
            Pick a highlighted day to open its AI news and AI security updates.
          </p>
        </section>
      ) : (
        <div className="grid-2 equal-panels stack-gap">
          <section className="panel compose-panel">
            <h2>AI news — {selected}</h2>
            <EntryList
              entries={news}
              onStar={canEdit ? handleStar : undefined}
              onDelete={canEdit ? handleDelete : undefined}
              busyId={busyId}
              showMeta={false}
            />
          </section>
          <section className="panel compose-panel">
            <h2>AI security updates — {selected}</h2>
            <EntryList
              entries={security}
              onStar={canEdit ? handleStar : undefined}
              onDelete={canEdit ? handleDelete : undefined}
              busyId={busyId}
              showMeta={false}
            />
          </section>
        </div>
      )}
    </>
  );
}
