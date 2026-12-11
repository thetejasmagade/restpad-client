import { apiHandler } from "./apiHandler";

export type PlanId = "FREE" | "STARTER" | "PREMIUM";

export type Plan = {
  id: PlanId;
  name: string;
  /** Per month. No payments are taken yet. */
  price_usd: number;
  limits: {
    mock_apis: number;
    /** Per Mock API. */
    columns: number;
    /** Per Mock API. */
    records: number;
  };
};

/** The signed-in person's plan, and every plan there is, cheapest first. The
 * service decides both, so the app has no copy of the limits. */
export const getPlans = async (): Promise<{ current: PlanId; plans: Plan[] }> =>
  (await apiHandler("user/plan")).data;

export const formatPrice = ({ price_usd }: Plan) => `$${price_usd}`;

/** What the plan allows in each Mock API, such as "1,000 records". */
export const perMockApi = ({ limits }: Plan) => [
  `${limits.columns.toLocaleString("en-US")} columns`,
  `${limits.records.toLocaleString("en-US")} records`,
];
