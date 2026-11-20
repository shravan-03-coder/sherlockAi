import React, { useEffect, useState } from 'react';
import { Menu, Sun, Moon, LogOut, ShieldCheck, Cpu, Database, Bell } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { apiClient } from '../../services/api';

interface HeaderProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  currentPage: string;
}

export const Header: React.FC<HeaderProps> = ({
  sidebarOpen,
  setSidebarOpen,
  currentPage,
}) => {
  const { user, selectedDataset, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [config, setConfig] = useState<any>(null);

  useEffect(() => {
    apiClient.getSettingsConfig().then(setConfig).catch(() => {});
  }, []);

  const pageTitles: Record<string, string> = {
    dashboard: 'Enterprise Analytics Overview',
    'ai-analyst': 'AI Analyst Detective Workspace',
    datasets: 'Dataset Ingestion & Management',
    profiling: 'Intelligent Data Quality Profiling',
    'sql-explorer': 'Safe SQL Query Explorer & Sandbox',
    analytics: 'Statistical & Machine Learning Engine',
    reports: 'Executive Business Reports',
    conversations: 'Investigation Trail & History',
    settings: 'AI Provider & Security Settings',
    organization: 'Tenant Workspaces & RBAC Governance',
  };

  return (
    <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-[#0B0F19]/80 backdrop-blur-md sticky top-0 z-30 px-6 flex items-center justify-between">
      <div className="flex items-center space-x-4">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-sm font-bold text-slate-900 dark:text-white">
            {pageTitles[currentPage] || 'Analytics Platform'}
          </h1>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Autonomous multi-agent investigation & evidence synthesis
          </p>
        </div>
      </div>

      <div className="flex items-center space-x-3">
        {/* Active Dataset Pill */}
        {selectedDataset && (
          <div className="hidden md:flex items-center space-x-2 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs">
            <Database className="w-3.5 h-3.5 text-indigo-500" />
            <span className="font-medium text-slate-700 dark:text-slate-300 max-w-[160px] truncate">
              {selectedDataset.name}
            </span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                selectedDataset.quality_score >= 80
                  ? 'bg-emerald-500/10 text-emerald-500'
                  : 'bg-amber-500/10 text-amber-500'
              }`}
            >
              Q-Score: {selectedDataset.quality_score}%
            </span>
          </div>
        )}

        {/* AI Provider Status Pill */}
        <div className="hidden sm:flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-500 font-medium">
          <Cpu className="w-3.5 h-3.5" />
          <span>{config?.is_mock ? 'Deterministic Engine' : 'Live Multi-Agent'}</span>
        </div>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-xl text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
        </button>

        {/* User Profile & Logout */}
        <div className="flex items-center space-x-3 pl-2 border-l border-slate-200 dark:border-slate-800">
          <div className="hidden lg:block text-right">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 leading-tight">
              {user?.full_name || 'Chief Analyst'}
            </p>
            <p className="text-[10px] text-slate-400 font-mono">{user?.email || 'admin@sherlock.ai'}</p>
          </div>
          <button
            onClick={logout}
            className="p-2 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
