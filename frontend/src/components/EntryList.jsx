function formatDate(value) {
  return new Date(value).toLocaleDateString(undefined, {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function typeLabel(type) {
  return type === 'security' ? 'AI security updates' : 'AI news';
}

export function deleteConfirmMessage(entry) {
  return entry?.type === 'security'
    ? 'Deleting this security update?'
    : 'Deleting this news?';
}

export default function EntryList({
  entries,
  onStar,
  onDelete,
  busyId,
  showMeta = true,
  compact = false,
}) {
  if (!entries?.length) {
    return <p className="empty">No updates for this view yet.</p>;
  }

  return (
    <ul className={`bullet-list ${compact ? 'bullet-list-compact' : ''}`}>
      {entries.map((entry) => (
        <li key={entry._id} className={`bullet-item ${entry.starred ? 'is-starred' : ''}`}>
          {onStar ? (
            <button
              type="button"
              className={`star-btn ${entry.starred ? 'on' : ''}`}
              title={entry.starred ? 'Unstar this point' : 'Star this point'}
              disabled={busyId === entry._id}
              onClick={() => onStar(entry)}
              aria-label={entry.starred ? 'Unstar' : 'Star'}
            >
              {entry.starred ? '★' : '☆'}
            </button>
          ) : (
            <span className="star-btn readonly" aria-hidden>
              {entry.starred ? '★' : ''}
            </span>
          )}

          <div className="bullet-body">
            <p className="bullet-text">{entry.text}</p>
            {showMeta && (
              <div className="bullet-meta">
                <span className={`badge badge-${entry.type}`}>{typeLabel(entry.type)}</span>
                <span>{formatDate(entry.date)}</span>
                <span>by {entry.createdBy?.name || 'Unknown'}</span>
              </div>
            )}
          </div>

          {onDelete && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              disabled={busyId === entry._id}
              onClick={() => onDelete(entry)}
            >
              Delete
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
