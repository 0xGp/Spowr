import { useState } from "react";
import heroImg from "./assets/landing-hero.jpg";
import commitmentImg from "./assets/landing-commitment.jpg";
import workerImg from "./assets/landing-worker.jpg";
import "./landing.css";

const EXPLORER = "https://explorer-test.qday.info/address";

const CONTRACTS = [
  {
    label: "Network",
    value: "QDay Aevum Testnet (Chain 44005)",
    href: null,
  },
  {
    label: "Settlement asset",
    value: "tUSD8 · 6 decimals",
    address: "0x456569838f1d43009A91ebA4263147Afd7233483",
    href: `${EXPLORER}/0x456569838f1d43009A91ebA4263147Afd7233483`,
  },
  {
    label: "Payroll contract",
    value: "SalaryStream",
    address: "0x43f95C16352279d8906065332465236b33865057",
    href: `${EXPLORER}/0x43f95C16352279d8906065332465236b33865057`,
  },
  {
    label: "Liquidity prototype",
    value: "StreamClaim",
    address: "0xfC21A343EcfCa5fec45892bF80d0EaD068658D2C",
    href: `${EXPLORER}/0xfC21A343EcfCa5fec45892bF80d0EaD068658D2C`,
  },
];

/**
 * Formats an integer/decimal tUSD8 display value with two decimal places.
 * Inputs: numeric amount `value`. Output: formatted currency string. Errors: none.
 */
