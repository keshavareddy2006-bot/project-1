import { Download, Eye, Trash2 } from "lucide-react";
import { getReportDownloadUrl } from "../services/api";
import type { AssessmentSummary } from "../types/assessment";

interface HistoryPageProps {
  assessments: AssessmentSummary[];
  onOpenAssessment: (id: number) => void;
  onDeleteAssessment: (id: number) => void;
}

export function HistoryPage({
  assessments,
  onOpenAssessment,
  onDeleteAssessment,
}: HistoryPageProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-navy-900">Assessment History</h1>
        <p className="text-sm text-slate-600 mt-1">
          Stored SQLite assessment records. Open details, download PDF reports, or remove records.
        </p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        {assessments.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-sm">
            No saved assessments found in the database.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-3 pr-4">ID</th>
                  <th className="py-3 pr-4">Title</th>
                  <th className="py-3 pr-4">Disaster</th>
                  <th className="py-3 pr-4">Mode</th>
                  <th className="py-3 pr-4">Buildings</th>
                  <th className="py-3 pr-4">Severe</th>
                  <th className="py-3 pr-4">Date</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {assessments.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="py-3 pr-4 text-slate-500">#{a.id}</td>
                    <td className="py-3 pr-4 font-semibold text-navy-900">{a.title}</td>
                    <td className="py-3 pr-4">{a.disaster_type}</td>
                    <td className="py-3 pr-4">
                      {a.is_demo ? (
                        <span className="px-2 py-0.5 rounded-full text-xs bg-amber-100 text-amber-800 font-medium">
                          Demo
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-xs bg-blue-100 text-blue-800 font-medium">
                          Upload
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-4">{a.total_buildings}</td>
                    <td className="py-3 pr-4 font-semibold text-red-600">
                      {a.severe_damage_count}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-500">
                      {new Date(a.created_at).toLocaleString()}
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => onOpenAssessment(a.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-navy-900 text-white text-xs hover:bg-blue-700"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Open
                        </button>
                        <a
                          href={getReportDownloadUrl(a.id)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 text-xs hover:bg-blue-100"
                        >
                          <Download className="w-3.5 h-3.5" />
                          PDF
                        </a>
                        <button
                          onClick={() => onDeleteAssessment(a.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 text-xs hover:bg-red-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </div>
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
