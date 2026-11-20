export interface User {
  id: string;
  email: string;
  full_name: string;
  role: 'owner' | 'admin' | 'analyst' | 'viewer';
  organization_id: string;
  organization_name?: string;
  is_active: boolean;
  created_at: string;
}

export interface Dataset {
  id: string;
  name: string;
  description?: string;
  file_type: string;
  file_size_bytes: number;
  row_count: number;
  column_count: number;
  table_name: string;
  status: 'pending' | 'profiling' | 'ready' | 'error';
  error_message?: string;
  quality_score: number;
  is_sample: boolean;
  organization_id: string;
  workspace_id?: string;
  created_by_id: string;
  created_at: string;
  updated_at: string;
}

export interface ColumnProfile {
  name: string;
  data_type: string;
  semantic_type: string;
  total_count: number;
  null_count: number;
  null_percentage: number;
  unique_count: number;
  unique_percentage: number;
  sample_values: any[];
  mean?: number;
  std?: number;
  min?: number;
  p25?: number;
  median?: number;
  p75?: number;
  max?: number;
  outlier_count?: number;
  outlier_percentage?: number;
  top_categories?: { category: string; count: number }[];
}

export interface DataQualityMetric {
  name: string;
  score: number;
  status: 'good' | 'warning' | 'critical';
  details: string;
}

export interface CleaningRecommendation {
  id: string;
  column?: string;
  issue_type: string;
  severity: 'high' | 'medium' | 'low';
  description: string;
  recommended_action: string;
  impact: string;
}

export interface ProfilingReport {
  dataset_id: string;
  row_count: number;
  column_count: number;
  duplicate_rows_count: number;
  duplicate_rows_percentage: number;
  overall_quality_score: number;
  quality_grade: string;
  quality_metrics: DataQualityMetric[];
  columns: ColumnProfile[];
  correlations?: { column_a: string; column_b: string; correlation: number; strength: string }[];
  recommendations: CleaningRecommendation[];
}

export interface ChartConfig {
  chart_type: 'line' | 'bar' | 'pie' | 'scatter' | 'area';
  title: string;
  x_axis: string;
  y_axis: string;
  series_name?: string;
  data: any[];
}

export interface AgentStep {
  agent_name: string;
  action: string;
  status: 'thinking' | 'executing' | 'completed' | 'failed';
  details?: string;
  output?: any;
}

export interface EvidenceCard {
  summary: string;
  supporting_calculations: { dimension: string; parameters: any }[];
  sql_query?: string;
  query_results_sample?: any[];
  chart_config?: ChartConfig;
  dataset_references: string[];
  assumptions: string[];
  limitations: string[];
  confidence_score: number;
}

export interface InvestigationResponse {
  conversation_id: string;
  message_id: string;
  question: string;
  evidence: EvidenceCard;
  steps: AgentStep[];
  full_answer: string;
}

export interface SafeQueryResponse {
  dataset_id: string;
  query: string;
  columns: string[];
  rows: any[];
  row_count: number;
  execution_time_ms: number;
  is_truncated: boolean;
  error?: string;
}

export interface FindingItem {
  title: string;
  description: string;
  evidence_metrics: Record<string, any>;
  severity: string;
}

export interface RecommendationItem {
  title: string;
  action: string;
  expected_impact: string;
  priority: string;
}

export interface TableColumnInfo {
  name: string;
  type: string;
  nullable?: boolean;
}

export interface TableSchemaResponse {
  dataset_id: string;
  table_name: string;
  columns: TableColumnInfo[];
}

export interface ReportItem {
  id: string;
  title: string;
  description?: string;
  dataset_id: string;
  conversation_id?: string;
  executive_summary: string;
  findings: FindingItem[];
  recommendations: RecommendationItem[];
  pdf_url?: string;
  excel_url?: string;
  created_at: string;
}