function formatUsd(value) {
  return Number(value || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Shortens an EVM address for compact table display.
 * Inputs: hex string `address`. Output: shortened `0x1234…abcd` string. Errors: none.
 */
function shortHex(address) {
  if (!address) return "";
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

/**
 * Minimal arrow glyph used on primary action controls.
 * Inputs: none. Output: inline SVG arrow element. Errors: none.
 */
function ArrowGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M3.5 8H12.5M12.5 8L8.5 4M12.5 8L8.5 12"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Subtle hand-drawn ink underline stroke beneath handwritten concept notes.
 * Inputs: none. Output: decorative inline SVG path. Errors: none.
 */
function HandUnderline() {
  return (
    <svg className="hand-squiggle" viewBox="0 0 120 12" fill="none" aria-hidden="true">
      <path
        d="M2 8.5C28 3.5 72 3.2 118 7.5"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Minimal handwritten portfolio-concept landing page for Spowr / Aesum payroll.
 * Inputs: `{ onPickRole }` callback receiving `"employer"` or `"employee"`.
 * Output: full semantic landing view with interactive stream scrubber and desk entry points.
 * Errors: none.
 */
export default function LandingPage({ onPickRole }) {
  const [elapsedDay, setElapsedDay] = useState(5);
  const deposit = 2400;
  const durationDays = 14;
  const accrued = (deposit * elapsedDay) / durationDays;
  const unvested = deposit - accrued;
  const pct = Math.round((elapsedDay / durationDays) * 100);

  return (
    <div className="landing" id="top">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <header className="landing-nav">
        <div className="landing-wrap landing-nav__inner">
          <a className="landing-brand" href="#top">
            <span className="landing-brand__dot" aria-hidden="true" />
            <span className="landing-brand__word">Spowr</span>
            <span className="landing-brand__note">by Aesum</span>
          </a>

          <nav className="landing-nav__links" aria-label="Landing sections">
            <a className="landing-nav__link" href="#mechanism">
              Mechanism
            </a>
            <a className="landing-nav__link" href="#desks">
              Desks
            </a>
            <a className="landing-nav__link" href="#contracts">
              Contracts
            </a>
          </nav>

          <button
            type="button"
            className="l-btn l-btn--primary l-btn--nav"
            onClick={() => onPickRole("employer")}
          >
            Open employer desk
            <ArrowGlyph />
          </button>
        </div>
      </header>

      <main id="main-content">
        <section className="landing-hero" aria-labelledby="hero-heading">
          <div className="landing-wrap landing-hero__grid">
            <div className="landing-hero__copy">
              <span className="hand-note">locked before day one</span>
              <HandUnderline />

              <h1 className="landing-hero__h1" id="hero-heading">
                Funded salary streams for remote teams
              </h1>

              <p className="landing-hero__lead">
                Employers deposit tUSD8 upfront when a pay run starts. Workers watch earnings
                accrue by the second and withdraw earned pay anytime without waiting for payday.
              </p>

              <p className="landing-hero__fact">
                Settled in 6-decimal tUSD8 on QDay Aevum testnet (chain 44005).
              </p>

              <div className="landing-hero__actions">
                <button
                  type="button"
                  className="l-btn l-btn--primary"
                  onClick={() => onPickRole("employer")}
                >
                  Open employer desk
                  <ArrowGlyph />
                </button>
                <button
                  type="button"
                  className="l-btn"
                  onClick={() => onPickRole("employee")}
                >
                  Open employee desk
                </button>
              </div>
            </div>

            <div className="landing-hero__media">
              <figure className="landing-frame">
                <img
                  src={heroImg}
                  alt="Pale oak work desk with an open cotton-paper ledger notebook, black fountain pen, ceramic dish, and closed laptop in morning daylight"
                  width="1200"
                  height="900"
                  fetchPriority="high"
                />
              </figure>
            </div>
          </div>
        </section>

        <section className="landing-section" id="mechanism" aria-labelledby="mechanism-heading">
          <div className="landing-wrap">
            <div className="landing-section__head">
              <span className="hand-note">how a pay run settles</span>
              <h2 className="landing-h2" id="mechanism-heading">
                Lock once, stream every second.{" "}
                <span className="muted-half">Only unvested pay can return.</span>
              </h2>
            </div>

            <div className="mechanism-grid">
              <div>
                <ol className="step-list">
                  <li className="step-item">
                    <span className="step-num">01</span>
                    <div>
                      <h3 className="step-title">Lock the full deposit upfront</h3>
                      <p className="step-desc">
                        Creating a pay run pulls tUSD8 into SalaryStream immediately so workers see
                        real funds instead of a promise.
                      </p>
                    </div>
                  </li>
                  <li className="step-item">
                    <span className="step-num">02</span>
                    <div>
                      <h3 className="step-title">Accrue linearly across pay dates</h3>
                      <p className="step-desc">
                        Accrued balance grows proportionally between start and end timestamps, ready
                        for repeated worker withdrawals.
                      </p>
                    </div>
                  </li>
                  <li className="step-item">
                    <span className="step-num">03</span>
                    <div>
                      <h3 className="step-title">Cancel unvested remainder only</h3>
                      <p className="step-desc">
                        If an engagement ends early, earned tUSD8 stays with the worker and only
                        unvested funds return to the employer.
                      </p>
                    </div>
                  </li>
                </ol>

                <div className="ledger-card" aria-label="Interactive pay-run accrual preview">
                  <div className="ledger-card__top">
                    <span className="ledger-card__title">14-day pay run · 2,400.00 tUSD8</span>
                    <span className="hand-note">drag day {elapsedDay} of 14</span>
                  </div>

                  <input
                    className="ledger-slider"
                    type="range"
                    min={0}
                    max={durationDays}
                    step={1}
                    value={elapsedDay}
                    aria-label="Elapsed pay-run days"
                    onChange={(e) => setElapsedDay(Number(e.target.value))}
                  />

                  <div className="ledger-bar" aria-hidden="true">
                    <div className="ledger-bar__fill" style={{ width: `${pct}%` }} />
                  </div>

                  <div className="ledger-metrics">
                    <div>
                      <span className="ledger-metric__label">Deposit locked</span>
                      <span className="ledger-metric__val">{formatUsd(deposit)} tUSD8</span>
                    </div>
                    <div>
                      <span className="ledger-metric__label">Accrued ({pct}%)</span>
                      <span className="ledger-metric__val">{formatUsd(accrued)} tUSD8</span>
                    </div>
                    <div>
                      <span className="ledger-metric__label">Unvested remainder</span>
                      <span className="ledger-metric__val">{formatUsd(unvested)} tUSD8</span>
                    </div>
                  </div>
                </div>
              </div>

              <figure className="landing-frame">
                <img
                  src={commitmentImg}
                  alt="Stitched kraft archival folder tied with cotton twine beside brass calibration weights and a dark ceramic inkwell on linen"
                  width="1200"
                  height="900"
                  loading="lazy"
                  decoding="async"
                />
              </figure>
            </div>
          </div>
        </section>

        <section className="landing-section" id="desks" aria-labelledby="desks-heading">
          <div className="landing-wrap">
            <div className="landing-section__head">
              <span className="hand-note">choose a workspace</span>
              <h2 className="landing-h2" id="desks-heading">
                Two desks on one ledger.{" "}
                <span className="muted-half">Built for employers and remote workers.</span>
              </h2>
            </div>

            <div className="desks-grid">
              <div className="desk-cards">
                <button
                  type="button"
                  className="desk-card"
                  onClick={() => onPickRole("employer")}
                >
                  <div>
                    <span className="desk-card__tag">for teams funding payroll</span>
                    <h3 className="desk-card__title">Employer desk</h3>
                    <p className="desk-card__body">
                      Add people by name and payment address, lock tUSD8 salary upfront, inspect
                      accrual progress, and stop unused pay.
                    </p>
                  </div>
                  <span className="desk-card__cta">
                    Open employer desk
                    <ArrowGlyph />
                  </span>
                </button>

                <button
                  type="button"
                  className="desk-card"
                  onClick={() => onPickRole("employee")}
                >
                  <div>
                    <span className="desk-card__tag">for remote contractors</span>
                    <h3 className="desk-card__title">Employee desk</h3>
                    <p className="desk-card__body">
                      Open your paycheck receipt, withdraw accrued tUSD8 directly, or send a stream
                      claim offer against locked pay.
                    </p>
                  </div>
                  <span className="desk-card__cta">
                    Open employee desk
                    <ArrowGlyph />
                  </span>
                </button>
              </div>

              <a
                href="#desks"
                className="desks-photo-link"
                onClick={(e) => {
                  e.preventDefault();
                  onPickRole("employee");
                }}
                aria-label="Open employee desk"
              >
                <img
                  src={workerImg}
                  alt="Hands resting at a sunlit oak table beside a fine-liner pen, blank cotton index card, and ceramic coffee cup"
                  width="1200"
                  height="900"
                  loading="lazy"
                  decoding="async"
                />
              </a>
            </div>
          </div>
        </section>

        <section className="landing-section" id="contracts" aria-labelledby="contracts-heading">
          <div className="landing-wrap">
            <div className="landing-section__head">
              <span className="hand-note">no screenshots needed</span>
              <h2 className="landing-h2" id="contracts-heading">
                Verifiable contracts on Aevum.{" "}
                <span className="muted-half">Every deposit, withdrawal, and cancel emits on-chain events.</span>
              </h2>
            </div>

            <ul className="proof-rows">
              {CONTRACTS.map((row) => (
                <li className="proof-row" key={row.label}>
                  <span className="proof-row__key">{row.label}</span>
                  {row.href ? (
                    <a
                      className="proof-link"
                      href={row.href}
                      target="_blank"
                      rel="noreferrer"
                      title={row.address}
                    >
                      <span>{row.value}</span>
                      <span>· {shortHex(row.address)} ↗</span>
                    </a>
                  ) : (
                    <span className="proof-row__val">{row.value}</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-wrap">
          <div className="landing-footer__close">
            <div>
              <span className="hand-note">funded commitments, not promises</span>
              <h2 className="landing-h2">Start a funded pay run on Aevum.</h2>
            </div>

            <div className="landing-footer__actions">
              <button
                type="button"
                className="l-btn l-btn--primary"
                onClick={() => onPickRole("employer")}
              >
                Open employer desk
                <ArrowGlyph />
              </button>
              <button
                type="button"
                className="l-btn"
                onClick={() => onPickRole("employee")}
              >
                Open employee desk
              </button>
            </div>
          </div>

          <div className="landing-footer__legal">
            <span>Spowr · Aesum Payroll · QDay Aevum 44005 · 2026</span>
            <div className="landing-footer__links">
              <a
                href={`${EXPLORER}/0x43f95C16352279d8906065332465236b33865057`}
                target="_blank"
                rel="noreferrer"
              >
                View SalaryStream on explorer
              </a>
              <a href="#top">Back to top</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

