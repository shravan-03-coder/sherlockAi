import { apiClient } from '../api.js';
import { store, setSelectedDataset } from '../state.js';
import { escapeHtml, formatDate, icon } from '../icons.js';

export async function renderConversationsPage(container, { onSelectConversation, onNavigate }) {
  let conversations = [];
  let filterDatasetId = '';
  let errorMsg = '';

  async function loadConversations() {
    try {
      conversations = await apiClient.getConversations(filterDatasetId || null);
    } catch (err) {
      errorMsg = err.message;
    }
  }

  await loadConversations();

  const render = () => {
    const datasets = store.datasets || [];
    container.innerHTML = `
      <div class="fade-in">
        <div class="page-header">
          <div>
            <h1 class="page-title">${icon('clock')} Investigation &amp; Conversation History</h1>
            <p class="page-subtitle">Resume previous multi-agent analytical threads and inspect archived dataset conclusions.</p>
          </div>
          <div class="flex items-center gap-2">
            <select class="select" id="conv-ds-filter" style="width:220px;">
              <option value="">All Datasets</option>
              ${datasets.map((d) => `<option value="${escapeHtml(d.id)}" ${filterDatasetId === d.id ? 'selected' : ''}>${escapeHtml(d.name)}</option>`).join('')}
            </select>
            <button type="button" class="btn btn-primary btn-sm" id="conv-new-btn">${icon('plus')} New Investigation</button>
          </div>
        </div>

        ${errorMsg ? `<div class="alert alert-error">${icon('alert')}<span>${escapeHtml(errorMsg)}</span></div>` : ''}

        ${conversations.length === 0 ? `
          <div class="card empty-state">
            <h3 class="font-bold mb-1">No Investigation Threads Found</h3>
            <p class="text-sm mb-4">Start asking questions in the AI Analyst Detective workspace to build an investigation audit log.</p>
            <button type="button" class="btn btn-primary" id="conv-empty-btn">Open AI Analyst</button>
          </div>
        ` : `
          <div class="grid grid-2">
            ${conversations.map((c) => `
              <div class="card card-hover" style="cursor:pointer;" data-open-conv="${escapeHtml(c.id)}" data-conv-ds="${escapeHtml(c.dataset_id)}">
                <div class="flex items-start justify-between gap-2 mb-2">
                  <h3 class="font-bold">${escapeHtml(c.title)}</h3>
                  <span class="badge badge-brand">${c.message_count} msgs</span>
                </div>
                <div class="text-xs muted-text mb-3">Dataset: <strong>${escapeHtml(c.dataset_name)}</strong></div>
                <div class="flex items-center justify-between text-xs muted-text" style="padding-top:10px;border-top:1px solid var(--border-color);">
                  <span>Updated: ${formatDate(c.updated_at)}</span>
                  <span style="color:var(--brand);font-weight:600;">Resume Thread →</span>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    `;

    document.getElementById('conv-new-btn').onclick = () => {
      store.activeConversationId = null;
      onNavigate('ai-analyst');
    };
    const emptyBtn = document.getElementById('conv-empty-btn');
    if (emptyBtn) emptyBtn.onclick = () => onNavigate('ai-analyst');

    document.getElementById('conv-ds-filter').addEventListener('change', async (e) => {
      filterDatasetId = e.target.value;
      await loadConversations();
      render();
    });

    container.querySelectorAll('[data-open-conv]').forEach((card) => {
      card.addEventListener('click', () => {
        const convId = card.getAttribute('data-open-conv');
        const dsId = card.getAttribute('data-conv-ds');
        const targetDs = (store.datasets || []).find((d) => d.id === dsId);
        if (targetDs) {
          setSelectedDataset(targetDs);
          window.dispatchEvent(new CustomEvent('sherlock:dataset-changed'));
        }
        onSelectConversation(convId);
      });
    });
  };

  render();
}
