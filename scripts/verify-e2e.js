import assert from "node:assert/strict";
import { spawn } from "node:child_process";

const TEST_PORT = 3099;
const BASE_URL = `http://localhost:${TEST_PORT}`;
const VALID_SECRET = "0123456789abcdef0123456789abcdef";

function startServer(envOverrides = {}) {
  return spawn("node", ["server/server.js"], {
    env: {
      ...process.env,
      PORT: String(TEST_PORT),
      JWT_SECRET: VALID_SECRET,
      JWT_EXPIRES_IN: "1h",
      ...envOverrides,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
}

async function waitForHealth(timeoutMs = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${BASE_URL}/api/health`);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error("Server did not become healthy in time");
}

async function api(path, { method = "GET", token, body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, headers: res.headers, data };
}

async function run() {
  const shortProc = startServer({ JWT_SECRET: "too-short" });
  const exitCode = await new Promise((resolve) => shortProc.on("exit", resolve));
  assert.notEqual(exitCode, 0, "Server must fail when JWT_SECRET < 32 chars");
  console.log("PASS: Short JWT_SECRET rejected at startup");

  const server = startServer();
  try {
    await waitForHealth();

    const unauth = await api("/api/books");
    assert.equal(unauth.status, 401);
    assert.ok(unauth.headers.get("www-authenticate")?.includes("Bearer"));
    console.log("PASS: Unauthenticated /api/books returns 401 with WWW-Authenticate");

    const suffix = Date.now();
    const emailA = `usera_${suffix}@example.com`;
    const emailB = `userb_${suffix}@example.com`;

    const regA = await api("/api/auth/register", {
      method: "POST",
      body: { email: emailA, password: "Password123!" },
    });
    assert.equal(regA.status, 201);
    assert.equal(regA.data.user.role, "user");
    assert.equal(regA.data.user.passwordHash, undefined);
    const tokenA = regA.data.token;

    const regB = await api("/api/auth/register", {
      method: "POST",
      body: { email: emailB, password: "Password123!" },
    });
    assert.equal(regB.status, 201);
    const tokenB = regB.data.token;
    console.log("PASS: User registration, role default, and passwordHash omission");

    const longPwd = await api("/api/auth/register", {
      method: "POST",
      body: { email: `long_${suffix}@example.com`, password: "a".repeat(73) },
    });
    assert.equal(longPwd.status, 400);
    console.log("PASS: >72-byte password rejected");

    const badLogin = await api("/api/auth/login", {
      method: "POST",
      body: { email: emailA, password: "WrongPassword!" },
    });
    assert.equal(badLogin.status, 401);
    assert.ok(badLogin.headers.get("www-authenticate")?.includes("Bearer"));
    console.log("PASS: Invalid credentials return 401");

    const forbidAuthor = await api("/api/authors", {
      method: "POST",
      token: tokenA,
      body: { name: `Forbidden Author ${suffix}`, country: "TR" },
    });
    assert.equal(forbidAuthor.status, 403);
    console.log("PASS: Regular user blocked from POST /api/authors (403)");

    const adminLogin = await api("/api/auth/login", {
      method: "POST",
      body: {
        email: process.env.ADMIN_EMAIL || "admin@readinglist.local",
        password: process.env.ADMIN_PASSWORD || "AdminPass123!",
      },
    });
    assert.equal(adminLogin.status, 200);
    const adminToken = adminLogin.data.token;

    const createdAuthor = await api("/api/authors", {
      method: "POST",
      token: adminToken,
      body: { name: `Verified Author ${suffix}`, country: "TR" },
    });
    assert.equal(createdAuthor.status, 201);
    const authorId = createdAuthor.data.id;
    console.log("PASS: Admin created author");

    const createdBook = await api("/api/books", {
      method: "POST",
      token: tokenA,
      body: {
        title: `Private Book ${suffix}`,
        author: authorId,
        year: 2024,
        genre: "fiction",
      },
    });
    assert.equal(createdBook.status, 201);
    const bookId = createdBook.data.id;

    const listB = await api("/api/books", { token: tokenB });
    assert.equal(listB.status, 200);
    assert.equal((listB.data.items || listB.data.books || listB.data).some((b) => b.id === bookId), false);

    const getB = await api(`/api/books/${bookId}`, { token: tokenB });
    assert.equal(getB.status, 404);

    const patchB = await api(`/api/books/${bookId}`, {
      method: "PATCH",
      token: tokenB,
      body: { read: true },
    });
    assert.equal(patchB.status, 404);

    const delB = await api(`/api/books/${bookId}`, {
      method: "DELETE",
      token: tokenB,
    });
    assert.equal(delB.status, 404);
    console.log("PASS: Cross-user ownership isolation returns 404");

    const getAdmin = await api(`/api/books/${bookId}`, { token: adminToken });
    assert.equal(getAdmin.status, 200);

    const delAdmin = await api(`/api/books/${bookId}`, {
      method: "DELETE",
      token: adminToken,
    });
    assert.equal(delAdmin.status, 204);

    const delAuthorAdmin = await api(`/api/authors/${authorId}`, {
      method: "DELETE",
      token: adminToken,
    });
    assert.equal(delAuthorAdmin.status, 204);
    console.log("PASS: Admin cross-user access & cleanup succeeded");
  } finally {
    server.kill("SIGTERM");
  }
}

run().catch((err) => {
  console.error("E2E FAILED:", err);
  process.exit(1);
});
