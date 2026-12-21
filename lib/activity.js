"use strict";
/**
 * Account Activity Timeline — shared core.
 * Fictional sample data only: one sample customer account, activity across
 * four sample insurance/retirement products. No real customers or accounts.
 *
 * Money is stored as integer cents. amountCents is signed from the sample
 * account's perspective: positive = money in, negative = money out,
 * 0 = informational event (document, security, beneficiary, ...).
 * Only Completed money events move the running balance; Pending, Failed
 * and Scheduled events are shown but never change it.
 */

const ACCOUNT = { label: "Sample Customer Account", masked: "••••4821", openingBalanceCents: 624018 };

const PRODUCTS = [
  { id: "term-life", name: "Term Life Policy" },
  { id: "whole-life", name: "Whole Life Policy" },
  { id: "retirement-annuity", name: "Retirement Annuity" },
  { id: "long-term-care", name: "Long-Term Care Policy" },
];
const CATEGORIES = ["Premium", "Contribution", "Claim", "Dividend", "Refund", "Withdrawal", "Interest", "Fee", "Beneficiary", "Document", "Security", "Policy Change"];
const STATUSES = ["Completed", "Pending", "Failed", "Scheduled"];
const DIRECTIONS = ["in", "out", "info"];
const SORTS = ["newest", "oldest", "amount-desc", "amount-asc"];
const CHANNELS = ["Bank Draft", "Online", "Mobile App", "Advisor", "System", "Mail"];

