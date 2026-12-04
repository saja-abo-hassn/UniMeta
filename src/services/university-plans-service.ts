import type { components } from "@/types/api";
import { apiClient } from "./api-client";
import { ApiError, requireData } from "./api-result";

export type UniversityPlan = components["schemas"]["AdminAcademicPlan"];
export type CreateUniversityPlan = components["schemas"]["CreateAcademicPlanRequest"];
export type CreateUniversityPlanWithFile = Omit<components["schemas"]["CreateAcademicPlanWithFileRequest"], "file">;
export type UpdateUniversityPlanDetails = components["schemas"]["UpdateAcademicPlanDetailsRequest"];
export type AdminMajorOption = components["schemas"]["AdminMajor"];
export type AdminAcademicPlanDetails = components["schemas"]["AdminAcademicPlanDetails"];

function isAdminMajor(value: unknown): value is AdminMajorOption {
  if (!value || typeof value !== "object") return false;
  const major = value as Record<string, unknown>;
  return Number.isInteger(major.id) && typeof major.name === "string";
}

export const universityPlansService = {
  async listMajors(): Promise<AdminMajorOption[]> {
    const rows = requireData(await apiClient.all<unknown>("/admin/majors"));
    if (!rows.every(isAdminMajor)) {
      throw new Error("استجابة قائمة التخصصات لا تطابق معرّف التخصص واسمه؛ تعذر تجهيز الاختيار بأمان.");
    }
    return rows;
  },

  async list(): Promise<UniversityPlan[]> {
    return requireData(await apiClient.all<UniversityPlan>("/admin/academic-plans"));
  },

  async details(id: number): Promise<AdminAcademicPlanDetails> {
    return requireData(await apiClient.get<AdminAcademicPlanDetails>(`/admin/academic-plans/${id}/details`));
  },

  async create(input: CreateUniversityPlan): Promise<UniversityPlan> {
    return requireData(await apiClient.post<UniversityPlan>("/admin/academic-plans", input));
  },

  async createWithFile(input: CreateUniversityPlanWithFile, file: File): Promise<UniversityPlan> {
    const body = new FormData();
    body.append("major_id", String(input.major_id));
    body.append("plan_name", input.plan_name);
    body.append("plan_year", String(input.plan_year));
    body.append("total_required_hours", String(input.total_required_hours));
    if (input.college) body.append("college", input.college);
    if (input.degree) body.append("degree", input.degree);
    if (input.semesters_count !== undefined) body.append("semesters_count", String(input.semesters_count));
    body.append("file", file, file.name);
    return requireData(await apiClient.upload<UniversityPlan>("/admin/academic-plans", body));
  },

  async updateDetails(id: number, input: UpdateUniversityPlanDetails): Promise<void> {
    requireData(await apiClient.patch(`/admin/academic-plans/${id}/details`, input));
  },

  async remove(id: number): Promise<void> {
    const response = await apiClient.delete(`/admin/academic-plans/${id}`);
    if (response.errors || (response.status !== undefined && response.status >= 400)) {
      throw new ApiError(
        Object.values(response.errors ?? {}).flat().join(" ") || response.message,
        response.status,
        response.code,
        response.errors ?? undefined,
      );
    }
  },
};
