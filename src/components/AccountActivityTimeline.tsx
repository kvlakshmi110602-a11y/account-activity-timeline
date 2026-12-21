import { useEffect, useState } from "react";
import type { Activity, ActivityPage, Product, Status } from "../types";

/**
 * Accessible account activity timeline (React + TypeScript).
 * Month-grouped transactions with filters, a running balance, a detail
 * drawer (status history + related events), flag/note editing and CSV
 * export. Direction and status are always text, never color-only.
 */
export default function AccountActivityTimeline() {
  const [categories, setCategories] = useState<string[]>([]);
  const [statuses, setStatuses] = useState<Status[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [filters, setFilters] = useState({ category: "", status: "", product: "", direction: "", q: "", sort: "newest" });
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ActivityPage | null>(null);
  const [selected, setSelected] = useState<Activity | null>(null);
  const [related, setRelated] = useState<Activity[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/meta").then((r) => r.json()).then((m) => {
      setCategories(m.categories); setStatuses(m.statuses); setProducts(m.products);
    });
  }, []);

  const load = async (nextPage = page) => {
    const params = new URLSearchParams({ page: String(nextPage), pageSize: "10" });
    Object.entries(filters).forEach(([k, v]) => v && params.set(k, v));
    const out: ActivityPage = await (await fetch(`/api/activities?${params}`)).json();
    if (out.ok) { setData(out); setPage(out.page); setError(""); }
    else setError("Filter error — please check the values and try again.");
  };
  useEffect(() => { load(1); }, []); // initial load

  const openDetail = async (id: string) => {
    const out = await (await fetch(`/api/activities/${id}`)).json();
    if (out.ok) { setSelected(out.activity); setRelated(out.related); }
  };

  const patch = async (body: { flagged?: boolean; note?: string }) => {
    if (!selected) return;
    const out = await (await fetch(`/api/activities/${selected.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    })).json();
    if (out.ok) { setSelected(out.activity); load(); }
  };

  const set = (key: string) => (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) =>
    setFilters((f) => ({ ...f, [key]: e.target.value }));

  const groups = new Map((data?.groups ?? []).map((g) => [g.month, g]));
  let lastMonth = "";

  return (
    <main>
      <h1>Account Activity Timeline</h1>
      <p>Sample customer account activity — fictional data only.</p>
      {data && (
        <section aria-label="Account summary">
          <p aria-live="polite">
            Current balance <strong>{data.summary.currentBalance}</strong> · Money in {data.summary.moneyIn} ·
            Money out {data.summary.moneyOut} · Net {data.summary.net}. Only completed money events
            change the balance; pending, failed and scheduled items do not.
          </p>
        </section>
      )}

      <form aria-label="Filter activity" onSubmit={(e) => { e.preventDefault(); load(1); }}>
        <label>Category <select value={filters.category} onChange={set("category")}>
          <option value="">All</option>{categories.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label>Status <select value={filters.status} onChange={set("status")}>
          <option value="">All</option>{statuses.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label>Product <select value={filters.product} onChange={set("product")}>
          <option value="">All products</option>
          {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label>Direction <select value={filters.direction} onChange={set("direction")}>
          <option value="">All</option><option value="in">Money in</option>
          <option value="out">Money out</option><option value="info">Informational</option></select></label>
        <label>Sort <select value={filters.sort} onChange={set("sort")}>
          <option value="newest">Newest</option><option value="oldest">Oldest</option>
          <option value="amount-desc">Largest amount</option><option value="amount-asc">Smallest amount</option></select></label>
        <label>Search <input type="search" value={filters.q} onChange={set("q")} placeholder="premium, claim, PAY-…" /></label>
        <button type="submit">Apply filters</button>
        <a href="/api/export.csv" download>Download CSV</a>
      </form>
      {error && <p role="alert">{error}</p>}

      {selected && (
        <section aria-labelledby="detail-title">
          <h2 id="detail-title">{selected.title}</h2>
          <p>{selected.description}</p>
          <p>{selected.status} · {selected.category} · {selected.product} · {selected.date} ·
            reference {selected.reference}</p>
          <p>Amount: {selected.amountCents === 0 ? "Informational — no money moved" : selected.amount} ·
            Balance after: {selected.balanceAfter}
            {selected.affectsBalance ? "" : " · does not affect the balance"}</p>
          <h3>Status history</h3>
          <ul>{selected.history?.map((h, i) => <li key={i}><strong>{h.status}</strong> — {h.at}: {h.note}</li>)}</ul>
          {related.length > 0 && (<>
            <h3>Related activity (same reference)</h3>
            <ul>{related.map((r) => <li key={r.id}>{r.date} — {r.title} ({r.status})</li>)}</ul>
          </>)}
          <button type="button" onClick={() => patch({ flagged: !selected.flagged })}>
            {selected.flagged ? "Remove flag" : "Flag for review"}</button>
          <label>Note <input maxLength={280} defaultValue={selected.note} id="activity-note" /></label>
          <button type="button" onClick={() =>
            patch({ note: (document.getElementById("activity-note") as HTMLInputElement).value })}>
            Save note</button>
          <button type="button" onClick={() => setSelected(null)}>Close details</button>
        </section>
      )}

      <section aria-label="Activity timeline">
        {data?.results.map((a) => {
          const month = a.date.slice(0, 7);
          const heading = month !== lastMonth ? groups.get(month) : undefined;
          lastMonth = month;
          return (
            <div key={a.id}>
              {heading && <h2>{heading.label} — {heading.count} matching, completed net {heading.net}</h2>}
              <article>
                <strong>{a.title}</strong>{a.flagged ? " ★ Flagged" : ""}<br />
                {a.status} · {a.category} · {a.product} · {a.date} · {a.reference}<br />
                {a.amountCents === 0 ? "—" : (a.amountCents > 0 ? `+${a.amount}` : a.amount)} ·
                Balance after: {a.balanceAfter}{" "}
                <button type="button" onClick={() => openDetail(a.id)}
                  aria-label={`View details for ${a.title} on ${a.date}`}>Details</button>
              </article>
            </div>
          );
        })}
        {data && data.results.length === 0 && <p>No activity matches these filters.</p>}
      </section>

      {data && (
        <div>
          <button type="button" disabled={page <= 1} onClick={() => load(page - 1)}>Previous page</button>
          <span aria-live="polite"> Page {page} of {data.totalPages} </span>
          <button type="button" disabled={page >= data.totalPages} onClick={() => load(page + 1)}>Next page</button>
        </div>
      )}
    </main>
  );
}
