import { dealerOffers, getCoin, listings, transactions } from "./catalog";
import { estimate } from "./valuation";
import type { Condition } from "./types";

export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_DATA !== "false";

export const valuate = (coinId: string, condition: Condition) =>
  estimate(getCoin(coinId), condition, { demo: DEMO_MODE, transactions, listings, offers: dealerOffers });
