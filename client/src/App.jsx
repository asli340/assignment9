import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import { useCallback, useEffect, useState } from "react";
import { createAuthor, deleteAuthor, fetchAuthors } from "./api/authors.js";
import { createBook, deleteBook, fetchBooks, fetchStats, updateBook } from "./api/books.js";
import BookForm from "./components/BookForm.jsx";
import BookList from "./components/BookList.jsx";
import FilterBar from "./components/FilterBar.jsx";
import StatsPanel from "./components/StatsPanel.jsx";

const DEFAULT_FILTERS = {
  q: "",
  author: "",
  genre: "",
  read: "",
  tag: "",
  sort: "",
  page: 1,
  limit: 5,
};

function Dashboard() {
  const { user, isAdmin, logout } = useAuth();
  const [authors, setAuthors] = useState([]);
  const [books, setBooks] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [stats, setStats] = useState(null);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [editingBook, setEditingBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bannerError, setBannerError] = useState(null);

  const loadAuthors = useCallback(async () => {
    const list = await fetchAuthors();
    setAuthors(list);
  }, []);

  const loadBooksAndStats = useCallback(async () => {
    setLoading(true);
    setBannerError(null);
    try {
      const [{ items, totalCount: count }, statsData] = await Promise.all([
        fetchBooks(filters),
        fetchStats(),
      ]);
      setBooks(items);
      setTotalCount(count);
      setStats(statsData);
    } catch (err) {
      setBannerError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadAuthors().catch((err) => setBannerError(err.message));
  }, [loadAuthors]);

  useEffect(() => {
    loadBooksAndStats();
  }, [loadBooksAndStats]);

  function handleChangeFilter(key, value) {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      page: key === "page" ? value : 1,
    }));
  }

  function handleResetFilters() {
    setFilters(DEFAULT_FILTERS);
  }

  async function handleCreateAuthor(payload) {
    const created = await createAuthor(payload);
    await loadAuthors();
    return created;
  }

  async function handleDeleteAuthor(authorId) {
    setBannerError(null);
    try {
      await deleteAuthor(authorId);
      await loadAuthors();
      setFilters((prev) => ({
        ...prev,
        author: prev.author === authorId ? "" : prev.author,
        page: 1,
      }));
    } catch (err) {
      setBannerError(err.message);
    }
  }

  async function handleSaveBook(payload, bookId) {
    if (bookId) {
      await updateBook(bookId, payload);
      setEditingBook(null);
    } else {
      await createBook(payload);
    }
    await loadBooksAndStats();
  }

  async function handleToggleRead(book) {
    setBannerError(null);
    try {
      await updateBook(book.id, { read: !book.read });
      await loadBooksAndStats();
    } catch (err) {
      setBannerError(err.message);
    }
  }

  async function handleDeleteBook(bookId) {
    setBannerError(null);
    try {
      await deleteBook(bookId);
      if (editingBook?.id === bookId) setEditingBook(null);
      if (books.length === 1 && filters.page > 1) {
        setFilters((prev) => ({ ...prev, page: prev.page - 1 }));
      } else {
        await loadBooksAndStats();
      }
    } catch (err) {
      setBannerError(err.message);
    }
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / filters.limit));
  const startIdx = totalCount === 0 ? 0 : (filters.page - 1) * filters.limit + 1;
  const endIdx = Math.min(filters.page * filters.limit, totalCount);

  return (
    <div className="app-shell">
      <header className="app-header header-bar">
        <div>
          <h1>Reading List</h1>
          <p className="subtitle">MongoDB + Mongoose &middot; Authors, Books, Tags &amp; Pagination</p>
        </div>
        {user && (
          <div className="user-controls">
            <span>{user.email}</span>
            <span className={`role-badge ${isAdmin ? "admin" : ""}`}>{user.role}</span>
            <button type="button" className="btn-secondary" onClick={logout}>
              Sign Out
            </button>
          </div>
        )}
      </header>

      {bannerError && (
        <div className="alert error" role="alert">
          <span>{bannerError}</span>
          <button type="button" className="btn-link" onClick={() => setBannerError(null)}>
            Dismiss
          </button>
        </div>
      )}

      <main className="app-main">
        <StatsPanel stats={stats} />
        <BookForm
          authors={authors}
          editingBook={editingBook}
          onSaveBook={handleSaveBook}
          onCancelEdit={() => setEditingBook(null)}
          onCreateAuthor={handleCreateAuthor}
          isAdmin={isAdmin}
        />
        <FilterBar
          authors={authors}
          filters={filters}
          onChangeFilter={handleChangeFilter}
          onResetFilters={handleResetFilters}
          onDeleteAuthor={handleDeleteAuthor}
          isAdmin={isAdmin}
        />

        <div className="pagination-bar card">
          <span className="muted">
            Showing <strong>{startIdx}</strong>&ndash;<strong>{endIdx}</strong> of{" "}
            <strong>{totalCount}</strong> books
          </span>
          <div className="pagination-controls">
            <button
              type="button"
              className="btn-secondary"
              disabled={filters.page <= 1}
              onClick={() => handleChangeFilter("page", filters.page - 1)}
            >
              Previous
            </button>
            <span>
              Page <strong>{filters.page}</strong> of <strong>{totalPages}</strong>
            </span>
            <button
              type="button"
              className="btn-secondary"
              disabled={filters.page >= totalPages}
              onClick={() => handleChangeFilter("page", filters.page + 1)}
            >
              Next
            </button>
          </div>
        </div>

        <BookList
          books={books}
          loading={loading}
          onToggleRead={handleToggleRead}
          onEdit={(book) => {
            setEditingBook(book);
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          onDelete={handleDeleteBook}
          onTagClick={(tag) => handleChangeFilter("tag", tag)}
        />
      </main>
    </div>
  );
}


export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
