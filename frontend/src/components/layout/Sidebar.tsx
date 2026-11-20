import React from 'react';
import {
  LayoutDashboard,
  Brain,
  Database,
  SearchCheck,
  Code2,
  LineChart,
  FileText,
  Clock,
  Settings,
  Building2,
  Layers,
  ChevronRight,
  Sparkles
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps {
  currentPage: string;
  setCurrentPage: (page: string) => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentPage,
  setCurrentPage,
  isOpen,
  setIsOpen,
}) => {
  const { user, selectedDataset, setSelectedDataset, datasets } = useAuth();

  const navigation = [
    { id: 'dashboard', name: 'Overview Dashboard', icon: LayoutDashboard },
    { id: 'ai-analyst', name: 'AI Analyst Detective', icon: Brain, highlight: true },
    { id: 'datasets', name: 'Dataset Management', icon: Database },
    { id: 'profiling', name: 'Intelligent Profiling', icon: SearchCheck },
    { id: 'sql-explorer', name: 'SQL Query Explorer', icon: Code2 },
    { id: 'analytics', name: 'Analytics Engine', icon: LineChart },
    { id: 'reports', name: 'Executive Reports', icon: FileText },
    { id: 'conversations', name: 'Investigation History', icon: Clock },
    { id: 'settings', name: 'AI & System Config', icon: Settings },
    { id: 'organization', name: 'Organization & RBAC', icon: Building2 },
  ];

  return (
    <aside
      className={`fixed top-0 left-0 z-40 h-screen transition-all duration-300 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B0F19] flex flex-col justify-between ${
        isOpen ? 'w-64' : 'w-20'
      }`}
    >
      <div>
        {/* Brand Header */}
        <div className="h-16 flex items-center px-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setCurrentPage('dashboard')}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/20 text-white font-extrabold text-lg flex-shrink-0">
              S
            </div>
            {isOpen && (
              <div className="overflow-hidden">
                <span className="font-bold text-base tracking-tight text-slate-900 dark:text-white flex items-center gap-1.5">
                  SHERLOCK <span className="text-xs font-semibold px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-500 border border-indigo-500/20">AI</span>
                </span>
                <p className="text-[10px] text-slate-400 font-medium truncate">Autonomous Data Detective</p>
              </div>
            )}
          </div>
        </div>

        {/* Dataset Selector Bar */}
        {isOpen && (
          <div className="p-3 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/40">
            <label className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 block mb-1">
              Active Investigation Dataset
            </label>
            <div className="relative">
              <select
                value={selectedDataset?.id || ''}
                onChange={(e) => {
                  const ds = datasets.find((d) => d.id === e.target.value);
                  setSelectedDataset(ds || null);
                }}
                className="w-full text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 truncate"
              >
                {datasets.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.row_count} rows)
                  </option>
                ))}
                {datasets.length === 0 && <option value="">No datasets uploaded</option>}
              </select>
            </div>
          </div>
        )}

        {/* Navigation Menu */}
        <div className="px-3 py-4 space-y-1">
          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentPage(item.id)}
                className={`w-full flex items-center space-x-3 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                    : item.highlight
                    ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50/80 dark:bg-indigo-950/30 hover:bg-indigo-100 dark:hover:bg-indigo-900/40'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/60'
                }`}
                title={!isOpen ? item.name : undefined}
              >
                <Icon className={`w-4 h-4 flex-shrink-0 ${item.highlight && !isActive ? 'text-indigo-500' : ''}`} />
                {isOpen && (
                  <span className="truncate flex-1 text-left flex items-center justify-between">
                    <span>{item.name}</span>
                    {item.highlight && !isActive && (
                      <span className="flex h-2 w-2 relative">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500"></span>
                      </span>
                    )}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Footer Info */}
      {isOpen && (
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-400 space-y-1">
          <div className="flex items-center justify-between">
            <span>Tenant Org</span>
            <span className="font-semibold text-slate-600 dark:text-slate-300 truncate max-w-[110px]">
              {user?.organization_name || 'Sherlock Corp'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Role</span>
            <span className="px-1.5 py-0.5 rounded text-[10px] uppercase font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              {user?.role || 'Analyst'}
            </span>
          </div>
        </div>
      )}
    </aside>
  );
};
