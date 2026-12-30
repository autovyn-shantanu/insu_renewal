"use client";
/**
 * MAIN VENDOR PAGE (purchase / vendor / vendor-master / page.tsx)
 *  - List  : tabs, search, date chips, table, Export, Add Vendor (modal)
 *  - Detail: row click -> VendorDetail opens on the same page
 * API calls: list = only when chip/compcode changes, masters = once. Detail gets masters as a prop.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { Search, Plus, FileSpreadsheet, ArrowLeft, Building2 } from "lucide-react";
import Ainput from "@/components/atoms/Input";
import HashloaderComponent from "@/components/Templates/hashloader";
import useExcelDownload from "@/app/hooks/excel-download";
import AddVendorDialog from "./AddVendorDialog";
import VendorDetail from "./VendorDetail";
import { Masters, Opt, STATUS_META, TONE, useVendorApi } from "./VendorSections";

const TABS: { key: string; label: string; test: (v: any) => boolean }[] = [
  { key: "all", label: "All", test: () => true },
  { key: "active", label: "Active", test: (v) => v.status === "ACTIVE" },
  { key: "invited", label: "Link sent", test: (v) => v.status === "INVITED" },
  { key: "filled", label: "Filled by vendor", test: (v) => v.status === "FILLED_BY_VENDOR" },
  { key: "draft", label: "Draft", test: (v) => v.status === "DRAFT" || v.status === "SENT_BACK" },
  { key: "pending", label: "Waiting approval", test: (v) => v.status === "PENDING_APPROVAL" },
  { key: "local", label: "Local suppliers", test: (v) => v.kind === "LOCAL" },
];

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const CHIPS = ["All dates", "Today", "Last 2 days", "Last 7 days", "Last 1 month", "Last 3 months", "Custom"];
const rangeFor = (chip: string): { from: string | null; to: string | null } => {
  const t = new Date(), s = new Date();
  switch (chip) {
    case "Today": return { from: ymd(t), to: ymd(t) };
    case "Last 2 days": s.setDate(s.getDate() - 1); return { from: ymd(s), to: ymd(t) };
    case "Last 7 days": s.setDate(s.getDate() - 6); return { from: ymd(s), to: ymd(t) };
    case "Last 1 month": s.setMonth(s.getMonth() - 1); return { from: ymd(s), to: ymd(t) };
    case "Last 3 months": s.setMonth(s.getMonth() - 3); return { from: ymd(s), to: ymd(t) };
    default: return { from: null, to: null };
  }
};
const fd = (d?: string | null) => {
  if (!d) return "—";
  const x = new Date(d);
  return isNaN(x.getTime()) ? "—" : `${String(x.getDate()).padStart(2, "0")}/${String(x.getMonth() + 1).padStart(2, "0")}/${x.getFullYear()}`;
};
const PAGE = 20;

const Pill = ({ ok, text }: { ok: boolean; text: string }) => (
  <span className={`px-2.5 py-1 rounded-full text-[14px] font-semibold whitespace-nowrap ${ok ? TONE.green : TONE.yellow}`}>● {text}</span>
);

const hdrBtn = "flex items-center gap-2 px-5 py-2.5 rounded-xl text-[16px] font-semibold transition-all disabled:opacity-50";
const box = "bg-white dark:bg-[#0f172a] border border-[#b5bfcb] dark:border-[#334155]";

const VendorMaster = () => {
  const { user, userRef, call, notify } = useVendorApi();
  const compCode: string | undefined = user?.Comp_Code;
  const { handleExcelDownload, isLoading: xlLoading } = useExcelDownload();

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [rows, setRows] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState("all");
  const [q, setQ] = useState("");
  const [chip, setChip] = useState("All dates");
  const [custom, setCustom] = useState({ from: ymd(new Date()), to: ymd(new Date()) });
  const [page, setPage] = useState(0);
  const [mineOnly, setMineOnly] = useState(false);
  const [open, setOpen] = useState(false);
  const [masters, setMasters] = useState<Masters | null>(null);       // full masters – the detail page gets the same object
  const [branches, setBranches] = useState<Opt[]>([]);

  // WhatsApp link ?id=123 -> opens that vendor directly
  useEffect(() => {
    const id = Number(new URLSearchParams(window.location.search).get("id"));
    if (id) setSelectedId(id);
  }, []);

  const load = useCallback(async (from: string | null, to: string | null) => {
    setLoading(true);
    try {
      const d = await call("getVendorList", { DateFrom: from, DateTo: to, loc_code: userRef.current?.branch });
      setRows(d.Result || []);
    } catch (e: any) { notify(e?.message || "Could not load vendors", true); }
    setLoading(false);
  }, [call, notify, userRef]);

  const refresh = useCallback(() => {
    const r = chip === "Custom" ? custom : rangeFor(chip);
    load(r.from, r.to);
  }, [chip, custom, load]);

  // list: only when compcode or chip changes
  useEffect(() => {
    if (!compCode || chip === "Custom") return;
    const { from, to } = rangeFor(chip);
    load(from, to);
    setPage(0);
  }, [compCode, chip, load]);

  // masters: once
  useEffect(() => {
    if (!compCode) return;
    let alive = true;
    call("getVendorMasters", {}).then((m) => {
      if (!alive) return;
      const mine = String(userRef.current?.branch ?? "").split(",").map((x: string) => x.trim()).filter(Boolean);
      const all: Opt[] = m.branches || [];
      setBranches(mine.length ? all.filter((b) => mine.includes(String(b.value))) : all);
      setMasters(m);
    }).catch(() => { });
    return () => { alive = false; };
  }, [compCode, call, userRef]);

  /* ---------- derived ---------- */
  const searched = useMemo(() => {
    const s = q.trim().toLowerCase();
    return rows.filter((v) => (!mineOnly || v.waiting_for_me) &&
      (!s || [v.vendor_name, v.vendor_code, v.mobile, v.city, v.contact_person].some((x) => String(x ?? "").toLowerCase().includes(s))));
  }, [rows, q, mineOnly]);
  const counts = useMemo(() => Object.fromEntries(TABS.map((t) => [t.key, searched.filter(t.test).length])), [searched]);
  const list = useMemo(() => searched.filter(TABS.find((t) => t.key === tab)!.test), [searched, tab]);
  const pages = Math.max(1, Math.ceil(list.length / PAGE));
  const view = list.slice(page * PAGE, page * PAGE + PAGE);
  useEffect(() => setPage(0), [tab, q, mineOnly]);
  const waitingMine = rows.filter((v) => v.waiting_for_me).length;

  const fdDash = (d?: string | null) => {
    if (!d) return " ";
    const x = new Date(d);
    return isNaN(x.getTime()) ? " " : `${String(x.getDate()).padStart(2, "0")}-${String(x.getMonth() + 1).padStart(2, "0")}-${x.getFullYear()}`;
  };

  const exportXl = () => handleExcelDownload([
    { Header: "Code", accessor: "vendor_code" }, { Header: "Vendor", accessor: "vendor_name" }, { Header: "Type", accessor: "vendor_type" },
    { Header: "Category", accessor: "vendor_category" }, { Header: "Contact", accessor: "contact_person" }, { Header: "Mobile", accessor: "mobile" },
    { Header: "City", accessor: "city" }, { Header: "Items in contract", accessor: "items_count" }, { Header: "Contract valid till", accessor: "rc_to" },
    { Header: "Status", accessor: "status_label" },
  ], list.map((v) => ({ ...v, rc_to: fdDash(v.rc_to), status_label: STATUS_META[v.status]?.label || v.status })));

  if (selectedId) {
    return (
      <VendorDetail
        id={selectedId}
        masters={masters}
        onBack={() => {
          if (new URLSearchParams(window.location.search).get("from") === "po") {
            window.history.back();
            return;
          }
          setSelectedId(null);
          refresh();
        }}
      />
    );
  }

  return (
    <main className="w-full pb-10">
      {/* ───────── HEADER BANNER ───────── */}
      <div className="bg-gradient-to-r from-header to-b600 px-6 py-5 shadow-lg print:hidden">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
              <Image src="/Purchase/category_Master.svg" alt="Vendor" width={34} height={34} />
            </div>
            <div className="min-w-0">
              <h1 className="font-extrabold text-2xl sm:text-3xl text-white uppercase tracking-tight">Vendors &amp; Rate Contracts</h1>
              <p className="text-base sm:text-lg text-white/75">Vendor details, KYC, bank, agreed item rates – all in one place.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className={`${hdrBtn} bg-white hover:bg-off text-header shadow-md`} onClick={() => window.history.back()}><ArrowLeft size={18} />Back</button>
            <button className={`${hdrBtn} bg-b300 hover:bg-[#7fb5fb] text-header shadow-md`} disabled={xlLoading || !list.length} onClick={exportXl}><FileSpreadsheet size={18} />Export Excel</button>
            {user?.role1?.includes("26.4.1") && (
              <button className={`${hdrBtn} bg-save hover:bg-[#22c55e] text-black shadow-md`} onClick={() => setOpen(true)}><Plus size={19} />Add Vendor</button>
            )}
          </div>
        </div>
      </div>

      <div className="px-3 sm:px-5 lg:px-6">
        {/* ───────── SUMMARY CARDS ───────── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4 print:hidden">
          {[
            { label: "Total vendors", value: rows.length, cls: "text-header dark:text-white", f: () => { setMineOnly(false); setTab("all"); } },
            { label: "Active", value: rows.filter((v) => v.status === "ACTIVE").length, cls: "text-[#15803d]", f: () => { setMineOnly(false); setTab("active"); } },
            { label: "Waiting approval", value: rows.filter((v) => v.status === "PENDING_APPROVAL" || v.status === "FILLED_BY_VENDOR").length, cls: "text-[#b45309]", f: () => { setMineOnly(false); setTab("pending"); } },
            { label: "Waiting for me", value: waitingMine, cls: "text-exit", f: () => { setTab("all"); setMineOnly((m) => !m); } },
          ].map((c) => (
            <button key={c.label} onClick={c.f} className={`text-left ${box} rounded-2xl p-4 shadow-sm hover:shadow-md transition`}>
              <div className="text-[16px] font-semibold text-[#64748b] dark:text-[#94a3b8]">{c.label}</div>
              <div className={`text-3xl font-extrabold mt-1 ${c.cls}`}>{c.value}</div>
            </button>
          ))}
        </div>

        <div className={`mt-4 ${box} shadow-sm rounded-2xl`}>
          {/* TABS */}
          <div className="flex gap-1 overflow-x-auto border-b border-[#b5bfcb] dark:border-[#334155] px-3 bg-off dark:bg-[#1e293b] print:hidden">
            {TABS.map((t) => (
              <button key={t.key} onClick={() => setTab(t.key)}
                className={`whitespace-nowrap px-5 py-4 text-[17px] font-bold border-b-[3px] transition ${tab === t.key ? "border-header text-header dark:text-white dark:border-white" : "border-[#00000000] text-[#64748b] hover:text-header dark:hover:text-white"}`}>
                {t.label}
                <span className={`ml-2 text-[14px] rounded-full px-2.5 py-0.5 ${tab === t.key ? "bg-header text-white" : "bg-[#e2e8f0] text-[#475569] dark:bg-[#334155] dark:text-white"}`}>{counts[t.key]}</span>
              </button>
            ))}
          </div>

          {/* SEARCH + DATE */}
          <div className="flex flex-col lg:flex-row lg:items-center gap-3 p-4 print:hidden">
            <div className="relative flex-1 max-w-[500px]">
              <Search size={19} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search vendor, code, phone, city…"
                className="w-full pl-10 pr-3 h-12 border border-[#b5bfcb] dark:border-[#334155] rounded-xl text-[16px] bg-white dark:bg-[#1e293b] focus:outline-none focus:border-b600 focus:ring-2 focus:ring-[#2563eb]/25" />
            </div>
            <div className="flex flex-wrap items-center gap-1 bg-off dark:bg-[#1e293b] border border-[#d5dde8] dark:border-[#334155] rounded-xl p-1">
              {CHIPS.map((c) => (
                <button key={c} onClick={() => setChip(c)}
                  className={`px-4 py-2 text-[15px] rounded-xl font-semibold transition ${chip === c ? "bg-header text-white shadow" : "text-[#475569] dark:text-[#cbd5e1] hover:bg-white dark:hover:bg-[#0f172a]"}`}>{c}</button>
              ))}
            </div>
          </div>
          {chip === "Custom" && (
            <div className="flex flex-wrap items-end gap-3 px-4 pb-4 print:hidden">
              <div className="w-48"><Ainput title="Date from" type="date" name="from" value={custom.from} handleInputChange={(n: string, v: string) => setCustom((p) => ({ ...p, from: v }))} /></div>
              <div className="w-48"><Ainput title="Date to" type="date" name="to" value={custom.to} handleInputChange={(n: string, v: string) => setCustom((p) => ({ ...p, to: v }))} /></div>
              <button className={`${hdrBtn} bg-header hover:bg-b600 text-white`} onClick={() => load(custom.from, custom.to)}>Show</button>
            </div>
          )}

          {/* TABLE */}
          <div className="overflow-x-auto">
            <table className="w-full text-[16px] min-w-[1050px]">
              <thead className="bg-off dark:bg-[#1e293b] text-left text-[14px] uppercase tracking-wide text-header dark:text-[#cbd5e1]">
                <tr>
                  {["Code", "Vendor", "Type", "Contact", "GST", "Bank", "Items", "Contract till", "Status"].map((h, i) => (
                    <th key={h} className={`px-4 py-4 font-bold ${i === 6 ? "text-right" : ""}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {view.length === 0 && (
                  <tr><td colSpan={9} className="text-center py-16 text-[#64748b]">
                    <Building2 size={36} className="mx-auto mb-2 text-[#cbd5e1]" />No vendors here
                  </td></tr>
                )}
                {view.map((v) => {
                  const st = STATUS_META[v.status] || { label: v.status, cls: TONE.gray };
                  return (
                    <tr key={v.id} onClick={() => setSelectedId(v.id)}
                      className="border-t border-[#e2e8f0] dark:border-[#334155] hover:bg-off dark:hover:bg-[#1e293b] cursor-pointer">
                      <td className="px-4 py-3.5 whitespace-nowrap font-medium">{v.vendor_code}</td>
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-[17px] text-b600 dark:text-b300">{v.vendor_name}
                          {v.kind === "LOCAL" && <span className={`ml-2 text-[13px] rounded-full px-2 py-0.5 ${TONE.primary}`}>Local</span>}</div>
                        <div className="text-[14px] text-[#64748b]">{v.city || ""}{v.msme === "Yes" ? " · MSME" : ""}</div>
                      </td>
                      <td className="px-4 py-3.5"><div>{v.vendor_type || "—"}</div><div className="text-[14px] text-[#64748b]">{v.vendor_category || ""}</div></td>
                      <td className="px-4 py-3.5"><div>{v.contact_person || "—"}</div><div className="text-[14px] text-[#64748b]">{v.mobile || ""}</div></td>
                      <td className="px-4 py-3.5">{v.gst_type === "Unregistered" || v.kind === "LOCAL" ? <span className="text-[#64748b]">Unregistered</span> : <Pill ok={!!v.gst_verified} text={v.gst_verified ? "Verified" : "Not verified"} />}</td>
                      <td className="px-4 py-3.5">{v.kind === "LOCAL" && !v.has_bank ? <span className="text-[#64748b]">Cash</span> : <Pill ok={!!v.bank_verified} text={v.bank_verified ? "Verified" : "Not verified"} />}</td>
                      <td className="px-4 py-3.5 text-right font-semibold">{v.items_count}</td>
                      <td className="px-4 py-3.5 whitespace-nowrap">{fd(v.rc_to)}</td>
                      <td className="px-4 py-3.5">
                        <span className={`px-2.5 py-1 rounded-full text-[14px] font-semibold whitespace-nowrap ${st.cls}`}>● {st.label}</span>
                        {v.waiting_for_me && <div className="mt-1.5"><span className={`text-[13px] rounded-full px-2.5 py-0.5 font-bold ${TONE.red}`}>Your turn · L{v.current_level}</span></div>}
                        {!v.waiting_for_me && v.waiting_name && <div className="text-[13px] text-[#64748b] mt-1">With {v.waiting_name} (L{v.current_level})</div>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* PAGER */}
          <div className="flex justify-between items-center p-4 text-[16px] border-t border-[#e2e8f0] dark:border-[#334155] print:hidden">
            <span className="text-[#475569] dark:text-[#cbd5e1] font-medium">{list.length} vendor{list.length === 1 ? "" : "s"}</span>
            <div className="flex items-center gap-3">
              <button className={`${hdrBtn} !py-2 bg-off dark:bg-[#1e293b] text-header dark:text-white border border-[#d5dde8] dark:border-[#334155]`} disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
              <span className="font-semibold">Page {page + 1} of {pages}</span>
              <button className={`${hdrBtn} !py-2 bg-off dark:bg-[#1e293b] text-header dark:text-white border border-[#d5dde8] dark:border-[#334155]`} disabled={page + 1 >= pages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </div>
        </div>
      </div>

      <AddVendorDialog open={open} onOpenChange={setOpen} branches={branches} items={masters?.items || []}
        onCreated={refresh} onOpenVendor={(id) => setSelectedId(id)} />
      <HashloaderComponent isLoading={loading} />
    </main>
  );
};

export default VendorMaster;