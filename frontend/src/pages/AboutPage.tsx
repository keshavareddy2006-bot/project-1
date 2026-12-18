import { Cpu, Layers, ShieldCheck, Satellite } from "lucide-react";

export function AboutPage() {
  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">
          AI-Powered Disaster Damage Detection &amp; Assessment System
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Decision-support platform for rapid pre- and post-disaster satellite imagery analysis.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-2">
          <div className="flex items-center gap-2 text-navy-900 font-semibold">
            <Satellite className="w-5 h-5 text-blue-600" />
            Supported Disasters
          </div>
          <p className="text-sm text-slate-600">
            Configured for <b>Earthquakes</b>, <b>Floods</b>, <b>Tsunamis</b>, and <b>Wildfires</b>{" "}
            with disaster-aware spectral and structural change weighting.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-2">
          <div className="flex items-center gap-2 text-navy-900 font-semibold">
            <Cpu className="w-5 h-5 text-blue-600" />
            AI &amp; Computer Vision Pipeline
          </div>
          <p className="text-sm text-slate-600">
            Uses OpenCV preprocessing, aspect-ratio &amp; structural alignment verification,
            building/structure detection (with optional custom YOLOv8 weights), and 4-tier damage
            scoring.
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-2">
          <div className="flex items-center gap-2 text-navy-900 font-semibold">
            <Layers className="w-5 h-5 text-blue-600" />
            4-Tier Damage Classification
          </div>
          <ul className="text-xs text-slate-600 space-y-1">
            <li><b className="text-emerald-700">GREEN:</b> No visible damage</li>
            <li><b className="text-yellow-700">YELLOW:</b> Minor damage</li>
            <li><b className="text-orange-700">ORANGE:</b> Moderate damage</li>
            <li><b className="text-red-700">RED:</b> Severe damage</li>
          </ul>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-2">
          <div className="flex items-center gap-2 text-navy-900 font-semibold">
            <ShieldCheck className="w-5 h-5 text-blue-600" />
            Responsible AI &amp; Verification
          </div>
          <p className="text-sm text-slate-600">
            All outputs are preliminary estimates. Unaligned images are rejected before damage
            classification, and non-georeferenced maps are explicitly marked as demonstration maps.
          </p>
        </div>
      </div>
    </div>
  );
}
