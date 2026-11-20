import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/api';
import {
  UploadCloud,
  Database,
  FileSpreadsheet,
  Trash2,
  Eye,
  CheckCircle2,
  AlertCircle,
  Plus,
  RefreshCw,
  X,
  Server
} from 'lucide-react';
import { Dataset } from '../types';

export const DatasetManagement: React.FC = () => {
  const { datasets, refreshDatasets, selectedDataset, setSelectedDataset } = useAuth();
  
  // Upload State
  const [file, setFile] = useState<File | null>(null);
  const [customName, setCustomName] = useState('');
  const [customDescription, setCustomDescription] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState('');
  const [uploadError, setUploadError] = useState('');

  // DB Connection Modal State
  const [isDbModalOpen, setIsDbModalOpen] = useState(false);
  const [dbType, setDbType] = useState('postgresql');
  const [dbHost, setDbHost] = useState('localhost');
  const [dbPort, setDbPort] = useState(5432);
  const [dbName, setDbName] = useState('');
  const [dbUser, setDbUser] = useState('');
  const [dbPass, setDbPass] = useState('');
  const [dbQueryOrTable, setDbQueryOrTable] = useState('');
  const [dbDatasetName, setDbDatasetName] = useState('');
  const [isConnectingDb, setIsConnectingDb] = useState(false);
  const [dbError, setDbError] = useState('');

  // Preview Modal State
  const [previewData, setPreviewData] = useState<any | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selected = e.target.files[0];
      setFile(selected);
      if (!customName) {
        setCustomName(selected.name);
      }
      setUploadError('');
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    setIsUploading(true);
    setUploadError('');
    setUploadSuccess('');

    try {
      const formData = new FormData();
      formData.append('file', file);
      if (customName) formData.append('name', customName);
      if (customDescription) formData.append('description', customDescription);

      const created = await apiClient.uploadDataset(formData);
      setUploadSuccess(`Successfully ingested and profiled "${created.name}"!`);
      setFile(null);
      setCustomName('');
      setCustomDescription('');
      await refreshDatasets();
      setSelectedDataset(created);
    } catch (err: any) {
      setUploadError(err.response?.data?.detail || 'Failed to upload dataset.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDbConnectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsConnectingDb(true);
    setDbError('');

    try {
      const created = await apiClient.connectDatabase({
        db_type: dbType,
        host: dbHost,
        port: Number(dbPort),
        database_name: dbName,
        username: dbUser,
        password: dbPass,
        query_or_table: dbQueryOrTable,
        name: dbDatasetName,
      });
      setIsDbModalOpen(false);
      await refreshDatasets();
      setSelectedDataset(created);
    } catch (err: any) {
      setDbError(err.response?.data?.detail || 'Failed to connect to database.');
    } finally {
      setIsConnectingDb(false);
    }
  };

  const handlePreview = async (dataset: Dataset) => {
    setIsPreviewLoading(true);
    try {
      const preview = await apiClient.getDatasetPreview(dataset.id);
      setPreviewData(preview);
    } catch (err: any) {
      alert('Failed to load dataset preview: ' + (err.response?.data?.detail || err.message));
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const handleDelete = async (datasetId: string, name: string) => {
    if (confirm(`Are you sure you want to delete dataset "${name}"?`)) {
      try {
        await apiClient.deleteDataset(datasetId);
        await refreshDatasets();
      } catch (err: any) {
        alert('Failed to delete dataset: ' + (err.response?.data?.detail || err.message));
      }
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Dataset Management</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Upload enterprise datasets (CSV, Excel, JSON) or connect PostgreSQL/MySQL instances.
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setIsDbModalOpen(true)}
            className="px-4 py-2 text-xs font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-xl transition flex items-center space-x-2"
          >
            <Server className="w-4 h-4 text-indigo-500" />
            <span>Connect Database</span>
          </button>
        </div>
      </div>

      {/* Upload Box */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <UploadCloud className="w-4 h-4 text-indigo-500" />
          <span>Upload Dataset File</span>
        </h3>

        {uploadSuccess && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-500 flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            <span>{uploadSuccess}</span>
          </div>
        )}

        {uploadError && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400 flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}

        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <div className="border-2 border-dashed border-slate-300 dark:border-slate-800 hover:border-indigo-500 dark:hover:border-indigo-500 rounded-xl p-8 text-center transition cursor-pointer relative bg-slate-50/50 dark:bg-slate-900/50">
            <input
              type="file"
              required
              accept=".csv,.xlsx,.xls,.json"
              onChange={handleFileChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <div className="flex flex-col items-center justify-center">
              <UploadCloud className="w-10 h-10 text-indigo-500 mb-2 opacity-80" />
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {file ? file.name : 'Click or drag and drop your dataset here'}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">Supports CSV, Excel (.xlsx, .xls), and JSON (max 50MB)</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Dataset Name
              </label>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g. Q3 Sales & Revenue Records"
                className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Description (Optional)
              </label>
              <input
                type="text"
                value={customDescription}
                onChange={(e) => setCustomDescription(e.target.value)}
                placeholder="e.g. Ingested from CRM for revenue investigation"
                className="w-full text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!file || isUploading}
              className="px-6 py-2.5 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/30 transition disabled:opacity-50 flex items-center space-x-2"
            >
              {isUploading ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Ingesting & Profiling Dataset...</span>
                </>
              ) : (
                <>
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>Upload & Auto-Profile</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Datasets Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Ingested Datasets ({datasets.length})</h3>
          <button
            onClick={() => refreshDatasets()}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="px-5 py-3">Dataset Name</th>
                <th className="px-5 py-3">Format</th>
                <th className="px-5 py-3">Records</th>
                <th className="px-5 py-3">Columns</th>
                <th className="px-5 py-3">Quality Score</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {datasets.map((dataset) => {
                const isSelected = selectedDataset?.id === dataset.id;
                return (
                  <tr
                    key={dataset.id}
                    className={`hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition ${
                      isSelected ? 'bg-indigo-50/40 dark:bg-indigo-950/20' : ''
                    }`}
                  >
                    <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-white">
                      <div className="flex items-center space-x-2">
                        <span>{dataset.name}</span>
                        {dataset.is_sample && (
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-indigo-500/10 text-indigo-500 border border-indigo-500/20">
                            Demo
                          </span>
                        )}
                        {isSelected && (
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-500">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 truncate max-w-sm">
                        {dataset.description || dataset.table_name}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 font-mono uppercase text-slate-600 dark:text-slate-300">
                      {dataset.file_type}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-slate-800 dark:text-slate-200">
                      {dataset.row_count.toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-slate-800 dark:text-slate-200">
                      {dataset.column_count}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          dataset.quality_score >= 80
                            ? 'bg-emerald-500/10 text-emerald-500'
                            : 'bg-amber-500/10 text-amber-500'
                        }`}
                      >
                        {dataset.quality_score}%
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="capitalize text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                        {dataset.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2">
                      <button
                        onClick={() => setSelectedDataset(dataset)}
                        className="px-2.5 py-1 text-[11px] font-medium rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 transition"
                      >
                        Set Active
                      </button>
                      <button
                        onClick={() => handlePreview(dataset)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                        title="Preview Schema and Rows"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(dataset.id, dataset.name)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition"
                        title="Delete Dataset"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Database Connector Modal */}
      {isDbModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Server className="w-4 h-4 text-indigo-500" />
                <span>Connect External Relational Database</span>
              </h3>
              <button
                onClick={() => setIsDbModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {dbError && (
              <div className="mt-4 p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400">
                {dbError}
              </div>
            )}

            <form onSubmit={handleDbConnectSubmit} className="mt-4 space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Database Type</label>
                  <select
                    value={dbType}
                    onChange={(e) => {
                      setDbType(e.target.value);
                      if (e.target.value === 'postgresql') setDbPort(5432);
                      if (e.target.value === 'mysql') setDbPort(3306);
                    }}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  >
                    <option value="postgresql">PostgreSQL</option>
                    <option value="mysql">MySQL</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Dataset Label</label>
                  <input
                    type="text"
                    required
                    value={dbDatasetName}
                    onChange={(e) => setDbDatasetName(e.target.value)}
                    placeholder="e.g. Production Orders DB"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Host</label>
                  <input
                    type="text"
                    required
                    value={dbHost}
                    onChange={(e) => setDbHost(e.target.value)}
                    placeholder="localhost or db.company.internal"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Port</label>
                  <input
                    type="number"
                    required
                    value={dbPort}
                    onChange={(e) => setDbPort(Number(e.target.value))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Database Name</label>
                  <input
                    type="text"
                    required
                    value={dbName}
                    onChange={(e) => setDbName(e.target.value)}
                    placeholder="analytics_db"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Username (Read-Only)</label>
                  <input
                    type="text"
                    required
                    value={dbUser}
                    onChange={(e) => setDbUser(e.target.value)}
                    placeholder="readonly_user"
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">Password</label>
                <input
                  type="password"
                  required
                  value={dbPass}
                  onChange={(e) => setDbPass(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Table Name or Custom SELECT Query
                </label>
                <input
                  type="text"
                  required
                  value={dbQueryOrTable}
                  onChange={(e) => setDbQueryOrTable(e.target.value)}
                  placeholder="orders OR SELECT id, amount, date FROM orders"
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-800 dark:text-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="pt-3 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setIsDbModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isConnectingDb}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold flex items-center space-x-2 disabled:opacity-50"
                >
                  {isConnectingDb ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>Verifying & Ingesting...</span>
                    </>
                  ) : (
                    <span>Connect & Ingest</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dataset Preview Modal */}
      {previewData && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-4xl w-full p-6 shadow-2xl max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Preview: {previewData.name}
                </h3>
                <p className="text-xs text-slate-400">
                  {previewData.row_count} total records &bull; Table ID:{' '}
                  <span className="font-mono text-indigo-400">{previewData.table_name}</span>
                </p>
              </div>
              <button
                onClick={() => setPreviewData(null)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Schema Info Pills */}
            <div className="py-3 flex flex-wrap gap-1.5 overflow-x-auto border-b border-slate-100 dark:border-slate-800 text-[11px]">
              {previewData.schema_info.map((col: any) => (
                <span
                  key={col.name}
                  className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono"
                >
                  {col.name}: <span className="text-indigo-400">{col.type}</span>
                </span>
              ))}
            </div>

            {/* Sample Rows Table */}
            <div className="flex-1 overflow-auto mt-4 border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/80 sticky top-0 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    {previewData.columns.map((col: string) => (
                      <th key={col} className="px-3 py-2 font-semibold">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {previewData.sample_rows.map((row: any, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 font-mono">
                      {previewData.columns.map((col: string) => (
                        <td key={col} className="px-3 py-1.5 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {row[col] !== null && row[col] !== undefined ? String(row[col]) : '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