// id, date, title, category, productId, amountCents, status, channel, reference, description
const SEED = [
  ["ACT-1001", "2026-07-01", "Term life premium payment", "Premium", "term-life", -14250, "Completed", "Bank Draft", "PAY-7101", "Monthly premium drafted from the sample account."],
  ["ACT-1002", "2026-07-03", "Retirement annuity contribution", "Contribution", "retirement-annuity", -50000, "Completed", "Online", "CON-7103", "Monthly contribution sent to the sample annuity."],
  ["ACT-1003", "2026-07-08", "Beneficiary updated", "Beneficiary", "whole-life", 0, "Completed", "Online", "BEN-7108", "Primary beneficiary designation changed online; confirmation mailed."],
  ["ACT-1004", "2026-07-15", "Whole life premium payment", "Premium", "whole-life", -21000, "Completed", "Bank Draft", "PAY-7115", "Monthly premium drafted from the sample account."],
  ["ACT-1005", "2026-07-22", "Policy dividend credited", "Dividend", "whole-life", 8640, "Completed", "System", "DIV-7122", "Sample participating-policy dividend credited to the account."],
  ["ACT-1006", "2026-08-01", "Term life premium payment", "Premium", "term-life", -14250, "Completed", "Bank Draft", "PAY-8101", "Monthly premium drafted from the sample account."],
  ["ACT-1007", "2026-08-03", "Retirement annuity contribution", "Contribution", "retirement-annuity", -50000, "Completed", "Online", "CON-8103", "Monthly contribution sent to the sample annuity."],
  ["ACT-1008", "2026-08-12", "Annual statement available", "Document", "retirement-annuity", 0, "Completed", "System", "DOC-8112", "Sample annual statement posted to the document center."],
  ["ACT-1009", "2026-08-18", "Claim submitted", "Claim", "long-term-care", 0, "Completed", "Mobile App", "CLM-2210", "Sample claim opened with supporting documents uploaded."],
  ["ACT-1010", "2026-08-28", "Claim payout received", "Claim", "long-term-care", 125000, "Completed", "System", "CLM-2210", "Approved sample claim paid into the account."],
  ["ACT-1011", "2026-09-01", "Term life premium payment", "Premium", "term-life", -14250, "Completed", "Bank Draft", "PAY-9101", "Monthly premium drafted from the sample account."],
  ["ACT-1012", "2026-09-03", "Retirement annuity contribution", "Contribution", "retirement-annuity", -50000, "Completed", "Online", "CON-9103", "Monthly contribution sent to the sample annuity."],
  ["ACT-1013", "2026-09-10", "New device sign-in", "Security", "whole-life", 0, "Completed", "Mobile App", "SEC-9110", "Sign-in from a new sample device; verified with a one-time code."],
  ["ACT-1014", "2026-09-16", "Whole life premium payment failed", "Premium", "whole-life", -21000, "Failed", "Bank Draft", "PAY-9016", "Draft returned unpaid in the sample data; no money moved."],
  ["ACT-1015", "2026-09-18", "Whole life premium retry succeeded", "Premium", "whole-life", -21000, "Completed", "Bank Draft", "PAY-9016", "Automatic retry of the failed draft completed."],
  ["ACT-1016", "2026-09-25", "Mailing preferences updated", "Policy Change", "term-life", 0, "Completed", "Advisor", "POL-9125", "Paperless delivery preferences updated with an advisor."],
  ["ACT-1017", "2026-10-01", "Term life premium payment", "Premium", "term-life", -14250, "Completed", "Bank Draft", "PAY-1001", "Monthly premium drafted from the sample account."],
  ["ACT-1018", "2026-10-03", "Retirement annuity contribution", "Contribution", "retirement-annuity", -50000, "Completed", "Online", "CON-1003", "Monthly contribution sent to the sample annuity."],
  ["ACT-1019", "2026-10-14", "Annuity partial withdrawal", "Withdrawal", "retirement-annuity", 100000, "Completed", "Online", "WDL-1014", "Sample partial withdrawal paid into the account."],
  ["ACT-1020", "2026-10-21", "Policy service fee", "Fee", "whole-life", -1200, "Completed", "System", "FEE-1021", "Sample annual policy service fee."],
  ["ACT-1021", "2026-11-01", "Term life premium payment", "Premium", "term-life", -14250, "Completed", "Bank Draft", "PAY-1101", "Monthly premium drafted from the sample account."],
  ["ACT-1022", "2026-11-03", "Retirement annuity contribution", "Contribution", "retirement-annuity", -50000, "Completed", "Online", "CON-1103", "Monthly contribution sent to the sample annuity."],
  ["ACT-1023", "2026-11-12", "Premium overpayment refund", "Refund", "term-life", 3500, "Completed", "System", "REF-1112", "Sample overpayment refunded to the account."],
  ["ACT-1024", "2026-11-19", "Tax form available", "Document", "retirement-annuity", 0, "Completed", "System", "DOC-1119", "Sample tax form posted to the document center."],
  ["ACT-1025", "2026-12-01", "Term life premium payment", "Premium", "term-life", -14250, "Completed", "Bank Draft", "PAY-1201", "Monthly premium drafted from the sample account."],
  ["ACT-1026", "2026-12-03", "Retirement annuity contribution", "Contribution", "retirement-annuity", -50000, "Completed", "Online", "CON-1203", "Monthly contribution sent to the sample annuity."],
  ["ACT-1027", "2026-12-09", "Whole life premium processing", "Premium", "whole-life", -21000, "Pending", "Bank Draft", "PAY-1209", "Draft submitted and still processing in the sample data."],
  ["ACT-1028", "2026-12-15", "Interest credited", "Interest", "retirement-annuity", 4825, "Completed", "System", "INT-1215", "Sample interest credit paid into the account."],
  ["ACT-1029", "2027-01-01", "Term life premium scheduled", "Premium", "term-life", -14250, "Scheduled", "Bank Draft", "PAY-0101", "Next monthly premium scheduled; not yet drafted."],
];

const productName = (id) => (PRODUCTS.find((p) => p.id === id) || {}).name || id;
const directionOf = (a) => (a.amountCents > 0 ? "in" : a.amountCents < 0 ? "out" : "info");
const formatMoney = (cents) => {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return `${sign}$${Math.floor(abs / 100).toLocaleString("en-US")}.${String(abs % 100).padStart(2, "0")}`;
};

