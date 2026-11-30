import { request } from "./request.js";

export async function fetchBooks(params = {}) {
  const searchParams = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      searchParams.set(key, String(value));
    }
  });

  const query = searchParams.toString();
  const path = query ? `/api/books?${query}` : "/api/books";
  const { data, headers } = await request(path);

  const rawTotal = headers.get("X-Total-Count");
  const totalCount = rawTotal !== null ? Number(rawTotal) : data.length;

  return { items: data, totalCount };
}

export async function fetchStats() {
  const { data } = await request("/api/stats");
  return data;
}

export async function createBook(payload) {
  const { data } = await request("/api/books", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data;
}

export async function updateBook(id, payload) {
  const { data } = await request(`/api/books/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return data;
}

export async function deleteBook(id) {
  await request(`/api/books/${id}`, {
    method: "DELETE",
  });
}
