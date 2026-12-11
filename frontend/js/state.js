import { apiClient } from './api.js';

function safeParse(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const store = {
  user: safeParse('sherlock_user'),
  token: localStorage.getItem('sherlock_token'),
  datasets: [],
  selectedDataset: safeParse('sherlock_selected_dataset'),
  theme: localStorage.getItem('sherlock_theme') || 'dark',
  currentPage: 'dashboard',
  unauthView: 'landing', // 'landing' | 'auth'
  sidebarCollapsed: false,
  pendingQuestion: null,
  activeConversationId: null,
  reportDraft: null, // { title, conversationId }
  health: null,
};

export function applyTheme(theme) {
  store.theme = theme;
  localStorage.setItem('sherlock_theme', theme);
  document.documentElement.setAttribute('data-theme', theme);
}

export function setSelectedDataset(dataset) {
  store.selectedDataset = dataset;
  if (dataset) {
    localStorage.setItem('sherlock_selected_dataset', JSON.stringify(dataset));
  } else {
    localStorage.removeItem('sherlock_selected_dataset');
  }
}

export async function refreshDatasets() {
  try {
    const list = await apiClient.getDatasets();
    store.datasets = list || [];
    if (store.datasets.length > 0) {
      const stillExists = store.selectedDataset && store.datasets.some((d) => d.id === store.selectedDataset.id);
      if (!stillExists) {
        setSelectedDataset(store.datasets[0]);
      } else {
        const updated = store.datasets.find((d) => d.id === store.selectedDataset.id);
        setSelectedDataset(updated);
      }
    } else {
      setSelectedDataset(null);
    }
  } catch (err) {
    console.error('Failed to load datasets:', err);
  }
}

export function saveAuthSession(token, user) {
  store.token = token;
  store.user = user;
  localStorage.setItem('sherlock_token', token);
  localStorage.setItem('sherlock_user', JSON.stringify(user));
}

export function clearAuthSession() {
  store.token = null;
  store.user = null;
  store.datasets = [];
  store.activeConversationId = null;
  store.pendingQuestion = null;
  setSelectedDataset(null);
  localStorage.removeItem('sherlock_token');
  localStorage.removeItem('sherlock_user');
}
