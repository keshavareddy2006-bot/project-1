import axios from "axios";
import type {
  AssessmentDetail,
  AssessmentSummary,
  DashboardStats,
  ImageValidationResult,
} from "../types/assessment";

const api = axios.create({
  baseURL: "/api",
  timeout: 60000,
});

export async function fetchHealth() {
  const { data } = await api.get("/health");
  return data;
}

export async function fetchDashboard(): Promise<DashboardStats> {
  const { data } = await api.get<DashboardStats>("/dashboard");
  return data;
}

export async function validateImageFile(file: File): Promise<ImageValidationResult> {
  const form = new FormData();
  form.append("file", file);
  const { data } = await api.post<ImageValidationResult>("/images/validate", form);
  return data;
}

export async function analyzeAssessment(
  params: {
    title: string;
    disaster_type: string;
    location_name: string;
    pre_image: File;
    post_image: File;
  },
  onProgress?: (pct: number) => void
): Promise<AssessmentDetail> {
  const form = new FormData();
  form.append("title", params.title);
  form.append("disaster_type", params.disaster_type);
  form.append("location_name", params.location_name);
  form.append("pre_image", params.pre_image);
  form.append("post_image", params.post_image);

  const { data } = await api.post<AssessmentDetail>("/assessments/analyze", form, {
    onUploadProgress: (evt) => {
      if (evt.total && onProgress) {
        onProgress(Math.round((evt.loaded * 100) / evt.total));
      }
    },
  });
  return data;
}

export async function runDemoAssessment(
  disaster_type: string,
  title?: string
): Promise<AssessmentDetail> {
  const { data } = await api.post<AssessmentDetail>("/assessments/demo", {
    disaster_type,
    title,
  });
  return data;
}

export async function listAssessments(): Promise<AssessmentSummary[]> {
  const { data } = await api.get<AssessmentSummary[]>("/assessments");
  return data;
}

export async function getAssessmentDetail(id: number): Promise<AssessmentDetail> {
  const { data } = await api.get<AssessmentDetail>(`/assessments/${id}`);
  return data;
}

export async function deleteAssessment(id: number): Promise<void> {
  await api.delete(`/assessments/${id}`);
}

export function getReportDownloadUrl(id: number): string {
  return `/api/assessments/${id}/report`;
}
