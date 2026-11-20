import React, { useState, useEffect } from 'react';
import { 
  Cpu, 
  Key, 
  ShieldCheck, 
  CheckCircle2, 
  AlertCircle, 
  Save, 
  RefreshCw, 
  Eye, 
  EyeOff,
  Server,
  Zap,
  Info
} from 'lucide-react';
import { apiClient } from '../services/api';

export const SettingsPage: React.FC = () => {
  const [config, setConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form state
  const [llmProvider, setLlmProvider] = useState<string>('mock');
  const [openAiKey, setOpenAiKey] = useState<string>('');
  const [geminiKey, setGeminiKey] = useState<string>('');
  const [showOpenAiKey, setShowOpenAiKey] = useState(false);
  const [showGeminiKey, setShowGeminiKey] = useState(false);

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await apiClient.getSettingsConfig();
      setConfig(data);
      setLlmProvider(data.llm_provider || 'mock');
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to load system settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError(null);
      setSuccess(null);

      const payload: any = { llm_provider: llmProvider };
      if (openAiKey) payload.openai_api_key = openAiKey;
      if (geminiKey) payload.gemini_api_key = geminiKey;

      const res = await apiClient.updateSettingsConfig(payload);
      setSuccess(`System settings updated successfully. Engine running in [${res.llm_provider.toUpperCase()}] mode.`);
      setOpenAiKey('');
      setGeminiKey('');
      await fetchConfig();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to update system settings. Make sure you have Admin permissions.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 space-y-4">
        <RefreshCw className="w-10 h-10 text-brand-500 animate-spin" />
        <p className="text-slate-400 font-medium">Loading system configurations...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">System Settings & AI Orchestration</h1>
        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
          Configure multi-agent LLM providers, sandbox isolation constraints, and query runtime execution boundaries.
        </p>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50 rounded-xl flex items-center gap-3 text-rose-600 dark:text-rose-400">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span className="text-sm font-medium">{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 rounded-xl flex items-center gap-3 text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span className="text-sm font-medium">{success}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-8">
        {/* AI Engine Configuration */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-brand-500/10 text-brand-500 flex items-center justify-center">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Multi-Agent AI Intelligence Engine</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Choose between zero-cost deterministic offline analytical execution or cloud frontier models
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {/* Mock Provider Card */}
            <div 
              onClick={() => setLlmProvider('mock')}
              className={`p-5 rounded-xl border cursor-pointer transition-all ${
                llmProvider === 'mock' 
                  ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-950/20 ring-2 ring-brand-500/20' 
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-500" /> Local Deterministic
                </span>
                {llmProvider === 'mock' && <CheckCircle2 className="w-4 h-4 text-brand-500" />}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-3">
                Built-in autonomous engine. Performs mathematical AST SQL generation and statistical synthesis offline with zero API costs.
              </p>
              <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                Offline / No Key Required
              </span>
            </div>

            {/* OpenAI Provider Card */}
            <div 
              onClick={() => setLlmProvider('openai')}
              className={`p-5 rounded-xl border cursor-pointer transition-all ${
                llmProvider === 'openai' 
                  ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-950/20 ring-2 ring-brand-500/20' 
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="font-semibold text-slate-900 dark:text-white">OpenAI GPT-4o</span>
                {llmProvider === 'openai' && <CheckCircle2 className="w-4 h-4 text-brand-500" />}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-3">
                Industry benchmark frontier reasoning model with native tool-calling, complex multi-hop SQL generation and executive synthesis.
              </p>
              <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold ${
                config?.has_openai_key 
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300' 
                  : 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'
              }`}>
                {config?.has_openai_key ? 'API Key Active' : 'Key Needed'}
              </span>
            </div>

            {/* Google Gemini Provider Card */}
            <div 
              onClick={() => setLlmProvider('gemini')}
              className={`p-5 rounded-xl border cursor-pointer transition-all ${
                llmProvider === 'gemini' 
                  ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-950/20 ring-2 ring-brand-500/20' 
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="font-semibold text-slate-900 dark:text-white">Google Gemini 1.5</span>
                {llmProvider === 'gemini' && <CheckCircle2 className="w-4 h-4 text-brand-500" />}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-3">
                High-speed analytical reasoning with 2M token context window, optimized for deep schema inspection and multi-table joins.
              </p>
              <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold ${
                config?.has_gemini_key 
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300' 
                  : 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300'
              }`}>
                {config?.has_gemini_key ? 'API Key Active' : 'Key Needed'}
              </span>
            </div>
          </div>

          {/* Key Inputs */}
          <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-slate-800">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                OpenAI API Key
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Key className="w-4 h-4" />
                </div>
                <input
                  type={showOpenAiKey ? 'text' : 'password'}
                  value={openAiKey}
                  onChange={(e) => setOpenAiKey(e.target.value)}
                  placeholder={config?.has_openai_key ? '•••••••••••••••••••••••••• (Active)' : 'sk-proj-...'}
                  className="w-full pl-10 pr-10 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                />
                <button
                  type="button"
                  onClick={() => setShowOpenAiKey(!showOpenAiKey)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                >
                  {showOpenAiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                Google Gemini API Key
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <Key className="w-4 h-4" />
                </div>
                <input
                  type={showGeminiKey ? 'text' : 'password'}
                  value={geminiKey}
                  onChange={(e) => setGeminiKey(e.target.value)}
                  placeholder={config?.has_gemini_key ? '•••••••••••••••••••••••••• (Active)' : 'AIzaSy...'}
                  className="w-full pl-10 pr-10 py-2.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
                />
                <button
                  type="button"
                  onClick={() => setShowGeminiKey(!showGeminiKey)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                >
                  {showGeminiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Security & Sandbox Limits */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Security & Sandbox Resource Guardrails</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                SQL AST inspection parameters and read-only query memory boundaries
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
              <span className="text-xs text-slate-400 font-medium">Max Query Rows</span>
              <p className="text-lg font-bold text-slate-900 dark:text-white mt-1">{config?.max_query_rows?.toLocaleString() || '10,000'}</p>
              <p className="text-[11px] text-slate-500 mt-1">Enforced hard ceiling per SELECT</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
              <span className="text-xs text-slate-400 font-medium">Query Timeout</span>
              <p className="text-lg font-bold text-slate-900 dark:text-white mt-1">{config?.query_timeout_seconds || 30}s</p>
              <p className="text-[11px] text-slate-500 mt-1">Automatic cancel on long queries</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
              <span className="text-xs text-slate-400 font-medium">Max Upload Size</span>
              <p className="text-lg font-bold text-slate-900 dark:text-white mt-1">{config?.max_upload_size_mb || 100} MB</p>
              <p className="text-[11px] text-slate-500 mt-1">Multi-part streaming upload buffer</p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
              <span className="text-xs text-slate-400 font-medium">Allowed Formats</span>
              <p className="text-sm font-bold text-slate-900 dark:text-white mt-1">{config?.allowed_extensions?.join(', ') || 'csv, xlsx, json'}</p>
              <p className="text-[11px] text-slate-500 mt-1">Strict MIME verification</p>
            </div>
          </div>

          <div className="mt-5 p-4 rounded-xl bg-brand-50/50 dark:bg-brand-950/20 border border-brand-200/50 dark:border-brand-900/40 flex items-start gap-3">
            <Info className="w-5 h-5 text-brand-500 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <strong>Immutable Security Guarantee:</strong> All natural-language SQL queries are validated using Abstract Syntax Tree (AST) parsing via <code className="text-brand-600 dark:text-brand-400 font-mono">sqlglot</code>. Destructive statements (<code className="font-mono">DROP</code>, <code className="font-mono">DELETE</code>, <code className="font-mono">ALTER</code>, <code className="font-mono">UPDATE</code>) and unauthorized table reads are blocked deterministically before execution.
            </div>
          </div>
        </div>

        {/* System Version & Infrastructure */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-slate-500/10 text-slate-500 flex items-center justify-center">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Platform Infrastructure</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Core analytical engine, runtime environment, and container metadata
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="text-slate-400 font-medium">Application</span>
              <p className="text-slate-900 dark:text-white font-semibold mt-1">{config?.project_name || 'SHERLOCK AI'}</p>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="text-slate-400 font-medium">Release Build</span>
              <p className="text-slate-900 dark:text-white font-semibold mt-1">v{config?.version || '1.0.0'} (Production)</p>
            </div>
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800">
              <span className="text-slate-400 font-medium">OLAP Execution Engine</span>
              <p className="text-slate-900 dark:text-white font-semibold mt-1">DuckDB Columnar In-Memory</p>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="flex justify-end gap-3 pt-4">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-medium shadow-md shadow-brand-500/20 transition-all disabled:opacity-50"
          >
            {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Configuration
          </button>
        </div>
      </form>
    </div>
  );
};