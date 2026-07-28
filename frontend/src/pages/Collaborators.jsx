import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';

export default function Collaborators() {
  const { user } = useAuth();
  const [email, setEmail] = useState('');
  const [canEditInvite, setCanEditInvite] = useState(false);
  const [invites, setInvites] = useState([]);
  const [collaborators, setCollaborators] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await api('/invites');
        if (!cancelled) {
          setInvites(data.invites);
          setCollaborators(data.collaborators);
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAdmin]);

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  async function load() {
    setError('');
    try {
      const data = await api('/invites');
      setInvites(data.invites);
      setCollaborators(data.collaborators);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleInvite(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const data = await api('/invites', {
        method: 'POST',
        body: JSON.stringify({ email, canEdit: canEditInvite }),
      });
      setEmail('');
      setCanEditInvite(false);
      setSuccess(
        data.emailed
          ? 'Invite email sent with the platform login and signup links.'
          : `Invite recorded. SMTP is not configured — share: ${data.loginUrl}`
      );
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function revoke(id) {
    try {
      await api(`/invites/${id}`, { method: 'DELETE' });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function toggleEdit(collaborator) {
    try {
      await api(`/invites/users/${collaborator._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ canEdit: !collaborator.canEdit }),
      });
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <header className="page-head">
        <h1>Expand knowledge</h1>
      </header>

      <section className="panel collab-invite">
        <h2>Invite by email</h2>
        {error && <div className="error">{error}</div>}
        {success && <div className="success">{success}</div>}
        <form onSubmit={handleInvite} className="collab-invite-form">
          <div className="field">
            <label htmlFor="invite-email">Email</label>
            <input
              id="invite-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="teammate@company.com"
            />
          </div>
          <label className="check-row">
            <input
              type="checkbox"
              checked={canEditInvite}
              onChange={(e) => setCanEditInvite(e.target.checked)}
            />
            Can edit news & security
          </label>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Sending…' : 'Send invite'}
          </button>
        </form>
      </section>

      <div className="grid-2 equal-panels stack-gap">
        <section className="panel compose-panel">
          <h2>Invites</h2>
          {invites.length === 0 ? (
            <p className="empty">No invites yet.</p>
          ) : (
            <ul className="collab-list">
              {invites.map((invite) => (
                <li key={invite._id} className="collab-row">
                  <div className="collab-row-main">
                    <strong>{invite.email}</strong>
                    <div className="pill-row">
                      <span className={`status-pill status-${invite.status}`}>
                        {invite.status}
                      </span>
                      {invite.canEdit && (
                        <span className="status-pill status-editor">editor</span>
                      )}
                    </div>
                  </div>
                  {invite.status === 'pending' && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => revoke(invite._id)}
                    >
                      Revoke
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel compose-panel">
          <h2>Active collaborators</h2>
          {collaborators.length === 0 ? (
            <p className="empty">No collaborators yet.</p>
          ) : (
            <ul className="collab-list">
              {collaborators.map((c) => (
                <li key={c._id} className="collab-row">
                  <div className="collab-row-main">
                    <strong>{c.name}</strong>
                    <span className="collab-email">{c.email}</span>
                    <span
                      className={`status-pill ${c.canEdit ? 'status-editor' : 'status-readonly'}`}
                    >
                      {c.canEdit ? 'can edit' : 'read only'}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => toggleEdit(c)}
                  >
                    {c.canEdit ? 'Make read-only' : 'Allow edit'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
