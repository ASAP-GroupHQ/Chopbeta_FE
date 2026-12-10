"use client";

import React, { useEffect, useState } from "react";
import HistoryTabs from "@/components/dashboard/history/HistoryTabs";
import HistoryList, {
  MealHistoryItem,
} from "@/components/dashboard/history/HistoryList";
import HistoryStatusGuideModal from "@/components/dashboard/history/HistoryStatusGuideModal";
import SpendingChart from "@/components/dashboard/history/SpendingChart";
import HeaderActions from "@/components/dashboard/HeaderActions";
import { CircleHelp } from "lucide-react";
import { trackService } from "@/services/track";
import {
  WeeklyHistoryAmount,
  WeeklyHistoryData,
  WeeklyHistoryMeal,
  DailyHistoryData,
} from "@/types/track";

const toDateKey = (date: string) => new Date(date).toISOString().slice(0, 10);

const getLocalDateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;

const parseDateKey = (dateKey: string) => {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
};

const getSundayDateKey = (date: Date) => {
  const sunday = new Date(date);
  sunday.setDate(sunday.getDate() - sunday.getDay());
  return getLocalDateKey(sunday);
};

const formatDate = (dateKey: string) =>
  new Date(`${dateKey}T00:00:00`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

const formatTime = (date: string) =>
  new Date(date).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });

const parseAmount = (amount?: WeeklyHistoryAmount) => {
  if (typeof amount === "number") return Number.isFinite(amount) ? amount : null;
  if (typeof amount === "string") {
    const parsedAmount = Number(amount);
    return Number.isFinite(parsedAmount) ? parsedAmount : null;
  }
  if (amount && typeof amount.$numberDecimal === "string") {
    const parsedAmount = Number(amount.$numberDecimal);
    return Number.isFinite(parsedAmount) ? parsedAmount : null;
  }
  return null;
};

const getWeeklyMealId = (meal: WeeklyHistoryMeal, fallbackId: string) => {
  if (meal.uniqueId) return meal.uniqueId;
  if (meal._id) return meal._id;
  if (typeof meal.mealId === "string") return meal.mealId;
  if (typeof meal.mealId === "object" && meal.mealId?._id) {
    return meal.mealId._id;
  }
  return fallbackId;
};

const getMealReferenceId = (meal: WeeklyHistoryMeal) =>
  typeof meal.mealId === "string"
    ? meal.mealId
    : typeof meal.mealId === "object"
      ? meal.mealId?._id
      : undefined;

const getWeeklyMealName = (meal: WeeklyHistoryMeal, mealId: string) => {
  if (meal.mealTitle) return meal.mealTitle;
  if (typeof meal.mealId === "object" && meal.mealId?.mealTitle) {
    return meal.mealId.mealTitle;
  }
  return `Meal #${mealId.slice(-6)}`;
};

const getWeeklyMealPrice = (meal: WeeklyHistoryMeal) =>
  parseAmount(
    meal.price ??
      meal.estimatedPrice ??
      (typeof meal.mealId === "object"
        ? meal.mealId?.estimatedPrice
        : undefined),
  );

const getWeeklyMealTimestamp = (meal: WeeklyHistoryMeal) =>
  meal.eatenAt || meal.addedAt || meal.generatedAt || meal.createdAt || null;

