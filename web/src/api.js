const API_BASE =
  import.meta.env.VITE_API_URL ??
  (import.meta.env.PROD ? "" : "http://127.0.0.1:8787");

async function req(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || res.statusText);
  return data;
}

export const api = {
  base: API_BASE,
  health: () => req("/health"),
  payroll: () => req("/payroll"),
  stream: (id) => req(`/stream/${id}`),
  createStream: (body) =>
    req("/stream", { method: "POST", body: JSON.stringify(body) }),
  withdraw: (id) => req(`/stream/${id}/withdraw`, { method: "POST", body: "{}" }),
  cancel: (id) => req(`/stream/${id}/cancel`, { method: "POST", body: "{}" }),
  savePerson: (id, body) =>
    req(`/people/${id}`, { method: "POST", body: JSON.stringify(body) }),
  askLoan: (body) =>
    req("/claim/offer", { method: "POST", body: JSON.stringify(body) }),
};

export function formatTusd8(raw) {
  const n = Number(raw || 0);
  return (n / 1e6).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
  });
}

export function shortAddr(a) {
  if (!a) return "—";
  return `${a.slice(0, 6)}…${a.slice(-4)}`;
}

export function formatPayDate(unix) {
  if (!unix) return "—";
  return new Date(Number(unix) * 1000).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
