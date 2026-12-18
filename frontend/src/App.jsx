import { useCallback, useEffect, useState } from 'react';
import { api } from './api/client';
import { StatCards } from './components/StatCards';
import { ServicePanel } from './components/ServicePanel';
import { IncidentPanel } from './components/IncidentPanel';

export function App() {
  const [health, setHealth] = useState(null);
  const [summary, setSummary] = useState(null);
  const [services, setServices] = useState([]);
  const [allServices, setAllServices] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [envFilter, setEnvFilter] = useState('');
  const [serviceSearch, setServiceSearch] = useState('');
  const [incidentFilters, setIncidentFilters] = useState({
    search: '',
    severity: '',
    status: '',
  });
  const [loading, setLoading] = useState(true);
  const [bannerError, setBannerError] = useState('');

  const loadAll = useCallback(async () => {
    setBannerError('');
    try {
      const [healthRes, dashRes, svcRes, allSvcRes, incRes] = await Promise.all([
        api.getHealth(),
        api.getDashboard(),
        api.listServices({ environment: envFilter, search: serviceSearch }),
        api.listServices(),
        api.listIncidents(incidentFilters),
      ]);
      setHealth(healthRes);
      setSummary(dashRes.summary);
      setServices(svcRes.services);
      setAllServices(allSvcRes.services);
      setIncidents(incRes.incidents);
    } catch (err) {
      setBannerError(err.message || 'Unable to reach PulseOps backend API.');
    } finally {
      setLoading(false);
    }
  }, [envFilter, serviceSearch, incidentFilters]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleCreateService(payload) {
    await api.createService(payload);
    await loadAll();
  }

  async function handleDeleteService(service) {
    setBannerError('');
    try {
      await api.deleteService(service._id, false);
      await loadAll();
    } catch (err) {
      if (err.status === 409) {
        const confirmed = window.confirm(`${err.message}\n\nForce delete anyway?`);
        if (confirmed) {
          await api.deleteService(service._id, true);
          await loadAll();
        }
        return;
      }
      setBannerError(err.message);
    }
  }

  async function handleCreateIncident(payload) {
    await api.createIncident(payload);
    await loadAll();
  }

  async function handleUpdateIncident(id, payload) {
    setBannerError('');
    try {
      await api.updateIncident(id, payload);
      await loadAll();
    } catch (err) {
      setBannerError(err.message);
    }
  }

  async function handleAddNote(id, note) {
    setBannerError('');
    try {
      await api.addIncidentNote(id, note);
      await loadAll();
    } catch (err) {
      setBannerError(err.message);
    }
  }

  async function handleDeleteIncident(id) {
    setBannerError('');
    try {
      await api.deleteIncident(id);
      await loadAll();
    } catch (err) {
      setBannerError(err.message);
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <h1>PulseOps</h1>
          <p className="muted">Service Incident &amp; Release Readiness Tracker (MERN)</p>
        </div>
        <div className="health-pill">
          API: <strong>{health?.status === 'ok' ? 'Connected' : 'Offline'}</strong> · DB:{' '}
          <strong>{health?.dbState || 'unknown'}</strong>
        </div>
      </header>

      {bannerError && (
        <div className="error-banner" role="alert">
          <span>{bannerError}</span>
          <button type="button" onClick={() => setBannerError('')}>
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <div className="empty-state">Loading PulseOps workspace...</div>
      ) : (
        <>
          <StatCards summary={summary} />
          <ServicePanel
            services={services}
            envFilter={envFilter}
            onEnvFilterChange={setEnvFilter}
            search={serviceSearch}
            onSearchChange={setServiceSearch}
            onCreateService={handleCreateService}
            onDeleteService={handleDeleteService}
          />
          <IncidentPanel
            services={allServices}
            incidents={incidents}
            filters={incidentFilters}
            onFiltersChange={setIncidentFilters}
            onCreateIncident={handleCreateIncident}
            onUpdateIncident={handleUpdateIncident}
            onAddNote={handleAddNote}
            onDeleteIncident={handleDeleteIncident}
          />
        </>
      )}
    </div>
  );
}

export default App;
