import { useState } from 'react';

const TRANSITIONS = {
  Open: ['Investigating', 'Mitigated', 'Resolved'],
  Investigating: ['Mitigated', 'Resolved', 'Open'],
  Mitigated: ['Resolved', 'Investigating'],
  Resolved: ['Investigating'],
};

export function IncidentPanel({
  services,
  incidents,
  filters,
  onFiltersChange,
  onCreateIncident,
  onUpdateIncident,
  onAddNote,
  onDeleteIncident,
}) {
  const [form, setForm] = useState({
    service: '',
    title: '',
    description: '',
    severity: 'P2',
    reportedBy: 'Tanmay Bajad',
  });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [resolvingId, setResolvingId] = useState(null);
  const [resolutionNote, setResolutionNote] = useState('');
  const [noteDrafts, setNoteDrafts] = useState({});

  async function handleCreate(e) {
    e.preventDefault();
    setFormError('');
    if (!form.service) {
      setFormError('Please select a target service.');
      return;
    }
    setSubmitting(true);
    try {
      await onCreateIncident(form);
      setForm((prev) => ({ ...prev, title: '', description: '' }));
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusSelect(incident, nextStatus) {
    if (nextStatus === incident.status) return;
    if (nextStatus === 'Resolved') {
      setResolvingId(incident._id);
      setResolutionNote(incident.resolutionNote || '');
      return;
    }
    await onUpdateIncident(incident._id, { status: nextStatus });
  }

  async function confirmResolve(e, incidentId) {
    e.preventDefault();
    await onUpdateIncident(incidentId, {
      status: 'Resolved',
      resolutionNote,
    });
    setResolvingId(null);
    setResolutionNote('');
  }

  async function handleAddNoteSubmit(e, incidentId) {
    e.preventDefault();
    const text = (noteDrafts[incidentId] || '').trim();
    if (!text) return;
    await onAddNote(incidentId, text);
    setNoteDrafts((prev) => ({ ...prev, [incidentId]: '' }));
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2>Incidents &amp; Triage Lifecycle</h2>
          <p className="muted">Enforces transition rules and requires resolution notes before closing.</p>
        </div>
        <div className="filter-row">
          <input
            placeholder="Search title or reporter..."
            value={filters.search}
            onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
          />
          <select
            value={filters.severity}
            onChange={(e) => onFiltersChange({ ...filters, severity: e.target.value })}
          >
            <option value="">All Severities</option>
            <option value="P1">P1</option>
            <option value="P2">P2</option>
            <option value="P3">P3</option>
            <option value="P4">P4</option>
          </select>
          <select
            value={filters.status}
            onChange={(e) => onFiltersChange({ ...filters, status: e.target.value })}
          >
            <option value="">All Statuses</option>
            <option value="Open">Open</option>
            <option value="Investigating">Investigating</option>
            <option value="Mitigated">Mitigated</option>
            <option value="Resolved">Resolved</option>
          </select>
        </div>
      </div>

      <form className="incident-form" onSubmit={handleCreate}>
        <select
          value={form.service}
          onChange={(e) => setForm({ ...form, service: e.target.value })}
          required
        >
          <option value="">Select target service...</option>
          {services.map((svc) => (
            <option key={svc._id} value={svc._id}>
              {svc.name} ({svc.environment})
            </option>
          ))}
        </select>
        <select
          value={form.severity}
          onChange={(e) => setForm({ ...form, severity: e.target.value })}
        >
          <option value="P1">P1 — Critical Outage</option>
          <option value="P2">P2 — Major Degradation</option>
          <option value="P3">P3 — Minor Issue</option>
          <option value="P4">P4 — Low / Cosmetic</option>
        </select>
        <input
          placeholder="Incident title (min 4 chars)"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          required
        />
        <input
          placeholder="Reported by"
          value={form.reportedBy}
          onChange={(e) => setForm({ ...form, reportedBy: e.target.value })}
        />
        <input
          className="span-2"
          placeholder="Technical description / symptoms..."
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          required
        />
        <button type="submit" disabled={submitting || services.length === 0}>
          {submitting ? 'Logging...' : '+ Log Incident'}
        </button>
      </form>
      {formError && <p className="error-text">{formError}</p>}

      {incidents.length === 0 ? (
        <div className="empty-state">No incidents match the current filters.</div>
      ) : (
        <div className="incident-list">
          {incidents.map((inc) => {
            const nextOptions = TRANSITIONS[inc.status] || [];
            return (
              <article key={inc._id} className="incident-card">
                <div className="incident-head">
                  <div className="incident-title-row">
                    <span className={`sev sev-${inc.severity.toLowerCase()}`}>{inc.severity}</span>
                    <h3>{inc.title}</h3>
                  </div>
                  <div className="incident-actions">
                    <select
                      aria-label={`Status for ${inc.title}`}
                      value={inc.status}
                      onChange={(e) => handleStatusSelect(inc, e.target.value)}
                    >
                      <option value={inc.status}>{inc.status}</option>
                      {nextOptions.map((st) => (
                        <option key={st} value={st}>
                          Move to {st}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="btn-ghost-danger"
                      onClick={() => onDeleteIncident(inc._id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>

                <p className="meta">
                  Service: <strong>{inc.service?.name || 'Unknown'}</strong> ({inc.service?.environment || '—'}) · Reported by {inc.reportedBy}
                </p>
                <p className="desc">{inc.description}</p>
                {inc.resolutionNote && (
                  <p className="resolution-note">
                    <strong>Resolution:</strong> {inc.resolutionNote}
                  </p>
                )}

                {resolvingId === inc._id && (
                  <form className="resolve-box" onSubmit={(e) => confirmResolve(e, inc._id)}>
                    <input
                      placeholder="Required: describe root cause / fix before resolving..."
                      value={resolutionNote}
                      onChange={(e) => setResolutionNote(e.target.value)}
                      required
                    />
                    <button type="submit">Confirm Resolve</button>
                    <button type="button" onClick={() => setResolvingId(null)}>
                      Cancel
                    </button>
                  </form>
                )}

                <details className="timeline-details">
                  <summary>Timeline ({inc.timeline?.length || 0} entries)</summary>
                  <ul>
                    {(inc.timeline || []).map((entry, idx) => (
                      <li key={idx}>
                        <span className="timeline-status">[{entry.status}]</span> {entry.note}
                      </li>
                    ))}
                  </ul>
                  <form className="note-form" onSubmit={(e) => handleAddNoteSubmit(e, inc._id)}>
                    <input
                      placeholder="Add investigation update..."
                      value={noteDrafts[inc._id] || ''}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({ ...prev, [inc._id]: e.target.value }))
                      }
                    />
                    <button type="submit">Add Note</button>
                  </form>
                </details>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
