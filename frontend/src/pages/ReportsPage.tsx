import { Download, FileText } from "lucide-react";
import { DisclaimerBanner } from "../components/DisclaimerBanner";
import { getReportDownloadUrl } from "../services/api";
import type { AssessmentDetail, AssessmentSummary } from "../types/assessment";

interface ReportsPageProps {
  assessment: AssessmentDetail | null;
  assessments: AssessmentSummary[];
  onOpenAssessment: (id: number) => void;
}

export function ReportsPage({ assessment, assessments, onOpenAssessment }: ReportsPageProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Disaster Assessment Reports (PDF)</h1>
        <p className="text-sm text-slate-600 mt-1">
          Download structured PDF reports containing statistics, charts, priority zones, and AI
          verification disclaimers.
        </p>
      </div>

      {assessment && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm space-y-4">
          <DisclaimerBanner isDemo={assessment.is_demo} aiMode={assessment.ai_mode} />
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="text-xs uppercase text-slate-500 font-semibold">Selected Report</div>
              <h2 className="text-lg font-bold text-navy-900">{assessment.title}</h2>
              <p className="text-xs text-slate-600 mt-1">
                {assessment.disaster_type} • {assessment.total_buildings} buildings analyzed •{" "}
                {assessment.affected_percentage}% affected
              </p>
            </div>
            <a
              href={getReportDownloadUrl(assessment.id)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-navy-900 text-white text-sm font-semibold hover:bg-blue-700 transition"
            >
              <Download className="w-4 h-4" />
              Download PDF Report
            </a>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <h2 className="text-base font-semibold text-navy-900 mb-3">All Available Reports</h2>
        {assessments.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500">
            No reports generated yet. Run an assessment or demo scenario first.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {assessments.map((a) => (
              <div
                key={a.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-blue-700 shrink-0" />
                  <div>
                    <div className="font-semibold text-sm text-navy-900">{a.title}</div>
                    <div className="text-xs text-slate-500">
                      {a.disaster_type} • {new Date(a.created_at).toLocaleString()} •{" "}
                      {a.is_demo ? "Demonstration Mode" : "Uploaded Imagery"}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onOpenAssessment(a.id)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium hover:bg-slate-50"
                  >
                    Preview
                  </button>
                  <a
                    href={getReportDownloadUrl(a.id)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download PDF
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
