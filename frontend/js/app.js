import { apiClient } from './api.js';
import {
  store,
  applyTheme,
  setSelectedDataset,
  refreshDatasets,
  clearAuthSession,
  saveAuthSession,
} from './state.js';
import { escapeHtml, icon } from './icons.js';
import { renderLandingPage } from './pages/landing.js';
import { renderAuthPage } from './pages/auth.js';
import { renderDashboardPage } from './pages/dashboard.js';
import { renderDatasetsPage } from './pages/datasets.js';
import { renderProfilingPage } from './pages/profiling.js';
import { renderAIAnalystPage } from './pages/aiAnalyst.js';
import { renderSQLExplorerPage } from './pages/sqlExplorer.js';
import { renderAnalyticsPage } from './pages/analytics.js';
import { renderReportsPage } from './pages/reports.js';
import { renderConversationsPage } from './pages/conversations.js';
import { renderSettingsPage } from './pages/settings.js';
import { renderOrganizationPage } from './pages/organization.js';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Overview Dashboard', icon: 'dashboard' },
  { id: 'ai-analyst', label: 'AI Analyst Detective', icon: 'brain', highlight: true },
  { id: 'datasets', label: 'Dataset Management', icon: 'database' },
  { id: 'profiling', label: 'Intelligent Profiling', icon: 'searchCheck' },
  { id: 'sql-explorer', label: 'SQL Query Explorer', icon: 'code' },
  { id: 'analytics', label: 'Analytics Engine', icon: 'lineChart' },
  { id: 'reports', label: 'Executive Reports', icon: 'fileText' },
  { id: 'conversations', label: 'Investigation History', icon: 'clock' },
  { id: 'settings', label: 'AI & System Config', icon: 'settings' },
  { id: 'organization', label: 'Organization & RBAC', icon: 'building' },
];

const rootEl = document.getElementById('app-root');
let mobileNavOpen = false;

function navigate(pageId) {
  store.currentPage = pageId;
  mobileNavOpen = false;
  renderShellAndPage();
}

function handleAskQuestion(question) {
  store.activeConversationId = null;
  store.pendingQuestion = question;
  navigate('ai-analyst');
}

function handleGenerateReport(conversationId, title) {
  store.reportDraft = { conversationId, title };
  navigate('reports');
}

function handleSelectConversation(conversationId) {
  store.activeConversationId = conversationId;
  navigate('ai-analyst');
}

