import { escapeHtml, formatNumber, icon } from './icons.js';

const PALETTE = [
  '#6366f1',
  '#06b6d4',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#8b5cf6',
  '#14b8a6',
  '#ef4444',
];

const chartInstances = new Map();

export function destroyChart(canvasId) {
  if (chartInstances.has(canvasId)) {
    try {
      chartInstances.get(canvasId).destroy();
    } catch {}
    chartInstances.delete(canvasId);
  }
}

export function renderInteractiveChartHtml(chartConfig, uniqueId) {
  if (!chartConfig || !Array.isArray(chartConfig.data) || chartConfig.data.length === 0) {
    return `<div class="empty-state text-sm">No chart data points returned for visualization.</div>`;
  }

  const rows = chartConfig.data;
  const cols = Object.keys(rows[0] || {});

  return `
    <div class="chart-box" id="chart-box-${uniqueId}">
      <div class="flex items-center justify-between flex-wrap gap-2 mb-3">
        <div>
          <h4 class="font-bold text-sm">${escapeHtml(chartConfig.title || 'Analytical Visualization')}</h4>
          <p class="text-xs muted-text">
            Type: <span class="mono">${escapeHtml(chartConfig.chart_type || 'bar')}</span> •
            ${escapeHtml(chartConfig.x_axis || 'Category')} vs ${escapeHtml(chartConfig.y_axis || 'Value')}
          </p>
        </div>
        <div class="flex items-center gap-2">
          <select class="select btn-sm" style="width:auto;padding:4px 8px;" data-chart-type-switch="${uniqueId}">
            <option value="bar" ${chartConfig.chart_type === 'bar' ? 'selected' : ''}>Bar</option>
            <option value="line" ${chartConfig.chart_type === 'line' ? 'selected' : ''}>Line</option>
            <option value="area" ${chartConfig.chart_type === 'area' ? 'selected' : ''}>Area</option>
            <option value="pie" ${chartConfig.chart_type === 'pie' ? 'selected' : ''}>Pie</option>
          </select>
          <button type="button" class="btn btn-secondary btn-sm" data-chart-toggle="${uniqueId}">
            ${icon('eye')} Table View
          </button>
        </div>
      </div>

      <div class="chart-canvas-wrap" id="chart-view-${uniqueId}">
        <canvas id="canvas-${uniqueId}"></canvas>
      </div>

      <div class="table-wrap" id="table-view-${uniqueId}" style="display:none;max-height:310px;overflow:auto;">
        <table class="data-table">
          <thead>
            <tr>${cols.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}</tr>
          </thead>
          <tbody>
            ${rows.slice(0, 50).map((r) => `
              <tr>${cols.map((c) => `<td>${typeof r[c] === 'number' ? formatNumber(r[c]) : escapeHtml(r[c])}</td>`).join('')}</tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

export function mountInteractiveChart(chartConfig, uniqueId) {
  if (!chartConfig || !Array.isArray(chartConfig.data) || chartConfig.data.length === 0) return;

  const canvas = document.getElementById(`canvas-${uniqueId}`);
  const toggleBtn = document.querySelector(`[data-chart-toggle="${uniqueId}"]`);
  const typeSelect = document.querySelector(`[data-chart-type-switch="${uniqueId}"]`);
  const chartView = document.getElementById(`chart-view-${uniqueId}`);
  const tableView = document.getElementById(`table-view-${uniqueId}`);

  if (!canvas) return;

  let currentConfig = { ...chartConfig };
  drawChartOnCanvas(canvas, currentConfig, uniqueId);

  if (toggleBtn && chartView && tableView) {
    let showingTable = false;
    toggleBtn.addEventListener('click', () => {
      showingTable = !showingTable;
      chartView.style.display = showingTable ? 'none' : 'block';
      tableView.style.display = showingTable ? 'block' : 'none';
      toggleBtn.innerHTML = showingTable ? `${icon('lineChart')} Chart View` : `${icon('eye')} Table View`;
    });
  }

  if (typeSelect) {
    typeSelect.addEventListener('change', (e) => {
      currentConfig = { ...currentConfig, chart_type: e.target.value };
      drawChartOnCanvas(canvas, currentConfig, uniqueId);
    });
  }
}

export function drawChartOnCanvas(canvas, chartConfig, uniqueId) {
  destroyChart(uniqueId);

  const rows = chartConfig.data || [];
  if (!rows.length) return;

  const xKey = chartConfig.x_axis && rows[0][chartConfig.x_axis] !== undefined
    ? chartConfig.x_axis
    : Object.keys(rows[0])[0];

  const yKey = chartConfig.y_axis && rows[0][chartConfig.y_axis] !== undefined
    ? chartConfig.y_axis
    : (Object.keys(rows[0]).find((k) => k !== xKey && typeof rows[0][k] === 'number') || Object.keys(rows[0])[1] || xKey);

  const labels = rows.map((r) => String(r[xKey] ?? ''));
  const values = rows.map((r) => Number(r[yKey] ?? 0));
  const rawType = (chartConfig.chart_type || 'bar').toLowerCase();
  const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
  const textColor = isDark ? '#94a3b8' : '#475569';
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.12)' : 'rgba(15, 23, 42, 0.08)';

  if (typeof window.Chart !== 'undefined') {
    const chartType = rawType === 'area' ? 'line' : (['bar', 'line', 'pie', 'doughnut', 'scatter'].includes(rawType) ? rawType : 'bar');

    const extraSeriesKey = chartConfig.secondary_y;
    const datasets = [{
      label: chartConfig.series_name || yKey,
      data: chartType === 'scatter'
        ? rows.map((r, i) => ({ x: Number(r[xKey] ?? i), y: Number(r[yKey] ?? 0) }))
        : values,
      backgroundColor: chartType === 'pie' || chartType === 'doughnut'
        ? labels.map((_, i) => PALETTE[i % PALETTE.length])
        : (rawType === 'area' ? 'rgba(99, 102, 241, 0.25)' : 'rgba(99, 102, 241, 0.78)'),
      borderColor: chartType === 'pie' || chartType === 'doughnut' ? (isDark ? '#111827' : '#ffffff') : '#6366f1',
      borderWidth: chartType === 'line' || rawType === 'area' ? 2.5 : 1.5,
      borderRadius: chartType === 'bar' ? 6 : 0,
      fill: rawType === 'area',
      tension: 0.32,
      pointRadius: chartType === 'line' || rawType === 'area' ? 3.5 : 4,
    }];

    if (extraSeriesKey && rows[0][extraSeriesKey] !== undefined) {
      datasets.push({
        label: extraSeriesKey,
        data: rows.map((r) => (r[extraSeriesKey] === null || r[extraSeriesKey] === undefined ? null : Number(r[extraSeriesKey]))),
        borderColor: '#22d3ee',
        backgroundColor: 'rgba(34, 211, 238, 0.2)',
        borderDash: [6, 4],
        borderWidth: 2,
        tension: 0.3,
        fill: false,
      });
    }

    const instance = new window.Chart(canvas.getContext('2d'), {
      type: chartType,
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: textColor, font: { size: 11 } } },
          tooltip: { mode: 'index', intersect: false },
        },
        scales: (chartType === 'pie' || chartType === 'doughnut') ? {} : {
          x: { ticks: { color: textColor, maxRotation: 40, font: { size: 11 } }, grid: { color: gridColor } },
          y: { ticks: { color: textColor, font: { size: 11 } }, grid: { color: gridColor } },
        },
      },
    });
    chartInstances.set(uniqueId, instance);
    return;
  }

  // Pure Canvas Fallback if Chart.js CDN is unreachable offline
  const ctx = canvas.getContext('2d');
  const width = canvas.parentElement?.clientWidth || 560;
  const height = 290;
  canvas.width = width;
  canvas.height = height;
  ctx.clearRect(0, 0, width, height);

  const maxVal = Math.max(...values, 1);
  const pad = 42;
  const plotW = width - pad * 2;
  const plotH = height - pad * 2;
  const barW = Math.max(12, Math.min(48, plotW / Math.max(values.length, 1) - 10));

  ctx.strokeStyle = gridColor;
  ctx.beginPath();
  ctx.moveTo(pad, pad);
  ctx.lineTo(pad, height - pad);
  ctx.lineTo(width - pad, height - pad);
  ctx.stroke();

  values.forEach((v, i) => {
    const x = pad + 10 + i * (plotW / values.length);
    const barH = Math.max(2, (v / maxVal) * plotH);
    const y = height - pad - barH;
    ctx.fillStyle = PALETTE[i % PALETTE.length];
    ctx.fillRect(x, y, barW, barH);
    ctx.fillStyle = textColor;
    ctx.font = '10px Inter, sans-serif';
    ctx.fillText(labels[i].slice(0, 8), x, height - pad + 14);
  });
}
