import { useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { DisclaimerBanner } from "../components/DisclaimerBanner";
import type { AssessmentDetail } from "../types/assessment";

interface ComparisonPageProps {
  assessment: AssessmentDetail | null;
}

export function ComparisonPage({ assessment }: ComparisonPageProps) {
  const [sliderPct, setSliderPct] = useState(50);

  if (!assessment) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500">
        Select or run an assessment first to view satellite image comparison.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Satellite Image Comparison</h1>
        <p className="text-sm text-slate-600 mt-1">
          Side-by-side comparison, alignment verification, interactive slider, and change-detection
          heatmap.
        </p>
      </div>

      <DisclaimerBanner isDemo={assessment.is_demo} aiMode={assessment.ai_mode} />

      {/* Alignment Status Card */}
      <div
        className={`p-4 rounded-xl border flex items-start gap-3 ${
          assessment.alignment_passed
            ? "bg-emerald-50 border-emerald-200 text-emerald-900"
            : "bg-red-50 border-red-200 text-red-900"
        }`}
      >
        {assessment.alignment_passed ? (
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
        )}
        <div className="text-sm">
          <div className="font-semibold">
            Alignment Check: {assessment.alignment_passed ? "PASSED" : "FAILED"} (Score:{" "}
            {assessment.alignment_score.toFixed(2)})
          </div>
          <div className="text-xs mt-0.5 opacity-90">{assessment.alignment_notes}</div>
        </div>
      </div>

      {/* Interactive Slider */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <h2 className="text-base font-semibold text-navy-900">
            Interactive Pre / Post Comparison Slider
          </h2>
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <span>Pre-Disaster ({sliderPct}%)</span>
            <input
              type="range"
              min={0}
              max={100}
              value={sliderPct}
              onChange={(e) => setSliderPct(Number(e.target.value))}
              className="w-40 accent-blue-700"
            />
            <span>Post-Disaster ({100 - sliderPct}%)</span>
          </div>
        </div>

        <div className="relative w-full max-w-4xl mx-auto aspect-[16/10] bg-navy-950 rounded-xl overflow-hidden border border-slate-200 select-none">
          <img
            src={assessment.post_image_url}
            alt="Post-disaster"
            className="absolute inset-0 w-full h-full object-contain"
          />
          <div
            className="absolute inset-0 overflow-hidden"
            style={{ clipPath: `inset(0 ${100 - sliderPct}% 0 0)` }}
          >
            <img
              src={assessment.pre_image_url}
              alt="Pre-disaster"
              className="w-full h-full object-contain"
            />
          </div>
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_rgba(0,0,0,0.8)]"
            style={{ left: `${sliderPct}%` }}
          />
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded bg-navy-900/80 text-white text-xs font-semibold">
            PRE-DISASTER
          </span>
          <span className="absolute top-3 right-3 px-2.5 py-1 rounded bg-blue-700/80 text-white text-xs font-semibold">
            POST-DISASTER
          </span>
        </div>
      </div>

      {/* Side-by-side + Change Heatmap */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-navy-900 mb-2">Pre-Disaster Image</h3>
          <img
            src={assessment.pre_image_url}
            alt="Pre"
            className="w-full h-56 object-contain rounded-lg bg-navy-950"
          />
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-navy-900 mb-2">Post-Disaster Image</h3>
          <img
            src={assessment.post_image_url}
            alt="Post"
            className="w-full h-56 object-contain rounded-lg bg-navy-950"
          />
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-navy-900 mb-2">
            Change Detection Heatmap (Mean: {assessment.mean_change_score.toFixed(3)})
          </h3>
          {assessment.comparison_image_url && (
            <img
              src={assessment.comparison_image_url}
              alt="Change heatmap"
              className="w-full h-56 object-contain rounded-lg bg-navy-950"
            />
          )}
        </div>
      </div>
    </div>
  );
}
