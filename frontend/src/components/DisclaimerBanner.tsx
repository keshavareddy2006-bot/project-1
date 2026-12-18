import { AlertCircle, Info } from "lucide-react";

interface DisclaimerBannerProps {
  isDemo?: boolean;
  aiMode?: string;
  extraMessage?: string;
}

export function DisclaimerBanner({ isDemo, aiMode, extraMessage }: DisclaimerBannerProps) {
  return (
    <div className="space-y-2 mb-5">
      {isDemo && (
        <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-sm">
          <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">Demonstration Mode Active:</span> Viewing synthetic
            satellite imagery and example computer-vision outputs. These results do not represent
            a real-world disaster event.
          </div>
        </div>
      )}
      <div className="flex items-start gap-3 p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-navy-900 text-xs sm:text-sm">
        <AlertCircle className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold">Preliminary AI Estimate:</span>{" "}
          {extraMessage ||
            "All building detections, damage classifications, and priority zones require human verification and must not be treated as verified rescue instructions."}
          {aiMode && (
            <span className="block text-xs text-slate-600 mt-1">
              Pipeline Mode: <span className="font-medium">{aiMode}</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
