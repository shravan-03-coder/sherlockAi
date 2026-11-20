import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/api';
import {
  Brain,
  Database,
  Search,
  Sparkles,
  ArrowRight,
  ShieldCheck,
  TrendingUp,
  LineChart,
  FileText,
  AlertCircle,
  Clock,
  Layers,
  CheckCircle2,
  Cpu
} from 'lucide-react';
import { Dataset, ReportItem } from '../types';

interface MainDashboardProps {
  onNavigate: (page: string, params?: any) => void;
  onAskQuestion: (question: string) => void;
}

export const MainDashboard: React.FC<MainDashboardProps> = ({ onNavigate, onAskQuestion }) => {
  const { user, datasets, selectedDataset, setSelectedDataset } = useAuth();
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [conversations, setConversations] = useState<any[]>([]);
  const [quickQuestion, setQuickQuestion] = useState('');

  useEffect(() => {
    apiClient.listReports().then(setReports).catch(() => {});
    apiClient.getConversations().then(setConversations).catch(() => {});
  }, []);

  const totalRows = datasets.reduce((acc, d) => acc + d.row_count, 0);
  const avgQualityScore = datasets.length > 0
    ? Math.round(datasets.reduce((acc, d) => acc + d.quality_score, 0) / datasets.length)
    : 100;

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quickQuestion.trim()) {
      onAskQuestion(quickQuestion);
    }
  };

  const sampleQuestions = [
    'Why did our revenue decrease this month?',
    'Which products generate the highest profit?',
    'Identify unusual transactions and anomalies',
    'Predict next month\'s sales volume',
    'Which customer segment has the highest churn risk?'
  ];

  return (
    <div className="space-y-8">
      {/* Welcome & Quick Investigation Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-900/60 via-slate-900 to-slate-900 border border-indigo-500/20 p-6 md:p-8">
        <div className="max-w-3xl relative z-10">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Autonomous Enterprise Data Detective</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
            Welcome back, {user?.full_name?.split(' ')[0] || 'Analyst'}
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            SHERLOCK AI is active on <span className="text-indigo-400 font-semibold">{datasets.length} datasets</span>. Ask complex business questions in natural language and receive evidence-supported causal answers.
          </p>

          {/* Natural Language Prompt Input */}
          <form onSubmit={handleQuickSubmit} className="mt-6 flex flex-col sm:flex-row items-center gap-2">
            <div className="relative flex-1 w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="text"
                value={quickQuestion}
                onChange={(e) => setQuickQuestion(e.target.value)}
                placeholder="Ask any question: e.g. Why did our revenue decrease this month?"
                className="w-full text-xs md:text-sm bg-slate-950/80 border border-slate-700 rounded-xl pl-10 pr-4 py-3 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-inner"
              />
            </div>
            <button
              type="submit"
              className="w-full sm:w-auto px-6 py-3 rounded-xl text-xs md:text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30 flex items-center justify-center space-x-2 transition"
            >
              <span>Investigate</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Sample Prompts Pills */}
          <div className="mt-4 flex flex-wrap gap-2 text-xs">
            <span className="text-slate-400 self-center text-[11px]">Try asking:</span>
            {sampleQuestions.slice(0, 3).map((q, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onAskQuestion(q)}
                className="px-2.5 py-1 rounded-lg bg-slate-800/80 hover:bg-indigo-900/40 text-slate-300 hover:text-white border border-slate-700/80 text-[11px] transition text-left"
              >
                &ldquo;{q}&rdquo;
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4 Core KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Total Datasets
            </span>
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-500">
              <Database className="w-5 h-5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">{datasets.length}</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {datasets.filter(d => d.is_sample).length} enterprise sample datasets
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Verified Records
            </span>
            <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-500">
              <Layers className="w-5 h-5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">{totalRows.toLocaleString()}</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Indexed for in-process SQL</p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Quality Health Index
            </span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-500">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">{avgQualityScore}%</p>
          <p className="mt-1 text-xs text-emerald-500 font-medium flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Grade A Data Health</span>
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              AI Multi-Agent Graph
            </span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-500">
              <Cpu className="w-5 h-5" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">7 Specialized</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">LangGraph coordinated agents</p>
        </div>
      </div>

      {/* Main Grid: Active Datasets & Recent Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Dataset Quick Selector & Metrics */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Available Datasets</h3>
            <button
              onClick={() => onNavigate('datasets')}
              className="text-xs font-semibold text-indigo-500 hover:text-indigo-400 flex items-center space-x-1"
            >
              <span>Manage Datasets</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
            {datasets.map((dataset) => (
              <div
                key={dataset.id}
                onClick={() => setSelectedDataset(dataset)}
                className={`p-4 flex items-center justify-between cursor-pointer transition ${
                  selectedDataset?.id === dataset.id
                    ? 'bg-indigo-50/50 dark:bg-indigo-950/20'
                    : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                }`}
              >
                <div className="flex items-center space-x-3.5">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 font-bold uppercase text-xs">
                    {dataset.file_type}
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                      {dataset.name}
                      {dataset.is_sample && (
                        <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-indigo-500/10 text-indigo-500 border border-indigo-500/20">
                          Demo
                        </span>
                      )}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {dataset.row_count.toLocaleString()} rows &bull; {dataset.column_count} columns &bull; {(dataset.file_size_bytes / 1024).toFixed(1)} KB
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                      dataset.quality_score >= 80
                        ? 'bg-emerald-500/10 text-emerald-500'
                        : 'bg-amber-500/10 text-amber-500'
                    }`}
                  >
                    Quality: {dataset.quality_score}%
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedDataset(dataset);
                      onNavigate('profiling');
                    }}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition"
                  >
                    Profile
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Col: Recent Investigations & Reports */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Recent Investigations</h3>
            <button
              onClick={() => onNavigate('conversations')}
              className="text-xs font-semibold text-indigo-500 hover:text-indigo-400 flex items-center space-x-1"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 divide-y divide-slate-100 dark:divide-slate-800">
            {conversations.slice(0, 4).map((c) => (
              <div
                key={c.id}
                onClick={() => onNavigate('conversations', { conversationId: c.id })}
                className="py-3 first:pt-0 last:pb-0 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 p-2 rounded-xl transition"
              >
                <div className="flex items-center space-x-2">
                  <Brain className="w-4 h-4 text-indigo-500 flex-shrink-0" />
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                    {c.title}
                  </p>
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400 pl-6">
                  <span>{c.dataset_name}</span>
                  <span>{new Date(c.updated_at).toLocaleDateString()}</span>
                </div>
              </div>
            ))}

            {conversations.length === 0 && (
              <div className="py-8 text-center text-xs text-slate-500">
                <Clock className="w-6 h-6 mx-auto mb-2 opacity-40" />
                <p>No previous investigations recorded.</p>
                <button
                  onClick={() => onNavigate('ai-analyst')}
                  className="mt-3 text-indigo-500 font-semibold hover:underline"
                >
                  Start your first investigation
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
