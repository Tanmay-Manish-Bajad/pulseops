export function StatCards({ summary }) {
  const cards = [
    { label: 'Total Services', value: summary?.totalServices ?? 0, tone: 'neutral' },
    { label: 'Release Ready', value: summary?.readyServices ?? 0, tone: 'ready' },
    { label: 'Blocked Services', value: summary?.blockedServices ?? 0, tone: 'blocked' },
    { label: 'Open P1 / P2', value: summary?.openCritical ?? 0, tone: 'caution' },
    { label: 'Resolved Incidents', value: summary?.resolvedIncidents ?? 0, tone: 'neutral' },
  ];

  return (
    <section className="stat-grid" aria-label="System Metrics">
      {cards.map((card) => (
        <div key={card.label} className={`stat-card tone-${card.tone}`}>
          <span className="stat-label">{card.label}</span>
          <strong className="stat-value">{card.value}</strong>
        </div>
      ))}
    </section>
  );
}
