export default function StatsPanel({ stats }) {
  if (!stats) return null;
  const genreEntries = Object.entries(stats.byGenre || {});

  return (
    <section className="card stats-panel">
      <h2>Reading Overview</h2>
      <div className="stats-grid">
        <div className="stat-box">
          <span className="stat-value">{stats.total ?? 0}</span>
          <span className="stat-label">Total Books</span>
        </div>
        <div className="stat-box">
          <span className="stat-value">{stats.read ?? 0}</span>
          <span className="stat-label">Read</span>
        </div>
        <div className="stat-box">
          <span className="stat-value">{stats.unread ?? 0}</span>
          <span className="stat-label">Unread</span>
        </div>
        <div className="stat-box">
          <span className="stat-value">
            {stats.avgRating !== null && stats.avgRating !== undefined
              ? stats.avgRating.toFixed(2)
              : "—"}
          </span>
          <span className="stat-label">Avg Rating</span>
        </div>
      </div>
      {genreEntries.length > 0 && (
        <div className="genre-chips">
          {genreEntries.map(([genre, count]) => (
            <span key={genre} className="chip">
              {genre}: <strong>{count}</strong>
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
