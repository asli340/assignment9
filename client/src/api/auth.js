import { request } from "./request.js";

export async function registerUser({ email, password }) {
  const { data } = await request("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password }),
    skipAuthRedirect: true,
  });
  return data;
}

export async function loginUser({ email, password }) {
  const { data } = await request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
    skipAuthRedirect: true,
  });
  return data;
}

export async function fetchCurrentUser() {
  const { data } = await request("/api/auth/me");
  return data;
}

export async function logoutUser() {
  try {
    await request("/api/auth/logout", {
      method: "POST",
      skipAuthRedirect: true,
    });
  } catch {
    // client-side token removal still completes logout
  }
}
