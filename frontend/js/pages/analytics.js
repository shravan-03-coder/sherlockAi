import { apiClient } from '../api.js';
import { store } from '../state.js';
import { escapeHtml, formatNumber, icon, showToast } from '../icons.js';
import { renderInteractiveChartHtml, mountInteractiveChart } from '../charts.js';

export async function renderAnalyticsPage(container, { onNavigate }) {
  const ds = store.selectedDataset;
  if (!ds) {
    container.innerHTML = `
      <div class="empty-state">
        <h3 class="font-bold mb-2">No Active Dataset Selected</h3>
        <p class="mb-4">Select or upload a dataset to run statistical modeling and ML analytics.</p>
        <button type="button" class="btn btn-primary" id="an-go-ds">Go to Dataset Management</button>
      </div>
    `;
    document.getElementById('an-go-ds').onclick = () => onNavigate('datasets');
    return;
  }

  let schemaCols = [];
  try {
    const schema = await apiClient.getTableSchema(ds.id);
    schemaCols = schema.columns || [];
  } catch {}

  const numericCols = schemaCols
    .filter((c) => /int|float|double|decimal|number/i.test(c.type) && !/bool/i.test(c.type))
    .map((c) => c.name);
  const dateCandidates = schemaCols.filter((c) => /date|time|month|year|day|created/i.test(c.name) || /datetime/i.test(c.type)).map((c) => c.name);

  let activeTab = 'stats'; // stats | forecast | anomalies | clustering
  let resultData = null;
  let errorMsg = '';
  let isLoading = false;

  let forecastTimeCol = dateCandidates[0] || schemaCols[0]?.name || '';
  let forecastValueCol = numericCols[0] || schemaCols[1]?.name || '';
  let forecastHorizon = 6;
  let anomalyContamination = 0.05;
  let nClusters = 3;

  const loadDescriptiveStats = async () => {
    isLoading = true;
    errorMsg = '';
    render();
    try {
      resultData = await apiClient.getDescriptiveStats(ds.id);
    } catch (err) {
      errorMsg = err.message;
    } finally {
      isLoading = false;
      render();
    }
  };

  const render = () => {
    container.innerHTML = `
      <div class="fade-in">
        <div class="page-header">
          <div>
            <h1 class="page-title">${icon('lineChart')} Advanced Analytics &amp; ML Engine</h1>
            <p class="page-subtitle">Deterministic statistical summaries, regression forecasting, Isolation Forest anomalies, and KMeans segmentation on <strong>${escapeHtml(ds.name)}</strong>.</p>
          </div>
          <div class="tabs">
            <button type="button" class="tab-btn ${activeTab === 'stats' ? 'active' : ''}" data-an-tab="stats">Descriptive Stats</button>
            <button type="button" class="tab-btn ${activeTab === 'forecast' ? 'active' : ''}" data-an-tab="forecast">Trend Forecast</button>
            <button type="button" class="tab-btn ${activeTab === 'anomalies' ? 'active' : ''}" data-an-tab="anomalies">Anomaly Detection</button>
            <button type="button" class="tab-btn ${activeTab === 'clustering' ? 'active' : ''}" data-an-tab="clustering">KMeans Clustering</button>
          </div>
        </div>

        ${errorMsg ? `<div class="alert alert-error">${icon('alert')}<span>${escapeHtml(errorMsg)}</span></div>` : ''}

        <div id="an-panel">
          ${renderPanelContent()}
        </div>
      </div>
    `;

    container.querySelectorAll('[data-an-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.getAttribute('data-an-tab');
        resultData = null;
        errorMsg = '';
        if (activeTab === 'stats') {
          loadDescriptiveStats();
        } else {
          render();
        }
      });
    });

    bindPanelEvents();
  };

  function renderPanelContent() {
    if (isLoading) {
      return `
        <div class="card flex flex-col items-center justify-center" style="padding:56px;">
          <div class="brand-logo-sm spin mb-3">S</div>
          <p class="muted-text">Running Scikit-learn &amp; NumPy analytical computation...</p>
        </div>
      `;
    }

    if (activeTab === 'stats') {
      const entries = resultData ? Object.entries(resultData) : [];
      return `
        <div class="card">
          <div class="flex items-center justify-between mb-4">
            <h3 class="section-title" style="margin-bottom:0;">Descriptive Statistics Matrix</h3>
            <button type="button" class="btn btn-secondary btn-sm" id="an-run-stats">${icon('refresh')} Recompute</button>
          </div>
          ${entries.length === 0 ? `<div class="empty-state">No numeric features available for summary statistics.</div>` : `
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Feature</th>
                    <th>Count</th>
                    <th>Mean</th>
                    <th>Std Dev</th>
                    <th>Min</th>
                    <th>P25</th>
                    <th>Median</th>
                    <th>P75</th>
                    <th>Max</th>
                    <th>Skew</th>
                  </tr>
                </thead>
                <tbody>
                  ${entries.map(([col, s]) => `
                    <tr>
                      <td class="font-semibold mono text-xs">${escapeHtml(col)}</td>
                      <td>${s.count.toLocaleString()}</td>
                      <td class="mono">${formatNumber(s.mean)}</td>
                      <td class="mono">${formatNumber(s.std)}</td>
                      <td class="mono">${formatNumber(s.min)}</td>
                      <td class="mono">${formatNumber(s.p25)}</td>
                      <td class="mono font-bold">${formatNumber(s.median)}</td>
                      <td class="mono">${formatNumber(s.p75)}</td>
                      <td class="mono">${formatNumber(s.max)}</td>
                      <td class="mono">${formatNumber(s.skew)}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      `;
    }

    if (activeTab === 'forecast') {
      const combinedChart = resultData ? {
        chart_type: 'line',
        title: `Time-Series Forecast: ${resultData.value_column} (+${resultData.forecast_periods} periods)`,
        x_axis: 'date',
        y_axis: 'actual',
        secondary_y: 'forecast',
        series_name: 'Actual',
        data: [
          ...(resultData.history || []).map((h) => ({ date: h.date, actual: h.actual, forecast: h.trend })),
          ...(resultData.forecast || []).map((f) => ({ date: f.date, actual: null, forecast: f.forecast })),
        ],
      } : null;

      return `
        <div class="card mb-4">
          <form id="an-forecast-form" class="grid grid-4 items-end">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Datetime Column</label>
              <select class="select" id="an-fc-time">
                ${schemaCols.map((c) => `<option value="${escapeHtml(c.name)}" ${c.name === forecastTimeCol ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Target Metric</label>
              <select class="select" id="an-fc-val">
                ${(numericCols.length ? numericCols : schemaCols.map((c) => c.name)).map((col) => `<option value="${escapeHtml(col)}" ${col === forecastValueCol ? 'selected' : ''}>${escapeHtml(col)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Forecast Horizon (Periods)</label>
              <input type="number" class="input" id="an-fc-horizon" min="1" max="24" value="${forecastHorizon}" />
            </div>
            <button type="submit" class="btn btn-primary">${icon('play')} Run Forecast</button>
          </form>
        </div>

        ${resultData ? `
          <div class="grid grid-4 mb-4">
            <div class="card kpi-card"><div class="kpi-label">Model R²</div><div class="kpi-value">${resultData.model_metrics.r2_score}</div></div>
            <div class="card kpi-card"><div class="kpi-label">Mean Absolute Error</div><div class="kpi-value">${formatNumber(resultData.model_metrics.mae)}</div></div>
            <div class="card kpi-card"><div class="kpi-label">Trend Slope</div><div class="kpi-value">${formatNumber(resultData.model_metrics.trend_slope)}</div></div>
            <div class="card kpi-card"><div class="kpi-label">Period Growth</div><div class="kpi-value">${resultData.model_metrics.period_growth_rate_pct}%</div></div>
          </div>
          ${renderInteractiveChartHtml(combinedChart, 'an-forecast-chart')}
        ` : `<div class="empty-state">Select a time column and numeric target above to forecast future performance.</div>`}
      `;
    }

    if (activeTab === 'anomalies') {
      const sample = resultData?.sample_anomalies || [];
      const sampleCols = sample.length ? Object.keys(sample[0]) : [];
      const anomalyChart = sample.length ? {
        chart_type: 'bar',
        title: 'Top Detected Anomalies by Severity Score (Isolation Forest)',
        x_axis: 'row_index',
        y_axis: 'severity_score',
        series_name: 'Anomaly Severity',
        data: sample.map((s) => ({ row_index: `Row #${s.row_index}`, severity_score: s.severity_score })),
      } : null;

      return `
        <div class="card mb-4">
          <form id="an-anomaly-form" class="flex items-end gap-4 flex-wrap">
            <div class="form-group" style="margin-bottom:0;min-width:220px;">
              <label class="form-label">Contamination Rate (0.01 - 0.25)</label>
              <input type="number" step="0.01" min="0.01" max="0.25" class="input" id="an-contam" value="${anomalyContamination}" />
            </div>
            <button type="submit" class="btn btn-primary">${icon('play')} Detect Anomalies (Isolation Forest)</button>
          </form>
        </div>

        ${resultData ? `
          <div class="grid grid-3 mb-4">
            <div class="card"><div class="kpi-label">Evaluated Rows</div><div class="kpi-value">${resultData.total_evaluated_rows.toLocaleString()}</div></div>
            <div class="card"><div class="kpi-label">Anomalies Flagged</div><div class="kpi-value" style="color:var(--rose);">${resultData.anomaly_count}</div></div>
            <div class="card"><div class="kpi-label">Anomaly Rate</div><div class="kpi-value">${resultData.anomaly_percentage}%</div></div>
          </div>
          ${anomalyChart ? `<div class="mb-4">${renderInteractiveChartHtml(anomalyChart, 'an-anomaly-chart')}</div>` : ''}
          <div class="card">
            <h3 class="section-title">Flagged Outlier Records</h3>
            <div class="table-wrap" style="max-height:360px;overflow:auto;">
              <table class="data-table">
                <thead><tr>${sampleCols.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead>
                <tbody>
                  ${sample.map((r) => `<tr>${sampleCols.map((c) => `<td class="mono text-xs">${formatNumber(r[c])}</td>`).join('')}</tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>
        ` : `<div class="empty-state">Run multivariate Isolation Forest anomaly detection across numeric features.</div>`}
      `;
    }

    // Clustering
    const clusters = resultData?.clusters || [];
    const clusterChart = clusters.length ? {
      chart_type: 'pie',
      title: 'KMeans Cluster Population Distribution',
      x_axis: 'name',
      y_axis: 'size',
      series_name: 'Cluster Size',
      data: clusters.map((c) => ({ name: `Cluster ${c.cluster_id + 1}`, size: c.size })),
    } : null;

    return `
      <div class="card mb-4">
        <form id="an-cluster-form" class="flex items-end gap-4 flex-wrap">
          <div class="form-group" style="margin-bottom:0;min-width:220px;">
            <label class="form-label">Number of Segments (K)</label>
            <input type="number" min="2" max="10" class="input" id="an-k-clusters" value="${nClusters}" />
          </div>
          <button type="submit" class="btn btn-primary">${icon('play')} Run KMeans Segmentation</button>
        </form>
      </div>

      ${resultData ? `
        <div class="grid grid-3 mb-4">
          <div class="card"><div class="kpi-label">Clusters (K)</div><div class="kpi-value">${resultData.n_clusters}</div></div>
          <div class="card"><div class="kpi-label">Silhouette Score</div><div class="kpi-value" style="color:var(--emerald);">${resultData.silhouette_score}</div></div>
          <div class="card"><div class="kpi-label">Features Clustered</div><div class="kpi-value">${(resultData.features || []).length}</div></div>
        </div>
        ${clusterChart ? `<div class="mb-4">${renderInteractiveChartHtml(clusterChart, 'an-cluster-chart')}</div>` : ''}
        <div class="grid grid-3">
          ${clusters.map((c) => `
            <div class="card">
              <div class="flex items-center justify-between mb-2">
                <span class="font-bold">Segment #${c.cluster_id + 1}</span>
                <span class="badge badge-brand">${c.size} rows (${c.percentage}%)</span>
              </div>
              <div class="flex flex-col gap-1 text-xs">
                ${Object.entries(c.means || {}).map(([k, v]) => `
                  <div class="flex justify-between">
                    <span class="muted-text mono">${escapeHtml(k)}</span>
                    <span class="font-semibold mono">${formatNumber(v)}</span>
                  </div>
                `).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      ` : `<div class="empty-state">Choose cluster count K and click Run KMeans Segmentation to group records automatically.</div>`}
    `;
  }

  function bindPanelEvents() {
    const runStatsBtn = document.getElementById('an-run-stats');
    if (runStatsBtn) runStatsBtn.onclick = loadDescriptiveStats;

    const fcForm = document.getElementById('an-forecast-form');
    if (fcForm) {
      fcForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        forecastTimeCol = document.getElementById('an-fc-time').value;
        forecastValueCol = document.getElementById('an-fc-val').value;
        forecastHorizon = Number(document.getElementById('an-fc-horizon').value || 6);
        isLoading = true;
        errorMsg = '';
        render();
        try {
          resultData = await apiClient.getTrendForecast(ds.id, forecastTimeCol, forecastValueCol, forecastHorizon);
          showToast('Trend forecast computed.', 'success');
        } catch (err) {
          errorMsg = err.message;
        } finally {
          isLoading = false;
          render();
        }
      });
    }

    const anomForm = document.getElementById('an-anomaly-form');
    if (anomForm) {
      anomForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        anomalyContamination = Number(document.getElementById('an-contam').value || 0.05);
        isLoading = true;
        errorMsg = '';
        render();
        try {
          resultData = await apiClient.getAnomalies(ds.id, null, anomalyContamination);
          showToast(`Detected ${resultData.anomaly_count} anomalies.`, 'success');
        } catch (err) {
          errorMsg = err.message;
        } finally {
          isLoading = false;
          render();
        }
      });
    }

    const clusterForm = document.getElementById('an-cluster-form');
    if (clusterForm) {
      clusterForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        nClusters = Number(document.getElementById('an-k-clusters').value || 3);
        isLoading = true;
        errorMsg = '';
        render();
        try {
          resultData = await apiClient.getClustering(ds.id, null, nClusters);
          showToast(`Segmented dataset into ${nClusters} clusters.`, 'success');
        } catch (err) {
          errorMsg = err.message;
        } finally {
          isLoading = false;
          render();
        }
      });
    }

    if (activeTab === 'forecast' && resultData) {
      const combinedChart = {
        chart_type: 'line',
        title: `Time-Series Forecast: ${resultData.value_column}`,
        x_axis: 'date',
        y_axis: 'actual',
        secondary_y: 'forecast',
        series_name: 'Actual',
        data: [
          ...(resultData.history || []).map((h) => ({ date: h.date, actual: h.actual, forecast: h.trend })),
          ...(resultData.forecast || []).map((f) => ({ date: f.date, actual: null, forecast: f.forecast })),
        ],
      };
      mountInteractiveChart(combinedChart, 'an-forecast-chart');
    } else if (activeTab === 'anomalies' && resultData?.sample_anomalies?.length) {
      const anomalyChart = {
        chart_type: 'bar',
        title: 'Top Detected Anomalies by Severity Score',
        x_axis: 'row_index',
        y_axis: 'severity_score',
        series_name: 'Anomaly Severity',
        data: resultData.sample_anomalies.map((s) => ({ row_index: `Row #${s.row_index}`, severity_score: s.severity_score })),
      };
      mountInteractiveChart(anomalyChart, 'an-anomaly-chart');
    } else if (activeTab === 'clustering' && resultData?.clusters?.length) {
      const clusterChart = {
        chart_type: 'pie',
        title: 'KMeans Cluster Population Distribution',
        x_axis: 'name',
        y_axis: 'size',
        series_name: 'Cluster Size',
        data: resultData.clusters.map((c) => ({ name: `Cluster ${c.cluster_id + 1}`, size: c.size })),
      };
      mountInteractiveChart(clusterChart, 'an-cluster-chart');
    }
  }

  loadDescriptiveStats();
}
