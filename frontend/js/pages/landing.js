import { icon } from '../icons.js';

export function renderLandingPage(container, { onGetStarted }) {
  container.innerHTML = `
    <div class="landing-page fade-in">
      <header class="landing-nav">
        <div class="landing-container flex items-center justify-between" style="height:68px;">
          <div class="flex items-center gap-3">
            <div class="brand-logo-sm">S</div>
            <div>
              <div class="font-bold" style="font-size:16px;letter-spacing:-0.02em;">
                SHERLOCK <span class="badge badge-brand" style="font-size:10px;">AI</span>
              </div>
              <div style="font-size:11px;color:#94a3b8;">Autonomous Enterprise Data Detective</div>
            </div>
          </div>
          <div class="flex items-center gap-3">
            <button type="button" class="btn btn-secondary btn-sm" id="landing-login-btn" style="background:#111827;border-color:#334155;color:#f8fafc;">
              Sign In
            </button>
            <button type="button" class="btn btn-primary btn-sm" id="landing-start-btn">
              Launch Workspace ${icon('arrowRight')}
            </button>
          </div>
        </div>
      </header>

      <section class="hero-section">
        <div class="landing-container">
          <span class="badge badge-brand" style="font-size:12px;padding:6px 14px;">
            ${icon('sparkles')} 7-Agent LangGraph Engine + AST-Validated DuckDB SQL
          </span>
          <h1 class="hero-title">
            Investigate Enterprise Data with <span class="gradient-text">Evidence-Backed AI</span>
          </h1>
          <p style="max-width:680px;margin:0 auto 30px;color:#94a3b8;font-size:16px;">
            Upload CSV, Excel, or JSON datasets or connect PostgreSQL and MySQL databases.
            Ask natural-language business questions and receive SQL-verified calculations, ML anomaly detections, interactive charts, and executive PDF &amp; Excel reports.
          </p>
          <div class="flex items-center justify-center gap-3 flex-wrap">
            <button type="button" class="btn btn-primary" style="padding:12px 24px;font-size:14px;" id="hero-cta-btn">
              ${icon('brain')} Start Free Investigation
            </button>
            <a href="#capabilities" class="btn btn-secondary" style="padding:12px 24px;font-size:14px;background:#111827;border-color:#334155;color:#e2e8f0;">
              Explore Architecture
            </a>
          </div>

          <div class="grid grid-3 mt-6" style="margin-top:52px;text-align:left;">
            <div class="card" style="background:#0f172a;border-color:#1e293b;">
              <div class="badge badge-success mb-3">${icon('shield')} Zero Hallucination</div>
              <h3 class="font-bold mb-2" style="color:#f8fafc;">AST-Validated Read-Only SQL</h3>
              <p class="text-sm" style="color:#94a3b8;">
                Every natural-language query is parsed via <code class="mono">sqlglot</code> AST inspection before reaching DuckDB. DDL/DML mutations are blocked deterministically.
              </p>
            </div>
            <div class="card" style="background:#0f172a;border-color:#1e293b;">
              <div class="badge badge-brand mb-3">${icon('brain')} 7 LangGraph Agents</div>
              <h3 class="font-bold mb-2" style="color:#f8fafc;">Autonomous Multi-Agent Pipeline</h3>
              <p class="text-sm" style="color:#94a3b8;">
                Data Understanding, SQL, Statistics, Machine Learning, Investigation, Visualization, and Reporting agents collaborate with explicit state.
              </p>
            </div>
            <div class="card" style="background:#0f172a;border-color:#1e293b;">
              <div class="badge badge-purple mb-3">${icon('fileText')} Executive Deliverables</div>
              <h3 class="font-bold mb-2" style="color:#f8fafc;">PDF &amp; Multi-Tab Excel Exports</h3>
              <p class="text-sm" style="color:#94a3b8;">
                Export findings, confidence scores, assumptions, limitations, and statistical evidence directly to styled corporate PDF and Excel files.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="capabilities" class="landing-container" style="padding:44px 24px 80px;">
        <div class="card" style="background:#0f172a;border-color:#1e293b;padding:28px;">
          <div class="flex items-center justify-between flex-wrap gap-4 mb-4">
            <div>
              <h2 class="text-lg font-bold" style="color:#fff;">Built with Python, HTML, CSS, JavaScript &amp; DuckDB SQL</h2>
              <p class="text-sm" style="color:#94a3b8;">Zero Node.js build overhead. Runs offline with deterministic local analytics or connects to OpenAI / Gemini.</p>
            </div>
            <button type="button" class="btn btn-primary" id="footer-cta-btn">Open Demo Workspace</button>
          </div>
          <div class="grid grid-4 mt-4">
            <div class="card" style="background:#111827;border-color:#1e293b;padding:14px;">
              <div class="text-xs font-bold" style="color:#22d3ee;">DATA PROFILING</div>
              <div class="text-sm mt-1" style="color:#cbd5e1;">0–100 Quality Score, IQR outliers, Pearson correlations &amp; cleaning advisor.</div>
            </div>
            <div class="card" style="background:#111827;border-color:#1e293b;padding:14px;">
              <div class="text-xs font-bold" style="color:#818cf8;">ML ANALYTICS</div>
              <div class="text-sm mt-1" style="color:#cbd5e1;">Isolation Forest anomalies, Linear Trend Forecasting (R²/MAE), KMeans clusters.</div>
            </div>
            <div class="card" style="background:#111827;border-color:#1e293b;padding:14px;">
              <div class="text-xs font-bold" style="color:#34d399;">MULTI-TENANT RBAC</div>
              <div class="text-sm mt-1" style="color:#cbd5e1;">JWT auth, bcrypt password hashing, workspaces, and Owner/Admin/Analyst/Viewer roles.</div>
            </div>
            <div class="card" style="background:#111827;border-color:#1e293b;padding:14px;">
              <div class="text-xs font-bold" style="color:#fbbf24;">DEMO DATASETS READY</div>
              <div class="text-sm mt-1" style="color:#cbd5e1;">Pre-seeded B2B Sales, SaaS Churn, and Financial Fraud datasets ready immediately.</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  `;

  document.getElementById('landing-login-btn').onclick = onGetStarted;
  document.getElementById('landing-start-btn').onclick = onGetStarted;
  document.getElementById('hero-cta-btn').onclick = onGetStarted;
  document.getElementById('footer-cta-btn').onclick = onGetStarted;
}
