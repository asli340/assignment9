export default function BookList({
  books,
  loading,
  onToggleRead,
  onEdit,
  onDelete,
  onTagClick,
}) {
  if (loading) {
    return (
      <section className="card">
        <p className="muted">Loading books...</p>
      </section>
    );
  }

  if (!books || books.length === 0) {
    return (
      <section className="card">
        <p className="muted">No books match your current filters.</p>
      </section>
    );
  }

  return (
    <section className="book-list">
      {books.map((book) => {
        const authorName =
          typeof book.author === "object" && book.author !== null
            ? book.author.name
            : "Unknown Author";
        const authorCountry =
          typeof book.author === "object" && book.author !== null
            ? book.author.country
            : null;

        return (
          <article
            key={book.id}
            className={`card book-item ${book.read ? "is-read" : ""}`}
          >
            <div className="book-main">
              <div className="book-title-row">
                <h3>{book.title}</h3>
                <span className={`badge ${book.read ? "read" : "unread"}`}>
                  {book.read ? "Read" : "Unread"}
                </span>
              </div>

              <p className="book-meta">
                by <strong>{authorName}</strong>
                {authorCountry ? ` (${authorCountry})` : ""} &middot;{" "}
                <span>{book.year}</span> &middot;{" "}
                <span className="genre-pill">{book.genre}</span>
                {book.rating !== null && book.rating !== undefined && (
                  <>
                    {" "}
                    &middot; <span>Rating: {book.rating}/5</span>
                  </>
                )}
              </p>

              {Array.isArray(book.tags) && book.tags.length > 0 && (
                <div className="tag-row">
                  {book.tags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      className="chip tag-chip"
                      title={`Filter by tag "${tag}"`}
                      onClick={() => onTagClick && onTagClick(tag)}
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="book-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => onToggleRead(book)}
              >
                {book.read ? "Mark Unread" : "Mark Read"}
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => onEdit(book)}
              >
                Edit
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={() => onDelete(book.id)}
              >
                Delete
              </button>
            </div>
          </article>
        );
      })}
    </section>
  );
}