function statusHistory(a) {
  const base = [{ status: a.status === "Scheduled" ? "Scheduled" : "Submitted", at: a.date, note: `Recorded via ${a.channel}.` }];
  if (a.status === "Completed") base.push({ status: "Completed", at: a.date, note: a.amountCents === 0 ? "Event recorded; no money moved." : "Settled; included in the running balance." });
  if (a.status === "Failed") base.push({ status: "Failed", at: a.date, note: "Returned unpaid; balance unchanged. See the related retry." });
  if (a.status === "Pending") base.push({ status: "Pending", at: a.date, note: "Processing; balance changes only when it completes." });
  return base;
}

let activities = SEED.map(([id, date, title, category, productId, amountCents, status, channel, reference, description]) => ({
  id, date, title, category, productId, product: productName(productId), amountCents,
  amount: formatMoney(amountCents), status, channel, reference, description,
  flagged: id === "ACT-1014",
  note: id === "ACT-1014" ? "Retry succeeded on 2026-09-18." : "",
}));

/** Attach direction + balanceBefore/After (Completed money events only). */
function withBalances(list) {
  const chronological = [...list].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  let balance = ACCOUNT.openingBalanceCents;
  const byId = new Map();
  for (const a of chronological) {
    const before = balance;
    if (a.status === "Completed" && a.amountCents !== 0) balance += a.amountCents;
    byId.set(a.id, {
      ...a,
      direction: directionOf(a),
      affectsBalance: a.status === "Completed" && a.amountCents !== 0,
      balanceBeforeCents: before,
      balanceAfterCents: balance,
      balanceAfter: formatMoney(balance),
    });
  }
  return list.map((a) => byId.get(a.id));
}

function summarize(list = activities) {
  const all = withBalances(list);
  const completed = all.filter((a) => a.status === "Completed");
  const moneyIn = completed.filter((a) => a.amountCents > 0).reduce((s, a) => s + a.amountCents, 0);
  const moneyOut = completed.filter((a) => a.amountCents < 0).reduce((s, a) => s + a.amountCents, 0);
  const countBy = (key, values) => Object.fromEntries(values.map((v) => [v, all.filter((a) => a[key] === v).length]));
  const byMonthMap = new Map();
  for (const a of completed) {
    const month = a.date.slice(0, 7);
    const row = byMonthMap.get(month) || { month, count: 0, netCents: 0 };
    row.count += 1; row.netCents += a.amountCents;
    byMonthMap.set(month, row);
  }
  const currentBalanceCents = ACCOUNT.openingBalanceCents + moneyIn + moneyOut;
  return {
    account: ACCOUNT,
    total: all.length,
    completed: completed.length,
    pending: all.filter((a) => a.status === "Pending").length,
    failed: all.filter((a) => a.status === "Failed").length,
    scheduled: all.filter((a) => a.status === "Scheduled").length,
    flagged: all.filter((a) => a.flagged).length,
    informational: all.filter((a) => a.amountCents === 0).length,
    moneyInCents: moneyIn, moneyIn: formatMoney(moneyIn),
    moneyOutCents: moneyOut, moneyOut: formatMoney(moneyOut),
    netCents: moneyIn + moneyOut, net: formatMoney(moneyIn + moneyOut),
    pendingCents: all.filter((a) => a.status === "Pending").reduce((s, a) => s + a.amountCents, 0),
    openingBalance: formatMoney(ACCOUNT.openingBalanceCents),
    currentBalanceCents, currentBalance: formatMoney(currentBalanceCents),
    byStatus: countBy("status", STATUSES),
    byCategory: countBy("category", CATEGORIES),
    byProduct: Object.fromEntries(PRODUCTS.map((p) => [p.name, all.filter((a) => a.productId === p.id).length])),
    byMonth: [...byMonthMap.values()].sort((a, b) => a.month.localeCompare(b.month))
      .map((r) => ({ ...r, net: formatMoney(r.netCents) })),
  };
}

