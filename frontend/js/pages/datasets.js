import { apiClient } from '../api.js';
import { store, refreshDatasets, setSelectedDataset } from '../state.js';
import { escapeHtml, formatBytes, formatDate, icon, openModal, showToast } from '../icons.js';

export function renderDatasetsPage(container, { onNavigate }) {
  let activeTab = 'upload';
  let selectedFile = null;

  const render = () => {
    const datasets = store.datasets || [];
    const activeDs = store.selectedDataset;

    container.innerHTML = `
      <div class="fade-in">
        <div class="page-header">
          <div>
            <h1 class="page-title">${icon('database')} Dataset Management &amp; Ingestion</h1>
            <p class="page-subtitle">Upload CSV, Excel, or JSON files or connect external PostgreSQL/MySQL sources. Original files remain immutable.</p>
          </div>
          <div class="tabs">
            <button type="button" class="tab-btn ${activeTab === 'upload' ? 'active' : ''}" id="tab-ds-upload">
              ${icon('upload')} Upload File
            </button>
            <button type="button" class="tab-btn ${activeTab === 'db' ? 'active' : ''}" id="tab-ds-db">
              ${icon('database')} Connect Database
            </button>
          </div>
        </div>

        <div class="grid grid-1-2 mb-6">
          <div class="card">
            ${activeTab === 'upload' ? `
              <h3 class="section-title">${icon('upload')} Ingest Local Dataset</h3>
              <div id="upload-feedback"></div>
              <form id="upload-form">
                <div class="dropzone mb-4" id="upload-dropzone">
                  <div class="mb-2" style="color:var(--brand);display:flex;justify-content:center;">${icon('upload')}</div>
                  <div class="font-semibold text-sm">${selectedFile ? escapeHtml(selectedFile.name) : 'Drag & drop or click to select file'}</div>
                  <div class="text-xs muted-text mt-1">${selectedFile ? formatBytes(selectedFile.size) : 'Supports CSV, XLSX, XLS, JSON (max 50MB)'}</div>
                  <input type="file" id="ds-file-input" accept=".csv,.xlsx,.xls,.json" style="display:none;" />
                </div>

                <div class="form-group">
                  <label class="form-label">Dataset Name (optional)</label>
                  <input type="text" class="input" id="ds-custom-name" placeholder="e.g. Q4 Enterprise Revenue" value="${selectedFile ? escapeHtml(selectedFile.name) : ''}" />
                </div>

                <div class="form-group">
                  <label class="form-label">Description (optional)</label>
                  <textarea class="textarea" id="ds-custom-desc" rows="2" placeholder="Context about columns, region, or business unit..."></textarea>
                </div>

                <button type="submit" class="btn btn-primary" id="upload-submit-btn" style="width:100%;" ${!selectedFile ? 'disabled' : ''}>
                  ${icon('sparkles')} Ingest &amp; Auto-Profile
                </button>
              </form>
            ` : `
              <h3 class="section-title">${icon('database')} External SQL Connector</h3>
              <div id="db-feedback"></div>
              <form id="db-connect-form">
                <div class="grid grid-2" style="gap:10px;">
                  <div class="form-group">
                    <label class="form-label">Engine</label>
                    <select class="select" id="db-type">
                      <option value="postgresql">PostgreSQL (Read-Only)</option>
                      <option value="mysql">MySQL (Read-Only)</option>
                    </select>
                  </div>
                  <div class="form-group">
                    <label class="form-label">Port</label>
                    <input type="number" class="input" id="db-port" value="5432" required />
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label">Host</label>
                  <input type="text" class="input" id="db-host" placeholder="db.company.internal" required />
                </div>
                <div class="grid grid-2" style="gap:10px;">
                  <div class="form-group">
                    <label class="form-label">Database Name</label>
                    <input type="text" class="input" id="db-name" placeholder="analytics_prod" required />
                  </div>
                  <div class="form-group">
                    <label class="form-label">Read-Only User</label>
                    <input type="text" class="input" id="db-user" placeholder="ro_analyst" required />
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label">Password</label>
                  <input type="password" class="input" id="db-pass" required />
                </div>
                <div class="form-group">
                  <label class="form-label">Table Name or SELECT Query</label>
                  <input type="text" class="input mono" id="db-query" placeholder="public.orders" required />
                </div>
                <div class="form-group">
                  <label class="form-label">Dataset Display Name</label>
                  <input type="text" class="input" id="db-ds-name" placeholder="Production Orders Snapshot" required />
                </div>
                <button type="submit" class="btn btn-primary" id="db-submit-btn" style="width:100%;">
                  Connect &amp; Sync Snapshot
                </button>
              </form>
            `}
          </div>

          <div class="card">
            <div class="flex items-center justify-between mb-3">
              <h3 class="section-title" style="margin-bottom:0;">${icon('database')} Registered Datasets (${datasets.length})</h3>
              <button type="button" class="btn btn-secondary btn-sm" id="ds-refresh-btn">${icon('refresh')} Refresh</button>
            </div>

            ${datasets.length === 0 ? `
              <div class="empty-state">No datasets registered in this organization yet.</div>
            ` : `
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Format</th>
                      <th>Rows × Cols</th>
                      <th>Quality</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${datasets.map((d) => `
                      <tr>
                        <td>
                          <div class="font-semibold flex items-center gap-2">
                            ${escapeHtml(d.name)}
                            ${activeDs && activeDs.id === d.id ? '<span class="badge badge-brand">Active</span>' : ''}
                            ${d.is_sample ? '<span class="badge badge-neutral">Sample</span>' : ''}
                          </div>
                          <div class="text-xs muted-text mono">${escapeHtml(d.table_name)} • ${formatDate(d.created_at)}</div>
                        </td>
                        <td><span class="badge badge-neutral">${escapeHtml(d.file_type.toUpperCase())}</span></td>
                        <td>${d.row_count.toLocaleString()} × ${d.column_count}</td>
                        <td>
                          <span class="badge ${d.quality_score >= 85 ? 'badge-success' : d.quality_score >= 65 ? 'badge-warning' : 'badge-danger'}">
                            ${Number(d.quality_score || 0).toFixed(1)}
                          </span>
                        </td>
                        <td>
                          <div class="flex items-center gap-1">
                            <button type="button" class="btn btn-secondary btn-sm" data-ds-use="${escapeHtml(d.id)}" title="Set active">Use</button>
                            <button type="button" class="btn btn-secondary btn-sm" data-ds-preview="${escapeHtml(d.id)}" title="Preview rows">${icon('eye')}</button>
                            <button type="button" class="btn btn-secondary btn-sm" data-ds-profile="${escapeHtml(d.id)}" title="View profile">${icon('searchCheck')}</button>
                            <button type="button" class="btn btn-danger btn-sm" data-ds-delete="${escapeHtml(d.id)}" title="Delete dataset">${icon('trash')}</button>
                          </div>
                        </td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            `}
          </div>
        </div>
      </div>
    `;

    document.getElementById('tab-ds-upload').onclick = () => { activeTab = 'upload'; render(); };
    document.getElementById('tab-ds-db').onclick = () => { activeTab = 'db'; render(); };

    document.getElementById('ds-refresh-btn').onclick = async () => {
      await refreshDatasets();
      window.dispatchEvent(new CustomEvent('sherlock:dataset-changed'));
      render();
      showToast('Dataset catalog refreshed.', 'success');
    };

    if (activeTab === 'upload') {
      const dropzone = document.getElementById('upload-dropzone');
      const fileInput = document.getElementById('ds-file-input');

      dropzone.addEventListener('click', () => fileInput.click());
      dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('dragover'); });
      dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
      dropzone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
          selectedFile = e.dataTransfer.files[0];
          render();
        }
      });

      fileInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files[0]) {
          selectedFile = e.target.files[0];
          render();
        }
      });

      document.getElementById('upload-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!selectedFile) return;
        const btn = document.getElementById('upload-submit-btn');
        const feedback = document.getElementById('upload-feedback');
        btn.disabled = true;
        btn.textContent = 'Ingesting & Profiling...';
        feedback.innerHTML = '';

        try {
          const fd = new FormData();
          fd.append('file', selectedFile);
          const customName = document.getElementById('ds-custom-name').value.trim();
          const customDesc = document.getElementById('ds-custom-desc').value.trim();
          if (customName) fd.append('name', customName);
          if (customDesc) fd.append('description', customDesc);

          const created = await apiClient.uploadDataset(fd);
          selectedFile = null;
          await refreshDatasets();
          setSelectedDataset(created);
          window.dispatchEvent(new CustomEvent('sherlock:dataset-changed'));
          showToast(`Ingested "${created.name}" (${created.row_count} rows)`, 'success');
          render();
        } catch (err) {
          feedback.innerHTML = `<div class="alert alert-error">${icon('alert')}<span>${escapeHtml(err.message)}</span></div>`;
          btn.disabled = false;
          btn.innerHTML = `${icon('sparkles')} Ingest &amp; Auto-Profile`;
        }
      });
    } else {
      const dbTypeSel = document.getElementById('db-type');
      dbTypeSel.addEventListener('change', () => {
        document.getElementById('db-port').value = dbTypeSel.value === 'mysql' ? '3306' : '5432';
      });

      document.getElementById('db-connect-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = document.getElementById('db-submit-btn');
        const feedback = document.getElementById('db-feedback');
        btn.disabled = true;
        btn.textContent = 'Connecting...';
        feedback.innerHTML = '';

        try {
          const created = await apiClient.connectDatabase({
            db_type: document.getElementById('db-type').value,
            host: document.getElementById('db-host').value.trim(),
            port: Number(document.getElementById('db-port').value),
            database_name: document.getElementById('db-name').value.trim(),
            username: document.getElementById('db-user').value.trim(),
            password: document.getElementById('db-pass').value,
            query_or_table: document.getElementById('db-query').value.trim(),
            name: document.getElementById('db-ds-name').value.trim(),
          });
          await refreshDatasets();
          setSelectedDataset(created);
          window.dispatchEvent(new CustomEvent('sherlock:dataset-changed'));
          showToast(`Synced external dataset "${created.name}"`, 'success');
          render();
        } catch (err) {
          feedback.innerHTML = `<div class="alert alert-error">${icon('alert')}<span>${escapeHtml(err.message)}</span></div>`;
          btn.disabled = false;
          btn.textContent = 'Connect & Sync Snapshot';
        }
      });
    }

    container.querySelectorAll('[data-ds-use]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = datasets.find((d) => d.id === btn.getAttribute('data-ds-use'));
        if (target) {
          setSelectedDataset(target);
          window.dispatchEvent(new CustomEvent('sherlock:dataset-changed'));
          showToast(`Active dataset switched to "${target.name}"`, 'info');
          render();
        }
      });
    });

    container.querySelectorAll('[data-ds-profile]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = datasets.find((d) => d.id === btn.getAttribute('data-ds-profile'));
        if (target) {
          setSelectedDataset(target);
          window.dispatchEvent(new CustomEvent('sherlock:dataset-changed'));
          onNavigate('profiling');
        }
      });
    });

    container.querySelectorAll('[data-ds-preview]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-ds-preview');
        openModal('Dataset Sample Preview', `<p class="muted-text text-sm">Loading first 50 rows...</p>`, true);
        try {
          const preview = await apiClient.getDatasetPreview(id);
          const cols = preview.columns || [];
          const rows = preview.sample_rows || [];
          const modalBody = document.getElementById('modal-body');
          if (modalBody) {
            modalBody.innerHTML = `
              <div class="flex flex-wrap gap-2 mb-3">
                <span class="badge badge-brand">${escapeHtml(preview.name)}</span>
                <span class="badge badge-neutral">${preview.row_count.toLocaleString()} total rows</span>
                <span class="badge badge-neutral">Showing top ${rows.length}</span>
              </div>
              <div class="table-wrap" style="max-height:460px;overflow:auto;">
                <table class="data-table">
                  <thead>
                    <tr>${cols.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}</tr>
                  </thead>
                  <tbody>
                    ${rows.map((r) => `
                      <tr>${cols.map((c) => `<td>${escapeHtml(r[c] ?? 'NULL')}</td>`).join('')}</tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            `;
          }
        } catch (err) {
          const modalBody = document.getElementById('modal-body');
          if (modalBody) modalBody.innerHTML = `<div class="alert alert-error">${escapeHtml(err.message)}</div>`;
        }
      });
    });

    container.querySelectorAll('[data-ds-delete]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-ds-delete');
        if (!window.confirm('Delete this dataset metadata record?')) return;
        try {
          await apiClient.deleteDataset(id);
          await refreshDatasets();
          window.dispatchEvent(new CustomEvent('sherlock:dataset-changed'));
          showToast('Dataset deleted.', 'success');
          render();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });
  };

  render();
}
