import { apiClient } from '../api.js';
import { escapeHtml, icon, showToast } from '../icons.js';

export async function renderSettingsPage(container) {
  let config = null;
  let llmProvider = 'mock';
  let errorMsg = '';
  let successMsg = '';
  let isSaving = false;

  try {
    config = await apiClient.getSettingsConfig();
    llmProvider = config.llm_provider || 'mock';
  } catch (err) {
    errorMsg = err.message;
  }

  const render = () => {
    container.innerHTML = `
      <div class="fade-in">
        <div class="page-header">
          <div>
            <h1 class="page-title">${icon('settings')} System Settings &amp; AI Orchestration</h1>
            <p class="page-subtitle">Configure LLM provider abstraction, API credentials, and AST SQL execution sandbox guardrails.</p>
          </div>
        </div>

        ${errorMsg ? `<div class="alert alert-error">${icon('alert')}<span>${escapeHtml(errorMsg)}</span></div>` : ''}
        ${successMsg ? `<div class="alert alert-success">${icon('check')}<span>${escapeHtml(successMsg)}</span></div>` : ''}

        <form id="settings-form" class="flex flex-col gap-6">
          <div class="card">
            <h3 class="section-title">${icon('brain')} Multi-Agent LLM Intelligence Provider</h3>
            <div class="grid grid-3 mb-4">
              <button type="button" class="card" data-provider="mock" style="text-align:left;${llmProvider === 'mock' ? 'border-color:var(--brand);box-shadow:0 0 0 2px var(--brand-soft);' : ''}">
                <div class="flex items-center justify-between mb-2">
                  <span class="font-bold">Local Deterministic</span>
                  <span class="badge badge-success">Zero Cost / Offline</span>
                </div>
                <p class="text-xs muted-text">Built-in mathematical &amp; AST SQL engine. Clearly labeled mock provider for zero-API-key environments.</p>
              </button>

              <button type="button" class="card" data-provider="openai" style="text-align:left;${llmProvider === 'openai' ? 'border-color:var(--brand);box-shadow:0 0 0 2px var(--brand-soft);' : ''}">
                <div class="flex items-center justify-between mb-2">
                  <span class="font-bold">OpenAI GPT-4o</span>
                  <span class="badge ${config?.has_openai_key ? 'badge-success' : 'badge-warning'}">${config?.has_openai_key ? 'Key Set' : 'Key Needed'}</span>
                </div>
                <p class="text-xs muted-text">Frontier reasoning and multi-hop SQL synthesis via OpenAI API.</p>
              </button>

              <button type="button" class="card" data-provider="gemini" style="text-align:left;${llmProvider === 'gemini' ? 'border-color:var(--brand);box-shadow:0 0 0 2px var(--brand-soft);' : ''}">
                <div class="flex items-center justify-between mb-2">
                  <span class="font-bold">Google Gemini 1.5</span>
                  <span class="badge ${config?.has_gemini_key ? 'badge-success' : 'badge-warning'}">${config?.has_gemini_key ? 'Key Set' : 'Key Needed'}</span>
                </div>
                <p class="text-xs muted-text">Long-context schema reasoning and automated reporting via Gemini API.</p>
              </button>
            </div>

            <div class="grid grid-2">
              <div class="form-group">
                <label class="form-label">OpenAI API Key (optional)</label>
                <input type="password" class="input" id="set-openai-key" placeholder="${config?.has_openai_key ? '•••••••••••• (Active)' : 'sk-proj-...'}" />
              </div>
              <div class="form-group">
                <label class="form-label">Google Gemini API Key (optional)</label>
                <input type="password" class="input" id="set-gemini-key" placeholder="${config?.has_gemini_key ? '•••••••••••• (Active)' : 'AIzaSy...'}" />
              </div>
            </div>

            <div class="flex justify-end">
              <button type="submit" class="btn btn-primary" ${isSaving ? 'disabled' : ''}>
                ${isSaving ? 'Saving...' : 'Save AI Configuration'}
              </button>
            </div>
          </div>

          <div class="card">
            <h3 class="section-title">${icon('shield')} Security &amp; Runtime Guardrails</h3>
            <div class="grid grid-4">
              <div style="padding:14px;border-radius:12px;background:var(--bg-surface-2);">
                <div class="kpi-label">Max Query Rows</div>
                <div class="kpi-value">${Number(config?.max_query_rows || 50000).toLocaleString()}</div>
              </div>
              <div style="padding:14px;border-radius:12px;background:var(--bg-surface-2);">
                <div class="kpi-label">Query Timeout</div>
                <div class="kpi-value">${config?.query_timeout_seconds || 15}s</div>
              </div>
              <div style="padding:14px;border-radius:12px;background:var(--bg-surface-2);">
                <div class="kpi-label">Max Upload Size</div>
                <div class="kpi-value">${config?.max_upload_size_mb || 50} MB</div>
              </div>
              <div style="padding:14px;border-radius:12px;background:var(--bg-surface-2);">
                <div class="kpi-label">Allowed Formats</div>
                <div class="font-bold mt-2 mono text-xs">${escapeHtml((config?.allowed_extensions || ['csv', 'xlsx', 'json']).join(', '))}</div>
              </div>
            </div>
          </div>
        </form>
      </div>
    `;

    container.querySelectorAll('[data-provider]').forEach((btn) => {
      btn.addEventListener('click', () => {
        llmProvider = btn.getAttribute('data-provider');
        render();
      });
    });

    document.getElementById('settings-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      isSaving = true;
      errorMsg = '';
      successMsg = '';
      render();
      try {
        const payload = { llm_provider: llmProvider };
        const oaKey = document.getElementById('set-openai-key').value.trim();
        const gmKey = document.getElementById('set-gemini-key').value.trim();
        if (oaKey) payload.openai_api_key = oaKey;
        if (gmKey) payload.gemini_api_key = gmKey;

        const res = await apiClient.updateSettingsConfig(payload);
        config = await apiClient.getSettingsConfig();
        successMsg = `Configuration updated. Active AI provider: ${res.llm_provider.toUpperCase()}.`;
        window.dispatchEvent(new CustomEvent('sherlock:settings-changed'));
        showToast('System settings saved.', 'success');
      } catch (err) {
        errorMsg = err.message;
      } finally {
        isSaving = false;
        render();
      }
    });
  };

  render();
}
