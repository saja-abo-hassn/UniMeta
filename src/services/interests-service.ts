import type { components } from "@/types/api";
import { apiClient } from "./api-client";
import { requireData } from "./api-result";

export type ActiveInterestTest = components["schemas"]["InterestActiveTestResponse"]["data"];
export type InterestQuestion = components["schemas"]["InterestQuestion"];
export type InterestAttempt = components["schemas"]["InterestAttempt"];
export type InterestAttemptSummary = components["schemas"]["InterestAttemptList"]["data"][number];
export type InterestResult = components["schemas"]["InterestResultResponse"]["data"];

export const interestsService = {
  async activeTest(signal?: AbortSignal) {
    const response = await apiClient.get<ActiveInterestTest>("/interest-tests/active", { signal });
    if (response.status === 404) return null;
    return requireData(response);
  },
  async attempts(signal?: AbortSignal) {
    return requireData(await apiClient.all<InterestAttemptSummary>("/students/me/interest-attempts", signal));
  },
  async attempt(id: number, signal?: AbortSignal) {
    return requireData(await apiClient.get<InterestAttempt>(`/interest-attempts/${id}`, { signal }));
  },
  async start(testId: number) {
    return requireData(await apiClient.post<InterestAttempt>("/interest-attempts", { test_id: testId }));
  },
  async saveAnswers(id: number, answers: { question_id: number; option_id: number }[]) {
    return requireData(await apiClient.put<InterestAttempt>(`/interest-attempts/${id}/answers`, { answers }));
  },
  async submit(id: number) {
    return requireData(await apiClient.post<InterestResult>(`/interest-attempts/${id}/submit`));
  },
};
