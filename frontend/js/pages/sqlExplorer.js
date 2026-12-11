import { apiClient } from '../api.js';
import { store } from '../state.js';
import { escapeHtml, formatNumber, icon, showToast } from '../icons.js';

export async function renderSQLExplorerPage(container, { onNavigate }) {
  const ds = store.selectedDataset;
  if (!ds) {
    container.innerHTML = `
      <div class="empty-state">
        <h3 class="font-bold mb-2">No Active Dataset Selected</h3>
        <p class="mb-4">Select or upload a dataset first to inspect schemas and execute SQL.</p>
        <button type="button" class="btn btn-primary" id="sql-go-ds">Go to Dataset Management</button>
      </div>
    `;
    document.getElementById('sql-go-ds').onclick = () => onNavigate('datasets');
    return;
  }

  let schemaInfo = null;
  let queryText = `SELECT * FROM ${ds.table_name} LIMIT 50;`;
  let queryResult = null;
  let queryError = '';
  let isRunning = false;

  try {
    schemaInfo = await apiClient.getTableSchema(ds.id);
  } catch (err) {
    queryError = err.message;
  }

  const render = () => {
    const cols = schemaInfo?.columns || [];
    const resCols = queryResult?.columns || [];
    const resRows = queryResult?.rows || [];

    container.innerHTML = `
      <div class="fade-in">
        <div class="page-header">
          <div>
            <h1 class="page-title">${icon('code')} Safe SQL Query Explorer</h1>
            <p class="page-subtitle">AST-validated DuckDB SQL execution on <strong>${escapeHtml(ds.name)}</strong>. Read-only access enforced.</p>
          </div>
          <span class="badge badge-success">${icon('shield')} AST DDL/DML Protection Active</span>
        </div>

        <div class="grid grid-1-2">
          <div class="card">
            <h3 class="section-title">${icon('database')} Table Schema</h3>
            <div class="text-xs muted-text mb-2">
              Table: <code class="mono font-semibold">${escapeHtml(ds.table_name)}</code> (${cols.length} cols)
            </div>
            <p class="text-xs muted-text mb-3">Click any column to insert it at the end of your query:</p>
            <div class="flex flex-col gap-1" style="max-height:420px;overflow-y:auto;">
              ${cols.map((c) => `
                <button type="button" class="btn btn-secondary btn-sm justify-between" data-insert-col="${escapeHtml(c.name)}" style="font-family:'JetBrains Mono',monospace;">
                  <span style="overflow:hidden;text-overflow:ellipsis;">${escapeHtml(c.name)}</span>
                  <span class="badge badge-neutral" style="font-size:10px;">${escapeHtml(c.type)}</span>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="flex flex-col gap-4">
            <div class="card">
              <div class="flex items-center justify-between flex-wrap gap-2 mb-3">
                <div class="flex items-center gap-2">
                  <button type="button" class="btn btn-secondary btn-sm" id="sql-sample-all">SELECT * (50)</button>
                  <button type="button" class="btn btn-secondary btn-sm" id="sql-sample-count">COUNT(*)</button>
                </div>
                <button type="button" class="btn btn-primary btn-sm" id="sql-run-btn" ${isRunning ? 'disabled' : ''}>
                  ${isRunning ? `${icon('refresh', 'spin')} Running...` : `${icon('play')} Execute SQL (Ctrl+Enter)`}
                </button>
              </div>
              <textarea class="sql-editor" id="sql-textarea">${escapeHtml(queryText)}</textarea>
            </div>

            ${queryError ? `<div class="alert alert-error">${icon('alert')}<span>${escapeHtml(queryError)}</span></div>` : ''}

            ${queryResult ? `
              <div class="card">
                <div class="flex items-center justify-between flex-wrap gap-2 mb-3">
                  <div class="flex items-center gap-2">
                    <span class="badge badge-brand">${queryResult.row_count} rows</span>
                    <span class="badge badge-neutral">${icon('clock')} ${Number(queryResult.execution_time_ms).toFixed(2)} ms</span>
                    ${queryResult.is_truncated ? '<span class="badge badge-warning">Truncated</span>' : ''}
                  </div>
                  ${resRows.length > 0 ? `
                    <button type="button" class="btn btn-secondary btn-sm" id="sql-export-csv">
                      ${icon('download')} Export CSV
                    </button>
                  ` : ''}
                </div>
                <div class="table-wrap" style="max-height:380px;overflow:auto;">
                  <table class="data-table">
                    <thead>
                      <tr>${resCols.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}</tr>
                    </thead>
                    <tbody>
                      ${resRows.map((r) => `
                        <tr>${resCols.map((c) => `<td>${typeof r[c] === 'number' ? formatNumber(r[c]) : escapeHtml(r[c] ?? 'NULL')}</td>`).join('')}</tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    `;

    const textarea = document.getElementById('sql-textarea');
    textarea.addEventListener('input', () => { queryText = textarea.value; });
    textarea.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        executeCurrentSql();
      }
    });

    document.getElementById('sql-run-btn').onclick = executeCurrentSql;
    document.getElementById('sql-sample-all').onclick = () => {
      queryText = `SELECT * FROM ${ds.table_name} LIMIT 50;`;
      textarea.value = queryText;
    };
    document.getElementById('sql-sample-count').onclick = () => {
      queryText = `SELECT COUNT(*) AS total_rows FROM ${ds.table_name};`;
      textarea.value = queryText;
    };

    container.querySelectorAll('[data-insert-col]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const col = btn.getAttribute('data-insert-col');
        queryText = `${textarea.value} "${col}"`;
        textarea.value = queryText;
        textarea.focus();
      });
    });

    const csvBtn = document.getElementById('sql-export-csv');
    if (csvBtn && queryResult) {
      csvBtn.onclick = () => {
        const csvLines = [
          resCols.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','),
          ...resRows.map((r) => resCols.map((c) => `"${String(r[c] ?? '').replace(/"/g, '""')}"`).join(',')),
        ];
        const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${ds.table_name}_query_result.csv`;
        a.click();
        URL.revokeObjectURL(url);
      };
    }
  };

  async function executeCurrentSql() {
    if (isRunning) return;
    isRunning = true;
    queryError = '';
    render();
    try {
      queryResult = await apiClient.executeQuery(ds.id, queryText, 500);
      showToast(`Query executed in ${Number(queryResult.execution_time_ms).toFixed(1)} ms`, 'success');
    } catch (err) {
      queryError = err.message;
      queryResult = null;
    } finally {
      isRunning = false;
      render();
    }
  }

  render();
}
