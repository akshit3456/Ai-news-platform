import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import EntryForm from '../components/EntryForm';
import EntryList, { deleteConfirmMessage } from '../components/EntryList';

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export default function Today() {
  const { canEdit } = useAuth();
  const [tab, setTab] = useState('news');
  const [entries, setEntries] = useState([]);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const date = todayISO();

  const load = useCallback(async () => {
    setError('');
    try {
      const data = await api(`/entries?type=${tab}&date=${date}`);
      setEntries(data.entries);
    } catch (err) {
      setError(err.message);
    }
  }, [tab, date]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(payload) {
    await api('/entries', { method: 'POST', body: JSON.stringify(payload) });
    if (payload.type === tab && payload.date === date) {
      await load();
    } else {
      setTab(payload.type);
    }
  }

  async function handleStar(entry) {
    setBusyId(entry._id);
    setError('');
    try {
      await api(`/entries/${entry._id}/star`, { method: 'POST' });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(entry) {
    if (!confirm(deleteConfirmMessage(entry))) return;
    setBusyId(entry._id);
    try {
      await api(`/entries/${entry._id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      <header className="page-head">
        <h1>Today’s updates</h1>
      </header>

      {canEdit ? (
        <div className="grid-2 compose-grid">
          <section className="panel compose-panel">
            <h2>AI news</h2>
            <EntryForm type="news" onSubmit={handleCreate} />
          </section>
          <section className="panel compose-panel">
            <h2>AI security updates</h2>
            <EntryForm type="security" onSubmit={handleCreate} />
          </section>
        </div>
      ) : (
        <p className="read-only-banner">You have read-only access.</p>
      )}

      <section className={`panel ${canEdit ? 'stack-gap' : ''}`}>
        <div className="tabs">
          <button
            type="button"
            className={`tab ${tab === 'news' ? 'active' : ''}`}
            onClick={() => setTab('news')}
          >
            AI news
          </button>
          <button
            type="button"
            className={`tab ${tab === 'security' ? 'active' : ''}`}
            onClick={() => setTab('security')}
          >
            AI security updates
          </button>
        </div>
        {error && <div className="error">{error}</div>}
        <EntryList
          entries={entries}
          onStar={canEdit ? handleStar : undefined}
          onDelete={canEdit ? handleDelete : undefined}
          busyId={busyId}
        />
      </section>
    </>
  );
}
