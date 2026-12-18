import { useState } from "react";
import { CheckCircle2, FileWarning, Play, RefreshCw, UploadCloud } from "lucide-react";
import { analyzeAssessment, validateImageFile } from "../services/api";
import type { AssessmentDetail, ImageValidationResult } from "../types/assessment";

interface NewAssessmentPageProps {
  onAssessmentCreated: (detail: AssessmentDetail) => void;
  onRunDemo: (disasterType: string) => void;
  demoRunning: boolean;
}

const DISASTERS = ["Earthquake", "Flood", "Tsunami", "Wildfire"];

export function NewAssessmentPage({
  onAssessmentCreated,
  onRunDemo,
  demoRunning,
}: NewAssessmentPageProps) {
  const [title, setTitle] = useState("");
  const [disasterType, setDisasterType] = useState("Earthquake");
  const [locationName, setLocationName] = useState("");

  const [preFile, setPreFile] = useState<File | null>(null);
  const [postFile, setPostFile] = useState<File | null>(null);
  const [prePreview, setPrePreview] = useState<string>("");
  const [postPreview, setPostPreview] = useState<string>("");
  const [preVal, setPreVal] = useState<ImageValidationResult | null>(null);
  const [postVal, setPostVal] = useState<ImageValidationResult | null>(null);

  const [progress, setProgress] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleFileSelect(side: "pre" | "post", file: File | undefined) {
    if (!file) return;
    setErrorMsg(null);

    const previewUrl = URL.createObjectURL(file);
    if (side === "pre") {
      setPreFile(file);
      setPrePreview(previewUrl);
      setPreVal(null);
    } else {
      setPostFile(file);
      setPostPreview(previewUrl);
      setPostVal(null);
    }

    try {
      const res = await validateImageFile(file);
      if (side === "pre") setPreVal(res);
      else setPostVal(res);
    } catch {
      const fallback: ImageValidationResult = {
        valid: false,
        filename: file.name,
        width: 0,
        height: 0,
        format: "",
        size_bytes: file.size,
        channels: 0,
        error: "Could not reach backend validation API. Is the FastAPI server running?",
      };
      if (side === "pre") setPreVal(fallback);
      else setPostVal(fallback);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!preFile || !postFile) {
      setErrorMsg("Please upload both a pre-disaster and a post-disaster satellite image.");
      return;
    }
    if (preVal && !preVal.valid) {
      setErrorMsg(`Pre-disaster image error: ${preVal.error}`);
      return;
    }
    if (postVal && !postVal.valid) {
      setErrorMsg(`Post-disaster image error: ${postVal.error}`);
      return;
    }

    setSubmitting(true);
    setProgress(5);
    try {
      const detail = await analyzeAssessment(
        {
          title: title.trim() || `${disasterType} Assessment`,
          disaster_type: disasterType,
          location_name: locationName.trim() || "Uploaded Satellite Area",
          pre_image: preFile,
          post_image: postFile,
        },
        (pct) => setProgress(pct)
      );
      onAssessmentCreated(detail);
    } catch (err: any) {
      const detail = err?.response?.data?.detail || err?.message || "Assessment failed.";
      setErrorMsg(String(detail));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">New Disaster Assessment</h1>
        <p className="text-sm text-slate-600 mt-1">
          Upload pre-disaster and post-disaster satellite images (PNG, JPG, JPEG, up to 15 MB each),
          or launch a Demonstration Mode scenario.
        </p>
      </div>

      {/* Demonstration Mode Quick Launch */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-amber-900 uppercase tracking-wide">
              Demonstration Mode (No Satellite Imagery Required)
            </h2>
            <p className="text-xs text-amber-800 mt-1">
              Generate synthetic pre/post satellite imagery and run the full CV pipeline for any
              supported disaster type. Clearly labelled as Demonstration Mode.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {DISASTERS.map((d) => (
              <button
                key={d}
                type="button"
                disabled={demoRunning}
                onClick={() => onRunDemo(d)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 transition disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5" />
                Demo: {d}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Upload Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6"
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">
              Assessment Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Coastal District Post-Earthquake"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">
              Disaster Type
            </label>
            <select
              value={disasterType}
              onChange={(e) => setDisasterType(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {DISASTERS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-1.5">
              Area / Location Name
            </label>
            <input
              type="text"
              value={locationName}
              onChange={(e) => setLocationName(e.target.value)}
              placeholder="e.g., Sector 4 Urban Grid"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        {/* Two Upload Boxes */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {(
            [
              {
                side: "pre" as const,
                label: "Pre-Disaster Satellite Image",
                file: preFile,
                preview: prePreview,
                val: preVal,
              },
              {
                side: "post" as const,
                label: "Post-Disaster Satellite Image",
                file: postFile,
                preview: postPreview,
                val: postVal,
              },
            ] as const
          ).map((slot) => (
            <div
              key={slot.side}
              className="border-2 border-dashed border-slate-300 rounded-xl p-5 bg-slate-50 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="font-semibold text-sm text-navy-900">{slot.label}</span>
                {slot.file && (
                  <label className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 cursor-pointer hover:underline">
                    <RefreshCw className="w-3.5 h-3.5" />
                    Replace Image
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                      className="hidden"
                      onChange={(e) => handleFileSelect(slot.side, e.target.files?.[0])}
                    />
                  </label>
                )}
              </div>

              {slot.preview ? (
                <img
                  src={slot.preview}
                  alt={slot.label}
                  className="w-full h-56 object-contain rounded-lg bg-navy-950 border border-slate-200"
                />
              ) : (
                <label className="h-56 flex flex-col items-center justify-center cursor-pointer text-slate-500 hover:text-blue-700 transition">
                  <UploadCloud className="w-10 h-10 mb-2" />
                  <span className="text-sm font-medium">Click to select PNG, JPG, or JPEG</span>
                  <span className="text-xs text-slate-400 mt-1">Minimum 128x128 px • Max 15 MB</span>
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                    className="hidden"
                    onChange={(e) => handleFileSelect(slot.side, e.target.files?.[0])}
                  />
                </label>
              )}

              {slot.val && (
                <div
                  className={`mt-3 p-2.5 rounded-lg text-xs flex items-start gap-2 ${
                    slot.val.valid
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : "bg-red-50 text-red-800 border border-red-200"
                  }`}
                >
                  {slot.val.valid ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        Validated: {slot.val.width}×{slot.val.height} px • {slot.val.format} •{" "}
                        {(slot.val.size_bytes / 1024).toFixed(1)} KB
                      </span>
                    </>
                  ) : (
                    <>
                      <FileWarning className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{slot.val.error}</span>
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {submitting && (
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-medium text-navy-900">
              <span>Uploading &amp; running AI/CV analysis...</span>
              <span>{progress}%</span>
            </div>
            <div className="w-full h-2.5 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm">
            {errorMsg}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-3 rounded-xl bg-navy-900 text-white font-semibold text-sm hover:bg-blue-700 transition disabled:opacity-60"
          >
            {submitting ? "Analyzing Imagery..." : "Run Disaster Damage Assessment"}
          </button>
        </div>
      </form>
    </div>
  );
}
