import { apiClient } from "@/services/api-client";
import {
  StreakResponse,
  DailyBudgetResponse,
  DailySpentResponse,
  MarkAsEatenResponse,
  MealsEatenTodayResponse,
  PlannedTodayResponse,
  DailyHistoryResponse,
  WeeklyHistoryResponse,
} from "@/types/track";

export const trackService = {
  getStreak: async (): Promise<StreakResponse> => {
    const response = await apiClient.get<StreakResponse>("/track/streak");
    return response.data;
  },

  getDailyBudget: async (): Promise<DailyBudgetResponse> => {
    const response = await apiClient.get<DailyBudgetResponse>(
      "/track/daily-budget",
    );
    return response.data;
  },

  getDailySpent: async (): Promise<DailySpentResponse> => {
    const response =
      await apiClient.get<DailySpentResponse>("/track/daily-spent");
    return response.data;
  },

  markAsEaten: async (uniqueId: string): Promise<MarkAsEatenResponse> => {
    const response = await apiClient.patch<MarkAsEatenResponse>(
      `/track/mark-as-eaten/${encodeURIComponent(uniqueId)}`,
    );
    return response.data;
  },

  getMealsEatenToday: async (): Promise<MealsEatenTodayResponse> => {
    const response =
      await apiClient.get<MealsEatenTodayResponse>("/track/eaten-today");
    return response.data;
  },

  getPlannedToday: async (): Promise<PlannedTodayResponse> => {
    const response =
      await apiClient.get<PlannedTodayResponse>("/track/planned-today");
    return response.data;
  },

  getDailyHistory: async (
    filter: "today" | "yesterday",
  ): Promise<DailyHistoryResponse> => {
    const response = await apiClient.get<DailyHistoryResponse>(
      "/track/daily-history",
      { params: { filter } },
    );
    return response.data;
  },

  getWeeklyHistory: async (
    filter: "thisWeek" | "lastWeek" | "customDateRange",
    startDate?: string,
    endDate?: string,
  ): Promise<WeeklyHistoryResponse> => {
    const params: Record<string, string> = { filter };
    if (filter === "customDateRange" && startDate && endDate) {
      params.startDate = startDate;
      params.endDate = endDate;
    }

    const response = await apiClient.get<WeeklyHistoryResponse>(
      "/track/weekly-history",
      { params },
    );
    return response.data;
  },
};
