import { apiClient } from '../api.js';
import { store } from '../state.js';
import { escapeHtml, formatNumber, icon, showToast } from '../icons.js';
import { renderInteractiveChartHtml, mountInteractiveChart } from '../charts.js';

function formatNarrativeText(text) {
  if (!text) return '';
  // Safe HTML escape first, then basic markdown-like formatting
  let safe = escapeHtml(text);
  safe = safe.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  safe = safe.replace(/`([^`]+)`/g, '<code class="mono" style="background:var(--bg-surface-2);padding:1px 5px;border-radius:4px;">$1</code>');
  return safe.replace(/\n/g, '<br/>');
}

export async function renderAIAnalystPage(container, { onNavigate, onGenerateReport }) {
  const ds = store.selectedDataset;
  if (!ds) {
    container.innerHTML = `
      <div class="empty-state">
        <h3 class="font-bold mb-2">No Active Dataset Selected</h3>
        <p class="mb-4">Select or upload a dataset before launching an AI investigation.</p>
        <button type="button" class="btn btn-primary" id="ai-go-ds">Go to Dataset Management</button>
      </div>
    `;
    document.getElementById('ai-go-ds').onclick = () => onNavigate('datasets');
    return;
  }

  let conversationId = store.activeConversationId || null;
  let messages = [];
  let isInvestigating = false;

  const samplePrompts = [
    'Why did our profit margin decrease or vary by region?',
    'Which products or categories generate the highest revenue and profit?',
    'Detect unusual or anomalous values in the dataset.',
    'Summarize key drivers and customer segments.',
  ];

  const render = () => {
    container.innerHTML = `
      <div class="fade-in">
        <div class="page-header">
          <div>
            <h1 class="page-title">${icon('brain')} AI Analyst Detective Workspace</h1>
            <p class="page-subtitle">
              Multi-Agent LangGraph investigation on <strong>${escapeHtml(ds.name)}</strong> (<code class="mono">${escapeHtml(ds.table_name)}</code>).
            </p>
          </div>
          <div class="flex items-center gap-2">
            ${conversationId ? `
              <button type="button" class="btn btn-secondary btn-sm" id="ai-export-report-btn">
                ${icon('fileText')} Generate Executive Report
              </button>
            ` : ''}
            <button type="button" class="btn btn-secondary btn-sm" id="ai-new-chat-btn">
              ${icon('plus')} New Investigation
            </button>
          </div>
        </div>

        <div class="card mb-4">
          <form id="ai-question-form" class="flex gap-3 flex-wrap">
            <input
              type="text"
              class="input flex-1"
              id="ai-question-input"
              placeholder="Ask a business question (e.g., Why did revenue change or which segment has anomalies?)..."
              ${isInvestigating ? 'disabled' : ''}
              required
            />
            <button type="submit" class="btn btn-primary" id="ai-submit-btn" ${isInvestigating ? 'disabled' : ''}>
              ${isInvestigating ? `${icon('refresh', 'spin')} Investigating...` : `${icon('send')} Investigate`}
            </button>
          </form>
          <div class="flex flex-wrap gap-2 mt-3">
            ${samplePrompts.map((p, idx) => `
              <button type="button" class="badge badge-neutral" data-ai-sample="${idx}" style="cursor:pointer;padding:5px 10px;">
                ${escapeHtml(p)}
              </button>
            `).join('')}
          </div>
        </div>

        <div id="ai-thread" class="chat-container">
          ${messages.length === 0 && !isInvestigating ? `
            <div class="empty-state">
              <div class="mb-2" style="color:var(--brand);">${icon('brain')}</div>
              <h3 class="font-bold mb-1">7 Specialized AI Agents Standing By</h3>
              <p class="text-sm">Ask any natural-language analytical question above. Answers include SQL queries, calculations, interactive charts, assumptions, limitations, and confidence scores.</p>
            </div>
          ` : ''}

          ${messages.map((msg, idx) => {
            if (msg.role === 'user') {
              return `
                <div class="chat-bubble-user">
                  <div class="text-xs" style="opacity:0.78;margin-bottom:4px;">Business Inquiry</div>
                  <div class="font-semibold">${escapeHtml(msg.content)}</div>
                </div>
              `;
            }

            const chartId = `ai-msg-${idx}`;
            const confPct = Math.round(Number(msg.confidence_score ?? 0.85) * 100);
            const steps = msg.steps || [];
            const calculations = msg.supporting_calculations || [];
            const assumptions = msg.assumptions || [];
            const limitations = msg.limitations || [];
            const querySample = msg.query_sample || [];
            const sampleCols = querySample.length > 0 ? Object.keys(querySample[0]) : [];

            return `
              <div class="chat-bubble-ai">
                <div class="flex items-center justify-between flex-wrap gap-2 mb-3">
                  <div class="flex items-center gap-2">
                    <span class="badge badge-brand">${icon('brain')} Evidence-Based Investigation</span>
                    <span class="badge badge-success">Confidence: ${confPct}%</span>
                  </div>
                  ${conversationId ? `
                    <button type="button" class="btn btn-secondary btn-sm" data-msg-report="${idx}">
                      ${icon('fileText')} Export Report
                    </button>
                  ` : ''}
                </div>

                <div class="confidence-bar mb-4">
                  <div class="confidence-fill" style="width:${confPct}%;"></div>
                </div>

                ${steps.length > 0 ? `
                  <div class="agent-pipeline">
                    ${steps.map((s) => `
                      <span class="agent-step-pill" title="${escapeHtml(s.details || '')}">
                        <span style="color:var(--emerald);">${icon('check')}</span>
                        <span>${escapeHtml(s.agent_name)}</span>
                      </span>
                    `).join('')}
                  </div>
                ` : ''}

                <div class="text-sm" style="line-height:1.68;margin-bottom:16px;">
                  ${formatNarrativeText(msg.content)}
                </div>

                ${msg.chart_config ? `<div class="mb-4">${renderInteractiveChartHtml(msg.chart_config, chartId)}</div>` : ''}

                ${msg.sql_query ? `
                  <div class="mb-4">
                    <div class="text-xs font-bold muted-text mb-2 flex items-center gap-1">
                      ${icon('shield')} AST-Validated DuckDB SQL Executed
                    </div>
                    <pre class="code-block mono">${escapeHtml(msg.sql_query)}</pre>
                  </div>
                ` : ''}

                ${querySample.length > 0 ? `
                  <div class="mb-4">
                    <div class="text-xs font-bold muted-text mb-2">Query Evidence Slice (${querySample.length} sample rows)</div>
                    <div class="table-wrap" style="max-height:240px;overflow:auto;">
                      <table class="data-table">
                        <thead><tr>${sampleCols.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead>
                        <tbody>
                          ${querySample.slice(0, 15).map((r) => `
                            <tr>${sampleCols.map((c) => `<td>${typeof r[c] === 'number' ? formatNumber(r[c]) : escapeHtml(r[c])}</td>`).join('')}</tr>
                          `).join('')}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ` : ''}

                <div class="evidence-grid">
                  ${calculations.length > 0 ? `
                    <div style="padding:12px;border-radius:12px;background:var(--bg-surface-2);border:1px solid var(--border-color);">
                      <div class="text-xs font-bold mb-2">Supporting Calculations</div>
                      <pre class="mono text-xs" style="white-space:pre-wrap;color:var(--text-secondary);">${escapeHtml(JSON.stringify(calculations, null, 2))}</pre>
                    </div>
                  ` : ''}

                  <div style="padding:12px;border-radius:12px;background:var(--bg-surface-2);border:1px solid var(--border-color);">
                    <div class="text-xs font-bold mb-2">Assumptions &amp; Limitations</div>
                    <ul style="padding-left:16px;font-size:12px;color:var(--text-secondary);">
                      ${assumptions.map((a) => `<li><strong>Assumption:</strong> ${escapeHtml(a)}</li>`).join('')}
                      ${limitations.map((l) => `<li><strong>Limitation:</strong> ${escapeHtml(l)}</li>`).join('')}
                    </ul>
                  </div>
                </div>
              </div>
            `;
          }).join('')}

          ${isInvestigating ? `
            <div class="chat-bubble-ai">
              <div class="flex items-center gap-3">
                <div class="brand-logo-sm spin">S</div>
                <div>
                  <div class="font-bold">Executing 7-Agent LangGraph Workflow...</div>
                  <div class="text-xs muted-text">Data Understanding → SQL Validation → DuckDB Execution → Stats &amp; ML → Visualization → Synthesis</div>
                </div>
              </div>
            </div>
          ` : ''}
        </div>
      </div>
    `;

    // Mount all charts inside rendered messages
    messages.forEach((msg, idx) => {
      if (msg.role === 'assistant' && msg.chart_config) {
        mountInteractiveChart(msg.chart_config, `ai-msg-${idx}`);
      }
    });

    const newChatBtn = document.getElementById('ai-new-chat-btn');
    if (newChatBtn) {
      newChatBtn.onclick = () => {
        conversationId = null;
        store.activeConversationId = null;
        messages = [];
        render();
      };
    }

    const exportTopBtn = document.getElementById('ai-export-report-btn');
    if (exportTopBtn) {
      exportTopBtn.onclick = () => {
        const lastUser = [...messages].reverse().find((m) => m.role === 'user');
        onGenerateReport(conversationId, lastUser ? `Investigation: ${lastUser.content.slice(0, 60)}` : `Executive Audit - ${ds.name}`);
      };
    }

    container.querySelectorAll('[data-msg-report]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lastUser = [...messages].reverse().find((m) => m.role === 'user');
        onGenerateReport(conversationId, lastUser ? `Investigation: ${lastUser.content.slice(0, 60)}` : `Executive Audit - ${ds.name}`);
      });
    });

    container.querySelectorAll('[data-ai-sample]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = samplePrompts[Number(btn.getAttribute('data-ai-sample'))];
        submitQuestion(q);
      });
    });

    const form = document.getElementById('ai-question-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = document.getElementById('ai-question-input');
        const q = input ? input.value.trim() : '';
        if (q) submitQuestion(q);
      });
    }
  };

  async function submitQuestion(question) {
    if (isInvestigating) return;
    isInvestigating = true;
    messages.push({ role: 'user', content: question });
    render();

    try {
      const res = await apiClient.runInvestigation(ds.id, question, conversationId);
      conversationId = res.conversation_id;
      store.activeConversationId = conversationId;

      messages.push({
        role: 'assistant',
        content: res.full_answer || res.evidence?.summary || '',
        steps: res.steps || [],
        sql_query: res.evidence?.sql_query,
        query_sample: res.evidence?.query_results_sample || [],
        chart_config: res.evidence?.chart_config || null,
        supporting_calculations: res.evidence?.supporting_calculations || [],
        assumptions: res.evidence?.assumptions || [],
        limitations: res.evidence?.limitations || [],
        confidence_score: res.evidence?.confidence_score ?? 0.85,
      });
    } catch (err) {
      messages.push({
        role: 'assistant',
        content: `Investigation encountered an error: ${err.message}`,
        steps: [],
        assumptions: [],
        limitations: ['Execution aborted safely without modifying source data.'],
        confidence_score: 0.0,
      });
      showToast(err.message, 'error');
    } finally {
      isInvestigating = false;
      render();
    }
  }

  // Load existing conversation if selected from History
  if (conversationId) {
    try {
      const hist = await apiClient.getConversationHistory(conversationId);
      messages = hist.messages || [];
    } catch (err) {
      showToast(`Could not load conversation: ${err.message}`, 'error');
    }
  }

  render();

  if (store.pendingQuestion) {
    const q = store.pendingQuestion;
    store.pendingQuestion = null;
    submitQuestion(q);
  }
}
