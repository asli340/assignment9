import { useEffect, useState } from "react";

const GENRES = [
  "fiction",
  "non-fiction",
  "sci-fi",
  "fantasy",
  "biography",
  "history",
  "other",
];

function parseTags(raw) {
  if (!raw || !raw.trim()) return [];
  return raw
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
}

export default function BookForm({
  authors,
  editingBook,
  onSaveBook,
  onCancelEdit,
  onCreateAuthor,
  isAdmin = false,
}) {
  const [title, setTitle] = useState("");
  const [authorId, setAuthorId] = useState("");
  const [year, setYear] = useState(new Date().getFullYear());
  const [genre, setGenre] = useState("fiction");
  const [read, setRead] = useState(false);
  const [rating, setRating] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  const [showNewAuthor, setShowNewAuthor] = useState(false);
  const [newAuthorName, setNewAuthorName] = useState("");
  const [newAuthorCountry, setNewAuthorCountry] = useState("");
  const [newAuthorBirthYear, setNewAuthorBirthYear] = useState("");
  const [authorSubmitting, setAuthorSubmitting] = useState(false);

  useEffect(() => {
    if (editingBook) {
      setTitle(editingBook.title || "");
      const currentAuthorId =
        typeof editingBook.author === "object" && editingBook.author !== null
          ? editingBook.author.id
          : editingBook.author || "";
      setAuthorId(currentAuthorId);
      setYear(editingBook.year ?? new Date().getFullYear());
      setGenre(editingBook.genre || "other");
      setRead(Boolean(editingBook.read));
      setRating(
        editingBook.rating !== null && editingBook.rating !== undefined
          ? String(editingBook.rating)
          : ""
      );
      setTagsText(Array.isArray(editingBook.tags) ? editingBook.tags.join(", ") : "");
      setFormError(null);
    } else {
      setTitle("");
      setAuthorId(authors[0]?.id || "");
      setYear(new Date().getFullYear());
      setGenre("fiction");
      setRead(false);
      setRating("");
      setTagsText("");
      setFormError(null);
    }
  }, [editingBook, authors]);

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError(null);

    if (!authorId) {
      setFormError("Please select an author or create a new one.");
      return;
    }

    const payload = {
      title: title.trim(),
      author: authorId,
      year: Number(year),
      genre,
      read,
      rating: rating === "" ? null : Number(rating),
      tags: parseTags(tagsText),
    };

    try {
      setSubmitting(true);
      await onSaveBook(payload, editingBook?.id || null);
      if (!editingBook) {
        setTitle("");
        setRating("");
        setTagsText("");
        setRead(false);
      }
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleQuickAuthorCreate(e) {
    e.preventDefault();
    setFormError(null);

    if (!newAuthorName.trim()) {
      setFormError("Author name is required.");
      return;
    }

    const payload = {
      name: newAuthorName.trim(),
    };
    if (newAuthorCountry.trim()) {
      payload.country = newAuthorCountry.trim();
    }
    if (newAuthorBirthYear !== "") {
      payload.birthYear = Number(newAuthorBirthYear);
    }

    try {
      setAuthorSubmitting(true);
      const created = await onCreateAuthor(payload);
      setAuthorId(created.id);
      setNewAuthorName("");
      setNewAuthorCountry("");
      setNewAuthorBirthYear("");
      setShowNewAuthor(false);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setAuthorSubmitting(false);
    }
  }

  return (
    <section className="card">
      <div className="section-header">
        <h2>{editingBook ? "Edit Book" : "Add a Book"}</h2>
        {editingBook && (
          <button
            type="button"
            className="btn-secondary"
            onClick={onCancelEdit}
          >
            Cancel Edit
          </button>
        )}
      </div>

      {formError && (
        <div className="alert error" role="alert">
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit} className="book-form">
        <div className="form-grid">
          <label className="field">
            <span>Title *</span>
            <input
              type="text"
              required
              maxLength={200}
              placeholder="e.g. The Left Hand of Darkness"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>

          <div className="field">
            <div className="label-row">
              <span>Author *</span>
            {isAdmin && (
              <button
                type="button"
                className="btn-link"
                onClick={() => setShowNewAuthor((prev) => !prev)}
              >
                {showNewAuthor ? "Close new author" : "+ New Author"}
              </button>
            )}
            </div>
            <select
              required
              value={authorId}
              onChange={(e) => setAuthorId(e.target.value)}
            >
              <option value="">-- Select author --</option>
              {authors.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                  {a.country ? ` (${a.country})` : ""}
                </option>
              ))}
            </select>
          </div>

          <label className="field">
            <span>Year *</span>
            <input
              type="number"
              required
              min={1000}
              max={new Date().getFullYear() + 1}
              value={year}
              onChange={(e) => setYear(e.target.value)}
            />
          </label>

          <label className="field">
            <span>Genre</span>
            <select value={genre} onChange={(e) => setGenre(e.target.value)}>
              {GENRES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span>Rating (1–5)</span>
            <input
              type="number"
              min={1}
              max={5}
              step={1}
              placeholder="Optional"
              value={rating}
              onChange={(e) => setRating(e.target.value)}
            />
          </label>

          <label className="field">
            <span>Tags (comma-separated)</span>
            <input
              type="text"
              placeholder="e.g. sci-fi, classic, hugo"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
            />
          </label>
        </div>

        <div className="form-actions">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={read}
              onChange={(e) => setRead(e.target.checked)}
            />
            <span>Already read</span>
          </label>

          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting
              ? "Saving..."
              : editingBook
                ? "Update Book"
                : "Add Book"}
          </button>
        </div>
      </form>

      {isAdmin && showNewAuthor && (
        <form onSubmit={handleQuickAuthorCreate} className="inline-author-box">
          <h3>Create New Author</h3>
          <div className="form-grid">
            <label className="field">
              <span>Name *</span>
              <input
                type="text"
                required
                maxLength={120}
                placeholder="e.g. Octavia E. Butler"
                value={newAuthorName}
                onChange={(e) => setNewAuthorName(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Country</span>
              <input
                type="text"
                maxLength={80}
                placeholder="Optional"
                value={newAuthorCountry}
                onChange={(e) => setNewAuthorCountry(e.target.value)}
              />
            </label>
            <label className="field">
              <span>Birth Year</span>
              <input
                type="number"
                min={0}
                max={new Date().getFullYear()}
                placeholder="Optional"
                value={newAuthorBirthYear}
                onChange={(e) => setNewAuthorBirthYear(e.target.value)}
              />
            </label>
          </div>
          <div className="form-actions">
            <button
              type="submit"
              className="btn-primary"
              disabled={authorSubmitting}
            >
              {authorSubmitting ? "Adding..." : "Save Author"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