const buildWeeklyHistory = (
  records: Array<WeeklyHistoryData | DailyHistoryData>,
  weekStart: string,
): MealHistoryItem[] => {
  const grouped = new Map<string, MealHistoryItem>();

  const addMeal = (
    meal: WeeklyHistoryMeal,
    status: MealHistoryItem["status"],
    index: number,
  ) => {
    const timestamp = getWeeklyMealTimestamp(meal);
    const dateKey = timestamp ? toDateKey(timestamp) : weekStart;
    const groupId = `${status}-${dateKey}`;
    const mealId = getWeeklyMealId(meal, `${groupId}-${index}`);
    const price = getWeeklyMealPrice(meal);
    const mealDetail = {
      id: `${mealId}-${index}`,
      time: timestamp ? formatTime(timestamp) : "—",
      name: getWeeklyMealName(meal, mealId),
      status: status === "Completed" ? "Completed" as const : "Pending" as const,
    };
    const existing = grouped.get(groupId);

    if (existing) {
      existing.meals = [...(existing.meals || []), mealDetail];
      existing.mealCount += 1;
      if (status === "Completed") existing.totalSpent += price || 0;
      return;
    }

    grouped.set(groupId, {
      id: groupId,
      date: formatDate(dateKey),
      dateKey,
      dayOfWeek: new Date(`${dateKey}T00:00:00`).toLocaleDateString("en-US", {
        weekday: "long",
      }),
      mealCount: 1,
      status,
      totalSpent: status === "Completed" ? price || 0 : 0,
      meals: [mealDetail],
    });
  };

  records.forEach((record) => {
    (record.savedMeals || []).forEach((meal, index) =>
      addMeal(meal, "Saved", index),
    );
    (record.partialMeals || []).forEach((meal, index) =>
      addMeal(meal, "Partial", index),
    );
    const completedMeals = record.completedMeals || [];
    let completedMealsPriceTotal = 0;
    completedMeals.forEach((meal, index) => {
      const mealReferenceId = getMealReferenceId(meal);
      const eatenDateKey = meal.eatenAt ? toDateKey(meal.eatenAt) : weekStart;
      const matchingGeneratedMeal = mealReferenceId
        ? (record.generatedMeals || []).find(
            (generatedMeal) =>
              getMealReferenceId(generatedMeal) === mealReferenceId &&
              generatedMeal.generatedAt &&
              toDateKey(generatedMeal.generatedAt) === eatenDateKey,
          )
        : undefined;
      const generatedMeal =
        matchingGeneratedMeal ||
        (mealReferenceId
          ? (record.generatedMeals || []).find(
              (generatedMeal) =>
                getMealReferenceId(generatedMeal) === mealReferenceId,
            )
          : undefined);
      const completedMeal = {
        ...meal,
        price:
          meal.price ??
          (generatedMeal
            ? getWeeklyMealPrice(generatedMeal) ?? undefined
            : undefined),
      };
      completedMealsPriceTotal += getWeeklyMealPrice(completedMeal) || 0;
      addMeal(
        completedMeal,
        "Completed",
        index,
      );
    });

    const completedGroupIds = new Set(
      completedMeals.map((meal) => {
        const timestamp = getWeeklyMealTimestamp(meal);
        return `Completed-${timestamp ? toDateKey(timestamp) : weekStart}`;
      }),
    );
    const recordSpent = parseAmount(record.totalSpent);
    if (recordSpent !== null && completedGroupIds.size === 1) {
      const [groupId] = completedGroupIds;
      const group = groupId ? grouped.get(groupId) : undefined;
      if (group) {
        group.totalSpent += recordSpent - completedMealsPriceTotal;
      }
    }
  });

  return Array.from(grouped.values()).sort(
    (first, second) =>
      (second.dateKey || "").localeCompare(first.dateKey || "") ||
      first.status.localeCompare(second.status),
  );
};

const buildChartData = (weekStart: string, history: MealHistoryItem[]) => {
  const dailySpent = new Map<string, number>();
  history.forEach((item) => {
    if (!item.dateKey) return;
    dailySpent.set(
      item.dateKey,
      (dailySpent.get(item.dateKey) || 0) + item.totalSpent,
    );
  });

  return Array.from({ length: 7 }, (_, index) => {
    const date = parseDateKey(weekStart);
    date.setDate(date.getDate() + index);
    const dateKey = getLocalDateKey(date);
    return {
      day: date.toLocaleDateString("en-US", { weekday: "short" }),
      spent: dailySpent.get(dateKey) || 0,
    };
  });
};

