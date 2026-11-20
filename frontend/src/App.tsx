import React, { useState } from 'react';
import { useAuth } from './context/AuthContext';
import { AppLayout } from './components/layout/AppLayout';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { MainDashboard } from './pages/MainDashboard';
import { DatasetManagement } from './pages/DatasetManagement';
import { DatasetProfiling } from './pages/DatasetProfiling';
import { AIAnalystWorkspace } from './pages/AIAnalystWorkspace';
import { SQLQueryExplorer } from './pages/SQLQueryExplorer';
import { AnalyticsDashboard } from './pages/AnalyticsDashboard';
import { ReportsPage } from './pages/ReportsPage';
import { ConversationHistoryPage } from './pages/ConversationHistoryPage';
import { SettingsPage } from './pages/SettingsPage';
import { OrganizationManagement } from './pages/OrganizationManagement';

export const App: React.FC = () => {
  const { user, token, isLoading } = useAuth();
  const [currentPage, setCurrentPage] = useState<string>('dashboard');
  const [unauthView, setUnauthView] = useState<'landing' | 'auth'>('landing');

  // Cross-page navigation state
  const [pendingQuestion, setPendingQuestion] = useState<string | undefined>(undefined);
  const [reportTitle, setReportTitle] = useState<string | undefined>(undefined);
  const [reportConvId, setReportConvId] = useState<string | undefined>(undefined);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-600 to-cyan-400 flex items-center justify-center text-white font-extrabold text-2xl animate-pulse shadow-xl shadow-brand-500/20">
          S
        </div>
        <p className="text-slate-400 font-medium text-sm">Initializing SHERLOCK AI Detective Engine...</p>
      </div>
    );
  }

  // If not logged in, render Landing or Auth
  if (!token || !user) {
    if (unauthView === 'landing') {
      return <LandingPage onGetStarted={() => setUnauthView('auth')} />;
    }
    return <AuthPage onSuccess={() => setCurrentPage('dashboard')} />;
  }

  // Cross-page handlers
  const handleAskQuestion = (question: string) => {
    setPendingQuestion(question);
    setCurrentPage('ai-analyst');
  };

  const handleGenerateReportFromInvestigation = (conversationId: string, title: string) => {
    setReportTitle(title);
    setReportConvId(conversationId);
    setCurrentPage('reports');
  };

  const handleSelectConversation = (conversationId: string) => {
    setReportConvId(conversationId);
    setCurrentPage('ai-analyst');
  };

  const renderCurrentPage = () => {
    switch (currentPage) {
      case 'dashboard':
        return (
          <MainDashboard 
            onNavigate={(page) => setCurrentPage(page)} 
            onAskQuestion={handleAskQuestion} 
          />
        );
      case 'ai-analyst':
        return (
          <AIAnalystWorkspace
            initialQuestion={pendingQuestion}
            onGenerateReportFromInvestigation={handleGenerateReportFromInvestigation}
          />
        );
      case 'datasets':
        return <DatasetManagement />;
      case 'profiling':
        return <DatasetProfiling />;
      case 'sql-explorer':
        return <SQLQueryExplorer />;
      case 'analytics':
        return <AnalyticsDashboard />;
      case 'reports':
        return (
          <ReportsPage
            initialReportTitle={reportTitle}
            initialConversationId={reportConvId}
          />
        );
      case 'conversations':
        return (
          <ConversationHistoryPage
            onSelectConversation={handleSelectConversation}
          />
        );
      case 'settings':
        return <SettingsPage />;
      case 'organization':
        return <OrganizationManagement />;
      default:
        return (
          <MainDashboard 
            onNavigate={(page) => setCurrentPage(page)} 
            onAskQuestion={handleAskQuestion} 
          />
        );
    }
  };

  return (
    <AppLayout currentPage={currentPage} setCurrentPage={setCurrentPage}>
      {renderCurrentPage()}
    </AppLayout>
  );
};
export default App;