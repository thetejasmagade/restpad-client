import { create } from "zustand";
import { getPlans, Plan } from "@/utils/plans";

type State = {
  /** null until the service has answered. */
  plan: Plan | null;
  plans: Plan[];
  failed: boolean;
  load: () => Promise<void>;
};

export const usePlanStore = create<State>((set) => ({
  plan: null,
  plans: [],
  failed: false,
  load: async () => {
    set({ failed: false });
    try {
      const { current, plans } = await getPlans();
      set({ plans, plan: plans.find(({ id }) => id === current) ?? null });
    } catch (error) {
      console.error("Loading the plan failed:", error);
      set({ failed: true });
    }
  },
}));
