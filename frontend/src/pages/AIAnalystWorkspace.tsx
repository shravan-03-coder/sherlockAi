import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/api';
import { InvestigationResponse, AgentStep, EvidenceCard } from '../types';
import { InteractiveChart } from '../components/charts/InteractiveChart';
import {
  Brain,
  Sparkles,
  Send,
  Database,
  Code2,
  CheckCircle2,
  Clock,
  ShieldCheck,
  AlertCircle,
  Copy,
  Check,
  FileText,
  ChevronDown,
  ChevronUp,
  Cpu,
  Layers,
  Search,
  RefreshCw
} from 'lucide-react';

interface AIAnalystWorkspaceProps {
  initialQuestion?: string;
  onGenerateReportFromInvestigation?: (conversationId: string, title: string) => void;
}

export const AIAnalystWorkspace: React.FC<AIAnalystWorkspaceProps> = ({
  initialQuestion,
  onGenerateReportFromInvestigation
}) => {
  const { selectedDataset, datasets } = useAuth();
  const [question, setQuestion] = useState(initialQuestion || '');
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [isInvestigating, setIsInvestigating] = useState(false);
  const [activeSteps, setActiveSteps] = useState<AgentStep[]>([]);
  const [copiedQuery, setCopiedQuery] = useState(false);

  useEffect(() => {
    if (initialQuestion && selectedDataset) {
      handleInvestigate(initialQuestion);
    }
  }, [initialQuestion]);

  const handleInvestigate = async (queryText?: string) => {
    const q = queryText || question;
    if (!q.trim() || !selectedDataset) return;

    // Add user message to UI immediately
    const userMsg = { role: 'user', content: q };
    setMessages((prev) => [...prev, userMsg]);
    setQuestion('');
    setIsInvestigating(true);

    // Initial placeholder steps for UI animation
    const mockInitSteps: AgentStep[] = [
      { agent_name: 'Data Understanding Agent', action: 'Analyzing column semantics...', status: 'executing' },
      { agent_name: 'SQL Agent', action: 'Formulating ANSI analytical query...', status: 'thinking' },
      { agent_name: 'Statistics Agent', action: 'Awaiting data aggregates...', status: 'thinking' },
      { agent_name: 'Machine Learning Agent', action: 'Evaluating predictive models...', status: 'thinking' },
      { agent_name: 'Investigation Agent', action: 'Validating causality...', status: 'thinking' },
      { agent_name: 'Visualization Agent', action: 'Rendering Recharts specification...', status: 'thinking' },
      { agent_name: 'Reporting Agent', action: 'Compiling evidence briefing...', status: 'thinking' },
    ];
    setActiveSteps(mockInitSteps);

    try {
      const response: InvestigationResponse = await apiClient.runInvestigation(
        selectedDataset.id,
        q,
        activeConversationId || undefined
      );

      setActiveConversationId(response.conversation_id);
      setActiveSteps(response.steps);

      const assistantMsg = {
        role: 'assistant',
        content: response.full_answer,
        evidence: response.evidence,
        steps: response.steps,
        conversation_id: response.conversation_id,
        message_id: response.message_id
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `Investigation failed: ${err.response?.data?.detail || err.message}`,
          isError: true
        }
      ]);
    } finally {
      setIsInvestigating(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedQuery(true);
    setTimeout(() => setCopiedQuery(false), 2000);
  };

  const presetQuestions = [
    'Why did our revenue decrease this month?',
    'Which products generate the highest profit?',
    'Identify unusual transactions and anomalies',
    'Predict next month\'s sales',
    'Which customer segment has the highest churn risk?'
  ];

  if (!selectedDataset) {
    return (
      <div className="py-20 text-center">
        <Brain className="w-12 h-12 text-slate-400 mx-auto mb-3 opacity-50" />
        <h3 className="text-base font-bold text-slate-800 dark:text-slate-200">No Dataset Selected</h3>
        <p className="text-xs text-slate-500 mt-1">Please select an active dataset to start multi-agent investigation.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Context Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800 gap-3">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Brain className="w-5 h-5 text-indigo-500" />
              <span>AI Analyst Workspace</span>
            </h2>
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-500">
              {selectedDataset.name}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            LangGraph 7-agent coordinator: Data Understanding, SQL, Stats, ML, Investigation, Viz, Reporting.
          </p>
        </div>

        {/* Clear / New Conversation Button */}
        {messages.length > 0 && (
          <button
            onClick={() => {
              setMessages([]);
              setActiveConversationId(null);
              setActiveSteps([]);
            }}
            className="px-3 py-1.5 text-xs font-semibold rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 transition"
          >
            Start New Investigation
          </button>
        )}
      </div>

      {/* Preset Suggested Questions if No Messages */}
      {messages.length === 0 && (
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm text-center">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center mx-auto mb-3">
            <Sparkles className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">What would you like to investigate?</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
            Choose a business question below or formulate your own hypothesis in natural language.
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-2.5 max-w-2xl mx-auto">
            {presetQuestions.map((q, idx) => (
              <button
                key={idx}
                onClick={() => handleInvestigate(q)}
                className="px-3.5 py-2 rounded-xl text-xs font-medium bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 border border-slate-200 dark:border-slate-700 transition text-left"
              >
                &ldquo;{q}&rdquo;
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Conversation Trail */}
      <div className="space-y-6">
        {messages.map((msg, idx) => {
          if (msg.role === 'user') {
            return (
              <div key={idx} className="flex justify-end">
                <div className="max-w-2xl bg-indigo-600 text-white rounded-2xl rounded-tr-sm px-5 py-3 shadow-md">
                  <p className="text-xs font-semibold uppercase tracking-wider text-indigo-200 mb-1">Investigation Query</p>
                  <p className="text-sm font-medium">{msg.content}</p>
                </div>
              </div>
            );
          }

          const evidence: EvidenceCard = msg.evidence;
          const steps: AgentStep[] = msg.steps || [];

          return (
            <div key={idx} className="space-y-5">
              {/* Multi-Agent Reasoning Steps Accordion */}
              {steps.length > 0 && (
                <div className="p-4 rounded-2xl bg-slate-100/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Cpu className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Multi-Agent Reasoning Timeline ({steps.length} Agents)</span>
                    </span>
                    <span className="text-[10px] text-emerald-500 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-full">
                      All Agents Verified
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {steps.map((s, stepIdx) => (
                      <div
                        key={stepIdx}
                        className="p-3 rounded-xl bg-white dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 text-xs shadow-xs"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold text-slate-900 dark:text-slate-100 truncate text-[11px]">
                            {s.agent_name.replace(' Agent', '')}
                          </span>
                          <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                        </div>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                          {s.details || s.action}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Main Evidence Card */}
              {evidence && (
                <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
                  {/* Top Confidence Score Banner */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 gap-3">
                    <div className="flex items-center space-x-2.5">
                      <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-bold text-xs">
                        {Math.round(evidence.confidence_score * 100)}%
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">Evidence-Supported Findings</h4>
                        <p className="text-[11px] text-slate-400">Validated against {evidence.dataset_references.join(', ')}</p>
                      </div>
                    </div>

                    {/* Generate Report Button */}
                    {onGenerateReportFromInvestigation && (
                      <button
                        onClick={() =>
                          onGenerateReportFromInvestigation(
                            msg.conversation_id,
                            `Investigation: ${messages[idx - 1]?.content?.slice(0, 40) || 'Business Audit'}`
                          )
                        }
                        className="px-3.5 py-1.5 text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 text-indigo-600 dark:text-indigo-400 rounded-xl transition flex items-center space-x-1.5"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Export as Report (PDF / Excel)</span>
                      </button>
                    )}
                  </div>

                  {/* Narrative Answer */}
                  <div className="prose prose-sm dark:prose-invert max-w-none text-xs text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                    {msg.content}
                  </div>

                  {/* Interactive Chart */}
                  {evidence.chart_config && (
                    <div className="pt-2">
                      <InteractiveChart config={evidence.chart_config} />
                    </div>
                  )}

                  {/* SQL Query Inspector */}
                  {evidence.sql_query && (
                    <div className="pt-2">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-[11px] font-bold uppercase text-slate-400 flex items-center gap-1.5">
                          <Code2 className="w-3.5 h-3.5 text-indigo-500" />
                          <span>Sandboxed DuckDB SQL Query</span>
                        </span>
                        <button
                          onClick={() => copyToClipboard(evidence.sql_query!)}
                          className="text-[11px] font-medium text-slate-400 hover:text-indigo-500 flex items-center space-x-1 transition"
                        >
                          {copiedQuery ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedQuery ? 'Copied' : 'Copy SQL'}</span>
                        </button>
                      </div>
                      <pre className="p-3.5 rounded-xl bg-slate-950 text-emerald-400 font-mono text-[11px] overflow-x-auto border border-slate-800">
                        {evidence.sql_query}
                      </pre>
                    </div>
                  )}

                  {/* Assumptions & Limitations Pillars */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                      <span className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Analytical Assumptions</span>
                      <ul className="list-disc list-inside text-slate-500 dark:text-slate-400 space-y-0.5">
                        {evidence.assumptions.map((a, i) => (
                          <li key={i}>{a}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                      <span className="font-bold text-slate-700 dark:text-slate-300 block mb-1">Analytical Limitations</span>
                      <ul className="list-disc list-inside text-slate-500 dark:text-slate-400 space-y-0.5">
                        {evidence.limitations.map((l, i) => (
                          <li key={i}>{l}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Live Loading State */}
        {isInvestigating && (
          <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <div className="flex items-center space-x-3">
              <RefreshCw className="w-5 h-5 text-indigo-500 animate-spin" />
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">Coordinating Multi-Agent Investigation</h4>
                <p className="text-xs text-slate-400">Executing safe SQL, calculating metrics, and synthesizing causal evidence...</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2">
              {activeSteps.map((step, idx) => (
                <div key={idx} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 text-xs">
                  <span className="font-bold text-slate-700 dark:text-slate-300 block text-[11px] truncate">
                    {step.agent_name.replace(' Agent', '')}
                  </span>
                  <span className="text-[10px] text-slate-400 capitalize">{step.status}...</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Fixed Bottom Input Bar */}
      <div className="sticky bottom-6 pt-2">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleInvestigate();
          }}
          className="flex items-center gap-2 p-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            disabled={isInvestigating}
            placeholder="Ask a follow-up or new question: e.g. Which region had the lowest profit margin?"
            className="flex-1 text-xs md:text-sm bg-transparent px-4 py-2.5 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!question.trim() || isInvestigating}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs shadow-md shadow-indigo-600/30 transition disabled:opacity-40 flex items-center space-x-2"
          >
            <span>Ask</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
};
