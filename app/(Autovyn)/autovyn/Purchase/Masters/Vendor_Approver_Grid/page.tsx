"use client";
/** APPROVAL MATRIX PAGE (purchase / vendor / vendor-approval-matrix / page.tsx) */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import Image from "next/image";
import Swal from "sweetalert2";
import {
  Pencil, Trash2, Building2, ShieldCheck, RotateCcw,
  Save, ArrowLeft, CheckCircle2, RefreshCw, Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import SelectSearch from "@/components/atoms/Select";
import DataTable from "@/components/Templates/reactTable";
import HashloaderComponent from "@/components/Templates/hashloader";
import { useCurrentUser } from "@/app/hooks/use-current-user";
import { useToast } from "@/components/ui/use-toast";
import { LEVEL_TITLE } from "../Vendor_Message/VendorSections";

interface Opt { value: string | number; label: string }
const EMPTY = ["", "", "", ""];

const VendorApprovalMatrix = () => {
  const user = useCurrentUser();
  const { toast } = useToast();

  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [rows, setRows] = useState<any[]>([]);
  const [branches, setBranches] = useState<Opt[]>([]);
  const [employees, setEmployees] = useState<Opt[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [approvers, setApprovers] = useState<string[]>(EMPTY);
  const [count, setcount] = useState(0);
  const [search, setSearch] = useState("");

  const didInit = useRef(false);

  // ─── NEW: ref on the Approvers card, used by edit() to scroll here ───
  const approversRef = useRef<HTMLElement | null>(null);

  const headers = useMemo(() => ({
    compcode: user?.Comp_Code,
    name: user?.name,
    empcode: user?.EMPCODE,
    token: user?.email,
  }), [user]);

  const call = useCallback(async (url: string, body: any = {}) => {
    const r = await axios.post(`${process.env.NEXT_PUBLIC_URL}/vendor/${url}`, body, { headers })
      .catch((e: any) => { throw new Error(e?.response?.data?.Message || e?.message || "Network error"); });
    if (!r.data?.Status) throw new Error(r.data?.Message || "Something went wrong");
    return r.data;
  }, [headers]);

  const load = useCallback(async () => {
    if (!user?.Comp_Code) { setLoadFailed(true); return; }
    setBusy(true);
    try {
      const d = await call("getVendorMatrix");
      setRows(d.Result || []);
      setBranches(d.branches || []);
      setEmployees(d.employees || []);
      setLoaded(true);
      setLoadFailed(false);
    } catch (e: any) {
      setLoadFailed(true);
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  }, [user, call, toast]);

  useEffect(() => {
    if (didInit.current) return;
    if (!user?.Comp_Code) return;
    didInit.current = true;
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.Comp_Code]);

  const toggle = (b: string) =>
    setSelected((p) => (p.includes(b) ? p.filter((x) => x !== b) : [...p, b]));

  const setAp = (i: number) => (_: string, v: string) =>
    setApprovers((p) => p.map((x, k) => (k === i ? String(v || "") : x)));

  const configured = useMemo(
    () => new Set(rows.map((r) => String(r.Loc_Code))),
    [rows]
  );

  const filteredBranches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return branches;
    return branches.filter((b) => String(b.label).toLowerCase().includes(q));
  }, [branches, search]);

  const allOn =
    filteredBranches.length > 0 &&
    filteredBranches.every((b) => selected.includes(String(b.value)));

  const toggleAll = () => {
    const vals = filteredBranches.map((b) => String(b.value));
    setSelected((prev) => {
      const everyOn = vals.length > 0 && vals.every((v) => prev.includes(v));
      if (everyOn) return prev.filter((v) => !vals.includes(v));
      const set = new Set([...prev, ...vals]);
      return Array.from(set);
    });
  };

  const save = async () => {
    if (!selected.length) return toast({ title: "Select at least one branch", variant: "destructive" });
    if (approvers.some((a) => !a)) return toast({ title: "Select all 4 approvers", variant: "destructive" });

    const overwrite = selected.filter((b) => configured.has(b)).length;
    if (overwrite) {
      const c = await Swal.fire({
        icon: "warning",
        title: "Overwrite existing matrix?",
        text: `${overwrite} selected branch(es) already have approvers. They will be replaced (running requests are not affected).`,
        showCancelButton: true,
        confirmButtonText: "Overwrite",
      });
      if (!c.isConfirmed) return;
    }

    setBusy(true);
    try {
      const d = await call("saveVendorMatrix", { branches: selected, approvers });
      toast({ title: d.Message });
      setSelected([]); setApprovers(EMPTY);
      await load();
    } catch (e: any) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  // ─── UPDATED edit(): scrolls the Approvers card into view ───
  const edit = (r: any) => {
    setSelected([String(r.Loc_Code)]);
    setApprovers([r.approver1, r.approver2, r.approver3, r.approver4].map(String));
    // Scroll so the Approvers card (where the 4 selects live) is visible near top.
    requestAnimationFrame(() => {
      approversRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const del = async (r: any) => {
    const c = await Swal.fire({
      icon: "warning",
      title: `Remove matrix of ${r.branch_name}?`,
      text: "New vendors of this branch cannot be created until it is set again.",
      showCancelButton: true,
      confirmButtonText: "Remove",
    });
    if (!c.isConfirmed) return;
    setBusy(true);
    try {
      await call("deleteVendorMatrix", { id: r.id });
      await load();
    } catch (e: any) {
      toast({ title: e.message, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const levelSubtitle = (lvl: number) => {
    const t = LEVEL_TITLE[lvl] || "";
    const parts = t.split("– ");
    return parts.length > 1 ? parts[1] : t;
  };

  // ─── DataTable columns (fonts bumped) ───
  const columns1 = useMemo(
    () => [
      {
        Header: "Branch",
        accessor: "branch_name",
        Cell: ({ row }: any) => (
          <span className="font-semibold text-[15px] text-[#193A69] dark:text-white whitespace-nowrap">
            {row.original.branch_name || row.original.Loc_Code}
          </span>
        ),
      },
      {
        Header: "Approver 1",
        accessor: "name1",
        Cell: ({ row }: any) => (
          <span className="text-[15px] text-[#374151] dark:text-gray-200">
            {row.original.name1 || row.original.approver1}
          </span>
        ),
      },
      {
        Header: "Approver 2",
        accessor: "name2",
        Cell: ({ row }: any) => (
          <span className="text-[15px] text-[#374151] dark:text-gray-200">
            {row.original.name2 || row.original.approver2}
          </span>
        ),
      },
      {
        Header: "Approver 3",
        accessor: "name3",
        Cell: ({ row }: any) => (
          <span className="text-[15px] text-[#374151] dark:text-gray-200">
            {row.original.name3 || row.original.approver3}
          </span>
        ),
      },
      {
        Header: "Approver 4",
        accessor: "name4",
        Cell: ({ row }: any) => (
          <span className="text-[15px] text-[#374151] dark:text-gray-200">
            {row.original.name4 || row.original.approver4}
          </span>
        ),
      },
      {
        Header: "Actions",
        id: "actions",
        Cell: ({ row }: any) => (
          <div className="flex gap-2 justify-end">
            <button
              onClick={() => edit(row.original)}
              className="p-2 text-[#2563eb] hover:bg-[#eff6ff] dark:hover:bg-[#1e293b]"
              aria-label="Edit" title="Edit"
            >
              <Pencil size={18} />
            </button>
            <button
              onClick={() => del(row.original)}
              className="p-2 text-[#ef4444] hover:bg-[#fee2e2] dark:hover:bg-[#3b1e1e]"
              aria-label="Remove" title="Remove"
            >
              <Trash2 size={18} />
            </button>
          </div>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows]
  );

  return (
    <main className="w-full min-w-0 px-3 sm:px-5 lg:px-8 pb-12">
      {/* ─── Header ─── */}
      <div className="sticky top-0 z-20 -mx-3 sm:-mx-5 lg:-mx-8 px-3 sm:px-5 lg:px-8 py-4 bg-[#f3f8fc] dark:bg-[#0f172a] border-b border-[#b5bfcb] dark:border-[#D0D5DD]">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2.5 bg-white dark:bg-[#1e293b] shadow-sm border border-[#b5bfcb] dark:border-[#D0D5DD] shrink-0">
              <Image src="/preSalesIcon/approver_grid.svg" alt="Matrix" width={30} height={30} />
            </div>
            <div className="min-w-0">
              <h1 className="font-extrabold text-2xl sm:text-3xl text-[#193A69] dark:text-white uppercase tracking-tight truncate">
                Vendor Approval Matrix
              </h1>
              <h2 className="font-medium text-base sm:text-lg text-[#6b7280] dark:text-gray-300 truncate">
                Choose branches and the 4 approvers of vendor registration
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <Button variant="outline" className="gap-2 h-11 text-base" onClick={load} disabled={busy}>
               Refresh
            </Button>
            <Button variant="update" className="gap-2 h-11 text-base"
              onClick={() => { setSelected([]); setApprovers(EMPTY); }}>
               Clear
            </Button>
            <Button variant="save" className="px-6 gap-2 h-11 text-base" onClick={save} disabled={busy || !loaded}>
             Save
            </Button>
            <Button variant="print" className="gap-2 h-11 text-base" onClick={() => window.history.back()}>
              Back
            </Button>
          </div>
        </div>
      </div>

      {!loaded && loadFailed && (
        <div className="mt-8 mx-auto max-w-xl bg-white dark:bg-[#0f172a] border border-[#b5bfcb] dark:border-[#D0D5DD] p-8 text-center">
          <div className="mx-auto w-12 h-12 bg-[#eff6ff] dark:bg-[#1e293b] flex items-center justify-center mb-3">
            <Building2 size={24} className="text-[#193A69] dark:text-white" />
          </div>
          <h3 className="text-lg font-bold text-[#193A69] dark:text-white">Could not load matrix</h3>
          <p className="text-base text-[#6b7280] dark:text-gray-400 mt-1">Please try again.</p>
          <Button variant="save" className="mt-5 px-6 gap-2 h-11 text-base mx-auto" onClick={load} disabled={busy}>
            <RefreshCw size={18} /> Retry
          </Button>
        </div>
      )}

      {loaded && (
        <>
          <div className="mt-4 grid grid-cols-12 gap-4 items-stretch">
            {/* ─── Branches — scrollable + search ─── */}
            <section className="col-span-12 lg:col-span-6 flex flex-col bg-white dark:bg-[#0f172a] border border-[#b5bfcb] dark:border-[#D0D5DD] shadow-sm min-w-0">
              <div className="flex flex-col gap-2 px-5 py-3 border-b border-[#b5bfcb] dark:border-[#D0D5DD]">
                <div className="flex items-center gap-2 flex-wrap min-w-0">
                  <Building2 size={20} className="text-[#193A69] dark:text-white shrink-0" />
                  <h3 className="font-bold text-lg text-[#193A69] dark:text-white shrink-0">Branches</h3>
                  <span className="text-[15px] text-[#6b7280] dark:text-gray-400 truncate">
                    — same approvers for every ticked branch
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 min-w-0">
                    <Search
                      size={16}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#6b7280] dark:text-gray-400 pointer-events-none"
                    />
                    <input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search branch…"
                      className="w-full h-10 pl-9 pr-3 text-[15px] bg-white dark:bg-[#1e293b] border border-[#b5bfcb] dark:border-[#334155] text-[#193A69] dark:text-white placeholder:text-[#9ca3af] outline-none focus:border-[#193A69] dark:focus:border-[#4ade80]"
                    />
                  </div>
                  <label className="text-[15px] flex items-center gap-2 cursor-pointer select-none text-[#193A69] dark:text-white shrink-0 h-10 px-2">
                    <input
                      type="checkbox"
                      className="accent-[#193A69] w-4 h-4"
                      checked={allOn}
                      onChange={toggleAll}
                    />
                    Select all
                  </label>
                </div>
              </div>

              <div className="p-4 flex-1 min-h-0">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[320px] overflow-y-auto pr-1">
                  {filteredBranches.map((b) => {
                    const v = String(b.value), on = selected.includes(v), done = configured.has(v);
                    return (
                      <label
                        key={v}
                        className={`flex items-center gap-2 px-3 py-2.5 border cursor-pointer text-[15px] transition-colors
                          ${on
                            ? "border-[#193A69] bg-[#eff6ff] dark:bg-[#1e293b] dark:border-[#4ade80]"
                            : "border-[#b5bfcb] dark:border-[#334155] hover:bg-[#f3f8fc] dark:hover:bg-[#1e293b]"}`}
                      >
                        <input type="checkbox" className="accent-[#193A69] w-4 h-4"
                          checked={on} onChange={() => toggle(v)} />
                        <span className="flex-1 truncate font-medium text-[#193A69] dark:text-white">
                          {b.label}
                        </span>
                        {done && (
                          <span className="inline-flex items-center gap-1 text-[12px] font-semibold bg-[#dcfce7] text-[#15803d] px-2 py-0.5">
                            <CheckCircle2 size={12} /> set
                          </span>
                        )}
                      </label>
                    );
                  })}
                  {filteredBranches.length === 0 && (
                    <div className="col-span-full text-center text-[15px] text-[#6b7280] py-6">
                      {branches.length === 0 ? "No branches available" : "No branch matches your search"}
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* ─── Approvers — col-span-6, ref for edit-scroll ─── */}
            <section
              ref={approversRef}
              className="col-span-12 lg:col-span-6 flex flex-col bg-white dark:bg-[#0f172a] border border-[#b5bfcb] dark:border-[#D0D5DD] shadow-sm min-w-0 scroll-mt-24"
            >
              <div className="flex items-center gap-2 px-5 py-3 border-b border-[#b5bfcb] dark:border-[#D0D5DD]">
                <ShieldCheck size={20} className="text-[#193A69] dark:text-white shrink-0" />
                <h3 className="font-bold text-lg text-[#193A69] dark:text-white shrink-0">Approvers</h3>
                <span className="text-[15px] text-[#6b7280] dark:text-gray-400 truncate">
                  — 4 levels of approval
                </span>
              </div>
              <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1 content-start">
                {[1, 2, 3, 4].map((lvl) => (
                  <div key={lvl} className="border border-[#b5bfcb] dark:border-[#334155] p-3">
                    <div className="flex items-center gap-2 mb-2 min-w-0">
                      <span className="w-7 h-7 bg-[#193A69] text-white text-sm font-bold flex items-center justify-center shrink-0">
                        {lvl}
                      </span>
                      <span className="text-[15px] font-bold text-[#193A69] dark:text-white shrink-0">
                        Approver {lvl}
                      </span>
                      <span className="text-[13px] text-[#6b7280] dark:text-gray-400 truncate">
                        {levelSubtitle(lvl)}
                      </span>
                    </div>
                    <SelectSearch
                      title=""
                      name={`a${lvl}`}
                      options={employees}
                      selectedValue={approvers[lvl - 1]}
                      handleInputChange={setAp(lvl - 1)}
                    />
                  </div>
                ))}
              </div>
              <p className="px-5 pb-4 pt-1 text-[13px] text-[#6b7280] dark:text-gray-400">
                Flow: Basic Info → L1 Statutory &amp; Compliance → L2 Bank → L3 Rate Contract &amp; Documents → L4 final review (read-only) and activation.
              </p>
            </section>
          </div>

          {/* ─── Configured Matrices — DataTable ─── */}
          <section className="mt-4 bg-white dark:bg-[#0f172a] border border-[#b5bfcb] dark:border-[#D0D5DD] shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-[#b5bfcb] dark:border-[#D0D5DD]">
              <h3 className="font-bold text-lg text-[#193A69] dark:text-white">Configured Matrices</h3>
            </div>
            <div className="p-3 text-[15px]">
              <DataTable
                onRowCountChange={setcount}
                columns={columns1}
                data={rows}
                selectValue="UTD"
                onRowDoubleClick={() => {}}
                filterPosition="FilterData"
                numericFilterColumns={[]}
                title={`No. of Entries: ${count}`}
              />
            </div>
          </section>
        </>
      )}

      <HashloaderComponent isLoading={busy} />
    </main>
  );
};

export default VendorApprovalMatrix;