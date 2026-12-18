import {
  AlertOctagon,
  Building2,
  CheckCircle2,
  MapPin,
  Play,
  PlusCircle,
  ShieldAlert,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DashboardStats, PageId } from "../types/assessment";

interface DashboardPageProps {
  stats: DashboardStats | null;
  loading: boolean;
  onNavigate: (page: PageId) => void;
  onOpenAssessment: (id: number) => void;
  onRunDemo: (disasterType: string) => void;
  demoRunning: boolean;
}

export function DashboardPage({
  stats,
  loading,
  onNavigate,
  onOpenAssessment,
  onRunDemo,
  demoRunning,
}: DashboardPageProps) {
  if (loading && !stats) {
    return <div className="p-8 text-slate-500">Loading dashboard metrics...</div>;
  }

  const cards = [
    {
      label: "Total Analyzed Areas",
      value: stats?.total_analyzed_areas ?? 0,
      icon: MapPin,
      accent: "bg-blue-50 text-blue-700 border-blue-200",
    },
    {
      label: "Total Detected Buildings",
      value: stats?.total_detected_buildings ?? 0,
      icon: Building2,
      accent: "bg-slate-100 text-navy-900 border-slate-200",
    },
    {
      label: "Undamaged (Green)",
      value: stats?.undamaged_buildings ?? 0,
      icon: CheckCircle2,
      accent: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    {
      label: "Moderately Damaged (Orange)",
      value: stats?.moderately_damaged_buildings ?? 0,
      icon: ShieldAlert,
      accent: "bg-orange-50 text-orange-700 border-orange-200",
    },
    {
      label: "Severely Damaged (Red)",
      value: stats?.severely_damaged_buildings ?? 0,
      icon: AlertOctagon,
      accent: "bg-red-50 text-red-700 border-red-200",
    },
    {
      label: "Critical / High Priority Zones",
      value: stats?.critical_priority_zones ?? 0,
      icon: AlertOctagon,
      accent: "bg-rose-50 text-rose-800 border-rose-200",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className="bg-gradient-to-r from-navy-900 to-navy-700 rounded-2xl p-6 text-white shadow-lg flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold">
            Disaster Damage Detection &amp; Assessment Dashboard
          </h1>
          <p className="text-blue-100 text-sm mt-1">
            Automated pre/post satellite imagery comparison, building detection, and preliminary
            damage severity analysis.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => onNavigate("new-assessment")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-navy-900 font-semibold text-sm hover:bg-blue-50 transition"
          >
            <PlusCircle className="w-4 h-4" />
            New Assessment
          </button>
          <button
            disabled={demoRunning}
            onClick={() => onRunDemo("Earthquake")}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-500 transition disabled:opacity-60"
          >
            <Play className="w-4 h-4" />
            {demoRunning ? "Running Demo..." : "Try Demo Mode"}
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex items-center justify-between"
            >
              <div>
                <div className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                  {c.label}
                </div>
                <div className="text-3xl font-bold text-navy-900 mt-1">{c.value}</div>
              </div>
              <div className={`w-12 h-12 rounded-xl border flex items-center justify-center ${c.accent}`}>
                <Icon className="w-6 h-6" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-navy-900 mb-4">
            Building Damage Severity Distribution
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats?.severity_breakdown || []}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={88}
                  label
                >
                  {(stats?.severity_breakdown || []).map((entry) => (
                    <Cell key={entry.category} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-navy-900 mb-4">
            Assessments &amp; Severe Damage by Disaster Type
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats?.disaster_type_breakdown || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="disaster_type" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="buildings" name="Total Buildings" fill="#1E3A8A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="severe" name="Severe Damage" fill="#EF4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Assessments */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-navy-900">Recent Disaster Assessments</h2>
          <button
            onClick={() => onNavigate("history")}
            className="text-sm font-medium text-blue-700 hover:underline"
          >
            View All History →
          </button>
        </div>

        {!stats || stats.recent_assessments.length === 0 ? (
          <div className="text-center py-10 text-slate-500 text-sm">
            No assessments recorded yet. Upload satellite images on{" "}
            <button
              onClick={() => onNavigate("new-assessment")}
              className="text-blue-700 font-semibold underline"
            >
              New Assessment
            </button>{" "}
            or launch a{" "}
            <button
              onClick={() => onRunDemo("Earthquake")}
              className="text-blue-700 font-semibold underline"
            >
              Demonstration Scenario
            </button>
            .
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 text-xs uppercase">
                  <th className="py-2.5 pr-4">Title</th>
                  <th className="py-2.5 pr-4">Disaster</th>
                  <th className="py-2.5 pr-4">Mode</th>
                  <th className="py-2.5 pr-4">Buildings</th>
                  <th className="py-2.5 pr-4">Affected %</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats.recent_assessments.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="py-3 pr-4 font-medium text-navy-900">{a.title}</td>
                    <td className="py-3 pr-4">{a.disaster_type}</td>
                    <td className="py-3 pr-4">
                      {a.is_demo ? (
                        <span className="px-2 py-0.5 rounded-full text-xs bg-amber-100 text-amber-800 font-medium">
                          Demo Mode
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-xs bg-blue-100 text-blue-800 font-medium">
                          Uploaded
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4">{a.total_buildings}</td>
                    <td className="py-3 pr-4 font-semibold">{a.affected_percentage}%</td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => onOpenAssessment(a.id)}
                        className="px-3 py-1 rounded-lg bg-navy-900 text-white text-xs font-medium hover:bg-blue-700 transition"
                      >
                        Open
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
