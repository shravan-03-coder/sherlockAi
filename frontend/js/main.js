document.addEventListener('DOMContentLoaded', () => {
  const sidebar = document.getElementById('app-sidebar');
  const toggleBtn = document.getElementById('toggle-sidebar-btn');
  if (sidebar && toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      if (window.innerWidth <= 768) {
        sidebar.classList.toggle('mobile-open');
      } else {
        sidebar.classList.toggle('collapsed');
      }
    });
  }

  const demoBtn = document.getElementById('fill-demo-btn');
  if (demoBtn) {
    demoBtn.addEventListener('click', () => {
      const emailInput = document.getElementById('auth-email');
      const passInput = document.getElementById('auth-password');
      if (emailInput) emailInput.value = 'admin@sherlock.ai';
      if (passInput) passInput.value = 'SherlockAdmin2026!';
    });
  }

  const dropzone = document.getElementById('upload-dropzone');
  const fileInput = document.getElementById('ds-file-input');
  const fileLabel = document.getElementById('dropzone-filename');
  const customName = document.getElementById('ds-custom-name');
  if (dropzone && fileInput) {
    const applyFile = (file) => {
      if (!file) return;
      if (fileLabel) fileLabel.textContent = `${file.name} (${Math.round(file.size / 1024)} KB)`;
      if (customName && !customName.value) customName.value = file.name;
    };
    dropzone.addEventListener('click', () => fileInput.click());
    dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('dragover'); });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('dragover');
      if (e.dataTransfer.files && e.dataTransfer.files[0]) {
        fileInput.files = e.dataTransfer.files;
        applyFile(e.dataTransfer.files[0]);
      }
    });
    fileInput.addEventListener('change', () => applyFile(fileInput.files[0]));
  }

  const dbTypeSel = document.getElementById('db-type-select');
  const dbPortInput = document.getElementById('db-port-input');
  if (dbTypeSel && dbPortInput) {
    dbTypeSel.addEventListener('change', () => {
      dbPortInput.value = dbTypeSel.value === 'mysql' ? '3306' : '5432';
    });
  }

  const sqlTextarea = document.getElementById('sql-textarea');
  const sqlForm = document.getElementById('sql-form');
  if (sqlTextarea) {
    sqlTextarea.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && sqlForm) {
        e.preventDefault();
        sqlForm.submit();
      }
    });
    document.querySelectorAll('[data-insert-col]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sqlTextarea.value = `${sqlTextarea.value} "${btn.getAttribute('data-insert-col')}"`;
        sqlTextarea.focus();
      });
    });
    const allBtn = document.getElementById('sql-sample-all');
    const countBtn = document.getElementById('sql-sample-count');
    if (allBtn) allBtn.addEventListener('click', () => { sqlTextarea.value = `SELECT * FROM ${allBtn.dataset.table} LIMIT 50;`; });
    if (countBtn) countBtn.addEventListener('click', () => { sqlTextarea.value = `SELECT COUNT(*) AS total_rows FROM ${countBtn.dataset.table};`; });
  }

  const aiForm = document.getElementById('ai-investigate-form');
  const aiSubmit = document.getElementById('ai-submit-btn');
  if (aiForm && aiSubmit) {
    aiForm.addEventListener('submit', () => {
      aiSubmit.disabled = true;
      aiSubmit.textContent = 'Investigating...';
    });
  }

  document.querySelectorAll('[data-chart-widget]').forEach((widget) => {
    const toggle = widget.querySelector('[data-chart-toggle]');
    const canvasWrap = widget.querySelector('.chart-canvas-wrap');
    const tableWrap = widget.querySelector('.chart-table-wrap');
    if (toggle && canvasWrap && tableWrap) {
      let showTable = false;
      toggle.addEventListener('click', () => {
        showTable = !showTable;
        canvasWrap.style.display = showTable ? 'none' : 'block';
        tableWrap.style.display = showTable ? 'block' : 'none';
        toggle.textContent = showTable ? 'Chart View' : 'Table View';
      });
    }
  });

  const palette = ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];
  const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
  const textColor = isDark ? '#94a3b8' : '#475569';
  const gridColor = isDark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.08)';

  document.querySelectorAll('.sherlock-chart-canvas').forEach((canvas) => {
    try {
      const cfg = JSON.parse(canvas.getAttribute('data-chart-json') || '{}');
      const rows = cfg.data || [];
      if (!rows.length) return;
      const xKey = cfg.x_axis && rows[0][cfg.x_axis] !== undefined ? cfg.x_axis : Object.keys(rows[0])[0];
      const yKey = cfg.y_axis && rows[0][cfg.y_axis] !== undefined ? cfg.y_axis : (Object.keys(rows[0]).find((k) => k !== xKey && typeof rows[0][k] === 'number') || Object.keys(rows[0])[1] || xKey);
      const labels = rows.map((r) => String(r[xKey] ?? ''));
      const values = rows.map((r) => Number(r[yKey] ?? 0));
      const rawType = (cfg.chart_type || 'bar').toLowerCase();

      if (typeof window.Chart !== 'undefined') {
        const chartType = rawType === 'area' ? 'line' : (['bar', 'line', 'pie', 'doughnut', 'scatter'].includes(rawType) ? rawType : 'bar');
        const datasets = [{
          label: cfg.series_name || yKey,
          data: values,
          backgroundColor: chartType === 'pie' ? labels.map((_, i) => palette[i % palette.length]) : (rawType === 'area' ? 'rgba(99,102,241,0.25)' : 'rgba(99,102,241,0.8)'),
          borderColor: chartType === 'pie' ? (isDark ? '#111827' : '#ffffff') : '#6366f1',
          borderWidth: chartType === 'line' || rawType === 'area' ? 2.5 : 1.5,
          fill: rawType === 'area',
          tension: 0.3,
        }];
        if (cfg.secondary_y && rows[0][cfg.secondary_y] !== undefined) {
          datasets.push({
            label: cfg.secondary_y,
            data: rows.map((r) => r[cfg.secondary_y] == null ? null : Number(r[cfg.secondary_y])),
            borderColor: '#22d3ee',
            borderDash: [6, 4],
            borderWidth: 2,
            tension: 0.3,
            fill: false,
          });
        }
        new window.Chart(canvas.getContext('2d'), {
          type: chartType,
          data: { labels, datasets },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { labels: { color: textColor } } },
            scales: chartType === 'pie' ? {} : {
              x: { ticks: { color: textColor }, grid: { color: gridColor } },
              y: { ticks: { color: textColor }, grid: { color: gridColor } },
            },
          },
        });
      }
    } catch (err) {
      console.error('Chart render error:', err);
    }
  });
});
