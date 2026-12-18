import {
  Activity,
  AlertTriangle,
  BarChart3,
  Building2,
  FileText,
  History,
  Info,
  Layers,
  LayoutDashboard,
  Map as MapIcon,
  PlusCircle,
  Satellite,
} from "lucide-react";
import type { PageId } from "../types/assessment";

interface SidebarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  activeAssessmentTitle?: string;
}

const NAV_ITEMS: Array<{ id: PageId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "new-assessment", label: "New Assessment", icon: PlusCircle },
  { id: "comparison", label: "Image Comparison", icon: Layers },
  { id: "detection", label: "Building Detection", icon: Building2 },
  { id: "damage-analysis", label: "Damage Analysis", icon: Activity },
  { id: "priority-map", label: "Disaster Priority Map", icon: MapIcon },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
  { id: "history", label: "Assessment History", icon: History },
  { id: "reports", label: "Reports", icon: FileText },
  { id: "about", label: "About Project", icon: Info },
];

export function Sidebar({ activePage, onNavigate, activeAssessmentTitle }: SidebarProps) {
  return (
    <aside className="w-64 shrink-0 bg-navy-900 text-white flex flex-col min-h-screen border-r border-navy-800">
      <div className="p-5 border-b border-navy-800 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-900/40">
          <Satellite className="w-5 h-5 text-white" />
        </div>
        <div>
          <div className="font-bold text-sm tracking-wide leading-tight">SatGuard AI</div>
          <div className="text-[11px] text-blue-200/80">Disaster Assessment</div>
        </div>
      </div>

      {activeAssessmentTitle && (
        <div className="mx-3 mt-4 p-3 rounded-lg bg-navy-800/90 border border-blue-500/30">
          <div className="text-[10px] uppercase tracking-wider text-blue-300 font-semibold">
            Active Assessment
          </div>
          <div className="text-xs font-medium text-white truncate mt-0.5">
            {activeAssessmentTitle}
          </div>
        </div>
      )}

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                active
                  ? "bg-blue-600 text-white shadow-md shadow-blue-950/50"
                  : "text-slate-300 hover:bg-navy-800 hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 m-3 rounded-lg bg-amber-500/10 border border-amber-400/30 text-[11px] text-amber-200 flex gap-2 items-start">
        <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
        <span>AI outputs are preliminary estimates requiring human analyst verification.</span>
      </div>
    </aside>
  );
}
