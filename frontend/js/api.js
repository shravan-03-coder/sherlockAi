const API_BASE = '/api/v1';

function getToken() {
  return localStorage.getItem('sherlock_token');
}

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const isFormData = options.body instanceof FormData || options.body instanceof URLSearchParams;
  if (!isFormData && options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && path !== '/auth/login' && path !== '/auth/register') {
    localStorage.removeItem('sherlock_token');
    localStorage.removeItem('sherlock_user');
    window.dispatchEvent(new CustomEvent('sherlock:unauthorized'));
  }

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const detail = typeof data === 'object' && data !== null ? (data.detail || JSON.stringify(data)) : data;
    throw new Error(detail || `Request failed (${res.status})`);
  }

  return data;
}

export const apiClient = {
  // Health
  async getHealth() {
    const res = await fetch('/health');
    return res.json();
  },

  // Auth
  async login(email, password) {
    const body = new URLSearchParams();
    body.append('username', email);
    body.append('password', password);
    return request('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
  },
  async register(payload) {
    return request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  async getMe() {
    return request('/auth/me');
  },

  // Datasets
  async getDatasets() {
    return request('/datasets/');
  },
  async getDataset(id) {
    return request(`/datasets/${id}`);
  },
  async uploadDataset(formData) {
    return request('/datasets/upload', {
      method: 'POST',
      body: formData,
    });
  },
  async connectDatabase(payload) {
    return request('/datasets/connect-database', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  async getDatasetPreview(id) {
    return request(`/datasets/${id}/preview`);
  },
  async deleteDataset(id) {
    return request(`/datasets/${id}`, { method: 'DELETE' });
  },

  // Profiling
  async getDatasetProfiling(datasetId) {
    return request(`/profiling/${datasetId}`);
  },

  // SQL Query
  async executeQuery(datasetId, query, limit = 500) {
    return request('/query/execute', {
      method: 'POST',
      body: JSON.stringify({ dataset_id: datasetId, query, limit }),
    });
  },
  async getTableSchema(datasetId) {
    return request(`/query/${datasetId}/schema`);
  },

  // Analytics Engine
  async getDescriptiveStats(datasetId, columns = null) {
    return request('/analytics/descriptive-stats', {
      method: 'POST',
      body: JSON.stringify({ dataset_id: datasetId, columns }),
    });
  },
  async getTrendForecast(datasetId, timeColumn, valueColumn, horizonPeriods = 6) {
    return request('/analytics/trend-forecast', {
      method: 'POST',
      body: JSON.stringify({
        dataset_id: datasetId,
        time_column: timeColumn,
        value_column: valueColumn,
        horizon_periods: horizonPeriods,
      }),
    });
  },
  async getAnomalies(datasetId, features = null, contamination = 0.05) {
    return request('/analytics/anomalies', {
      method: 'POST',
      body: JSON.stringify({ dataset_id: datasetId, features, contamination }),
    });
  },
  async getClustering(datasetId, features = null, nClusters = 3) {
    return request('/analytics/clustering', {
      method: 'POST',
      body: JSON.stringify({ dataset_id: datasetId, features, n_clusters: nClusters }),
    });
  },

  // Investigations & LangGraph AI
  async runInvestigation(datasetId, question, conversationId = null) {
    return request('/investigations/', {
      method: 'POST',
      body: JSON.stringify({
        dataset_id: datasetId,
        question,
        conversation_id: conversationId,
      }),
    });
  },
  async getConversations(datasetId = null) {
    const q = datasetId ? `?dataset_id=${encodeURIComponent(datasetId)}` : '';
    return request(`/investigations/conversations${q}`);
  },
  async getConversationHistory(conversationId) {
    return request(`/investigations/conversations/${conversationId}`);
  },

  // Reports
  async listReports() {
    return request('/reports/');
  },
  async generateReport(datasetId, title, description = '', conversationId = null) {
    return request('/reports/generate', {
      method: 'POST',
      body: JSON.stringify({
        dataset_id: datasetId,
        title,
        description,
        conversation_id: conversationId,
      }),
    });
  },

  // Settings
  async getSettingsConfig() {
    return request('/settings/config');
  },
  async updateSettingsConfig(payload) {
    return request('/settings/config', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  // Organization & Workspaces
  async getOrganizationDetails() {
    return request('/organization/');
  },
  async listMembers() {
    return request('/organization/members');
  },
  async inviteMember(payload) {
    return request('/organization/invite', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  async listWorkspaces() {
    return request('/organization/workspaces');
  },
  async createWorkspace(payload) {
    return request('/organization/workspaces', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
