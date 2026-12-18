import { useState } from "react";
import { Search } from "lucide-react";
import { DisclaimerBanner } from "../components/DisclaimerBanner";
import type { AssessmentDetail } from "../types/assessment";

interface DetectionPageProps {
  assessment: AssessmentDetail | null;
}

export function DetectionPage({ assessment }: DetectionPageProps) {
  const [query, setQuery] = useState("");

  if (!assessment) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500">
        Select or run an assessment first to view building detections.
      </div>
    );
  }

  const filtered = assessment.buildings.filter(
    (b) =>
      b.building_code.toLowerCase().includes(query.toLowerCase()) ||
      (b.zone_code || "").toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">AI Building Detection</h1>
          <p className="text-sm text-slate-600 mt-1">
            Detected structures, bounding boxes, and model confidence scores.
          </p>
        </div>
        <div className="px-4 py-2 rounded-xl bg-navy-900 text-white text-sm font-semibold">
          Total Detected: {assessment.total_buildings}
        </div>
      </div>

      <DisclaimerBanner isDemo={assessment.is_demo} aiMode={assessment.ai_mode} />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h2 className="text-base font-semibold text-navy-900 mb-3">
            Detected Building Bounding Boxes
          </h2>
          {assessment.detected_image_url ? (
            <img
              src={assessment.detected_image_url}
              alt="Detected buildings"
              className="w-full rounded-lg bg-navy-950 border border-slate-200"
            />
          ) : (
            <div className="text-sm text-slate-500 py-12 text-center">No detection image available.</div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col">
          <div className="flex items-center justify-between gap-3 mb-3">
            <h2 className="text-base font-semibold text-navy-900">Detected Buildings List</h2>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter ID or zone..."
                className="pl-9 pr-3 py-1.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="overflow-y-auto max-h-[420px]">
            <table className="w-full text-xs text-left">
              <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                <tr>
                  <th className="py-2 px-2">Building ID</th>
                  <th className="py-2 px-2">Zone</th>
                  <th className="py-2 px-2">Bounding Box</th>
                  <th className="py-2 px-2">Confidence</th>
                  <th className="py-2 px-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="py-2 px-2 font-semibold text-navy-900">{b.building_code}</td>
                    <td className="py-2 px-2">{b.zone_code || "-"}</td>
                    <td className="py-2 px-2 text-slate-500">
                      ({b.bbox_x}, {b.bbox_y}) {b.bbox_w}×{b.bbox_h}
                    </td>
                    <td className="py-2 px-2 font-medium">{(b.confidence * 100).toFixed(1)}%</td>
                    <td className="py-2 px-2">{b.damage_label}</td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      No matching buildings found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