export default function HistoryPage() {
  const [activeTab, setActiveTab] = useState<string>("All Plans");
  const [history, setHistory] = useState<MealHistoryItem[]>([]);
  const [generatedMealCount, setGeneratedMealCount] = useState(0);
  const [responseTotalSpent, setResponseTotalSpent] = useState<number | null>(
    null,
  );
  const [historyFilter, setHistoryFilter] = useState<
    "today" | "yesterday" | "thisWeek" | "lastWeek" | "customDateRange"
  >("thisWeek");
  const today = new Date();
  const todayKey = getLocalDateKey(today);
  const earliestKey = getLocalDateKey(
    new Date(today.getFullYear(), today.getMonth(), today.getDate() - 90),
  );
  const [customStartDate, setCustomStartDate] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() - 6);
    return getLocalDateKey(date);
  });
  const [customEndDate, setCustomEndDate] = useState(todayKey);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showStatusGuide, setShowStatusGuide] = useState(false);

  useEffect(() => {
    if (
      historyFilter === "customDateRange" &&
      (!customStartDate ||
        !customEndDate ||
        customStartDate > customEndDate)
    ) {
      return;
    }
    let isCurrentRequest = true;

    const loadHistory = async () => {
      setIsLoading(true);
      setError(null);
      setHistory([]);
      setGeneratedMealCount(0);
      setResponseTotalSpent(null);

      try {
        const response =
          historyFilter === "today" || historyFilter === "yesterday"
            ? await trackService.getDailyHistory(historyFilter)
            : await trackService.getWeeklyHistory(
                historyFilter,
                historyFilter === "customDateRange"
                  ? customStartDate
                  : undefined,
                historyFilter === "customDateRange"
                  ? customEndDate
                  : undefined,
              );
        if (!isCurrentRequest) return;

        if (!response.success || !response.data) {
          setError(
            response.message || "No meal history found for the selected period",
          );
          return;
        }

        const historyRecords = Array.isArray(response.data)
          ? response.data
          : response.data.history;
        const serverTotalSpent = Array.isArray(response.data)
          ? response.data.some((record) => record.totalSpent !== undefined)
            ? response.data.reduce(
                (sum, record) => sum + (parseAmount(record.totalSpent) || 0),
                0,
              )
            : null
          : parseAmount(response.data.totalSpent);
        const weekStart =
          historyFilter === "customDateRange"
            ? customStartDate
            : historyFilter === "today" || historyFilter === "yesterday"
              ? todayKey
              : getSundayDateKey(new Date());
        const weeklyHistory = buildWeeklyHistory(historyRecords, weekStart);
        setGeneratedMealCount(
          historyRecords.reduce(
            (count, record) => count + (record.generatedMeals?.length || 0),
            0,
          ),
        );
        setResponseTotalSpent(serverTotalSpent);
        if (weeklyHistory.length === 0) {
          setError(
            response.message &&
              !response.message.toLowerCase().includes("retrieved successfully")
              ? response.message
              : "No meal history found for the selected period",
          );
          return;
        }

        setHistory(weeklyHistory);
      } catch (loadError) {
        if (!isCurrentRequest) return;
        console.error("Failed to load meal history:", loadError);
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Unable to load your meal history right now.",
        );
      } finally {
        if (isCurrentRequest) setIsLoading(false);
      }
    };

    loadHistory();
    return () => {
      isCurrentRequest = false;
    };
  }, [historyFilter, customStartDate, customEndDate, todayKey]);

  const selectedWeekLabel =
    historyFilter === "today"
      ? "Today"
      : historyFilter === "yesterday"
        ? "Yesterday"
        : historyFilter === "lastWeek"
          ? "Last week"
          : historyFilter === "customDateRange"
            ? `${formatDate(customStartDate)} - ${formatDate(customEndDate)}`
            : "This week";

  const filteredHistory =
    activeTab === "All Plans"
      ? history
      : history.filter((item) => item.status === activeTab);

  const totalSpent =
    responseTotalSpent ??
    history.reduce(
      (sum, item) =>
        sum + (item.status === "Completed" ? item.totalSpent : 0),
      0,
    );
  const getMealCount = (status: MealHistoryItem["status"]) =>
    history.reduce(
      (sum, item) => sum + (item.status === status ? item.mealCount : 0),
      0,
    );
  const totalPlans = getMealCount("Partial");
  const totalGeneratedMeals = generatedMealCount;
  const completedMeals = getMealCount("Completed");
  const chartStart =
    historyFilter === "customDateRange"
      ? customStartDate
      : historyFilter === "today" || historyFilter === "yesterday"
        ? todayKey
        : getSundayDateKey(today);
  const chartData = buildChartData(chartStart, history);

  return (
    <div className="min-h-screen bg-[#F9F8FC] p-4 md:p-8 text-[#1A1A2E]">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">
            History
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            View your past meal plans and track your progress over time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start sm:self-center">
          <label className="relative flex items-center gap-2 bg-white px-4 py-2 rounded-xl border border-gray-100 shadow-xs hover:bg-gray-50 transition text-sm font-medium">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M19 4H17V3C17 2.73478 16.8946 2.48043 16.7071 2.29289C16.5196 2.10536 16.2652 2 16 2C15.7348 2 15.4804 2.10536 15.2929 2.29289C15.1054 2.48043 15 2.73478 15 3V4H9V3C9 2.73478 8.89464 2.48043 8.70711 2.29289C8.51957 2.10536 8.26522 2 8 2C7.73478 2 7.48043 2.10536 7.29289 2.29289C7.10536 2.48043 7 2.73478 7 3V4H5C4.20435 4 3.44129 4.31607 2.87868 4.87868C2.31607 5.44129 2 6.20435 2 7V19C2 19.7956 2.31607 20.5587 2.87868 21.1213C3.44129 21.6839 4.20435 22 5 22H19C19.7956 22 20.5587 21.6839 21.1213 21.1213C21.6839 20.5587 22 19.7956 22 19V7C22 6.20435 21.6839 5.44129 21.1213 4.87868C20.5587 4.31607 19.7956 4 19 4ZM20 19C20 19.2652 19.8946 19.5196 19.7071 19.7071C19.5196 19.8946 19.2652 20 19 20H5C4.73478 20 4.48043 19.8946 4.29289 19.7071C4.10536 19.5196 4 19.2652 4 19V12H20V19ZM20 10H4V7C4 6.73478 4.10536 6.48043 4.29289 6.29289C4.48043 6.10536 4.73478 6 5 6H7V7C7 7.26522 7.10536 7.51957 7.29289 7.70711C7.48043 7.89464 7.73478 8 8 8C8.26522 8 8.51957 7.89464 8.70711 7.70711C8.89464 7.51957 9 7.26522 9 7V6H15V7C15 7.26522 15.1054 7.51957 15.2929 7.70711C15.4804 7.89464 15.7348 8 16 8C16.2652 8 16.5196 7.89464 16.7071 7.70711C16.8946 7.51957 17 7.26522 17 7V6H19C19.2652 6 19.5196 6.10536 19.7071 6.29289C19.8946 6.48043 20 6.73478 20 7V10Z"
                fill="#1A1A2E"
                fillOpacity="0.85"
              />
            </svg>
            <span className="sr-only">Select history period</span>
            <select
              aria-label="Select history period"
              value={historyFilter}
              onChange={(event) =>
                setHistoryFilter(
                  event.target.value as
                    | "today"
                    | "yesterday"
                    | "thisWeek"
                    | "lastWeek"
                    | "customDateRange",
                )
              }
              className="max-w-52 cursor-pointer appearance-none bg-transparent pr-4 outline-none disabled:cursor-wait"
            >
              <option value="today">Today</option>
              <option value="yesterday">Yesterday</option>
              <option value="thisWeek">This week</option>
              <option value="lastWeek">Last week</option>
              <option value="customDateRange">Custom date range</option>
            </select>
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              className="pointer-events-none absolute right-3"
            >
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
          </label>

          {historyFilter === "customDateRange" && (
            <div className="flex items-center gap-2 rounded-xl border border-gray-100 bg-white px-3 py-2 shadow-xs">
              <label className="text-xs font-medium text-gray-500">
                From
                <input
                  aria-label="Custom history start date"
                  type="date"
                  min={earliestKey}
                  max={todayKey}
                  value={customStartDate}
                  onChange={(event) => {
                    const nextStart = event.target.value;
                    setCustomStartDate(nextStart);
                    if (nextStart > customEndDate) {
                      setCustomEndDate(nextStart);
                    }
                  }}
                  className="ml-2 border-0 bg-transparent text-sm font-semibold text-[#1A1A2E] outline-none"
                />
              </label>
              <label className="text-xs font-medium text-gray-500">
                To
                <input
                  aria-label="Custom history end date"
                  type="date"
                  min={customStartDate}
                  max={todayKey}
                  value={customEndDate}
                  onChange={(event) => setCustomEndDate(event.target.value)}
                  className="ml-2 border-0 bg-transparent text-sm font-semibold text-[#1A1A2E] outline-none"
                />
              </label>
            </div>
          )}

          <HeaderActions />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <HistoryTabs activeTab={activeTab} setActiveTab={setActiveTab} />
          {isLoading ? (
            <div className="rounded-2xl border border-gray-100 bg-white px-5 py-12 text-center text-sm text-gray-400 shadow-xs">
              Loading meal history...
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-red-100 bg-white px-5 py-12 text-center text-sm text-red-500 shadow-xs">
              {error}
            </div>
          ) : (
            <HistoryList key={`${historyFilter}-${customStartDate}-${customEndDate}`} items={filteredHistory} />
          )}
        </div>

        {/* RIGHT */}
        <div className="space-y-6">
          <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-xs">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-base text-[#1A1A2E]">
                History Summary
              </h3>
              <span className="text-xs bg-gray-50 border border-gray-100 rounded-lg p-1.5 font-medium text-gray-600">
                {selectedWeekLabel || "This week"}
              </span>
            </div>
            {history.length === 0 ? (
              <div className="h-28 flex items-center justify-center text-gray-300 border-2 border-dashed border-gray-100 rounded-xl">
                <span className="text-xs">
                  No history summary available yet
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-x-4 gap-y-5 pt-1">
                <div>
                  <p className="text-xs text-gray-400">Total plans</p>
                  <p className="text-xl font-bold text-[#1A1A2E] mt-1">
                    {totalPlans}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Meals generated</p>
                  <p className="text-xl font-bold text-[#1A1A2E] mt-1">
                    {totalGeneratedMeals}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Completed meals</p>
                  <p className="text-xl font-bold text-[#0F623D] mt-1">
                    {completedMeals}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Total spent</p>
                  <p className="text-xl font-bold text-[#0F623D] mt-1">
                    ₦{totalSpent.toLocaleString()}
                  </p>
                </div>
              </div>
            )}
          </div>

          <SpendingChart data={chartData} weekLabel={selectedWeekLabel} />

          <div className="bg-[#EAF4EF] rounded-2xl p-5 border border-[#D5ECE1] relative overflow-hidden">
            <h4 className="font-bold text-sm text-[#0F623D] mb-1">
              Save More, Eat Better
            </h4>
            <p className="text-xs text-[#0F623D]/80 leading-relaxed max-w-[85%]">
              Keep planning ahead and sticking to your budget. You&apos;re doing
              great!
            </p>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => setShowStatusGuide(true)}
        aria-label="Explain meal history statuses"
        className="fixed bottom-24 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full border border-emerald-100 bg-[#1E6B3C] text-white shadow-[0_10px_30px_rgba(30,107,60,0.28)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#185A31] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2 sm:bottom-6 sm:right-6 cursor-pointer"
      >
        <CircleHelp aria-hidden="true" size={23} strokeWidth={2} />
      </button>

      <HistoryStatusGuideModal
        isOpen={showStatusGuide}
        onClose={() => setShowStatusGuide(false)}
      />
    </div>
  );
}