function renderShellAndPage() {
  if (!store.token || !store.user) {
    if (store.unauthView === 'landing') {
      renderLandingPage(rootEl, {
        onGetStarted: () => {
          store.unauthView = 'auth';
          renderShellAndPage();
        },
      });
    } else {
      renderAuthPage(rootEl, {
        onSuccess: () => {
          store.currentPage = 'dashboard';
          renderShellAndPage();
        },
        onBackToLanding: () => {
          store.unauthView = 'landing';
          renderShellAndPage();
        },
      });
    }
    return;
  }

  const ds = store.selectedDataset;
  const datasets = store.datasets || [];
  const llmLabel = store.health?.is_mock ? 'Local Deterministic AI' : (store.health?.llm_provider?.toUpperCase() || 'AI Ready');

  rootEl.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar ${store.sidebarCollapsed ? 'collapsed' : ''} ${mobileNavOpen ? 'mobile-open' : ''}" id="app-sidebar">
        <div>
          <div class="sidebar-brand" id="sidebar-home-btn">
            <div class="brand-logo-sm">S</div>
            <div class="brand-text">
              <div class="brand-title">SHERLOCK <span class="badge badge-brand" style="font-size:10px;padding:1px 6px;">AI</span></div>
              <div class="brand-sub">Autonomous Data Detective</div>
            </div>
          </div>

          <div class="sidebar-dataset-box">
            <label class="sidebar-label">Active Dataset</label>
            <select class="select" id="sidebar-ds-select" style="font-size:12px;padding:6px 8px;">
              ${datasets.length === 0 ? '<option value="">No datasets uploaded</option>' : datasets.map((d) => `
                <option value="${escapeHtml(d.id)}" ${ds && ds.id === d.id ? 'selected' : ''}>
                  ${escapeHtml(d.name)} (${d.row_count} rows)
                </option>
              `).join('')}
            </select>
          </div>

          <nav class="sidebar-nav">
            ${NAV_ITEMS.map((item) => `
              <button
                type="button"
                class="nav-item ${store.currentPage === item.id ? 'active' : item.highlight ? 'highlight' : ''}"
                data-nav-id="${item.id}"
                title="${escapeHtml(item.label)}"
              >
                ${icon(item.icon)}
                <span class="nav-label">${escapeHtml(item.label)}</span>
              </button>
            `).join('')}
          </nav>
        </div>

        <div class="sidebar-footer">
          <div class="sidebar-footer-row">
            <span>Organization</span>
            <strong class="secondary-text" style="max-width:125px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
              ${escapeHtml(store.user?.organization_name || 'Sherlock Corp')}
            </strong>
          </div>
          <div class="sidebar-footer-row">
            <span>Role</span>
            <span class="badge badge-neutral" style="text-transform:uppercase;font-size:10px;">${escapeHtml(store.user?.role || 'analyst')}</span>
          </div>
        </div>
      </aside>

      <div class="main-area">
        <header class="topbar">
          <div class="topbar-left">
            <button type="button" class="btn btn-ghost btn-icon" id="toggle-sidebar-btn" title="Toggle Sidebar">
              ${icon('menu')}
            </button>
            ${ds ? `
              <span class="badge badge-neutral">
                ${icon('database')} ${escapeHtml(ds.name)}
                <strong style="color:var(--emerald);margin-left:4px;">${Number(ds.quality_score || 0).toFixed(0)}%</strong>
              </span>
            ` : ''}
            <span class="badge badge-brand">${icon('sparkles')} ${escapeHtml(llmLabel)}</span>
          </div>

          <div class="topbar-right">
            <button type="button" class="btn btn-secondary btn-icon" id="theme-toggle-btn" title="Switch Light/Dark Theme">
              ${store.theme === 'dark' ? icon('sun') : icon('moon')}
            </button>
            <div class="text-xs" style="text-align:right;">
              <div class="font-semibold">${escapeHtml(store.user?.full_name || '')}</div>
              <div class="muted-text">${escapeHtml(store.user?.email || '')}</div>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="logout-btn" title="Sign Out">
              ${icon('logout')} Logout
            </button>
          </div>
        </header>

        <main class="page-content" id="page-container"></main>
      </div>
    </div>
  `;

  document.getElementById('sidebar-home-btn').onclick = () => navigate('dashboard');
  document.getElementById('toggle-sidebar-btn').onclick = () => {
    if (window.innerWidth <= 768) {
      mobileNavOpen = !mobileNavOpen;
    } else {
      store.sidebarCollapsed = !store.sidebarCollapsed;
    }
    renderShellAndPage();
  };

  document.getElementById('theme-toggle-btn').onclick = () => {
    applyTheme(store.theme === 'dark' ? 'light' : 'dark');
    renderShellAndPage();
  };

  document.getElementById('logout-btn').onclick = () => {
    clearAuthSession();
    store.unauthView = 'auth';
    renderShellAndPage();
  };

  const dsSelect = document.getElementById('sidebar-ds-select');
  if (dsSelect) {
    dsSelect.addEventListener('change', (e) => {
      const target = datasets.find((d) => d.id === e.target.value);
      setSelectedDataset(target || null);
      renderShellAndPage();
    });
  }

  rootEl.querySelectorAll('[data-nav-id]').forEach((btn) => {
    btn.addEventListener('click', () => navigate(btn.getAttribute('data-nav-id')));
  });

  const pageContainer = document.getElementById('page-container');
  switch (store.currentPage) {
    case 'dashboard':
      renderDashboardPage(pageContainer, { onNavigate: navigate, onAskQuestion: handleAskQuestion });
      break;
    case 'ai-analyst':
      renderAIAnalystPage(pageContainer, { onNavigate: navigate, onGenerateReport: handleGenerateReport });
      break;
    case 'datasets':
      renderDatasetsPage(pageContainer, { onNavigate: navigate });
      break;
    case 'profiling':
      renderProfilingPage(pageContainer, { onNavigate: navigate });
      break;
    case 'sql-explorer':
      renderSQLExplorerPage(pageContainer, { onNavigate: navigate });
      break;
    case 'analytics':
      renderAnalyticsPage(pageContainer, { onNavigate: navigate });
      break;
    case 'reports':
      renderReportsPage(pageContainer);
      break;
    case 'conversations':
      renderConversationsPage(pageContainer, { onSelectConversation: handleSelectConversation, onNavigate: navigate });
      break;
    case 'settings':
      renderSettingsPage(pageContainer);
      break;
    case 'organization':
      renderOrganizationPage(pageContainer);
      break;
    default:
      renderDashboardPage(pageContainer, { onNavigate: navigate, onAskQuestion: handleAskQuestion });
  }
}

async function bootstrap() {
  applyTheme(store.theme);

  try {
    store.health = await apiClient.getHealth();
  } catch {}

  if (store.token) {
    try {
      const me = await apiClient.getMe();
      saveAuthSession(store.token, me);
      await refreshDatasets();
    } catch {
      clearAuthSession();
    }
  }

  window.addEventListener('sherlock:unauthorized', () => {
    clearAuthSession();
    store.unauthView = 'auth';
    renderShellAndPage();
  });

  window.addEventListener('sherlock:dataset-changed', () => {
    const sel = document.getElementById('sidebar-ds-select');
    if (sel && store.selectedDataset) sel.value = store.selectedDataset.id;
  });

  window.addEventListener('sherlock:settings-changed', async () => {
    try {
      store.health = await apiClient.getHealth();
    } catch {}
  });

  renderShellAndPage();
}

bootstrap();