const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

function validateQuery(q = {}) {
  const errors = {};
  if (q.category && !CATEGORIES.includes(q.category)) errors.category = `category must be one of: ${CATEGORIES.join(", ")}`;
  if (q.status && !STATUSES.includes(q.status)) errors.status = `status must be one of: ${STATUSES.join(", ")}`;
  if (q.product && !PRODUCTS.some((p) => p.id === q.product)) errors.product = `product must be one of: ${PRODUCTS.map((p) => p.id).join(", ")}`;
  if (q.direction && !DIRECTIONS.includes(q.direction)) errors.direction = "direction must be in, out or info";
  if (q.sort && !SORTS.includes(q.sort)) errors.sort = `sort must be one of: ${SORTS.join(", ")}`;
  if (q.from && !isDate(q.from)) errors.from = "from must be a YYYY-MM-DD date";
  if (q.to && !isDate(q.to)) errors.to = "to must be a YYYY-MM-DD date";
  if (!errors.from && !errors.to && q.from && q.to && q.from > q.to) errors.to = "to must be on or after from";
  for (const key of ["minAmount", "maxAmount"]) {
    if (q[key] !== undefined && q[key] !== "" && (!Number.isFinite(Number(q[key])) || Number(q[key]) < 0))
      errors[key] = `${key} must be a non-negative dollar amount`;
  }
  if (!errors.minAmount && !errors.maxAmount && q.minAmount && q.maxAmount && Number(q.minAmount) > Number(q.maxAmount))
    errors.maxAmount = "maxAmount must be at least minAmount";
  if (q.page !== undefined && q.page !== "" && (!Number.isInteger(Number(q.page)) || Number(q.page) < 1))
    errors.page = "page must be a positive integer";
  if (q.pageSize !== undefined && q.pageSize !== "" && (!Number.isInteger(Number(q.pageSize)) || Number(q.pageSize) < 5 || Number(q.pageSize) > 50))
    errors.pageSize = "pageSize must be an integer between 5 and 50";
  if (q.flaggedOnly && !["true", "false"].includes(String(q.flaggedOnly))) errors.flaggedOnly = "flaggedOnly must be true or false";
  return errors;
}

function filterActivities(q = {}) {
  const needle = String(q.q || "").trim().toLowerCase();
  return withBalances(activities).filter((a) => {
    if (q.category && a.category !== q.category) return false;
    if (q.status && a.status !== q.status) return false;
    if (q.product && a.productId !== q.product) return false;
    if (q.direction && a.direction !== q.direction) return false;
    if (q.from && a.date < q.from) return false;
    if (q.to && a.date > q.to) return false;
    if (q.minAmount && Math.abs(a.amountCents) < Math.round(Number(q.minAmount) * 100)) return false;
    if (q.maxAmount && Math.abs(a.amountCents) > Math.round(Number(q.maxAmount) * 100)) return false;
    if (String(q.flaggedOnly) === "true" && !a.flagged) return false;
    if (needle && !`${a.title} ${a.description} ${a.category} ${a.product} ${a.reference} ${a.channel} ${a.note}`.toLowerCase().includes(needle)) return false;
    return true;
  });
}

