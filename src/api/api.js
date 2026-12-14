const BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:3001"
).replace(/\/$/, "");

async function request(path, options = {}) {
  let res;

  try {
    res = await fetch(BASE + path, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
  } catch {
    const err = new Error(`cannot reach ${BASE}`);
    err.status = 0;
    throw err;
  }

  if (!res.ok) {
    const err = new Error(`server replied ${res.status} for ${path}`);
    err.status = res.status;
    throw err;
  }

  return res.json();
}

export const api = {
  get: (p) => request(p),
  post: (p, body) =>
    request(p, { method: "POST", body: JSON.stringify(body) }),
  put: (p, body) =>
    request(p, { method: "PUT", body: JSON.stringify(body) }),
};