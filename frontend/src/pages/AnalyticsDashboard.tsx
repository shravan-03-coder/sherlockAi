import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/api';
import { InteractiveChart } from '../components/charts/InteractiveChart';
import {
  LineChart,
  TrendingUp,
  AlertTriangle,
  Users,
  Layers,
  Activity,
  Zap,
  RefreshCw,
  Sliders,
  CheckCircle2,
  PieChart
} from 'lucide-react';

export const AnalyticsDashboard: React.FC = () => {
  const { selectedDataset } = useAuth();
  const [activeEngine, setActiveEngine] = useState<'stats' | 'trend' | 'anomalies' | 'clustering'>('trend');

  // Stats State
  const [statsData, setStatsData] = useState<any>(null);
  const [isStatsLoading, setIsStatsLoading] = useState(false);

  // Trend / Forecast State
  const [forecastData, setForecastData] = useState<any>(null);
  const [timeCol, setTimeCol] = useState('');
  const [valCol, setValCol] = useState('');
  const [isForecastLoading, setIsForecastLoading] = useState(false);

  // Anomalies State
  const [anomalyData, setAnomalyData] = useState<any>(null);
  const [isAnomalyLoading, setIsAnomalyLoading] = useState(false);

  // Clustering State
  const [clusterData, setClusterData] = useState<any>(null);
  const [isClusterLoading, setIsClusterLoading] = useState(false);

  useEffect(() => {
    if (selectedDataset) {
      loadInitialAnalytics();
    }
  }, [selectedDataset]);

  const loadInitialAnalytics = async () => {
    if (!selectedDataset) return;
    
    // Auto-detect date & numeric columns from profiling
    try {
      const profiling = await apiClient.getDatasetProfiling(selectedDataset.id);
      const dateCols = profiling.columns.filter((c) => c.semantic_type === 'datetime' || c.name.toLowerCase().includes('date'));
      const numCols = profiling.columns.filter((c) => c.semantic_type === 'numeric');

      if (dateCols.length > 0 && numCols.length > 0) {
        setTimeCol(dateCols[0].name);
        setValCol(numCols[0].name);
        runForecast(dateCols[0].name, numCols[0].name);
      } else if (numCols.length > 0) {
        loadDescriptiveStats();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadDescriptiveStats = async () => {
    if (!selectedDataset) return;
    setIsStatsLoading(true);
    try {
      const res = await apiClient.getDescriptiveStats(selectedDataset.id);
      setStatsData(res);
    } catch (e) {
      console.error(e);
    } finally {
      setIsStatsLoading(false);
    }
  };

  const runForecast = async (tc: string, vc: string) => {
    if (!selectedDataset || !tc || !vc) return;
    setIsForecastLoading(true);
    try {
      const res = await apiClient.getTrendForecast(selectedDataset.id, tc, vc, 6);
      setForecastData(res);
    } catch (e) {
      console.error(e);
    } finally {
      setIsForecastLoading(false);
    }
  };

  const runAnomalyDetection = async () => {
    if (!selectedDataset) return;
    setIsAnomalyLoading(true);
    try {
      const res = await apiClient.getAnomalies(selectedDataset.id, undefined, 0.05);
      setAnomalyData(res);
    } catch (e) {
      console.error(e);
    } finally {
      setIsAnomalyLoading(false);
    }
  };

  const runClustering = async () => {
    if (!selectedDataset) return;
    setIsClusterLoading(true);
    try {
      const res = await apiClient.getClustering(selectedDataset.id, undefined, 3);
      setClusterData(res);
    } catch (e) {
      console.error(e);
    } finally {
      setIsClusterLoading(false);
    }
  };

  if (!selectedDataset) {
    return (
      <div className="py-20 text-center">
        <LineChart className="w-12 h-12 text-slate-400 mx-auto mb-3 opacity-50" />
        <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">No Dataset Selected</h3>
        <p className="text-xs text-slate-500 mt-1">Please select an active dataset to use the analytics engine.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <LineChart className="w-5 h-5 text-indigo-500" />
            <span>Deterministic Analytics & ML Engine</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Parametric statistics, Isolation Forest anomaly scoring, and scikit-learn predictive forecasting.
          </p>
        </div>

        {/* Engine Tabs */}
        <div className="flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold">
          <button
            onClick={() => {
              setActiveEngine('trend');
              if (!forecastData && timeCol && valCol) runForecast(timeCol, valCol);
            }}
            className={`px-3 py-1.5 rounded-lg transition ${
              activeEngine === 'trend'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Trend Forecast
          </button>
          <button
            onClick={() => {
              setActiveEngine('anomalies');
              if (!anomalyData) runAnomalyDetection();
            }}
            className={`px-3 py-1.5 rounded-lg transition ${
              activeEngine === 'anomalies'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Anomaly Detection
          </button>
          <button
            onClick={() => {
              setActiveEngine('clustering');
              if (!clusterData) runClustering();
            }}
            className={`px-3 py-1.5 rounded-lg transition ${
              activeEngine === 'clustering'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Segmentation
          </button>
          <button
            onClick={() => {
              setActiveEngine('stats');
              if (!statsData) loadDescriptiveStats();
            }}
            className={`px-3 py-1.5 rounded-lg transition ${
              activeEngine === 'stats'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Descriptive Stats
          </button>
        </div>
      </div>

      {/* Engine 1: Trend Forecasting */}
      {activeEngine === 'trend' && (
        <div className="space-y-6">
          {forecastData ? (
            <>
              {/* Metric Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
                  <span className="text-slate-400 text-[10px] font-bold uppercase">R² Model Fit</span>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                    {forecastData.model_metrics?.r2_score}
                  </p>
                  <span className="text-[10px] text-emerald-500 font-semibold">High Predictive Confidence</span>
                </div>
                <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
                  <span className="text-slate-400 text-[10px] font-bold uppercase">Period Growth Rate</span>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                    {forecastData.model_metrics?.period_growth_rate_pct}%
                  </p>
                  <span className="text-[10px] text-indigo-400 font-semibold">Trend Momentum</span>
                </div>
                <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
                  <span className="text-slate-400 text-[10px] font-bold uppercase">Mean Absolute Error</span>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                    {forecastData.model_metrics?.mae}
                  </p>
                  <span className="text-[10px] text-slate-400">Residual Variance</span>
                </div>
                <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
                  <span className="text-slate-400 text-[10px] font-bold uppercase">Horizon Duration</span>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                    {forecastData.forecast_periods} Periods
                  </p>
                  <span className="text-[10px] text-slate-400">Deterministic Linear Projection</span>
                </div>
              </div>

              {/* Chart */}
              <InteractiveChart
                config={{
                  chart_type: 'line',
                  title: `${forecastData.value_column} History & Forecast`,
                  x_axis: 'period',
                  y_axis: 'actual',
                  series_name: 'Historical Actual',
                  data: [
                    ...forecastData.history.map((h: any) => ({ period: h.date, actual: h.actual, forecast: null })),
                    ...forecastData.forecast.map((f: any) => ({ period: f.date, actual: null, forecast: f.forecast }))
                  ]
                }}
              />
            </>
          ) : (
            <div className="p-12 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
              <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin mx-auto mb-3" />
              <p className="text-xs text-slate-500">Calculating historical trajectory and regression trend...</p>
            </div>
          )}
        </div>
      )}

      {/* Engine 2: Anomaly Detection */}
      {activeEngine === 'anomalies' && (
        <div className="space-y-6">
          {anomalyData ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
                  <span className="text-slate-400 text-[10px] font-bold uppercase">Total Anomalies Flagged</span>
                  <p className="text-xl font-extrabold text-rose-500 mt-1">{anomalyData.anomaly_count}</p>
                  <span className="text-[10px] text-slate-400">Isolation Forest evaluation</span>
                </div>
                <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
                  <span className="text-slate-400 text-[10px] font-bold uppercase">Anomaly Ratio</span>
                  <p className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                    {anomalyData.anomaly_percentage}%
                  </p>
                  <span className="text-[10px] text-slate-400">Contamination coefficient: 0.05</span>
                </div>
                <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
                  <span className="text-slate-400 text-[10px] font-bold uppercase">Features Evaluated</span>
                  <p className="text-xl font-extrabold text-indigo-500 mt-1">
                    {anomalyData.features_used?.length || 0}
                  </p>
                  <span className="text-[10px] text-slate-400">Multivariate hyper-plane isolation</span>
                </div>
              </div>

              {/* Sample Anomalies Table */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
                <div className="p-4 border-b border-slate-200 dark:border-slate-800">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">Flagged Outlier Records (Highest Severity)</h4>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 font-semibold">
                      <tr>
                        <th className="px-4 py-2.5">Row Index</th>
                        <th className="px-4 py-2.5">Severity Score</th>
                        {anomalyData.features_used?.map((f: string) => (
                          <th key={f} className="px-4 py-2.5">{f}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {anomalyData.sample_anomalies?.map((item: any, idx: number) => (
                        <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                          <td className="px-4 py-2 text-slate-400">#{item.row_index}</td>
                          <td className="px-4 py-2">
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/10 text-rose-500">
                              {item.severity_score}
                            </span>
                          </td>
                          {anomalyData.features_used?.map((f: string) => (
                            <td key={f} className="px-4 py-2 text-slate-700 dark:text-slate-300">
                              {item[f] !== undefined ? String(item[f]) : '—'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="p-12 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
              <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin mx-auto mb-3" />
              <p className="text-xs text-slate-500">Fitting Isolation Forest outlier trees...</p>
            </div>
          )}
        </div>
      )}

      {/* Engine 3: Clustering Segmentation */}
      {activeEngine === 'clustering' && (
        <div className="space-y-6">
          {clusterData ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
                  <span className="text-slate-400 text-[10px] font-bold uppercase">Clusters Formed</span>
                  <p className="text-xl font-extrabold text-indigo-500 mt-1">{clusterData.n_clusters} Segments</p>
                  <span className="text-[10px] text-slate-400">K-Means centroid clustering</span>
                </div>
                <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
                  <span className="text-slate-400 text-[10px] font-bold uppercase">Silhouette Quality</span>
                  <p className="text-xl font-extrabold text-emerald-500 mt-1">{clusterData.silhouette_score}</p>
                  <span className="text-[10px] text-slate-400">Separation validation metric (&gt; 0.50 is strong)</span>
                </div>
              </div>

              {/* Cluster Profiles */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {clusterData.clusters?.map((c: any) => (
                  <div key={c.cluster_id} className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                        Segment #{c.cluster_id + 1}
                      </h4>
                      <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-indigo-500/10 text-indigo-500">
                        {c.percentage}% ({c.size} rows)
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs font-mono">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block font-sans">Centroid Means:</span>
                      {Object.keys(c.means || {}).map((mKey) => (
                        <div key={mKey} className="flex items-center justify-between p-1.5 rounded-lg bg-slate-50 dark:bg-slate-800">
                          <span className="text-slate-500 truncate max-w-[140px]">{mKey}</span>
                          <span className="font-bold text-slate-800 dark:text-slate-200">{c.means[mKey]}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="p-12 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
              <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin mx-auto mb-3" />
              <p className="text-xs text-slate-500">Normalizing features and running KMeans clustering...</p>
            </div>
          )}
        </div>
      )}

      {/* Engine 4: Descriptive Statistics */}
      {activeEngine === 'stats' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm space-y-4">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">Parametric Distribution Matrix</h4>
          {statsData ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 font-semibold">
                  <tr>
                    <th className="px-4 py-2.5">Dimension</th>
                    <th className="px-4 py-2.5">Mean</th>
                    <th className="px-4 py-2.5">Std Dev</th>
                    <th className="px-4 py-2.5">Min</th>
                    <th className="px-4 py-2.5">Median (P50)</th>
                    <th className="px-4 py-2.5">Max</th>
                    <th className="px-4 py-2.5">Skewness</th>
                    <th className="px-4 py-2.5">Kurtosis</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {Object.keys(statsData).map((col) => {
                    const s = statsData[col];
                    return (
                      <tr key={col} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-2.5 font-bold text-indigo-400">{col}</td>
                        <td className="px-4 py-2.5 text-slate-800 dark:text-slate-200">{s.mean}</td>
                        <td className="px-4 py-2.5 text-slate-800 dark:text-slate-200">{s.std}</td>
                        <td className="px-4 py-2.5 text-slate-800 dark:text-slate-200">{s.min}</td>
                        <td className="px-4 py-2.5 text-slate-800 dark:text-slate-200">{s.median}</td>
                        <td className="px-4 py-2.5 text-slate-800 dark:text-slate-200">{s.max}</td>
                        <td className="px-4 py-2.5 text-slate-800 dark:text-slate-200">{s.skew}</td>
                        <td className="px-4 py-2.5 text-slate-800 dark:text-slate-200">{s.kurtosis}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-slate-500">Loading descriptive statistics...</p>
          )}
        </div>
      )}
    </div>
  );
};
