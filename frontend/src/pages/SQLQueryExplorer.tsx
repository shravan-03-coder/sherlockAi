import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/api';
import { SafeQueryResponse, TableSchemaResponse } from '../types';
import {
  Code2,
  Play,
  Download,
  Clock,
  ShieldCheck,
  AlertTriangle,
  Table,
  Database,
  Layers,
  RefreshCw,
  Copy,
  Check
} from 'lucide-react';

export const SQLQueryExplorer: React.FC = () => {
  const { selectedDataset, datasets } = useAuth();
  const [query, setQuery] = useState('');
  const [schemaInfo, setSchemaInfo] = useState<TableSchemaResponse | null>(null);
  const [queryResult, setQueryResult] = useState<SafeQueryResponse | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (selectedDataset) {
      loadSchema(selectedDataset.id);
      // Preload a safe starter query
      setQuery(`SELECT * FROM "${selectedDataset.table_name}" LIMIT 20`);
      setQueryResult(null);
      setError('');
    }
  }, [selectedDataset]);

  const loadSchema = async (datasetId: string) => {
    try {
      const data = await apiClient.getTableSchema(datasetId);
      setSchemaInfo(data);
    } catch (err) {
      console.error('Failed to load table schema:', err);
    }
  };

  const handleRunQuery = async () => {
    if (!query.trim() || !selectedDataset) return;

    setIsRunning(true);
    setError('');
    try {
      const res = await apiClient.executeQuery(selectedDataset.id, query);
      setQueryResult(res);
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Query execution error.');
      setQueryResult(null);
    } finally {
      setIsRunning(false);
    }
  };

  const exportCsv = () => {
    if (!queryResult || queryResult.rows.length === 0) return;

    const headers = queryResult.columns.join(',');
    const rows = queryResult.rows
      .map((r) =>
        queryResult.columns
          .map((col) => `"${String(r[col] ?? '').replace(/"/g, '""')}"`)
          .join(',')
      )
      .join('\n');
    const blob = new Blob([`${headers}\n${rows}`], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `query_result_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  if (!selectedDataset) {
    return (
      <div className="py-20 text-center">
        <Code2 className="w-12 h-12 text-slate-400 mx-auto mb-3 opacity-50" />
        <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">No Dataset Selected</h3>
        <p className="text-xs text-slate-500 mt-1">Please select an active dataset to use the SQL explorer.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Safety Notice */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Code2 className="w-5 h-5 text-indigo-500" />
              <span>Safe SQL Query Explorer & Sandbox</span>
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Execute in-process analytical DuckDB SQL queries with strict AST safety, read-only limits, and tenant boundaries.
          </p>
        </div>

        {/* Read-Only Sandbox Badge */}
        <div className="flex items-center space-x-2 px-3 py-1.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-500">
          <ShieldCheck className="w-4 h-4" />
          <span className="font-semibold text-[11px]">Sandboxed Read-Only AST Validation Active</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Column: Schema Reference */}
        <div className="lg:col-span-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col max-h-[600px]">
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Database className="w-4 h-4 text-indigo-500" />
              <span className="text-xs font-bold text-slate-900 dark:text-white font-mono truncate max-w-[140px]">
                {selectedDataset.table_name}
              </span>
            </div>
            <span className="text-[10px] font-mono text-slate-400">
              {schemaInfo?.columns.length || 0} fields
            </span>
          </div>

          <p className="text-[10px] text-slate-400 my-2">Click any column name to insert into query:</p>

          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 text-xs">
            {schemaInfo?.columns.map((c: any) => (
              <button
                key={c.name}
                type="button"
                onClick={() => setQuery((prev) => `${prev} "${c.name}"`)}
                className="w-full p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 border border-slate-200 dark:border-slate-700/60 flex items-center justify-between transition text-left font-mono"
              >
                <span className="text-slate-800 dark:text-slate-200 truncate text-[11px] font-semibold">
                  {c.name}
                </span>
                <span className="text-[10px] text-indigo-400">{c.type}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Right 3 Columns: Query Editor & Output */}
        <div className="lg:col-span-3 space-y-4">
          {/* Query Editor Box */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-slate-400 flex items-center gap-1.5">
                <span>SQL Query Editor</span>
              </span>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(query);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className="px-2.5 py-1 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 flex items-center space-x-1"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleRunQuery}
                  disabled={isRunning || !query.trim()}
                  className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/30 transition disabled:opacity-50 flex items-center space-x-2"
                >
                  {isRunning ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Executing...</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Run Query (Ctrl+Enter)</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <textarea
              rows={5}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault();
                  handleRunQuery();
                }
              }}
              className="w-full text-xs font-mono bg-slate-950 text-indigo-300 p-4 rounded-xl border border-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 leading-relaxed shadow-inner"
              placeholder={`SELECT * FROM "${selectedDataset.table_name}" LIMIT 20`}
            />

            {error && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400 flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                <span className="font-mono">{error}</span>
              </div>
            )}
          </div>

          {/* Results Table & Stats */}
          {queryResult && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center space-x-4 text-xs">
                  <span className="font-bold text-slate-900 dark:text-white">
                    Query Results ({queryResult.row_count} rows)
                  </span>
                  <span className="text-slate-400 font-mono flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{queryResult.execution_time_ms} ms</span>
                  </span>
                </div>
                <button
                  onClick={exportCsv}
                  className="px-3 py-1.5 text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl transition flex items-center space-x-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>

              <div className="overflow-x-auto max-h-96">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/70 sticky top-0 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      {queryResult.columns.map((col) => (
                        <th key={col} className="px-4 py-2.5 font-semibold font-mono">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono">
                    {queryResult.rows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                        {queryResult.columns.map((col) => (
                          <td key={col} className="px-4 py-2 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                            {row[col] !== null && row[col] !== undefined ? String(row[col]) : '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
