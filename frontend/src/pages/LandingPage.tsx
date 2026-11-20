import React from 'react';
import {
  Brain,
  ShieldCheck,
  Search,
  Database,
  ArrowRight,
  TrendingUp,
  LineChart,
  Zap,
  Lock,
  Cpu,
  Layers,
  Sparkles,
  CheckCircle2
} from 'lucide-react';

interface LandingPageProps {
  onGetStarted: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onGetStarted }) => {
  return (
    <div className="min-h-screen bg-slate-950 text-white selection:bg-indigo-500 selection:text-white">
      {/* Top Navbar */}
      <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/20 text-white font-extrabold text-lg">
              S
            </div>
            <span className="font-bold text-lg tracking-tight">
              SHERLOCK <span className="text-xs font-semibold px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">AI</span>
            </span>
          </div>
          <div className="flex items-center space-x-4">
            <button
              onClick={onGetStarted}
              className="px-5 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 transition shadow-lg shadow-indigo-600/30 flex items-center space-x-2"
            >
              <span>Launch Platform</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative pt-20 pb-24 overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(99,102,241,0.25),rgba(255,255,255,0))]"></div>
        <div className="max-w-6xl mx-auto px-6 relative text-center">
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-medium mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Autonomous Enterprise Data Detective</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight max-w-4xl mx-auto leading-tight md:leading-tight">
            Stop Guessing. <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-cyan-400 to-emerald-400">
              Investigate Your Data with Evidence.
            </span>
          </h1>
          <p className="mt-6 text-base md:text-lg text-slate-400 max-w-2xl mx-auto font-normal">
            Upload CSV, Excel, or JSON datasets or connect SQL databases. SHERLOCK AI uses a LangGraph 7-agent architecture to synthesize causal answers, execute sandboxed SQL, and deliver verified business briefings.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={onGetStarted}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white shadow-xl shadow-indigo-600/30 flex items-center justify-center space-x-2 transition"
            >
              <span>Explore Demo Workspace</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Core Guarantees */}
          <div className="mt-12 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-400">
            <div className="flex items-center space-x-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Zero Hallucinations Guarantee</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Read-Only Sandboxed SQL</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>LangGraph 7-Agent Workflow</span>
            </div>
            <div className="flex items-center space-x-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Deterministic Offline Engine Ready</span>
            </div>
          </div>
        </div>
      </section>

      {/* 7-Agent Architecture Section */}
      <section className="py-20 border-t border-slate-900 bg-slate-900/40">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-2xl md:text-3xl font-bold tracking-tight">
              Stateful Multi-Agent Reasoning Engine
            </h2>
            <p className="mt-3 text-sm text-slate-400">
              No single LLM can reliably execute end-to-end data forensics. SHERLOCK splits investigations into specialized, deterministic agent nodes coordinated via LangGraph.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { title: 'Data Understanding Agent', desc: 'Parses column semantics, resolves synonyms, and identifies relational keys.', icon: Brain, color: 'text-indigo-400' },
              { title: 'Safe SQL Agent', desc: 'Synthesizes ANSI SQL, sandboxed via AST parser with read-only guarantees.', icon: Database, color: 'text-cyan-400' },
              { title: 'Statistics Agent', desc: 'Computes variance, medians, IQR bounds, and Pearson correlation matrices.', icon: LineChart, color: 'text-emerald-400' },
              { title: 'ML Forecasting Agent', desc: 'Applies Isolation Forest anomaly detection and trend forecasting.', icon: Zap, color: 'text-amber-400' },
              { title: 'Investigation Agent', desc: 'Evaluates causal hypotheses and assigns mathematical confidence scores.', icon: Search, color: 'text-purple-400' },
              { title: 'Visualization Agent', desc: 'Translates data shapes into interactive Recharts configurations.', icon: TrendingUp, color: 'text-pink-400' },
              { title: 'Reporting Agent', desc: 'Generates downloadable corporate PDF and multi-tab Excel workbooks.', icon: ShieldCheck, color: 'text-blue-400' },
              { title: 'Tenant Sandbox', desc: 'Ensures strict organization-level dataset isolation and credential encryption.', icon: Lock, color: 'text-emerald-400' },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div key={idx} className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition">
                  <Icon className={`w-6 h-6 mb-3 ${item.color}`} />
                  <h3 className="text-sm font-semibold text-slate-100">{item.title}</h3>
                  <p className="mt-2 text-xs text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-900 py-10 bg-slate-950">
        <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between text-xs text-slate-500">
          <p>&copy; 2026 SHERLOCK AI. Enterprise Autonomous Data Forensics.</p>
          <div className="flex items-center space-x-6 mt-4 md:mt-0">
            <span>FastAPI Backend</span>
            <span>DuckDB Engine</span>
            <span>LangGraph Multi-Agent</span>
            <span>React & Tailwind</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
