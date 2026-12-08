import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api, formatTusd8, shortAddr } from "./api";

const TABS = ["Dashboard", "Streams", "Claims", "Manager"];

function IconSearch() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );
}

function IconBell() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 7 3 9H3c0-2 3-2 3-9" />
      <path d="M10 21a2 2 0 0 0 4 0" />
    </svg>
  );
}

function IconGear() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9c.3.6.9 1 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </svg>
  );
}

export default function App() {
  const [tab, setTab] = useState("Dashboard");
  const [health, setHealth] = useState(null);
  const [streamId, setStreamId] = useState("1");
  const [stream, setStream] = useState(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const [form, setForm] = useState({
    worker: "",
    amount: "0.2",
    durationSec: "180",
  });
  const [managerForm, setManagerForm] = useState({
    manager: "",
    maxPerStream: "0.5",
  });

  const showToast = (msg, error = false) => setToast({ msg, error });

  const refresh = useCallback(async () => {
    try {
      const h = await api.health();
      setHealth(h);
      if (!form.worker && h.account) {
        setForm((f) => ({ ...f, worker: h.account }));
        setManagerForm((m) => ({ ...m, manager: h.account }));
      }
      const s = await api.stream(streamId);
      setStream(s);
    } catch (e) {
      showToast(e.message, true);
    }
  }, [streamId, form.worker]);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 8000);
    return () => clearInterval(t);
  }, [refresh]);

  const accruedPct = useMemo(() => {
    if (!stream || !Number(stream.deposit)) return 0;
    return Math.min(100, (Number(stream.accrued) / Number(stream.deposit)) * 100);
  }, [stream]);

  const barData = useMemo(() => {
    if (!stream) return [];
    const deposit = Number(stream.deposit) / 1e6;
    const accrued = Number(stream.accrued) / 1e6;
    const withdrawn = Number(stream.withdrawn) / 1e6;
    const unvested = Math.max(0, deposit - accrued);
    return [
      { name: "Accrued", value: accrued },
      { name: "Withdrawn", value: withdrawn },
      { name: "Unvested", value: unvested },
    ];
  }, [stream]);

  const pieData = useMemo(() => {
    if (!stream) return [];
    const deposit = Number(stream.deposit) || 1;
    const accrued = Number(stream.accrued) || 0;
    const unvested = Math.max(0, deposit - accrued);
    return [
      { name: "Accrued", value: accrued, color: "#16a34a" },
      { name: "Unvested", value: unvested || 1, color: "#1a2332" },
    ];
  }, [stream]);

  async function run(fn) {
    setBusy(true);
    setToast(null);
    try {
      const result = await fn();
      showToast(result?.explorer || result?.hash || "Done");
      await refresh();
    } catch (e) {
      showToast(e.message, true);
    } finally {
      setBusy(false);
    }
  }

  async function onCreate() {
    const now = Math.floor(Date.now() / 1000);
    const amount = Math.round(Number(form.amount) * 1e6);
    await run(() =>
      api.createStream({
        worker: form.worker,
        amount: String(amount),
        start: now,
        end: now + Number(form.durationSec),
      })
    );
  }

  const statusBadge = stream?.cancelled
    ? { cls: "bad", text: "Cancelled" }
    : Number(stream?.withdrawable || 0) > 0
      ? { cls: "ok", text: "Withdrawable" }
      : { cls: "idle", text: "Accruing" };

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden />
          <span className="brand-name">Spowr</span>
        </div>
        <nav className="nav-pills" aria-label="Primary">
          {TABS.map((t) => (
            <button
              key={t}
              className={`nav-pill ${tab === t ? "active" : ""}`}
              onClick={() => setTab(t)}
              type="button"
            >
              {t}
            </button>
          ))}
        </nav>
        <div className="utils">
          <button className="icon-btn" type="button" aria-label="Search">
            <IconSearch />
          </button>
          <button className="icon-btn" type="button" aria-label="Notifications">
            <IconBell />
          </button>
          <button className="icon-btn" type="button" aria-label="Settings">
            <IconGear />
          </button>
          <div className="avatar" title={health?.account || "API"}>
            {(health?.account || "SP").slice(2, 4).toUpperCase()}
          </div>
        </div>
      </header>

      <div className="page-head">
        <div>
          <h1>{tab}</h1>
          <p>Funded salary streams on QDay Aevum — lock pay, prove it, unlock on schedule.</p>
        </div>
        <div className="head-actions">
          <span className="chip muted">Aevum · chain 44005</span>
          <button className="btn" type="button" onClick={refresh} disabled={busy}>
            Refresh
          </button>
          <button className="btn btn-primary" type="button" onClick={onCreate} disabled={busy}>
            New stream
          </button>
        </div>
      </div>

      <section className="kpi-grid">
        <article className="card kpi">
          <div className="label">Deposit locked</div>
          <div className="row">
            <div>
              <div className="value">{formatTusd8(stream?.deposit)} tUSD8</div>
              <div className="delta">Prefunded commitment</div>
            </div>
            <div className="orb">↑</div>
          </div>
        </article>
        <article className="card kpi">
          <div className="label">Accrued</div>
          <div className="row">
            <div>
              <div className="value">{formatTusd8(stream?.accrued)}</div>
              <div className="delta">{accruedPct.toFixed(1)}% of deposit</div>
            </div>
            <div className="orb">↑</div>
          </div>
        </article>
        <article className="card kpi">
          <div className="label">Withdrawable</div>
          <div className="row">
            <div>
              <div className="value">{formatTusd8(stream?.withdrawable)}</div>
              <div className="delta">Worker can pull now</div>
            </div>
            <div className="orb">↑</div>
          </div>
        </article>
        <article className="card kpi">
          <div className="label">Stream status</div>
          <div className="row">
            <div>
              <div className="value">#{streamId}</div>
              <div className="delta">
                <span className={`badge ${statusBadge.cls}`}>{statusBadge.text}</span>
              </div>
            </div>
            <div className="orb">↗</div>
          </div>
        </article>
      </section>

      {(tab === "Dashboard" || tab === "Streams") && (
        <section className="main-grid">
          <article className="card">
            <div className="card-head">
              <h2>Stream activity</h2>
              <select
                className="select"
                value={streamId}
                onChange={(e) => setStreamId(e.target.value)}
              >
                {[1, 2, 3, 4, 5].map((id) => (
                  <option key={id} value={String(id)}>
                    Stream {id}
                  </option>
                ))}
              </select>
            </div>
            <div className="stream-meta">
              <div>
                Employer <strong>{shortAddr(stream?.employer)}</strong>
              </div>
              <div>
                Worker <strong>{shortAddr(stream?.worker)}</strong>
              </div>
              <div>
                Contract <strong>{shortAddr(health?.streams)}</strong>
              </div>
            </div>
            <div className="progress" aria-hidden>
              <span style={{ width: `${accruedPct}%` }} />
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={barData}>
                <XAxis dataKey="name" tick={{ fill: "#6b7280", fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis hide />
                <Tooltip />
                <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                  {barData.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={
                        entry.name === "Accrued"
                          ? "#16a34a"
                          : entry.name === "Withdrawn"
                            ? "#94a3b8"
                            : "#1a2332"
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <div className="actions">
              <button
                className="btn btn-primary"
                type="button"
                disabled={busy || stream?.cancelled}
                onClick={() => run(() => api.withdraw(streamId))}
              >
                Withdraw accrued
              </button>
              <button
                className="btn"
                type="button"
                disabled={busy || stream?.cancelled}
                onClick={() => run(() => api.cancel(streamId))}
              >
                Cancel (clawback unvested)
              </button>
            </div>
          </article>

          <article className="card">
            <div className="card-head">
              <h2>Vesting split</h2>
              <span className="select">Live</span>
            </div>
            <div className="donut-wrap">
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    innerRadius={62}
                    outerRadius={88}
                    paddingAngle={3}
                  >
                    {pieData.map((d) => (
                      <Cell key={d.name} fill={d.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="donut-center">
                <strong>{accruedPct.toFixed(0)}%</strong>
                <span>Accrued</span>
              </div>
            </div>
            <div className="legend">
              <span>
                <i className="dot" style={{ background: "#16a34a" }} /> Accrued
              </span>
              <span>
                <i className="dot" style={{ background: "#1a2332" }} /> Unvested
              </span>
            </div>
          </article>
        </section>
      )}

      {tab === "Streams" && (
        <section className="card" style={{ marginBottom: 16 }}>
          <div className="card-head">
            <h2>Create funded stream</h2>
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="worker">Worker address</label>
              <input
                id="worker"
                value={form.worker}
                onChange={(e) => setForm({ ...form, worker: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="amount">Deposit (tUSD8)</label>
              <input
                id="amount"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="dur">Duration (seconds)</label>
              <input
                id="dur"
                value={form.durationSec}
                onChange={(e) => setForm({ ...form, durationSec: e.target.value })}
              />
            </div>
            <button className="btn btn-primary" type="button" disabled={busy} onClick={onCreate}>
              Lock deposit & create
            </button>
          </div>
        </section>
      )}

      {tab === "Manager" && (
        <section className="card" style={{ marginBottom: 16 }}>
          <div className="card-head">
            <h2>Spend caps</h2>
          </div>
          <p className="muted" style={{ marginTop: 0 }}>
            Set a manager and max per stream so staff cannot drain the vault.
          </p>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="mgr">Manager</label>
              <input
                id="mgr"
                value={managerForm.manager}
                onChange={(e) => setManagerForm({ ...managerForm, manager: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="cap">Max per stream (tUSD8)</label>
              <input
                id="cap"
                value={managerForm.maxPerStream}
                onChange={(e) =>
                  setManagerForm({ ...managerForm, maxPerStream: e.target.value })
                }
              />
            </div>
            <button
              className="btn btn-primary"
              type="button"
              disabled={busy}
              onClick={() =>
                run(() =>
                  api.setManager({
                    manager: managerForm.manager,
                    maxPerStream: String(Math.round(Number(managerForm.maxPerStream) * 1e6)),
                  })
                )
              }
            >
              Save manager rules
            </button>
          </div>
        </section>
      )}

      {tab === "Claims" && (
        <section className="card" style={{ marginBottom: 16 }}>
          <div className="card-head">
            <h2>Stream claim prototype</h2>
          </div>
          <p className="muted">
            Liquidity proof: assign claimant to StreamClaim, open an offer, buyer pays a discount
            and collects Accrued. Use API routes <code>/claim/*</code> or cast for the full flow —
            UI lists live stream financeability status here.
          </p>
          <div className="stream-meta">
            <div>
              Claimant <strong>{shortAddr(stream?.claimant)}</strong>
            </div>
            <div>
              Claims contract <strong>{shortAddr(health?.claims)}</strong>
            </div>
          </div>
        </section>
      )}

      <section className="card table-card">
        <div className="card-head">
          <h2>Recent activity</h2>
          <span className="select">Aevum live</span>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Action</th>
                <th>Stream</th>
                <th>Amount</th>
                <th>Party</th>
                <th>Network</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Deposit locked</td>
                <td>#{streamId}</td>
                <td>{formatTusd8(stream?.deposit)} tUSD8</td>
                <td>{shortAddr(stream?.employer)}</td>
                <td>Aevum</td>
                <td>
                  <span className="badge ok">Completed</span>
                </td>
              </tr>
              <tr>
                <td>Accrual tick</td>
                <td>#{streamId}</td>
                <td>{formatTusd8(stream?.accrued)} tUSD8</td>
                <td>{shortAddr(stream?.worker)}</td>
                <td>Aevum</td>
                <td>
                  <span className={`badge ${stream?.cancelled ? "bad" : "warn"}`}>
                    {stream?.cancelled ? "Stopped" : "Updated"}
                  </span>
                </td>
              </tr>
              <tr>
                <td>Withdrawable</td>
                <td>#{streamId}</td>
                <td>{formatTusd8(stream?.withdrawable)} tUSD8</td>
                <td>{shortAddr(stream?.worker)}</td>
                <td>Aevum</td>
                <td>
                  <span className="badge idle">Pending</span>
                </td>
              </tr>
              <tr>
                <td>API health</td>
                <td>—</td>
                <td>—</td>
                <td>{shortAddr(health?.account)}</td>
                <td>Local</td>
                <td>
                  <span className={`badge ${health?.ok ? "ok" : "bad"}`}>
                    {health?.ok ? "Completed" : "Down"}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {toast && <div className={`toast ${toast.error ? "error" : ""}`}>{toast.msg}</div>}
    </div>
  );
}
