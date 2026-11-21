import axios from 'axios';
import {
  User,
  Dataset,
  ProfilingReport,
  InvestigationResponse,
  SafeQueryResponse,
  ReportItem
} from '../types';

const api = axios.create({
  baseURL: '/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sherlock_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && window.location.pathname !== '/auth' && window.location.pathname !== '/') {
      localStorage.removeItem('sherlock_token');
      localStorage.removeItem('sherlock_user');
      window.location.href = '/auth';
    }
    return Promise.reject(error);
  }
);

export const apiClient = {
  // Auth
  async login(formData: FormData) {
    const res = await api.post('/auth/login', formData, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });
    return res.data;
  },
  async register(data: any) {
    const res = await api.post('/auth/register', data);
    return res.data;
  },
  async getMe(): Promise<User> {
    const res = await api.get('/auth/me');
    return res.data;
  },

  // Datasets
  async getDatasets(): Promise<Dataset[]> {
    const res = await api.get('/datasets/');
    return res.data;
  },
  async getDataset(id: string): Promise<Dataset> {
    const res = await api.get(`/datasets/${id}`);
    return res.data;
  },
  async uploadDataset(formData: FormData): Promise<Dataset> {
    const res = await api.post('/datasets/upload', formData);
    return res.data;
  },
  async connectDatabase(data: any): Promise<Dataset> {
    const res = await api.post('/datasets/connect-database', data);
    return res.data;
  },
  async getDatasetPreview(id: string) {
    const res = await api.get(`/datasets/${id}/preview`);
    return res.data;
  },
  async deleteDataset(id: string) {
    const res = await api.delete(`/datasets/${id}`);
    return res.data;
  },

  // Profiling
  async getDatasetProfiling(datasetId: string): Promise<ProfilingReport> {
    const res = await api.get(`/profiling/${datasetId}`);
    return res.data;
  },

  // SQL Query
  async executeQuery(datasetId: string, query: string, limit: number = 500): Promise<SafeQueryResponse> {
    const res = await api.post('/query/execute', { dataset_id: datasetId, query, limit });
    return res.data;
  },
  async getTableSchema(datasetId: string) {
    const res = await api.get(`/query/${datasetId}/schema`);
    return res.data;
  },

  // Analytics Engine
  async getDescriptiveStats(datasetId: string, columns?: string[]) {
    const res = await api.post('/analytics/descriptive-stats', { dataset_id: datasetId, columns });
    return res.data;
  },
  async getTrendForecast(datasetId: string, timeColumn: string, valueColumn: string, horizonPeriods: number = 6) {
    const res = await api.post('/analytics/trend-forecast', {
      dataset_id: datasetId,
      time_column: timeColumn,
      value_column: valueColumn,
      horizon_periods: horizonPeriods,
    });
    return res.data;
  },
  async getAnomalies(datasetId: string, features?: string[], contamination: number = 0.05) {
    const res = await api.post('/analytics/anomalies', {
      dataset_id: datasetId,
      features,
      contamination,
    });
    return res.data;
  },
  async getClustering(datasetId: string, features?: string[], nClusters: number = 3) {
    const res = await api.post('/analytics/clustering', {
      dataset_id: datasetId,
      features,
      n_clusters: nClusters,
    });
    return res.data;
  },

  // Investigations & LangGraph AI
  async runInvestigation(datasetId: string, question: string, conversationId?: string): Promise<InvestigationResponse> {
    const res = await api.post('/investigations/', {
      dataset_id: datasetId,
      question,
      conversation_id: conversationId,
    });
    return res.data;
  },
  async getConversations(datasetId?: string) {
    const res = await api.get('/investigations/conversations', { params: { dataset_id: datasetId } });
    return res.data;
  },
  async getConversationHistory(conversationId: string) {
    const res = await api.get(`/investigations/conversations/${conversationId}`);
    return res.data;
  },

  // Reports
  async listReports(): Promise<ReportItem[]> {
    const res = await api.get('/reports/');
    return res.data;
  },
  async generateReport(datasetId: string, title: string, description?: string, conversationId?: string): Promise<ReportItem> {
    const res = await api.post('/reports/generate', {
      dataset_id: datasetId,
      title,
      description,
      conversation_id: conversationId,
    });
    return res.data;
  },

  // Settings
  async getSettingsConfig() {
    const res = await api.get('/settings/config');
    return res.data;
  },
  async updateSettingsConfig(data: any) {
    const res = await api.post('/settings/config', data);
    return res.data;
  },

  // Organization & Workspaces
  async getOrganizationDetails() {
    const res = await api.get('/organization/');
    return res.data;
  },
  async listMembers(): Promise<User[]> {
    const res = await api.get('/organization/members');
    return res.data;
  },
  async inviteMember(data: any): Promise<User> {
    const res = await api.post('/organization/invite', data);
    return res.data;
  },
  async listWorkspaces() {
    const res = await api.get('/organization/workspaces');
    return res.data;
  },
  async createWorkspace(data: any) {
    const res = await api.post('/organization/workspaces', data);
    return res.data;
  },
};
