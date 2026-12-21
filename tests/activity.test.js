"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const a = require("../lib/activity");

test.beforeEach(() => a._resetForTests());

test("seed summary: counts, money in/out, net and current balance", () => {
  const s = a.summarize();
  assert.equal(s.total, 29);
  assert.equal(s.completed, 26);
  assert.equal(s.pending, 1);
  assert.equal(s.failed, 1);
  assert.equal(s.scheduled, 1);
  assert.equal(s.informational, 6);
  assert.equal(s.moneyIn, "$2,419.65");   // dividend + claim + withdrawal + refund + interest
  assert.equal(s.moneyOut, "-$4,287.00"); // premiums + contributions + fee
  assert.equal(s.net, "-$1,867.35");
  assert.equal(s.openingBalance, "$6,240.18");
  assert.equal(s.currentBalance, "$4,372.83");
});

test("only Completed money events move the running balance", () => {
  const failed = a.getActivity("ACT-1014").activity;
  assert.equal(failed.affectsBalance, false);
  assert.equal(failed.balanceBeforeCents, failed.balanceAfterCents);
  const pending = a.getActivity("ACT-1027").activity;
  assert.equal(pending.affectsBalance, false);
  const scheduled = a.getActivity("ACT-1029").activity;
  assert.equal(scheduled.affectsBalance, false);
  assert.equal(scheduled.balanceAfter, "$4,372.83");
  const info = a.getActivity("ACT-1003").activity;
  assert.equal(info.direction, "info");
  assert.equal(info.balanceBeforeCents, info.balanceAfterCents);
});

test("running balance after the first events is exact to the cent", () => {
  assert.equal(a.getActivity("ACT-1001").activity.balanceAfter, "$6,097.68"); // 6240.18 - 142.50
  assert.equal(a.getActivity("ACT-1002").activity.balanceAfter, "$5,597.68"); // - 500.00
  assert.equal(a.getActivity("ACT-1010").activity.balanceAfter, "$6,081.58"); // claim payout month
});

test("default list is newest first and paginates with clamping", () => {
  const page1 = a.listActivities({});
  assert.equal(page1.ok, true);
  assert.equal(page1.total, 29);
  assert.equal(page1.results[0].id, "ACT-1029");
  assert.equal(page1.results.length, 10);
  assert.equal(page1.totalPages, 3);
  const clamped = a.listActivities({ page: "99" });
  assert.equal(clamped.page, 3);
  assert.equal(clamped.results.length, 9);
});

test("month groups carry counts and completed net per month", () => {
  const out = a.listActivities({ sort: "oldest", pageSize: "50" });
  const july = out.groups.find((g) => g.month === "2026-07");
  assert.equal(july.label, "July 2026");
  assert.equal(july.count, 5);
  assert.equal(july.net, "-$766.10"); // -142.50 -500 -210 +86.40
  const december = out.groups.find((g) => g.month === "2026-12");
  assert.equal(december.count, 4);
  assert.equal(december.net, "-$594.25"); // pending premium excluded: -142.50 -500 +48.25
});

test("combined filters: category, product, direction, status, search", () => {
  assert.equal(a.listActivities({ category: "Premium" }).total, 11);
  assert.equal(a.listActivities({ product: "retirement-annuity" }).total, 10);
  assert.equal(a.listActivities({ direction: "in" }).total, 5);
  assert.equal(a.listActivities({ direction: "info" }).total, 6);
  assert.equal(a.listActivities({ status: "Failed" }).results[0].id, "ACT-1014");
  assert.equal(a.listActivities({ q: "claim" }).total, 2);
  assert.equal(a.listActivities({ category: "Premium", status: "Completed", product: "term-life" }).total, 6);
  assert.equal(a.listActivities({ flaggedOnly: "true" }).total, 1);
});

test("date and amount range filters use absolute amounts", () => {
  assert.equal(a.listActivities({ from: "2026-10-01", to: "2026-10-31" }).total, 4);
  assert.equal(a.listActivities({ minAmount: "400" }).total, 8); // 6 contributions + claim + withdrawal
  assert.equal(a.listActivities({ minAmount: "100", maxAmount: "250" }).total, 11);
  assert.equal(a.listActivities({ maxAmount: "0" }).total, 6); // informational only
});

test("sorting by amount and date", () => {
  const largest = a.listActivities({ sort: "amount-desc" });
  assert.equal(largest.results[0].id, "ACT-1010"); // $1,250 claim payout
  assert.equal(largest.results[1].id, "ACT-1019"); // $1,000 withdrawal
  const oldest = a.listActivities({ sort: "oldest" });
  assert.equal(oldest.results[0].id, "ACT-1001");
});

test("validation returns per-field errors", () => {
  const out = a.listActivities({ category: "Nope", status: "Done", direction: "sideways", from: "2026-13-01", pageSize: "2" });
  assert.equal(out.ok, false);
  assert.ok(out.errors.category && out.errors.status && out.errors.direction && out.errors.pageSize);
  assert.equal(a.listActivities({ from: "2026-12-01", to: "2026-11-01" }).ok, false);
  assert.equal(a.listActivities({ minAmount: "500", maxAmount: "100" }).ok, false);
  assert.equal(a.listActivities({ minAmount: "-5" }).ok, false);
});

test("detail includes status history and related events by reference", () => {
  const claim = a.getActivity("ACT-1010");
  assert.equal(claim.ok, true);
  assert.deepEqual(claim.related.map((r) => r.id), ["ACT-1009"]); // claim submitted
  assert.equal(claim.activity.history.at(-1).status, "Completed");
  const failed = a.getActivity("ACT-1014");
  assert.deepEqual(failed.related.map((r) => r.id), ["ACT-1015"]); // successful retry
  assert.equal(a.getActivity("ACT-9999").status, 404);
});

test("flag and note updates validate and persist", () => {
  const out = a.updateActivity("ACT-1010", { flagged: true, note: "  Keep for records.  " });
  assert.equal(out.ok, true);
  assert.equal(out.activity.flagged, true);
  assert.equal(out.activity.note, "Keep for records.");
  assert.equal(a.listActivities({ flaggedOnly: "true" }).total, 2);
  assert.equal(a.updateActivity("ACT-1010", { flagged: "yes" }).status, 422);
  assert.equal(a.updateActivity("ACT-1010", { note: "x".repeat(281) }).status, 422);
  assert.equal(a.updateActivity("ACT-1010", {}).status, 422);
  assert.equal(a.updateActivity("ACT-9999", { flagged: true }).status, 404);
});

test("CSV export respects filters and escapes cells", () => {
  const all = a.toCsv({});
  assert.equal(all.ok, true);
  assert.equal(all.count, 29);
  assert.equal(all.csv.trim().split("\n").length, 30); // header + 29 rows
  assert.match(all.csv, /"ACT-1010"/);
  const premiums = a.toCsv({ category: "Premium", status: "Completed" });
  assert.equal(premiums.count, 8);
  assert.equal(a.toCsv({ status: "Nope" }).ok, false);
});

test("money formatting handles cents, thousands and negatives", () => {
  assert.equal(a.formatMoney(0), "$0.00");
  assert.equal(a.formatMoney(5), "$0.05");
  assert.equal(a.formatMoney(-14250), "-$142.50");
  assert.equal(a.formatMoney(125000), "$1,250.00");
});
