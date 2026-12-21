export type Status = "Completed" | "Pending" | "Failed" | "Scheduled";
export type Direction = "in" | "out" | "info";
export type Sort = "newest" | "oldest" | "amount-desc" | "amount-asc";

export interface Product { id: string; name: string; }

export interface Activity {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  description: string;
  category: string;
  productId: string;
  product: string;
  amountCents: number; // signed, integer cents: + in, - out, 0 informational
  amount: string;
  status: Status;
  channel: string;
  reference: string;
  flagged: boolean;
  note: string;
  direction: Direction;
  affectsBalance: boolean;
  balanceBeforeCents: number;
  balanceAfterCents: number;
  balanceAfter: string;
  history?: { status: string; at: string; note: string }[];
}

export interface MonthGroup { month: string; label: string; count: number; netCents: number; net: string; }

export interface ActivitySummary {
  total: number; completed: number; pending: number; failed: number; scheduled: number;
  flagged: number; informational: number;
  moneyIn: string; moneyOut: string; net: string;
  openingBalance: string; currentBalance: string;
  byStatus: Record<Status, number>;
  byCategory: Record<string, number>;
  byProduct: Record<string, number>;
  byMonth: { month: string; count: number; net: string }[];
}

export interface ActivityPage {
  ok: boolean; total: number; page: number; pageSize: number; totalPages: number;
  groups: MonthGroup[]; summary: ActivitySummary; results: Activity[];
}
