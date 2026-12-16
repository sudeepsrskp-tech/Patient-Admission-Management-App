export default function StatsBar({ stats, hasActiveFilters }) {
  return (
    <section className="stats-grid" aria-label="Hospital census summary">
      <div className="stat-card">
        <span className="stat-label">Total Patients</span>
        <strong className="stat-value">{stats.total}</strong>
      </div>

      <div className="stat-card stat-card--admitted">
        <span className="stat-label">Currently Admitted</span>
        <strong className="stat-value">{stats.admitted}</strong>
      </div>

      <div className="stat-card">
        <span className="stat-label">Discharged</span>
        <strong className="stat-value">{stats.discharged}</strong>
      </div>

      <div className="stat-card">
        <span className="stat-label">
          {hasActiveFilters ? "Filtered Results" : "Showing All"}
        </span>
        <strong className="stat-value">{stats.filtered}</strong>
      </div>
    </section>
  );
}
