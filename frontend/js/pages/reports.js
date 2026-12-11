import { apiClient } from '../api.js';
import { store } from '../state.js';
import { escapeHtml, formatDate, icon, showToast } from '../icons.js';

export async function renderReportsPage(container) {
  const datasets = store.datasets || [];
  const activeDs = store.selectedDataset;
  const draft = store.reportDraft || null;
  store.reportDraft = null;

  let reports = [];
  let isGenerating = false;
  let errorMsg = '';

  async function fetchReports() {
    try {
      reports = await apiClient.listReports();
    } catch (err) {
      errorMsg = err.message;
    }
  }

  await fetchReports();

  const render = () => {
    container.innerHTML = `
      <div class="fade-in">
        <div class="page-header">
          <div>
            <h1 class="page-title">${icon('fileText')} Executive Investigation Reports</h1>
            <p class="page-subtitle">Generate corporate PDF briefings, multi-tab Excel workbooks, and structured CSV exports.</p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" id="rep-refresh-btn">${icon('refresh')} Refresh</button>
        </div>

        ${errorMsg ? `<div class="alert alert-error">${icon('alert')}<span>${escapeHtml(errorMsg)}</span></div>` : ''}

        <div class="grid grid-1-2">
          <div class="card">
            <h3 class="section-title">${icon('sparkles')} Generate New Report</h3>
            <form id="rep-generate-form">
              <div class="form-group">
                <label class="form-label">Target Dataset</label>
                <select class="select" id="rep-ds-select" required>
                  ${datasets.map((d) => `
                    <option value="${escapeHtml(d.id)}" ${activeDs && activeDs.id === d.id ? 'selected' : ''}>
                      ${escapeHtml(d.name)} (${d.row_count} rows)
                    </option>
                  `).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Report Title</label>
                <input type="text" class="input" id="rep-title" value="${escapeHtml(draft?.title || (activeDs ? `Executive Performance Report - ${activeDs.name}` : 'Business Intelligence Report'))}" required />
              </div>
              <div class="form-group">
                <label class="form-label">Executive Notes / Scope</label>
                <textarea class="textarea" id="rep-desc" rows="3" placeholder="Summary of revenue drivers, quality checks, and operational recommendations..."></textarea>
              </div>
              ${draft?.conversationId ? `
                <div class="alert alert-info text-xs">
                  ${icon('brain')}<span>Linked to AI Conversation ID: <code class="mono">${escapeHtml(draft.conversationId)}</code></span>
                </div>
              ` : ''}
              <button type="submit" class="btn btn-primary" style="width:100%;" ${isGenerating || datasets.length === 0 ? 'disabled' : ''}>
                ${isGenerating ? `${icon('refresh', 'spin')} Generating PDF &amp; Excel...` : `${icon('fileText')} Compile Executive Report`}
              </button>
            </form>
          </div>

          <div class="flex flex-col gap-4">
            ${reports.length === 0 ? `
              <div class="card empty-state">No reports generated yet. Use the builder on the left to export your first PDF &amp; Excel report.</div>
            ` : reports.map((r, idx) => `
              <div class="card">
                <div class="flex items-start justify-between flex-wrap gap-3 mb-2">
                  <div>
                    <h3 class="font-bold text-lg">${escapeHtml(r.title)}</h3>
                    <div class="text-xs muted-text">${formatDate(r.created_at)}</div>
                  </div>
                  <div class="flex items-center gap-2 flex-wrap">
                    <a href="${escapeHtml(r.pdf_url)}" target="_blank" class="btn btn-primary btn-sm">${icon('download')} PDF</a>
                    <a href="${escapeHtml(r.excel_url)}" target="_blank" class="btn btn-secondary btn-sm">${icon('download')} Excel</a>
                    <button type="button" class="btn btn-secondary btn-sm" data-rep-csv="${idx}">${icon('download')} CSV</button>
                  </div>
                </div>
                <p class="text-sm secondary-text mb-3">${escapeHtml(r.executive_summary)}</p>
                <div class="grid grid-2" style="gap:12px;">
                  <div style="padding:10px;border-radius:10px;background:var(--bg-surface-2);">
                    <div class="text-xs font-bold mb-1">Key Findings (${(r.findings || []).length})</div>
                    <ul style="padding-left:16px;font-size:12px;" class="secondary-text">
                      ${(r.findings || []).map((f) => `<li><strong>${escapeHtml(f.title)}:</strong> ${escapeHtml(f.description)}</li>`).join('')}
                    </ul>
                  </div>
                  <div style="padding:10px;border-radius:10px;background:var(--bg-surface-2);">
                    <div class="text-xs font-bold mb-1">Recommendations (${(r.recommendations || []).length})</div>
                    <ul style="padding-left:16px;font-size:12px;" class="secondary-text">
                      ${(r.recommendations || []).map((rec) => `<li><strong>${escapeHtml(rec.title)}:</strong> ${escapeHtml(rec.action)}</li>`).join('')}
                    </ul>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    document.getElementById('rep-refresh-btn').onclick = async () => {
      await fetchReports();
      render();
    };

    const form = document.getElementById('rep-generate-form');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        isGenerating = true;
        errorMsg = '';
        render();
        try {
          await apiClient.generateReport(
            document.getElementById('rep-ds-select').value,
            document.getElementById('rep-title').value.trim(),
            document.getElementById('rep-desc').value.trim(),
            draft?.conversationId || null
          );
          await fetchReports();
          showToast('Executive PDF & Excel report generated!', 'success');
        } catch (err) {
          errorMsg = err.message;
        } finally {
          isGenerating = false;
          render();
        }
      });
    }

    container.querySelectorAll('[data-rep-csv]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rep = reports[Number(btn.getAttribute('data-rep-csv'))];
        if (!rep) return;
        const rows = [
          ['Section', 'Title', 'Detail', 'Priority/Severity'],
          ['Executive Summary', rep.title, rep.executive_summary, 'Info'],
          ...(rep.findings || []).map((f) => ['Finding', f.title, f.description, f.severity || '']),
          ...(rep.recommendations || []).map((rec) => ['Recommendation', rec.title, rec.action, rec.priority || '']),
        ];
        const csv = rows.map((row) => row.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${rep.title.replace(/[^a-z0-9]/gi, '_')}.csv`;
        a.click();
        URL.revokeObjectURL(url);
      });
    });
  };

  render();
}
