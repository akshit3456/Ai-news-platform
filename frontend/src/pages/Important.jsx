import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../AuthContext';
import EntryList from '../components/EntryList';

export default function Important() {
  const { canEdit } = useAuth();
  const [news, setNews] = useState([]);
  const [security, setSecurity] = useState([]);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  async function load() {
    setError('');
    try {
      const data = await api('/entries/important');
      setNews(data.news);
      setSecurity(data.security);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleStar(entry) {
    setBusyId(entry._id);
    try {
      await api(`/entries/${entry._id}/star`, { method: 'POST' });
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
        <h1>Important AI news and security updates</h1>
      </header>
      {error && <div className="error">{error}</div>}
      <div className="grid-2 equal-panels">
        <section className="panel compose-panel">
          <h2>Important AI news ({news.length}/5)</h2>
          <EntryList
            entries={news}
            onStar={canEdit ? handleStar : undefined}
            busyId={busyId}
          />
        </section>
        <section className="panel compose-panel">
          <h2>Important AI security updates ({security.length}/5)</h2>
          <EntryList
            entries={security}
            onStar={canEdit ? handleStar : undefined}
            busyId={busyId}
          />
        </section>
      </div>
    </>
  );
}