function sortActivities(list, sort = "newest") {
  const byDate = (a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id);
  const sorted = [...list];
  if (sort === "oldest") sorted.sort(byDate);
  else if (sort === "amount-desc") sorted.sort((a, b) => Math.abs(b.amountCents) - Math.abs(a.amountCents) || byDate(b, a));
  else if (sort === "amount-asc") sorted.sort((a, b) => Math.abs(a.amountCents) - Math.abs(b.amountCents) || byDate(b, a));
  else sorted.sort((a, b) => byDate(b, a));
  return sorted;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
function groupByMonth(list) {
  const map = new Map();
  for (const a of list) {
    const month = a.date.slice(0, 7);
    const row = map.get(month) || {
      month,
      label: `${MONTHS[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`,
      count: 0, netCents: 0,
    };
    row.count += 1;
    if (a.status === "Completed") row.netCents += a.amountCents;
    map.set(month, row);
  }
  return [...map.values()].map((r) => ({ ...r, net: formatMoney(r.netCents) }));
}

function listActivities(q = {}) {
  const errors = validateQuery(q);
  if (Object.keys(errors).length) return { ok: false, errors };
  const filtered = sortActivities(filterActivities(q), q.sort || "newest");
  const pageSize = q.pageSize ? Number(q.pageSize) : 10;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(q.page ? Number(q.page) : 1, totalPages); // clamp, never error on a stale page
  const start = (page - 1) * pageSize;
  return {
    ok: true, total: filtered.length, page, pageSize, totalPages,
    groups: groupByMonth(filtered),
    summary: summarize(),
    results: filtered.slice(start, start + pageSize),
  };
}

function getActivity(id) {
  const all = withBalances(activities);
  const found = all.find((a) => a.id === id);
  if (!found) return { ok: false, status: 404, errors: { id: `no activity with id ${id}` } };
  return {
    ok: true,
    activity: { ...found, history: statusHistory(found) },
    related: all.filter((a) => a.reference === found.reference && a.id !== found.id)
      .sort((a, b) => a.date.localeCompare(b.date)),
  };
}

function updateActivity(id, patch = {}) {
  const found = activities.find((a) => a.id === id);
  if (!found) return { ok: false, status: 404, errors: { id: `no activity with id ${id}` } };
  const errors = {};
  if (patch.flagged !== undefined && typeof patch.flagged !== "boolean") errors.flagged = "flagged must be true or false";
  if (patch.note !== undefined && (typeof patch.note !== "string" || patch.note.trim().length > 280))
    errors.note = "note must be text of at most 280 characters";
  if (patch.flagged === undefined && patch.note === undefined) errors.patch = "send flagged and/or note";
  if (Object.keys(errors).length) return { ok: false, status: 422, errors };
  if (patch.flagged !== undefined) found.flagged = patch.flagged;
  if (patch.note !== undefined) found.note = patch.note.trim();
  return getActivity(id);
}

const csvCell = (v) => `"${String(v).replace(/"/g, '""')}"`;
function toCsv(q = {}) {
  const errors = validateQuery(q);
  if (Object.keys(errors).length) return { ok: false, errors };
  const rows = sortActivities(filterActivities(q), q.sort || "newest");
  const header = ["Date", "ID", "Title", "Category", "Product", "Status", "Direction", "Amount", "Balance After", "Reference", "Channel", "Flagged", "Note"];
  const lines = [header.map(csvCell).join(",")];
  for (const a of rows) lines.push([
    a.date, a.id, a.title, a.category, a.product, a.status, a.direction,
    (a.amountCents / 100).toFixed(2), (a.balanceAfterCents / 100).toFixed(2),
    a.reference, a.channel, a.flagged ? "yes" : "no", a.note,
  ].map(csvCell).join(","));
  return { ok: true, csv: lines.join("\n") + "\n", count: rows.length };
}

module.exports = {
  ACCOUNT, PRODUCTS, CATEGORIES, STATUSES, DIRECTIONS, SORTS, CHANNELS,
  formatMoney, directionOf, summarize, listActivities, getActivity, updateActivity, toCsv, validateQuery,
  _resetForTests() {
    activities = SEED.map(([id, date, title, category, productId, amountCents, status, channel, reference, description]) => ({
      id, date, title, category, productId, product: productName(productId), amountCents,
      amount: formatMoney(amountCents), status, channel, reference, description,
      flagged: id === "ACT-1014",
      note: id === "ACT-1014" ? "Retry succeeded on 2026-09-18." : "",
    }));
  },
};
