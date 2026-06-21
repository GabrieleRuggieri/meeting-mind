import { create } from "zustand";
import { persist } from "zustand/middleware";

import type {
  ActionItem,
  AnalysisResult,
} from "@/lib/schemas/analysis-result";

interface AnalysisState {
  result: AnalysisResult | null;
  sourceText: string;
  isAnalyzing: boolean;
  error: string | null;
  setResult: (result: AnalysisResult, sourceText: string) => void;
  setAnalyzing: (isAnalyzing: boolean) => void;
  setError: (error: string | null) => void;
  updateActionStatus: (id: number, status: ActionItem["status"]) => void;
  updateAction: (id: number, updates: Partial<ActionItem>) => void;
  reset: () => void;
}

export const useAnalysisStore = create<AnalysisState>()(
  persist(
    (set) => ({
      result: null,
      sourceText: "",
      isAnalyzing: false,
      error: null,

      setResult: (result, sourceText) =>
        set({ result, sourceText, error: null, isAnalyzing: false }),

      setAnalyzing: (isAnalyzing) =>
        set((state) => ({
          isAnalyzing,
          error: isAnalyzing ? null : state.error,
        })),

      setError: (error) => set({ error, isAnalyzing: false }),

      updateActionStatus: (id, status) =>
        set((state) => {
          if (!state.result) return state;
          return {
            result: {
              ...state.result,
              actions: state.result.actions.map((action) =>
                action.id === id ? { ...action, status } : action
              ),
            },
          };
        }),

      updateAction: (id, updates) =>
        set((state) => {
          if (!state.result) return state;
          return {
            result: {
              ...state.result,
              actions: state.result.actions.map((action) =>
                action.id === id ? { ...action, ...updates } : action
              ),
            },
          };
        }),

      reset: () =>
        set({
          result: null,
          sourceText: "",
          isAnalyzing: false,
          error: null,
        }),
    }),
    {
      name: "meetingmind-analysis",
      partialize: (state) => ({
        result: state.result,
        sourceText: state.sourceText,
      }),
    }
  )
);
