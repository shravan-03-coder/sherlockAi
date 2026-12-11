import { apiClient } from '../api.js';
import { store, setSelectedDataset } from '../state.js';
import { escapeHtml, formatBytes, icon } from '../icons.js';

const SUGGESTED_QUESTIONS = [
  'Why did our revenue or profit margin decrease in specific regions?',
  'Which products or segments generate the highest profit?',
  'Identify unusual or anomalous high-value transactions.',
  'Predict next 6 months sales trend and growth trajectory.',
  'Which customer segment has the highest churn risk?',
  'Generate a complete business performance summary.',
];

export async function renderDashboardPage(container, { onNavigate, onAskQuestion }) {
  const ds = store.selectedDataset;
  const datasets = store.datasets || [];

  container.innerHTML = `
    <div class="fade-in">
      <div class="page-header">
        <div>
          <h1 class="page-title">${icon('dashboard')} Executive Investigation Overview</h1>
          <p class="page-subtitle">Real-time dataset telemetry, quality scores, and autonomous AI detective launchpad.</p>
        </div>
        <div class="flex items-center gap-2">
          <button type="button" class="btn btn-secondary" id="dash-upload-btn">${icon('upload')} Upload Dataset</button>
          <button type="button" class="btn btn-primary" id="dash-ask-btn">${icon('brain')} Open AI Analyst</button>
        </div>
      </div>

      <div class="grid grid-4 mb-6">
        <div class="card kpi-card">
          <div class="kpi-icon" style="background:var(--brand-soft);color:var(--brand);">${icon('database')}</div>
          <div>
            <div class="kpi-label">Active Datasets</div>
            <div class="kpi-value">${datasets.length}</div>
          </div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-icon" style="background:var(--emerald-soft);color:var(--emerald);">${icon('searchCheck')}</div>
          <div>
            <div class="kpi-label">Active Dataset Quality</div>
            <div class="kpi-value">${ds ? `${Number(ds.quality_score || 0).toFixed(1)}/100` : '—'}</div>
          </div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-icon" style="background:var(--purple-soft);color:var(--purple);">${icon('lineChart')}</div>
          <div>
            <div class="kpi-label">Rows Under Audit</div>
            <div class="kpi-value">${ds ? Number(ds.row_count || 0).toLocaleString() : '0'}</div>
          </div>
        </div>
        <div class="card kpi-card">
          <div class="kpi-icon" style="background:var(--amber-soft);color:var(--amber);">${icon('fileText')}</div>
          <div>
            <div class="kpi-label">Saved Reports</div>
            <div class="kpi-value" id="dash-report-count">...</div>
          </div>
        </div>
      </div>

      <div class="grid grid-1-2 mb-6">
        <div class="card">
          <h3 class="section-title">${icon('database')} Active Investigation Target</h3>
          ${ds ? `
            <div class="mb-3">
              <div class="font-bold text-lg">${escapeHtml(ds.name)}</div>
              <p class="text-xs muted-text mt-1">${escapeHtml(ds.description || 'Enterprise dataset ready for query.')}</p>
            </div>
            <div class="flex flex-wrap gap-2 mb-4">
              <span class="badge badge-brand">${escapeHtml(ds.file_type.toUpperCase())}</span>
              <span class="badge badge-neutral">${ds.row_count.toLocaleString()} rows × ${ds.column_count} cols</span>
              <span class="badge badge-neutral">${formatBytes(ds.file_size_bytes)}</span>
              <span class="badge badge-success">${escapeHtml(ds.status)}</span>
            </div>
            <div class="text-xs muted-text mb-4">DuckDB View: <code class="mono">${escapeHtml(ds.table_name)}</code></div>
            <div class="flex flex-wrap gap-2">
              <button type="button" class="btn btn-secondary btn-sm" id="dash-profile-btn">${icon('searchCheck')} Profile</button>
              <button type="button" class="btn btn-secondary btn-sm" id="dash-sql-btn">${icon('code')} SQL IDE</button>
              <button type="button" class="btn btn-secondary btn-sm" id="dash-analytics-btn">${icon('lineChart')} ML Analytics</button>
            </div>
          ` : `
            <div class="empty-state">
              <p class="mb-3">No datasets available yet.</p>
              <button type="button" class="btn btn-primary btn-sm" id="dash-empty-upload">Upload Your First Dataset</button>
            </div>
          `}
        </div>

        <div class="card">
          <h3 class="section-title">${icon('sparkles')} Quick Business Questions</h3>
          <p class="text-xs muted-text mb-3">Click any investigation prompt to launch the 7-agent LangGraph detective on your active dataset:</p>
          <div class="grid grid-2" style="gap:10px;">
            ${SUGGESTED_QUESTIONS.map((q, idx) => `
              <button type="button" class="card card-hover text-sm" data-prompt-idx="${idx}" style="text-align:left;padding:12px;">
                <div class="font-semibold" style="color:var(--text-primary);">${escapeHtml(q)}</div>
                <div class="text-xs muted-text mt-1 flex items-center gap-1">${icon('play')} Investigate now</div>
              </button>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="card">
        <div class="flex items-center justify-between mb-3">
          <h3 class="section-title" style="margin-bottom:0;">${icon('database')} Organization Dataset Catalog</h3>
          <button type="button" class="btn btn-ghost btn-sm" id="dash-manage-ds-btn">Manage All →</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Dataset Name</th>
                <th>Format</th>
                <th>Dimensions</th>
                <th>Quality Score</th>
                <th>DuckDB Table</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${datasets.map((d) => `
                <tr>
                  <td>
                    <div class="font-semibold">${escapeHtml(d.name)}</div>
                    <div class="text-xs muted-text">${escapeHtml(d.description || '')}</div>
                  </td>
                  <td><span class="badge badge-neutral">${escapeHtml(d.file_type.toUpperCase())}</span></td>
                  <td>${d.row_count.toLocaleString()} × ${d.column_count}</td>
                  <td>
                    <span class="badge ${d.quality_score >= 85 ? 'badge-success' : d.quality_score >= 65 ? 'badge-warning' : 'badge-danger'}">
                      ${Number(d.quality_score || 0).toFixed(1)}%
                    </span>
                  </td>
                  <td><code class="mono text-xs">${escapeHtml(d.table_name)}</code></td>
                  <td>
                    <button type="button" class="btn btn-secondary btn-sm" data-select-ds="${escapeHtml(d.id)}">
                      ${ds && ds.id === d.id ? 'Active' : 'Select'}
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  document.getElementById('dash-upload-btn').onclick = () => onNavigate('datasets');
  document.getElementById('dash-ask-btn').onclick = () => onNavigate('ai-analyst');
  document.getElementById('dash-manage-ds-btn').onclick = () => onNavigate('datasets');

  const profileBtn = document.getElementById('dash-profile-btn');
  if (profileBtn) profileBtn.onclick = () => onNavigate('profiling');
  const sqlBtn = document.getElementById('dash-sql-btn');
  if (sqlBtn) sqlBtn.onclick = () => onNavigate('sql-explorer');
  const analyticsBtn = document.getElementById('dash-analytics-btn');
  if (analyticsBtn) analyticsBtn.onclick = () => onNavigate('analytics');
  const emptyUploadBtn = document.getElementById('dash-empty-upload');
  if (emptyUploadBtn) emptyUploadBtn.onclick = () => onNavigate('datasets');

  container.querySelectorAll('[data-prompt-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const q = SUGGESTED_QUESTIONS[Number(btn.getAttribute('data-prompt-idx'))];
      onAskQuestion(q);
    });
  });

  container.querySelectorAll('[data-select-ds]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = datasets.find((d) => d.id === btn.getAttribute('data-select-ds'));
      if (target) {
        setSelectedDataset(target);
        window.dispatchEvent(new CustomEvent('sherlock:dataset-changed'));
        renderDashboardPage(container, { onNavigate, onAskQuestion });
      }
    });
  });

  try {
    const reports = await apiClient.listReports();
    const el = document.getElementById('dash-report-count');
    if (el) el.textContent = String(reports.length);
  } catch {
    const el = document.getElementById('dash-report-count');
    if (el) el.textContent = '0';
  }
}
