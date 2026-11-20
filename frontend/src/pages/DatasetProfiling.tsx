import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/api';
import { ProfilingReport, ColumnProfile, CleaningRecommendation } from '../types';
import {
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  FileSearch,
  Sparkles,
  BarChart,
  RefreshCw,
  Lock,
  ArrowRight,
  TrendingUp,
  Activity
} from 'lucide-react';

export const DatasetProfiling: React.FC = () => {
  const { selectedDataset, datasets, setSelectedDataset } = useAuth();
  const [report, setReport] = useState<ProfilingReport | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedColumn, setSelectedColumn] = useState<ColumnProfile | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'dictionary' | 'recommendations' | 'correlations'>('overview');

  useEffect(() => {
    if (selectedDataset) {
      loadReport(selectedDataset.id);
    }
  }, [selectedDataset]);

  const loadReport = async (datasetId: string) => {
    setIsLoading(true);
    try {
      const data = await apiClient.getDatasetProfiling(datasetId);
      setReport(data);
      if (data.columns && data.columns.length > 0) {
        setSelectedColumn(data.columns[0]);
      }
    } catch (err) {
      console.error('Failed to load profiling report:', err);
    } finally {
      setIsLoading(false);
    }
  };

  if (!selectedDataset) {
    return (
      <div className="py-20 text-center">
        <FileSearch className="w-12 h-12 text-slate-400 mx-auto mb-3 opacity-50" />
        <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">No Dataset Selected</h3>
        <p className="text-xs text-slate-500 mt-1">Please select an active dataset to view intelligent data profiling.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Header & Dataset Switcher */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">Intelligent Data Profiling</h2>
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-500">
              {selectedDataset.name}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Automatic schema inference, anomaly detection, statistical distribution & quality grading.
          </p>
        </div>

        {/* Immutability Guarantee Badge */}
        <div className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-500">
          <Lock className="w-3.5 h-3.5" />
          <span className="font-semibold text-[11px]">Original Data Guaranteed Immutable</span>
        </div>
      </div>

      {isLoading ? (
        <div className="py-24 text-center">
          <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Computing Comprehensive Data Profile...</p>
          <p className="text-xs text-slate-400 mt-1">Evaluating null distributions, outliers, and relational parameters</p>
        </div>
      ) : report ? (
        <>
          {/* Quality Score Hero Card */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
            {/* Score & Grade Pillar */}
            <div className="md:col-span-1 p-6 rounded-2xl bg-gradient-to-br from-indigo-900/60 to-slate-900 border border-indigo-500/20 text-white flex flex-col items-center justify-center text-center shadow-sm">
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-300">Data Quality Score</span>
              <div className="mt-3 relative flex items-center justify-center">
                <div className="w-24 h-24 rounded-full border-4 border-indigo-500/30 flex items-center justify-center">
                  <span className="text-3xl font-extrabold">{report.overall_quality_score}</span>
                  <span className="text-xs text-slate-400 self-start mt-2">/100</span>
                </div>
              </div>
              <div className="mt-3 inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Grade {report.quality_grade} Quality</span>
              </div>
            </div>

            {/* 4 Pillars Breakdown */}
            <div className="md:col-span-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {report.quality_metrics.map((metric, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold text-slate-600 dark:text-slate-300">{metric.name}</span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        metric.status === 'good' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500'
                      }`}>
                        {metric.score}%
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">{metric.details}</p>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden mt-3">
                    <div className="bg-indigo-500 h-full rounded-full" style={{ width: `${metric.score}%` }}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="border-b border-slate-200 dark:border-slate-800 flex space-x-6 text-xs font-semibold">
            <button
              onClick={() => setActiveTab('overview')}
              className={`pb-3 border-b-2 transition ${
                activeTab === 'overview'
                  ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
                  : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Summary & Statistics ({report.column_count} Columns)
            </button>
            <button
              onClick={() => setActiveTab('dictionary')}
              className={`pb-3 border-b-2 transition ${
                activeTab === 'dictionary'
                  ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
                  : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Interactive Data Dictionary
            </button>
            <button
              onClick={() => setActiveTab('recommendations')}
              className={`pb-3 border-b-2 transition ${
                activeTab === 'recommendations'
                  ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
                  : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Cleaning Recommendations ({report.recommendations.length})
            </button>
            <button
              onClick={() => setActiveTab('correlations')}
              className={`pb-3 border-b-2 transition ${
                activeTab === 'correlations'
                  ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
                  : 'border-transparent text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Correlations Matrix ({report.correlations?.length || 0})
            </button>
          </div>

          {/* Tab 1: Overview Summary */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Columns Table */}
              <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
                <div className="p-4 border-b border-slate-200 dark:border-slate-800">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Column Distributions</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="px-4 py-2.5">Field</th>
                        <th className="px-4 py-2.5">Type</th>
                        <th className="px-4 py-2.5">Nulls</th>
                        <th className="px-4 py-2.5">Distinct</th>
                        <th className="px-4 py-2.5">Mean / Mode</th>
                        <th className="px-4 py-2.5">Outliers</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {report.columns.map((col) => (
                        <tr
                          key={col.name}
                          onClick={() => setSelectedColumn(col)}
                          className={`cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition ${
                            selectedColumn?.name === col.name ? 'bg-indigo-50/50 dark:bg-indigo-950/20' : ''
                          }`}
                        >
                          <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white font-mono">
                            {col.name}
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 uppercase">
                              {col.semantic_type}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono">
                            {col.null_count > 0 ? (
                              <span className="text-amber-500">{col.null_count} ({col.null_percentage}%)</span>
                            ) : (
                              <span className="text-slate-400">0%</span>
                            )}
                          </td>
                          <td className="px-4 py-3 font-mono text-slate-700 dark:text-slate-300">
                            {col.unique_count} ({col.unique_percentage}%)
                          </td>
                          <td className="px-4 py-3 font-mono text-slate-700 dark:text-slate-300">
                            {col.mean !== null && col.mean !== undefined ? col.mean.toLocaleString() : (col.top_categories?.[0]?.category || '—')}
                          </td>
                          <td className="px-4 py-3 font-mono">
                            {col.outlier_count && col.outlier_count > 0 ? (
                              <span className="text-rose-500 font-semibold">{col.outlier_count}</span>
                            ) : (
                              <span className="text-slate-400">0</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Column Deep Dive Card */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
                {selectedColumn ? (
                  <>
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white font-mono">
                          {selectedColumn.name}
                        </h4>
                        <span className="text-[10px] uppercase font-bold text-indigo-500">
                          {selectedColumn.semantic_type} &bull; {selectedColumn.data_type}
                        </span>
                      </div>
                      <span className="text-xs text-slate-400">
                        {selectedColumn.total_count} total values
                      </span>
                    </div>

                    {/* Numeric parameters */}
                    {selectedColumn.mean !== null && selectedColumn.mean !== undefined && (
                      <div className="space-y-2 text-xs">
                        <span className="text-[11px] font-bold text-slate-400 uppercase">Parametric Bounds</span>
                        <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                          <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800">
                            <span className="text-slate-400 text-[10px] block">Mean</span>
                            <span className="font-bold text-slate-800 dark:text-slate-200">{selectedColumn.mean}</span>
                          </div>
                          <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800">
                            <span className="text-slate-400 text-[10px] block">Std Dev</span>
                            <span className="font-bold text-slate-800 dark:text-slate-200">{selectedColumn.std}</span>
                          </div>
                          <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800">
                            <span className="text-slate-400 text-[10px] block">Median (P50)</span>
                            <span className="font-bold text-slate-800 dark:text-slate-200">{selectedColumn.median}</span>
                          </div>
                          <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800">
                            <span className="text-slate-400 text-[10px] block">IQR Outliers</span>
                            <span className="font-bold text-rose-500">{selectedColumn.outlier_count || 0}</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Top Categorical Frequencies */}
                    {selectedColumn.top_categories && selectedColumn.top_categories.length > 0 && (
                      <div className="space-y-2">
                        <span className="text-[11px] font-bold text-slate-400 uppercase">Top Category Counts</span>
                        <div className="space-y-1.5 text-xs">
                          {selectedColumn.top_categories.map((cat, i) => (
                            <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800">
                              <span className="font-medium text-slate-700 dark:text-slate-300 truncate max-w-[150px]">{cat.category}</span>
                              <span className="font-mono text-indigo-500 font-bold">{cat.count}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Sample Values */}
                    <div>
                      <span className="text-[11px] font-bold text-slate-400 uppercase block mb-1.5">Sample Values</span>
                      <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
                        {selectedColumn.sample_values.map((v, i) => (
                          <span key={i} className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {String(v)}
                          </span>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-slate-500 text-center py-10">Select a column to inspect distribution.</p>
                )}
              </div>
            </div>
          )}

          {/* Tab 2: Interactive Data Dictionary */}
          {activeTab === 'dictionary' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">Automated Enterprise Data Dictionary</h3>
              <p className="text-xs text-slate-400 mb-6">Derived automatically from dataset schema and mathematical distribution profiling.</p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {report.columns.map((col) => (
                  <div key={col.name} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-sm text-slate-900 dark:text-white">{col.name}</span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-500/10 text-indigo-500 uppercase">
                        {col.semantic_type}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Physical data type: <span className="font-mono text-slate-700 dark:text-slate-300">{col.data_type}</span> &bull; Nulls: <span className="font-mono">{col.null_percentage}%</span> &bull; Uniqueness: <span className="font-mono">{col.unique_percentage}%</span>
                    </p>
                    <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-[11px] text-slate-400">
                      <span>Sample: {String(col.sample_values[0] || '—')}</span>
                      <span>{col.outlier_count ? `${col.outlier_count} Outliers` : 'Clean Bounds'}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab 3: Actionable Cleaning Recommendations */}
          {activeTab === 'recommendations' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/40 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-indigo-900 dark:text-indigo-300">SHERLOCK Non-Destructive Policy</h4>
                  <p className="text-[11px] text-indigo-700 dark:text-indigo-400 mt-0.5">
                    Original uploaded datasets are never altered in place. Cleaning recommendations provide guidelines for analytical transformations and sandbox SQL filters.
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {report.recommendations.map((rec) => (
                  <div key={rec.id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-start space-x-4">
                    <div className={`p-2 rounded-xl flex-shrink-0 ${
                      rec.severity === 'high' ? 'bg-rose-500/10 text-rose-500' : 'bg-amber-500/10 text-amber-500'
                    }`}>
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">{rec.issue_type.replace('_', ' ')}</span>
                        {rec.column && (
                          <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            {rec.column}
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white mt-1">{rec.description}</p>
                      <div className="mt-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 space-y-1">
                        <p><strong className="text-indigo-500">Recommended Action:</strong> {rec.recommended_action}</p>
                        <p><strong className="text-emerald-500">Expected Impact:</strong> {rec.impact}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tab 4: Correlations Matrix */}
          {activeTab === 'correlations' && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">Empirical Pearson Correlation Matrix</h3>
              <p className="text-xs text-slate-400 mb-6">Identifies significant linear relationships (|r| &ge; 0.20) across all numeric dimensions.</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {report.correlations && report.correlations.length > 0 ? (
                  report.correlations.map((corr, idx) => (
                    <div key={idx} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                          {corr.strength} Correlation
                        </span>
                        <span className={`px-2 py-0.5 rounded text-xs font-mono font-bold ${
                          corr.correlation > 0 ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'
                        }`}>
                          r = {corr.correlation}
                        </span>
                      </div>
                      <p className="text-xs font-mono text-slate-600 dark:text-slate-400">
                        <span className="text-indigo-400">{corr.column_a}</span> &harr; <span className="text-cyan-400">{corr.column_b}</span>
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500 col-span-3 py-6 text-center">No high linear correlations detected.</p>
                )}
              </div>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
};
