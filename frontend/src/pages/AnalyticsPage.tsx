import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { DisclaimerBanner } from "../components/DisclaimerBanner";
import type { AssessmentDetail, DashboardStats } from "../types/assessment";

interface AnalyticsPageProps {
  assessment: AssessmentDetail | null;
  stats: DashboardStats | null;
}

export function AnalyticsPage({ assessment, stats }: AnalyticsPageProps) {
  const assessmentSeverityData = assessment
    ? [
        { name: "No Damage (Green)", count: assessment.undamaged_count, color: "#22C55E" },
        { name: "Minor (Yellow)", count: assessment.minor_damage_count, color: "#EAB308" },
        { name: "Moderate (Orange)", count: assessment.moderate_damage_count, color: "#F97316" },
        { name: "Severe (Red)", count: assessment.severe_damage_count, color: "#EF4444" },
      ]
    : stats?.severity_breakdown || [];

  const zoneData =
    assessment?.zones.map((z) => ({
      zone: z.zone_code,
      Undamaged: z.undamaged_count,
      Minor: z.minor_count,
      Moderate: z.moderate_count,
      Severe: z.severe_count,
    })) || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Analytics &amp; Visualization</h1>
        <p className="text-sm text-slate-600 mt-1">
          Interactive Recharts analytics for building damage distribution, affected percentages, and
          zone-wise statistics.
        </p>
      </div>

      <DisclaimerBanner isDemo={assessment?.is_demo} aiMode={assessment?.ai_mode} />

      {/* Top Metrics */}
      {assessment && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div className="text-xs text-slate-500 uppercase">Total Buildings</div>
            <div className="text-2xl font-bold text-navy-900 mt-1">
              {assessment.total_buildings}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div className="text-xs text-slate-500 uppercase">Affected Buildings</div>
            <div className="text-2xl font-bold text-orange-600 mt-1">
              {assessment.affected_percentage}%
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div className="text-xs text-slate-500 uppercase">Mean Change Score</div>
            <div className="text-2xl font-bold text-blue-700 mt-1">
              {(assessment.mean_change_score * 100).toFixed(1)}%
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div className="text-xs text-slate-500 uppercase">High/Critical Zones</div>
            <div className="text-2xl font-bold text-red-600 mt-1">
              {assessment.critical_zones_count}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-navy-900 mb-4">
            Damage Severity Distribution
          </h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={assessmentSeverityData}
                  dataKey="count"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={95}
                  label
                >
                  {assessmentSeverityData.map((item, i) => (
                    <Cell key={i} fill={item.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-navy-900 mb-4">
            Zone-Wise Damage Statistics
          </h2>
          <div className="h-72">
            {zoneData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={zoneData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="zone" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="Undamaged" stackId="a" fill="#22C55E" />
                  <Bar dataKey="Minor" stackId="a" fill="#EAB308" />
                  <Bar dataKey="Moderate" stackId="a" fill="#F97316" />
                  <Bar dataKey="Severe" stackId="a" fill="#EF4444" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-slate-400">
                Select an assessment to view zone-wise damage breakdown.
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h2 className="text-base font-semibold text-navy-900 mb-4">
          Global Platform Breakdown by Disaster Type
        </h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats?.disaster_type_breakdown || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="disaster_type" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="assessments" name="Assessments" fill="#2563EB" radius={[4, 4, 0, 0]} />
              <Bar dataKey="buildings" name="Detected Buildings" fill="#0B1933" radius={[4, 4, 0, 0]} />
              <Bar dataKey="severe" name="Severe Damage" fill="#EF4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
