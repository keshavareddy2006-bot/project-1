import { DisclaimerBanner } from "../components/DisclaimerBanner";
import type { AssessmentDetail } from "../types/assessment";

interface DamageAnalysisPageProps {
  assessment: AssessmentDetail | null;
}

const BADGE_STYLE: Record<string, string> = {
  GREEN: "bg-emerald-100 text-emerald-800 border-emerald-300",
  YELLOW: "bg-yellow-100 text-yellow-800 border-yellow-300",
  ORANGE: "bg-orange-100 text-orange-800 border-orange-300",
  RED: "bg-red-100 text-red-800 border-red-300",
};

export function DamageAnalysisPage({ assessment }: DamageAnalysisPageProps) {
  if (!assessment) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500">
        Select or run an assessment first to view damage severity classification.
      </div>
    );
  }

  const tiers = [
    { key: "GREEN", label: "No Visible Damage", count: assessment.undamaged_count, bar: "bg-emerald-500" },
    { key: "YELLOW", label: "Minor Damage", count: assessment.minor_damage_count, bar: "bg-yellow-400" },
    { key: "ORANGE", label: "Moderate Damage", count: assessment.moderate_damage_count, bar: "bg-orange-500" },
    { key: "RED", label: "Severe Damage", count: assessment.severe_damage_count, bar: "bg-red-500" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Damage Severity Analysis</h1>
        <p className="text-sm text-slate-600 mt-1">
          Four-tier building damage classification (GREEN / YELLOW / ORANGE / RED).
        </p>
      </div>

      <DisclaimerBanner
        isDemo={assessment.is_demo}
        aiMode={assessment.ai_mode}
        extraMessage="Classifications are preliminary AI estimates based on visual change intensity and require human verification."
      />

      {/* 4 Category Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {tiers.map((t) => (
          <div key={t.key} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <span className={`px-2 py-0.5 rounded text-xs font-bold border ${BADGE_STYLE[t.key]}`}>
                {t.key}
              </span>
              <span className="text-2xl font-bold text-navy-900">{t.count}</span>
            </div>
            <div className="text-xs font-medium text-slate-600 mt-2">{t.label}</div>
            <div className="w-full h-1.5 bg-slate-100 rounded-full mt-3 overflow-hidden">
              <div
                className={`h-full ${t.bar}`}
                style={{
                  width: `${
                    assessment.total_buildings > 0
                      ? (t.count / assessment.total_buildings) * 100
                      : 0
                  }%`,
                }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-navy-900 mb-3">
            Color-Coded Damage Classification Overlay
          </h2>
          {assessment.damage_overlay_image_url && (
            <img
              src={assessment.damage_overlay_image_url}
              alt="Damage overlay"
              className="w-full rounded-lg bg-navy-950 border border-slate-200"
            />
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-navy-900 mb-3">
            Per-Building Classification Table
          </h2>
          <div className="overflow-y-auto max-h-[420px]">
            <table className="w-full text-xs text-left">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                <tr>
                  <th className="py-2 px-2">ID</th>
                  <th className="py-2 px-2">Category</th>
                  <th className="py-2 px-2">Damage Label</th>
                  <th className="py-2 px-2">Change Score</th>
                  <th className="py-2 px-2">Confidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {assessment.buildings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="py-2 px-2 font-semibold text-navy-900">{b.building_code}</td>
                    <td className="py-2 px-2">
                      <span
                        className={`px-2 py-0.5 rounded font-bold border ${
                          BADGE_STYLE[b.damage_category] || ""
                        }`}
                      >
                        {b.damage_category}
                      </span>
                    </td>
                    <td className="py-2 px-2">{b.damage_label}</td>
                    <td className="py-2 px-2">{(b.change_score * 100).toFixed(1)}%</td>
                    <td className="py-2 px-2">{(b.confidence * 100).toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
