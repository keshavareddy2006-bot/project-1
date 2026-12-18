import { useCallback, useEffect, useState } from "react";
import { Sidebar } from "./components/Sidebar";
import { AboutPage } from "./pages/AboutPage";
import { AnalyticsPage } from "./pages/AnalyticsPage";
import { ComparisonPage } from "./pages/ComparisonPage";
import { DamageAnalysisPage } from "./pages/DamageAnalysisPage";
import { DashboardPage } from "./pages/DashboardPage";
import { DetectionPage } from "./pages/DetectionPage";
import { HistoryPage } from "./pages/HistoryPage";
import { NewAssessmentPage } from "./pages/NewAssessmentPage";
import { PriorityMapPage } from "./pages/PriorityMapPage";
import { ReportsPage } from "./pages/ReportsPage";
import {
  deleteAssessment,
  fetchDashboard,
  getAssessmentDetail,
  listAssessments,
  runDemoAssessment,
} from "./services/api";
import type {
  AssessmentDetail,
  AssessmentSummary,
  DashboardStats,
  PageId,
} from "./types/assessment";

export default function App() {
  const [activePage, setActivePage] = useState<PageId>("dashboard");
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [assessments, setAssessments] = useState<AssessmentSummary[]>([]);
  const [activeAssessment, setActiveAssessment] = useState<AssessmentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [demoRunning, setDemoRunning] = useState(false);

  const refreshData = useCallback(async () => {
    setLoading(true);
    try {
      const [dash, list] = await Promise.all([fetchDashboard(), listAssessments()]);
      setStats(dash);
      setAssessments(list);
      if (!activeAssessment && list.length > 0) {
        const detail = await getAssessmentDetail(list[0].id);
        setActiveAssessment(detail);
      }
    } catch {
      // Backend might still be starting
    } finally {
      setLoading(false);
    }
  }, [activeAssessment]);

  useEffect(() => {
    refreshData();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleOpenAssessment(id: number, targetPage: PageId = "comparison") {
    const detail = await getAssessmentDetail(id);
    setActiveAssessment(detail);
    setActivePage(targetPage);
  }

  async function handleRunDemo(disasterType: string) {
    setDemoRunning(true);
    try {
      const detail = await runDemoAssessment(disasterType);
      setActiveAssessment(detail);
      await refreshData();
      setActivePage("comparison");
    } finally {
      setDemoRunning(false);
    }
  }

  async function handleAssessmentCreated(detail: AssessmentDetail) {
    setActiveAssessment(detail);
    await refreshData();
    setActivePage("comparison");
  }

  async function handleDeleteAssessment(id: number) {
    await deleteAssessment(id);
    if (activeAssessment?.id === id) {
      setActiveAssessment(null);
    }
    await refreshData();
  }

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        activePage={activePage}
        onNavigate={setActivePage}
        activeAssessmentTitle={activeAssessment?.title}
      />

      <main className="flex-1 p-5 sm:p-8 overflow-y-auto">
        <div className="max-w-7xl mx-auto">
          {activePage === "dashboard" && (
            <DashboardPage
              stats={stats}
              loading={loading}
              onNavigate={setActivePage}
              onOpenAssessment={(id) => handleOpenAssessment(id, "comparison")}
              onRunDemo={handleRunDemo}
              demoRunning={demoRunning}
            />
          )}
          {activePage === "new-assessment" && (
            <NewAssessmentPage
              onAssessmentCreated={handleAssessmentCreated}
              onRunDemo={handleRunDemo}
              demoRunning={demoRunning}
            />
          )}
          {activePage === "comparison" && <ComparisonPage assessment={activeAssessment} />}
          {activePage === "detection" && <DetectionPage assessment={activeAssessment} />}
          {activePage === "damage-analysis" && <DamageAnalysisPage assessment={activeAssessment} />}
          {activePage === "priority-map" && <PriorityMapPage assessment={activeAssessment} />}
          {activePage === "analytics" && (
            <AnalyticsPage assessment={activeAssessment} stats={stats} />
          )}
          {activePage === "history" && (
            <HistoryPage
              assessments={assessments}
              onOpenAssessment={(id) => handleOpenAssessment(id, "comparison")}
              onDeleteAssessment={handleDeleteAssessment}
            />
          )}
          {activePage === "reports" && (
            <ReportsPage
              assessment={activeAssessment}
              assessments={assessments}
              onOpenAssessment={(id) => handleOpenAssessment(id, "reports")}
            />
          )}
          {activePage === "about" && <AboutPage />}
        </div>
      </main>
    </div>
  );
}
