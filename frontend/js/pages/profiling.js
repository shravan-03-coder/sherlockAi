import { apiClient } from '../api.js';
import { store } from '../state.js';
import { escapeHtml, formatNumber, icon } from '../icons.js';

export async function renderProfilingPage(container, { onNavigate }) {
  const ds = store.selectedDataset;
  if (!ds) {
    container.innerHTML = `
      <div class="empty-state">
        <h3 class="font-bold mb-2">No Active Dataset Selected</h3>
        <p class="mb-4">Select or upload a dataset first to inspect automated data profiling.</p>
        <button type="button" class="btn btn-primary" id="prof-go-ds">Go to Dataset Management</button>
      </div>
    `;
    document.getElementById('prof-go-ds').onclick = () => onNavigate('datasets');
    return;
  }

  container.innerHTML = `
    <div class="flex flex-col items-center justify-center" style="padding:72px 20px;">
      <div class="brand-logo-sm spin mb-3">S</div>
      <p class="muted-text">Computing statistical profiling &amp; data quality audit for ${escapeHtml(ds.name)}...</p>
    </div>
  `;

  try {
    const report = await apiClient.getDatasetProfiling(ds.id);
    const gradeColor = report.quality_grade === 'A' ? 'badge-success' : (report.quality_grade === 'B' || report.quality_grade === 'C' ? 'badge-warning' : 'badge-danger');

    container.innerHTML = `
      <div class="fade-in">
        <div class="page-header">
          <div>
            <h1 class="page-title">${icon('searchCheck')} Intelligent Data Profiling</h1>
            <p class="page-subtitle">Read-only quality scoring, IQR outliers, distribution profiles, and cleaning guidance for <strong>${escapeHtml(ds.name)}</strong>.</p>
          </div>
          <span class="badge ${gradeColor}" style="font-size:14px;padding:8px 14px;">
            Grade ${escapeHtml(report.quality_grade)} • ${Number(report.overall_quality_score).toFixed(1)}/100
          </span>
        </div>

        <div class="grid grid-4 mb-6">
          <div class="card kpi-card">
            <div class="kpi-icon" style="background:var(--brand-soft);color:var(--brand);">${icon('database')}</div>
            <div>
              <div class="kpi-label">Total Records</div>
              <div class="kpi-value">${report.row_count.toLocaleString()}</div>
            </div>
          </div>
          <div class="card kpi-card">
            <div class="kpi-icon" style="background:var(--purple-soft);color:var(--purple);">${icon('code')}</div>
            <div>
              <div class="kpi-label">Dimensions</div>
              <div class="kpi-value">${report.column_count}</div>
            </div>
          </div>
          <div class="card kpi-card">
            <div class="kpi-icon" style="background:var(--amber-soft);color:var(--amber);">${icon('alert')}</div>
            <div>
              <div class="kpi-label">Duplicate Rows</div>
              <div class="kpi-value">${report.duplicate_rows_count} <span class="text-xs muted-text">(${report.duplicate_rows_percentage}%)</span></div>
            </div>
          </div>
          <div class="card kpi-card">
            <div class="kpi-icon" style="background:var(--emerald-soft);color:var(--emerald);">${icon('shield')}</div>
            <div>
              <div class="kpi-label">Quality Index</div>
              <div class="kpi-value">${Number(report.overall_quality_score).toFixed(1)}%</div>
            </div>
          </div>
        </div>

        <div class="grid grid-2 mb-6">
          <div class="card">
            <h3 class="section-title">${icon('shield')} Data Quality Dimensions</h3>
            <div class="flex flex-col gap-3">
              ${(report.quality_metrics || []).map((m) => `
                <div style="padding:12px;border-radius:12px;background:var(--bg-surface-2);border:1px solid var(--border-color);">
                  <div class="flex items-center justify-between mb-1">
                    <span class="font-semibold text-sm">${escapeHtml(m.name)}</span>
                    <span class="badge ${m.status === 'good' ? 'badge-success' : m.status === 'warning' ? 'badge-warning' : 'badge-danger'}">
                      ${Number(m.score).toFixed(1)}%
                    </span>
                  </div>
                  <div class="text-xs muted-text">${escapeHtml(m.details)}</div>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="card">
            <h3 class="section-title">${icon('sparkles')} Non-Destructive Cleaning Recommendations</h3>
            ${(report.recommendations || []).length === 0 ? `
              <div class="alert alert-success">${icon('check')}<span>Dataset passed all integrity checks cleanly. No critical anomalies found.</span></div>
            ` : `
              <div class="flex flex-col gap-3">
                ${report.recommendations.map((rec) => `
                  <div style="padding:12px;border-radius:12px;background:var(--bg-surface-2);border:1px solid var(--border-color);">
                    <div class="flex items-center justify-between gap-2 mb-1">
                      <span class="font-semibold text-sm">${escapeHtml(rec.issue_type.replace(/_/g, ' ').toUpperCase())} ${rec.column ? `• <code class="mono">${escapeHtml(rec.column)}</code>` : ''}</span>
                      <span class="badge ${rec.severity === 'high' ? 'badge-danger' : rec.severity === 'medium' ? 'badge-warning' : 'badge-neutral'}">${escapeHtml(rec.severity)}</span>
                    </div>
                    <div class="text-xs secondary-text mb-1">${escapeHtml(rec.description)}</div>
                    <div class="text-xs" style="color:var(--brand);"><strong>Action:</strong> ${escapeHtml(rec.recommended_action)}</div>
                  </div>
                `).join('')}
              </div>
            `}
          </div>
        </div>

        <div class="card mb-6">
          <h3 class="section-title">${icon('fileText')} Automatic Data Dictionary &amp; Distribution Profile</h3>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Column</th>
                  <th>Type / Semantic</th>
                  <th>Nulls</th>
                  <th>Unique</th>
                  <th>Mean / Median</th>
                  <th>Min / Max</th>
                  <th>IQR Outliers</th>
                </tr>
              </thead>
              <tbody>
                ${(report.columns || []).map((c) => `
                  <tr>
                    <td>
                      <div class="font-semibold mono text-xs">${escapeHtml(c.name)}</div>
                      <div class="text-xs muted-text">${(c.sample_values || []).slice(0, 2).map((v) => escapeHtml(v)).join(', ')}</div>
                    </td>
                    <td>
                      <span class="badge badge-neutral">${escapeHtml(c.data_type)}</span>
                      <span class="badge badge-brand">${escapeHtml(c.semantic_type)}</span>
                    </td>
                    <td>${c.null_count} <span class="text-xs muted-text">(${c.null_percentage}%)</span></td>
                    <td>${c.unique_count} <span class="text-xs muted-text">(${c.unique_percentage}%)</span></td>
                    <td class="mono text-xs">${c.mean !== null && c.mean !== undefined ? `${formatNumber(c.mean)} / ${formatNumber(c.median)}` : '—'}</td>
                    <td class="mono text-xs">${c.min !== null && c.min !== undefined ? `${formatNumber(c.min)} → ${formatNumber(c.max)}` : '—'}</td>
                    <td>
                      ${c.outlier_count ? `<span class="badge badge-warning">${c.outlier_count} (${c.outlier_percentage}%)</span>` : '<span class="muted-text text-xs">0</span>'}
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        ${(report.correlations || []).length > 0 ? `
          <div class="card">
            <h3 class="section-title">${icon('lineChart')} Significant Column Relationships (Pearson Correlation)</h3>
            <div class="grid grid-3">
              ${report.correlations.slice(0, 12).map((corr) => `
                <div style="padding:12px;border-radius:12px;background:var(--bg-surface-2);border:1px solid var(--border-color);">
                  <div class="text-xs mono font-semibold">${escapeHtml(corr.column_a)} ↔ ${escapeHtml(corr.column_b)}</div>
                  <div class="flex items-center justify-between mt-2">
                    <span class="font-bold text-lg">${Number(corr.correlation).toFixed(3)}</span>
                    <span class="badge ${Math.abs(corr.correlation) >= 0.7 ? 'badge-brand' : 'badge-neutral'}">${escapeHtml(corr.strength)}</span>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    `;
  } catch (err) {
    container.innerHTML = `<div class="alert alert-error">${icon('alert')}<span>Failed to load profiling report: ${escapeHtml(err.message)}</span></div>`;
  }
}
