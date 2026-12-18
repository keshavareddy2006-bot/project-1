import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { AlertTriangle, Map as MapIcon } from "lucide-react";
import { DisclaimerBanner } from "../components/DisclaimerBanner";
import type { AssessmentDetail, PriorityZone } from "../types/assessment";

interface PriorityMapPageProps {
  assessment: AssessmentDetail | null;
}

const PRIORITY_BADGE: Record<string, string> = {
  LOW: "bg-emerald-100 text-emerald-800 border-emerald-300",
  MEDIUM: "bg-yellow-100 text-yellow-800 border-yellow-300",
  HIGH: "bg-orange-100 text-orange-800 border-orange-300",
  CRITICAL: "bg-red-100 text-red-800 border-red-300",
};

export function PriorityMapPage({ assessment }: PriorityMapPageProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const [selectedZone, setSelectedZone] = useState<PriorityZone | null>(null);

  useEffect(() => {
    if (!assessment) return;
    setSelectedZone(assessment.zones[0] || null);
  }, [assessment]);

  useEffect(() => {
    if (!assessment || !mapContainerRef.current) return;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const imgW = Number(assessment.pre_image_meta?.width) || 800;
    const imgH = Number(assessment.pre_image_meta?.height) || 560;

    // Non-georeferenced imagery uses CRS.Simple (pixel/image coordinate space) — never invented GPS coords
    const map = L.map(mapContainerRef.current, {
      crs: L.CRS.Simple,
      minZoom: -1,
      maxZoom: 3,
      zoomControl: true,
    });

    const bounds: L.LatLngBoundsExpression = [
      [0, 0],
      [imgH, imgW],
    ];
    const overlayUrl = assessment.damage_overlay_image_url || assessment.post_image_url;
    L.imageOverlay(overlayUrl, bounds).addTo(map);
    map.fitBounds(bounds);

    // Add Priority Zone circles
    assessment.zones.forEach((zone) => {
      const cx = (zone.center_x_pct / 100) * imgW;
      const cy = imgH - (zone.center_y_pct / 100) * imgH;
      const radius = (zone.radius_pct / 100) * Math.min(imgW, imgH);

      const circle = L.circle([cy, cx], {
        radius,
        color: zone.color,
        weight: 2.5,
        fillColor: zone.color,
        fillOpacity: 0.22,
      }).addTo(map);

      circle.bindTooltip(
        `${zone.zone_code}: ${zone.priority_level} (${zone.building_count} buildings)`,
        { direction: "top" }
      );
      circle.on("click", () => {
        setSelectedZone(zone);
      });
    });

    // Add Building Markers
    assessment.buildings.forEach((b) => {
      const bx = b.bbox_x + b.bbox_w / 2;
      const by = imgH - (b.bbox_y + b.bbox_h / 2);
      const colorMap: Record<string, string> = {
        GREEN: "#22C55E",
        YELLOW: "#EAB308",
        ORANGE: "#F97316",
        RED: "#EF4444",
      };
      L.circleMarker([by, bx], {
        radius: 5,
        color: "#0F172A",
        weight: 1,
        fillColor: colorMap[b.damage_category] || "#3B82F6",
        fillOpacity: 0.9,
      })
        .bindPopup(
          `<b>${b.building_code}</b><br/>Category: ${b.damage_category} (${b.damage_label})<br/>Confidence: ${(b.confidence * 100).toFixed(1)}%`
        )
        .addTo(map);
    });

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [assessment]);

  if (!assessment) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500">
        Select or run an assessment first to view the Disaster Priority Map.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Disaster Priority Map</h1>
          <p className="text-sm text-slate-600 mt-1">
            Interactive Leaflet map highlighting Low, Medium, High, and Critical assessment zones.
          </p>
        </div>
        {!assessment.has_geo_coords && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-xs font-semibold">
            <MapIcon className="w-3.5 h-3.5" />
            Demonstration Map (Non-Georeferenced Imagery)
          </span>
        )}
      </div>

      <DisclaimerBanner
        isDemo={assessment.is_demo}
        aiMode={assessment.ai_mode}
        extraMessage="Priority zones are preliminary visual assessment indicators and must NOT be treated as verified rescue instructions. No artificial GPS coordinates are fabricated."
      />

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div ref={mapContainerRef} className="w-full h-[480px] rounded-lg overflow-hidden" />
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
            <h2 className="text-base font-semibold text-navy-900 mb-3">Assessment Zones</h2>
            <div className="space-y-2">
              {assessment.zones.map((z) => (
                <button
                  key={z.id}
                  onClick={() => setSelectedZone(z)}
                  className={`w-full text-left p-3 rounded-lg border transition ${
                    selectedZone?.id === z.id
                      ? "border-blue-600 bg-blue-50"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-navy-900">
                      {z.zone_code} — {z.name}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-bold border ${
                        PRIORITY_BADGE[z.priority_level] || ""
                      }`}
                    >
                      {z.priority_level}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 mt-1">
                    {z.building_count} structures • {z.severe_count} severe • {z.moderate_count}{" "}
                    moderate
                  </div>
                </button>
              ))}
            </div>
          </div>

          {selectedZone && (
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-navy-900">{selectedZone.name}</h3>
                <span
                  className={`px-2 py-0.5 rounded text-xs font-bold border ${
                    PRIORITY_BADGE[selectedZone.priority_level] || ""
                  }`}
                >
                  {selectedZone.priority_level}
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{selectedZone.summary}</p>
              <div className="pt-2 flex items-start gap-2 text-[11px] text-amber-800 bg-amber-50 p-2.5 rounded-lg border border-amber-200">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
                <span>Not a verified rescue directive. Verify with ground teams.</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
