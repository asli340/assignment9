const GENRES = [
  "",
  "fiction",
  "non-fiction",
  "sci-fi",
  "fantasy",
  "biography",
  "history",
  "other",
];

export default function FilterBar({
  authors,
  filters,
  onChangeFilter,
  onResetFilters,
  onDeleteAuthor,
  isAdmin = false,
}) {
  const selectedAuthor = authors.find((a) => a.id === filters.author);

  return (
    <section className="card">
      <div className="section-header">
        <h2>Filter &amp; Sort</h2>
        <button
          type="button"
          className="btn-secondary"
          onClick={onResetFilters}
        >
          Reset Filters
        </button>
      </div>

      <div className="filter-grid">
        <label className="field">
          <span>Search Title</span>
          <input
            type="text"
            placeholder="Search by title..."
            value={filters.q}
            onChange={(e) => onChangeFilter("q", e.target.value)}
          />
        </label>

        <label className="field">
          <span>Author</span>
          <select
            value={filters.author}
            onChange={(e) => onChangeFilter("author", e.target.value)}
          >
            <option value="">All authors</option>
            {authors.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Genre</span>
          <select
            value={filters.genre}
            onChange={(e) => onChangeFilter("genre", e.target.value)}
          >
            <option value="">All genres</option>
            {GENRES.filter(Boolean).map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Status</span>
          <select
            value={filters.read}
            onChange={(e) => onChangeFilter("read", e.target.value)}
          >
            <option value="">All</option>
            <option value="true">Read</option>
            <option value="false">Unread</option>
          </select>
        </label>

        <label className="field">
          <span>Tag</span>
          <input
            type="text"
            placeholder="e.g. sci-fi"
            value={filters.tag}
            onChange={(e) => onChangeFilter("tag", e.target.value)}
          />
        </label>

        <label className="field">
          <span>Sort By</span>
          <select
            value={filters.sort}
            onChange={(e) => onChangeFilter("sort", e.target.value)}
          >
            <option value="">Default</option>
            <option value="-year">Year (Newest)</option>
            <option value="year">Year (Oldest)</option>
            <option value="title">Title (A–Z)</option>
            <option value="-title">Title (Z–A)</option>
            <option value="-rating">Rating (High–Low)</option>
            <option value="rating">Rating (Low–High)</option>
          </select>
        </label>

        <label className="field">
          <span>Per Page</span>
          <select
            value={filters.limit}
            onChange={(e) => onChangeFilter("limit", Number(e.target.value))}
          >
            <option value={5}>5</option>
            <option value={10}>10</option>
            <option value={20}>20</option>
          </select>
        </label>
      </div>

      {selectedAuthor && isAdmin && (
        <div className="author-bar">
          <span>
            Selected Author: <strong>{selectedAuthor.name}</strong>
            {selectedAuthor.country ? ` (${selectedAuthor.country})` : ""}
            {selectedAuthor.birthYear ? `, b. ${selectedAuthor.birthYear}` : ""}
          </span>
          <button
            type="button"
            className="btn-danger"
            onClick={() => onDeleteAuthor(selectedAuthor.id)}
          >
            Delete Author
          </button>
        </div>
      )}
    </section>
  );
}
