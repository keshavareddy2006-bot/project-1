export type PageId =
  | "dashboard"
  | "new-assessment"
  | "comparison"
  | "detection"
  | "damage-analysis"
  | "priority-map"
  | "analytics"
  | "history"
  | "reports"
  | "about";

export interface ImageValidationResult {
  valid: boolean;
  filename: string;
  width: number;
  height: number;
  format: string;
  size_bytes: number;
  channels: number;
  error?: string | null;
}

export interface DetectedBuilding {
  id: number;
  building_code: string;
  bbox_x: number;
  bbox_y: number;
  bbox_w: number;
  bbox_h: number;
  confidence: number;
  change_score: number;
  damage_category: "GREEN" | "YELLOW" | "ORANGE" | "RED";
  damage_label: string;
  zone_code?: string | null;
  lat?: number | null;
  lng?: number | null;
}

export interface PriorityZone {
  id: number;
  zone_code: string;
  name: string;
  priority_level: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  color: string;
  building_count: number;
  severe_count: number;
  moderate_count: number;
  minor_count: number;
  undamaged_count: number;
  damage_ratio: number;
  center_x_pct: number;
  center_y_pct: number;
  radius_pct: number;
  summary: string;
}

export interface AssessmentSummary {
  id: number;
  title: string;
  disaster_type: "Earthquake" | "Flood" | "Tsunami" | "Wildfire" | string;
  location_name: string;
  is_demo: boolean;
  ai_mode: string;
  status: string;
  created_at: string;
  total_buildings: number;
  undamaged_count: number;
  minor_damage_count: number;
  moderate_damage_count: number;
  severe_damage_count: number;
  affected_percentage: number;
  critical_zones_count: number;
  alignment_passed: boolean;
  alignment_score: number;
  has_geo_coords: boolean;
  report_url?: string | null;
}

export interface AssessmentDetail extends AssessmentSummary {
  pre_image_url: string;
  post_image_url: string;
  comparison_image_url?: string | null;
  detected_image_url?: string | null;
  damage_overlay_image_url?: string | null;
  pre_image_meta: Record<string, any>;
  post_image_meta: Record<string, any>;
  alignment_notes: string;
  mean_change_score: number;
  notes: string;
  buildings: DetectedBuilding[];
  zones: PriorityZone[];
}

export interface DashboardStats {
  total_analyzed_areas: number;
  total_detected_buildings: number;
  undamaged_buildings: number;
  minor_damaged_buildings: number;
  moderately_damaged_buildings: number;
  severely_damaged_buildings: number;
  critical_priority_zones: number;
  recent_assessments: AssessmentSummary[];
  disaster_type_breakdown: Array<{
    disaster_type: string;
    assessments: number;
    buildings: number;
    severe: number;
  }>;
  severity_breakdown: Array<{
    name: string;
    category: string;
    count: number;
    color: string;
  }>;
}
