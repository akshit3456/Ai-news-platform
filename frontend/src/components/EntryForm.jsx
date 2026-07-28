import { useState } from 'react';

const PREFIX_RE = /^(\d+)\.\s/;
const EMPTY_PAD = '1. ';

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function lineBounds(text, index) {
  const start = text.lastIndexOf('\n', index - 1) + 1;
  const nextBreak = text.indexOf('\n', index);
  const end = nextBreak === -1 ? text.length : nextBreak;
  return { start, end };
}

function stripPrefix(line) {
  return line.replace(PREFIX_RE, '').replace(/^[-•*]\s*/, '');
}

function numberLines(value) {
  if (!value || !value.trim()) return EMPTY_PAD;
  return value
    .split('\n')
    .map((line, i) => `${i + 1}. ${stripPrefix(line)}`)
    .join('\n');
}

function parsePoints(text) {
  return text
    .split('\n')
    .map((line) => stripPrefix(line).trim())
    .filter(Boolean);
}

function prefixLength(line) {
  const match = line.match(PREFIX_RE);
  return match ? match[0].length : 0;
}

function removeLine(text, lineStart, lineEnd) {
  const from = lineStart === 0 ? 0 : lineStart - 1;
  const to = lineEnd;
  let next = `${text.slice(0, from)}${text.slice(to)}`;
  if (lineStart === 0 && next.startsWith('\n')) next = next.slice(1);
  if (!next.trim()) return { next: EMPTY_PAD, caret: EMPTY_PAD.length };
  next = numberLines(next);
  const landStart = lineStart === 0 ? 0 : Math.min(from, next.length);
  const landBounds = lineBounds(next, Math.min(landStart, Math.max(next.length - 1, 0)));
  const landLine = next.slice(landBounds.start, landBounds.end);
  const caret = landBounds.start + prefixLength(landLine);
  return { next, caret };
}

export default function EntryForm({ type, onSubmit }) {
  const [padText, setPadText] = useState(EMPTY_PAD);
  const [date, setDate] = useState(todayISO());
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const label = type === 'news' ? 'AI news' : 'AI security updates';

  function handleChange(e) {
    setPadText(numberLines(e.target.value));
  }

  function handleKeyDown(e) {
    const el = e.target;

    if (e.key === 'Enter') {
      e.preventDefault();
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const raw = `${padText.slice(0, start)}\n${padText.slice(end)}`;
      const next = numberLines(raw);
      setPadText(next);

      // caret on the new line's content start
      const { start: newLineStart } = lineBounds(next, start + 1);
      const newLine = next.slice(newLineStart, lineBounds(next, start + 1).end);
      const pos = newLineStart + prefixLength(newLine);
      requestAnimationFrame(() => el.setSelectionRange(pos, pos));
      return;
    }

    if (e.key !== 'Backspace' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (el.selectionStart !== el.selectionEnd) return;

    const cursor = el.selectionStart;
    const { start: lineStart, end: lineEnd } = lineBounds(padText, cursor);
    const line = padText.slice(lineStart, lineEnd);
    const prefixLen = prefixLength(line);
    const content = stripPrefix(line);
    const contentStart = lineStart + prefixLen;

    if (cursor <= contentStart || content.length === 0) {
      e.preventDefault();
      const { next, caret } = removeLine(padText, lineStart, lineEnd);
      setPadText(next);
      requestAnimationFrame(() => el.setSelectionRange(caret, caret));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    const bullets = parsePoints(padText);

    if (!bullets.length) {
      setError('Add at least one point.');
      return;
    }

    setSaving(true);
    try {
      await onSubmit({ type, bullets, date });
      setPadText(EMPTY_PAD);
      setDate(todayISO());
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="compose-form" onSubmit={handleSubmit}>
      {error && <div className="error">{error}</div>}
      <div className="field field-grow">
        <textarea
          id={`pad-${type}`}
          className="bullet-pad"
          rows={6}
          aria-label={label}
          value={padText}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onFocus={(e) => {
            if (!padText.trim() || padText === EMPTY_PAD) {
              const pos = EMPTY_PAD.length;
              requestAnimationFrame(() => e.target.setSelectionRange(pos, pos));
            }
          }}
        />
      </div>
      <div className="field">
        <label htmlFor={`date-${type}`}>Date</label>
        <input
          id={`date-${type}`}
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </div>
      <button type="submit" className="btn btn-primary btn-block" disabled={saving}>
        {saving ? 'Saving…' : `Add ${label}`}
      </button>
    </form>
  );
}
