import { request } from "./request.js";

export async function fetchAuthors() {
  const { data } = await request("/api/authors");
  return data;
}

export async function createAuthor(payload) {
  const { data } = await request("/api/authors", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data;
}

export async function updateAuthor(id, payload) {
  const { data } = await request(`/api/authors/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
  return data;
}

export async function deleteAuthor(id) {
  await request(`/api/authors/${id}`, {
    method: "DELETE",
  });
}
