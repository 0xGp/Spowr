import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { api, formatPayDate, formatTusd8, shortAddr } from "./api";
import LandingPage from "./LandingPage";

const ROLE_KEY = "spowr_role";

function statusOf(person) {
  if (!person) return { cls: "idle", text: "—" };
  if (person.cancelled) return { cls: "bad", text: "Stopped" };
  if (Number(person.withdrawable || 0) > 0) return { cls: "ok", text: "Ready to cash" };
  return { cls: "idle", text: "Earning" };
}

function dateToUnix(dateStr, endOfDay = false) {
  if (!dateStr) return Math.floor(Date.now() / 1000);
  const d = new Date(`${dateStr}T${endOfDay ? "23:59:59" : "00:00:00"}`);
  return Math.floor(d.getTime() / 1000);
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function plusDaysISO(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export default function App() {
  const [role, setRole] = useState(() => localStorage.getItem(ROLE_KEY) || "");
  const [health, setHealth] = useState(null);
  const [people, setPeople] = useState([]);
  const [streamId, setStreamId] = useState(null);
  const [stream, setStream] = useState(null);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState(null);
  const [addOpen, setAddOpen] = useState(false);
  const [loanOpen, setLoanOpen] = useState(false);
  const [loanPrice, setLoanPrice] = useState("0.1");
  const streamRequestIdRef = useRef(0);
  const [form, setForm] = useState({
    name: "",
    worker: "",
    amount: "0.2",
    startDate: todayISO(),
    endDate: plusDaysISO(14),
  });

  const showToast = (msg, error = false) => setToast({ msg, error });

  const pickRole = (r) => {
    localStorage.setItem(ROLE_KEY, r);
    setRole(r);
    setStreamId(null);
    setStream(null);
  };

  const leaveDesk = () => {
    localStorage.removeItem(ROLE_KEY);
    setRole("");
    setStreamId(null);
    setStream(null);
  };

  const refresh = useCallback(async () => {
    try {
      const [h, list] = await Promise.all([api.health(), api.payroll()]);
      setHealth(h);
      const nextPeople = list.people || [];
      setPeople(nextPeople);
      if (!form.worker && h.account) {
        setForm((f) => ({ ...f, worker: h.account }));
      }
      const ids = nextPeople.map((p) => p.streamId);
      if (streamId && !ids.includes(streamId)) {
        setStream(null);
        if (role === "employer" && ids.length) {
          setStreamId(ids[0]);
        } else {
          setStreamId(null);
        }
      } else if (!streamId && ids.length) {
        // employer defaults to first; employee waits for checkboard pick
        if (role === "employer") {
          setStreamId(ids[0]);
        }
      }
    } catch (e) {
      showToast(e.message, true);
    }
  }, [streamId, form.worker, role]);

  useEffect(() => {
    if (!role) return undefined;
    refresh();
    const t = setInterval(refresh, 10000);
    return () => clearInterval(t);
  }, [role, refresh]);

  useEffect(() => {
    if (!streamId || !role) return undefined;
    const reqId = ++streamRequestIdRef.current;
    let cancelled = false;
    (async () => {
      try {
        const s = await api.stream(streamId);
        if (!cancelled && reqId === streamRequestIdRef.current && String(s.streamId) === String(streamId)) {
          setStream(s);
        }
      } catch (e) {
        if (!cancelled && reqId === streamRequestIdRef.current) {
          setStream(null);
          showToast(e.message, true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [streamId, role]);

  useEffect(() => {
    if (!addOpen && !loanOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setAddOpen(false);
        setLoanOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [addOpen, loanOpen]);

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
      { name: "Earned", value: accrued },
      { name: "Paid out", value: withdrawn },
      { name: "Still locked", value: unvested },
    ];
  }, [stream]);

  const pieData = useMemo(() => {
    if (!stream) return [];
    const deposit = Number(stream.deposit) || 1;
    const accrued = Number(stream.accrued) || 0;
    const unvested = Math.max(0, deposit - accrued);
    return [
      { name: "Earned", value: accrued, color: "#16a34a" },
      { name: "Still locked", value: unvested || 1, color: "#1a2332" },
    ];
  }, [stream]);

  async function run(fn, okMsg) {
    setBusy(true);
    setToast(null);
    try {
      const result = await fn();
      showToast(okMsg || result?.explorer || result?.hash || "Done");
      await refresh();
      if (streamId) {
        const s = await api.stream(streamId);
        setStream(s);
      }
      return true;
    } catch (e) {
      showToast(e.message, true);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function onCreate() {
    if (!form.name.trim()) {
      showToast("Add the employee’s name", true);
      return;
    }
    if (!form.worker.trim()) {
      showToast("Add their payment address", true);
      return;
    }
    const start = dateToUnix(form.startDate, false);
    const end = dateToUnix(form.endDate, true);
    if (end <= start) {
      showToast("Pay end date must be after start date", true);
      return;
    }
    const amount = Math.round(Number(form.amount) * 1e6);
    setBusy(true);
    setToast(null);
    try {
      const result = await api.createStream({
        name: form.name.trim(),
        worker: form.worker.trim(),
        amount: String(amount),
        start,
        end,
      });
      showToast(`Paycheck started for ${form.name.trim()}`);
      setAddOpen(false);
      setStreamId(result.streamId);
      setForm((f) => ({
        ...f,
        name: "",
        amount: "0.2",
        startDate: todayISO(),
        endDate: plusDaysISO(14),
      }));
      await refresh();
    } catch (e) {
      showToast(e.message, true);
    } finally {
      setBusy(false);
    }
  }

  async function onAskLoan() {
    if (!streamId) {
      showToast("Open a paycheck first", true);
      return;
    }
    const price = Math.round(Number(loanPrice) * 1e6);
    if (Number.isNaN(price) || price <= 0) {
      showToast("Enter a valid loan price", true);
      return;
    }
    const ok = await run(
      () => api.askLoan({ streamId, price: String(price) }),
      "Loan request sent (pay certificate)",
    );
    if (ok) setLoanOpen(false);
  }

  const badge = statusOf(stream || people.find((p) => p.streamId === streamId));

  if (!role) {
    return <LandingPage onPickRole={pickRole} />;
  }

  const isEmployer = role === "employer";

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden />
          <span className="brand-name">Spowr</span>
        </div>
        <nav className="nav-pills" aria-label="Primary">
          <button className="nav-pill active" type="button">
            {isEmployer ? "Employer desk" : "Employee desk"}
          </button>
        </nav>
        <div className="utils">
          <span className="chip muted">Aevum · 44005</span>
          <button className="btn" type="button" onClick={leaveDesk}>
            Switch role
          </button>
          <div className="avatar" title={health?.account || ""}>
            {isEmployer ? "ER" : "EE"}
          </div>
        </div>
      </header>

      <div className="page-head">
        <div>
          <h1>{isEmployer ? "Payroll" : "Checkboard"}</h1>
          <p>
            {isEmployer
              ? "Add employees, lock their salary, and track each paycheck."
              : "Find your name, open your receipt, cash your pay, or ask for a loan."}
          </p>
        </div>
        <div className="head-actions">
          <button className="btn" type="button" onClick={refresh} disabled={busy}>
            Refresh
          </button>
          {isEmployer && (
            <button
              className="btn btn-primary"
              type="button"
              onClick={() => setAddOpen(true)}
              disabled={busy}
            >
              Add employee
            </button>
          )}
        </div>
      </div>

      {isEmployer ? (
        <>
          <section className="kpi-grid">
            <article className="card kpi">
              <div className="label">People on payroll</div>
              <div className="row">
                <div>
                  <div className="value">{people.length}</div>
                  <div className="delta">Employees with locked pay</div>
                </div>
                <div className="orb">↑</div>
              </div>
            </article>
            <article className="card kpi">
              <div className="label">Salary set aside</div>
              <div className="row">
                <div>
                  <div className="value">{formatTusd8(stream?.deposit)} tUSD8</div>
                  <div className="delta">{stream?.name || "Pick a person"}</div>
                </div>
                <div className="orb">↑</div>
              </div>
            </article>
            <article className="card kpi">
              <div className="label">Earned so far</div>
              <div className="row">
                <div>
                  <div className="value">{formatTusd8(stream?.accrued)}</div>
                  <div className="delta">{accruedPct.toFixed(1)}% of salary</div>
                </div>
                <div className="orb">↑</div>
              </div>
            </article>
            <article className="card kpi">
              <div className="label">Paycheck status</div>
              <div className="row">
                <div>
                  <div className="value">#{streamId || "—"}</div>
                  <div className="delta">
                    <span className={`badge ${badge.cls}`}>{badge.text}</span>
                  </div>
                </div>
                <div className="orb">↗</div>
              </div>
            </article>
          </section>

          <section className="main-grid">
            <article className="card">
              <div className="card-head">
                <h2>Your employees</h2>
              </div>
              {people.length === 0 ? (
                <p className="muted">No one on payroll yet. Add an employee to lock their salary.</p>
              ) : (
                <ul className="checkboard">
                  {people.map((p) => {
                    const st = statusOf(p);
                    return (
                      <li key={p.streamId}>
                        <button
                          type="button"
                          className={`check-row ${streamId === p.streamId ? "active" : ""}`}
                          onClick={() => setStreamId(p.streamId)}
                        >
                          <div>
                            <strong>{p.name}</strong>
                            <span className="muted">{shortAddr(p.worker)}</span>
                          </div>
                          <span className={`badge ${st.cls}`}>{st.text}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </article>

            <article className="card">
              <div className="card-head">
                <h2>{stream?.name || "Paycheck detail"}</h2>
                {stream && <span className="select">#{stream.streamId}</span>}
              </div>
              {!stream ? (
                <p className="muted">Select a person to see their paycheck.</p>
              ) : (
                <>
                  <div className="stream-meta">
                    <div>
                      Pay starts <strong>{formatPayDate(stream.start)}</strong>
                    </div>
                    <div>
                      Pay ends <strong>{formatPayDate(stream.end)}</strong>
                    </div>
                    <div>
                      Address <strong>{shortAddr(stream.worker)}</strong>
                    </div>
                  </div>
                  <div className="progress" aria-hidden>
                    <span style={{ width: `${accruedPct}%` }} />
                  </div>
                  <ResponsiveContainer width="100%" height={160}>
                    <BarChart data={barData}>
                      <XAxis dataKey="name" tick={{ fill: "#6b7280", fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis hide />
                      <Tooltip />
                      <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                        {barData.map((entry) => (
                          <Cell
                            key={entry.name}
                            fill={
                              entry.name === "Earned"
                                ? "#16a34a"
                                : entry.name === "Paid out"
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
                      className="btn"
                      type="button"
                      disabled={busy || stream.cancelled}
                      onClick={() => run(() => api.cancel(stream.streamId), "Pay stopped; unused returned")}
                    >
                      Stop pay & return unused
                    </button>
                    {stream.explorer && (
                      <a className="btn" href={stream.explorer} target="_blank" rel="noreferrer">
                        View proof
                      </a>
                    )}
                  </div>
                </>
              )}
            </article>
          </section>
        </>
      ) : (
        <>
          <section className="main-grid employee-grid">
            <article className="card">
              <div className="card-head">
                <h2>Find your name</h2>
              </div>
              {people.length === 0 ? (
                <p className="muted">No paychecks yet. Ask your employer to add you.</p>
              ) : (
                <ul className="checkboard">
                  {people.map((p) => {
                    const st = statusOf(p);
                    return (
                      <li key={p.streamId}>
                        <button
                          type="button"
                          className={`check-row ${streamId === p.streamId ? "active" : ""}`}
                          onClick={() => setStreamId(p.streamId)}
                        >
                          <div>
                            <strong>{p.name}</strong>
                            <span className="muted">
                              {formatPayDate(p.start)} → {formatPayDate(p.end)}
                            </span>
                          </div>
                          <span className={`badge ${st.cls}`}>{st.text}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </article>

            <article className="card">
              <div className="card-head">
                <h2>Your receipt</h2>
                {stream && <span className={`badge ${badge.cls}`}>{badge.text}</span>}
              </div>
              {!stream ? (
                <p className="muted">Tap your name on the checkboard to open your receipt.</p>
              ) : (
                <>
                  <div className="receipt">
                    <div className="receipt-name">{stream.name}</div>
                    <div className="receipt-row">
                      <span>Salary set aside</span>
                      <strong>{formatTusd8(stream.deposit)} tUSD8</strong>
                    </div>
                    <div className="receipt-row">
                      <span>Earned so far</span>
                      <strong>{formatTusd8(stream.accrued)} tUSD8</strong>
                    </div>
                    <div className="receipt-row">
                      <span>Ready to cash</span>
                      <strong>{formatTusd8(stream.withdrawable)} tUSD8</strong>
                    </div>
                    <div className="receipt-row">
                      <span>Pay dates</span>
                      <strong>
                        {formatPayDate(stream.start)} → {formatPayDate(stream.end)}
                      </strong>
                    </div>
                  </div>
                  <div className="donut-wrap compact">
                    <ResponsiveContainer width="100%" height={160}>
                      <PieChart>
                        <Pie data={pieData} dataKey="value" innerRadius={48} outerRadius={70} paddingAngle={3}>
                          {pieData.map((d) => (
                            <Cell key={d.name} fill={d.color} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="donut-center">
                      <strong>{accruedPct.toFixed(0)}%</strong>
                      <span>Earned</span>
                    </div>
                  </div>
                  <div className="actions">
                    <button
                      className="btn btn-primary"
                      type="button"
                      disabled={busy || stream.cancelled || Number(stream.withdrawable) === 0}
                      onClick={() => run(() => api.withdraw(stream.streamId), "Paycheck cashed")}
                    >
                      Cash paycheck
                    </button>
                    <button
                      className="btn"
                      type="button"
                      disabled={busy || stream.cancelled}
                      onClick={() => setLoanOpen(true)}
                    >
                      Ask for a loan
                    </button>
                  </div>
                </>
              )}
            </article>
          </section>
        </>
      )}

      {addOpen && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAddOpen(false);
          }}
        >
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="add-title">
            <div className="modal-head">
              <h2 id="add-title">Add employee</h2>
              <button className="icon-btn" type="button" aria-label="Close" onClick={() => setAddOpen(false)}>
                ×
              </button>
            </div>
            <p className="muted">
              Lock their full salary up front. They earn it between the pay dates you set.
            </p>
            <div className="form-grid modal-form">
              <div className="field">
                <label htmlFor="name">Employee name</label>
                <input
                  id="name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Ada Okoro"
                  autoFocus
                />
              </div>
              <div className="field">
                <label htmlFor="worker">Payment address</label>
                <input
                  id="worker"
                  value={form.worker}
                  onChange={(e) => setForm({ ...form, worker: e.target.value })}
                  placeholder="Their wallet address"
                />
              </div>
              <div className="field">
                <label htmlFor="amount">Salary (tUSD8)</label>
                <input
                  id="amount"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="start">Pay start date</label>
                <input
                  id="start"
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                />
              </div>
              <div className="field">
                <label htmlFor="end">Pay end date</label>
                <input
                  id="end"
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                />
              </div>
            </div>
            <div className="modal-actions">
              <button className="btn" type="button" onClick={() => setAddOpen(false)} disabled={busy}>
                Cancel
              </button>
              <button className="btn btn-primary" type="button" disabled={busy} onClick={onCreate}>
                Lock salary & start paycheck
              </button>
            </div>
          </div>
        </div>
      )}

      {loanOpen && stream && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLoanOpen(false);
          }}
        >
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="loan-title">
            <div className="modal-head">
              <h2 id="loan-title">Ask for a loan</h2>
              <button className="icon-btn" type="button" aria-label="Close" onClick={() => setLoanOpen(false)}>
                ×
              </button>
            </div>
            <p className="muted">
              Early cash against your locked paycheck (pay certificate prototype). You set a price
              for the offer.
            </p>
            <div className="form-grid modal-form">
              <div className="field">
                <label>Your paycheck</label>
                <input value={`${stream.name} (#${stream.streamId})`} readOnly />
              </div>
              <div className="field">
                <label htmlFor="price">Offer price (tUSD8)</label>
                <input
                  id="price"
                  value={loanPrice}
                  onChange={(e) => setLoanPrice(e.target.value)}
                />
              </div>
            </div>
            <div className="modal-actions">
              <button className="btn" type="button" onClick={() => setLoanOpen(false)} disabled={busy}>
                Cancel
              </button>
              <button className="btn btn-primary" type="button" disabled={busy} onClick={onAskLoan}>
                Send loan request
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className={`toast ${toast.error ? "error" : ""}`}>{toast.msg}</div>}
    </div>
  );
}
