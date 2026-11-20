import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/api';
import {
  Clock,
  Brain,
  MessageSquare,
  ArrowRight,
  Database,
  Calendar,
  RefreshCw,
  Search
} from 'lucide-react';

interface ConversationHistoryPageProps {
  onSelectConversation: (conversationId: string) => void;
}

export const ConversationHistoryPage: React.FC<ConversationHistoryPageProps> = ({
  onSelectConversation,
}) => {
  const { selectedDataset } = useAuth();
  const [conversations, setConversations] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchFilter, setSearchFilter] = useState('');

  useEffect(() => {
    loadHistory();
  }, [selectedDataset]);

  const loadHistory = async () => {
    setIsLoading(true);
    try {
      const data = await apiClient.getConversations(selectedDataset?.id);
      setConversations(data);
    } catch (err) {
      console.error('Failed to load history:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const filtered = conversations.filter(
    (c) =>
      c.title.toLowerCase().includes(searchFilter.toLowerCase()) ||
      c.dataset_name.toLowerCase().includes(searchFilter.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Clock className="w-5 h-5 text-indigo-500" />
            <span>Investigation History & Audit Logs</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Revisit historical multi-agent reasoning trails, executed SQL queries, and generated evidence cards.
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            placeholder="Search investigations..."
            className="w-full text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl pl-9 pr-3 py-2 text-slate-800 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="py-20 text-center">
          <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin mx-auto mb-2" />
          <p className="text-xs text-slate-400">Loading saved investigation logs...</p>
        </div>
      ) : filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((conv) => (
            <div
              key={conv.id}
              onClick={() => onSelectConversation(conv.id)}
              className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm hover:border-indigo-500/50 dark:hover:border-indigo-500/50 cursor-pointer transition flex flex-col justify-between space-y-4 group"
            >
              <div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2">
                  <span className="flex items-center gap-1 font-mono">
                    <Database className="w-3.5 h-3.5 text-indigo-500" />
                    <span>{conv.dataset_name}</span>
                  </span>
                  <span>{new Date(conv.updated_at).toLocaleDateString()}</span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-indigo-500 transition line-clamp-2">
                  {conv.title}
                </h3>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                <span className="flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
                  <span>{conv.message_count} messages</span>
                </span>
                <span className="font-semibold text-indigo-500 flex items-center gap-1 group-hover:translate-x-1 transition">
                  <span>Resume</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="py-20 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl">
          <Brain className="w-10 h-10 text-slate-400 mx-auto mb-2 opacity-30" />
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">No Past Investigations</h3>
          <p className="text-xs text-slate-500 mt-1">Start a question in the AI Analyst Workspace to record investigation logs.</p>
        </div>
      )}
    </div>
  );
};
