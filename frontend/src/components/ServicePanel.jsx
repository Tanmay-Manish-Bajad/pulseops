import { useState } from 'react';

const INITIAL_FORM = {
  name: '',
  ownerTeam: '',
  environment: 'production',
  criticality: 'tier-1',
  repoUrl: '',
  description: '',
};

export function ServicePanel({
  services,
  envFilter,
  onEnvFilterChange,
  search,
  onSearchChange,
  onCreateService,
  onDeleteService,
}) {
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    if (!form.name.trim() || !form.ownerTeam.trim()) {
      setFormError('Service name and owner team are required.');
      return;
    }

    setSubmitting(true);
    try {
      await onCreateService(form);
      setForm(INITIAL_FORM);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2>Services &amp; Release Readiness</h2>
          <p className="muted">Auto-computed from active P1–P4 incidents per service.</p>
        </div>
        <div className="filter-row">
          <input
            aria-label="Search services by name or owner team"
            placeholder="Search service or team..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          <select
            aria-label="Filter services by environment"
            value={envFilter}
            onChange={(e) => onEnvFilterChange(e.target.value)}
          >
            <option value="">All Environments</option>
            <option value="production">Production</option>
            <option value="staging">Staging</option>
            <option value="development">Development</option>
          </select>
        </div>
      </div>

      <form className="inline-form" onSubmit={handleSubmit}>
        <input
          placeholder="Service name (e.g. auth-gateway)"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />
        <input
          placeholder="Owner team (e.g. Platform SRE)"
          value={form.ownerTeam}
          onChange={(e) => setForm({ ...form, ownerTeam: e.target.value })}
          required
        />
        <select
          value={form.environment}
          onChange={(e) => setForm({ ...form, environment: e.target.value })}
        >
          <option value="production">production</option>
          <option value="staging">staging</option>
          <option value="development">development</option>
        </select>
        <select
          value={form.criticality}
          onChange={(e) => setForm({ ...form, criticality: e.target.value })}
        >
          <option value="tier-1">tier-1</option>
          <option value="tier-2">tier-2</option>
          <option value="tier-3">tier-3</option>
        </select>
        <input
          placeholder="Repo URL (optional https://...)"
          value={form.repoUrl}
          onChange={(e) => setForm({ ...form, repoUrl: e.target.value })}
        />
        <button type="submit" disabled={submitting}>
          {submitting ? 'Adding...' : '+ Register Service'}
        </button>
      </form>
      {formError && <p className="error-text">{formError}</p>}

      {services.length === 0 ? (
        <div className="empty-state">No services registered yet. Add your first service above.</div>
      ) : (
        <div className="service-grid">
          {services.map((svc) => (
            <article key={svc._id} className="service-card">
              <div className="service-top">
                <div>
                  <h3>{svc.name}</h3>
                  <span className="meta">
                    {svc.ownerTeam} · {svc.environment} · {svc.criticality}
                  </span>
                </div>
                <span className={`badge badge-${svc.readiness.toLowerCase()}`}>
                  {svc.readiness}
                </span>
              </div>
              <p className="reason">{svc.reason}</p>
              <div className="service-footer">
                {svc.repoUrl ? (
                  <a href={svc.repoUrl} target="_blank" rel="noreferrer">
                    Repository
                  </a>
                ) : (
                  <span className="muted">No repo linked</span>
                )}
                <button
                  type="button"
                  className="btn-ghost-danger"
                  onClick={() => onDeleteService(svc)}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
