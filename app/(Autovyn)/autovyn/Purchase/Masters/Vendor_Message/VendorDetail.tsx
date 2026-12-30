"use client";
/**
 * Vendor detail – opens inside the main page.
 * Rules:
 *  - Approver L1: Basic Info + Statutory. L2 Bank, L3 Rates + Docs. L4 (CFO): read-only, only Approve / Reject.
 *  - Approve / Reject panel shows ONLY on the LAST page of the approver's own work:
 *      L1 -> Statutory, L2 -> Bank, L3 -> Documents, L4 -> Approvals & Audit Trail (last tab)
 *  - After Approve / Reject the user goes back to the main list (list refreshes).
 *  - Audit trail: everyone sees only own entries, L4 sees all.
 *  - User rights: 24.1.1 custom terms | 24.1.3 open with vendor view (24.1.2 is in AddVendorDialog)
 */
import React, { useCallback, useEffect, useRef, useState } from "react";
import Swal from "sweetalert2";
import { ArrowLeft, Check, Lock, Send, ShieldCheck, Landmark, Link2, X } from "lucide-react";
import HashloaderComponent from "@/components/Templates/hashloader";
import FormLinkDialog from "./FormLinkDialog";
import ReorderDialog from "./ReorderDialog";
import { DocRow, LEVEL_TITLE, Masters, RateRow, Reorder, Rights, SectionBody, SectionKey, STATUS_META, TONE, rateProblems, useVendorApi, validateSections } from "./VendorSections";

type TabKey = SectionKey | "appr";
const fdt = (d?: string | null) => (d ? new Date(String(d).replace(/(Z|[+-]\d{2}:\d{2})$/i, "")).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");

const btn = "flex items-center gap-2 px-5 py-2.5 rounded-xl text-[16px] font-semibold transition-all disabled:opacity-50";
const card = "rounded-2xl border border-[#b5bfcb] dark:border-[#334155] bg-white dark:bg-[#0f172a] shadow-sm";

// approver level -> the tab where his Approve / Reject panel is shown (last page of his own work)
const DECISION_TAB: Record<number, TabKey> = { 1: "statutory", 2: "bank", 3: "docs", 4: "appr" };

interface Props { id: string | number; onBack: () => void; masters?: Masters | null }

const VendorDetail = ({ id, onBack, masters: mastersProp }: Props) => {
  const { user, call, notify } = useVendorApi();
  const compCode: string | undefined = user?.Comp_Code;

  // ---- user rights (keys are defined in UbR -> "Vendor Master") ----
  const can = (k: string) => !!(user as any)?.role1?.includes(k);
  const canCustomTerms = can("24.1.1");
  const canOpenView = can("24.1.3");

  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<TabKey>("basic");
  const [v, setV] = useState<Record<string, any> | null>(null);
  const [rates, setRates] = useState<RateRow[]>([]);
  const [docs, setDocs] = useState<DocRow[]>([]);
  const [approvals, setApprovals] = useState<any[]>([]);
  const [log, setLog] = useState<any[]>([]);
  const [perms, setPerms] = useState<any>({ edit: [] });
  const [rights, setRights] = useState<Rights>({ mandatory: {}, disabled: {} });
  const [masters, setMasters] = useState<Masters | null>(mastersProp || null);
  const [remark, setRemark] = useState("");
  const [reorders, setReorders] = useState<Reorder[]>([]);
  const [roItem, setRoItem] = useState<string | null>(null);
  const [formLink, setFormLink] = useState<string | null>(null);
  const [formExpired, setFormExpired] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [vendorView, setVendorView] = useState(false);
  const dirty = useRef(false);
  const mastersRef = useRef<Masters | null>(mastersProp || null);
  useEffect(() => { if (mastersProp) { mastersRef.current = mastersProp; setMasters(mastersProp); } }, [mastersProp]);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const d = await call("getVendorById", { id });
      setV(d.Result); setRates(d.rates || []); setDocs(d.docs || []); setApprovals(d.approvals || []);
      setLog(d.log || []); setPerms(d.perms); setRights(d.rights);
      setReorders(d.reorders || []); setFormLink(d.formLink || null); setFormExpired(!!d.formExpired);
      if (!mastersRef.current) {
        const m = await call("getVendorMasters", {});
        mastersRef.current = m; setMasters(m);
      }
      dirty.current = false;
    } catch (e: any) { notify(e.message, true); }
    setBusy(false);
  }, [call, notify, id]);

  useEffect(() => { if (compCode) load(); }, [compCode, load]);

  const setField = (k: string, val: any) => { dirty.current = true; setV((p) => ({ ...(p || {}), [k]: val })); };
  const canEdit = (s: SectionKey) => (editMode && v?.status === "ACTIVE") || (perms.edit || []).includes(s);

  /* ---------- actions ---------- */
  const save = async (silent = false, confirmDuplicateBank = false, onlySection?: SectionKey): Promise<boolean> => {
    if (!v) return false;
    const sectionsToValidate = onlySection ? [onlySection] : ((perms.edit || []) as SectionKey[]);
    if (v.bank_acc && v.bank_acc2 !== undefined && v.bank_acc !== v.bank_acc2 && sectionsToValidate.includes("bank") && canEdit("bank")) {
      notify("Account number and confirm account number do not match", true); setTab("bank"); return false;
    }
    const errs = masters ? validateSections(masters, v, sectionsToValidate) : [];
    if (errs.length) { notify(errs[0].msg, true); setTab(errs[0].section); return false; }
    if (sectionsToValidate.includes("rates") && canEdit("rates") && masters) {
      const rp = rateProblems(masters, rates);
      if (rp) { notify(rp, true); setTab("rates"); return false; }
      if (v.terms_mode === "custom" && !String(v.terms || "").trim()) { notify("Custom terms are empty – write them or choose standard terms", true); setTab("rates"); return false; }
    }
    setBusy(true);
    try {
      await call("saveVendorSections", { id, data: v, rates, confirmDuplicateBank, editMode });
      if (!silent) notify("Saved");
      await load(); return true;
    } catch (e: any) {
      const msg = String(e?.message || "");
      if (msg.startsWith("DUP_BANK:")) {
        setBusy(false);
        const dupName = msg.slice("DUP_BANK:".length);
        const c = await Swal.fire({
          icon: "warning",
          title: "Bank details already saved",
          text: `This account number is already saved for ${dupName}. Do you still want to save it?`,
          showCancelButton: true,
          confirmButtonText: "OK",
          cancelButtonText: "Cancel",
        });
        if (c.isConfirmed) return await save(silent, true, onlySection);
        return false;
      }
      notify(msg, true);
    }
    setBusy(false); return false;
  };
  const verify = async (what: "verifyGst" | "verifyBank") => {
    const sec: SectionKey = what === "verifyGst" ? "statutory" : "bank";
    if (dirty.current && !(await save(true, false, sec))) return;
    setBusy(true);
    try { const d = await call(what, { id }); notify(d.Message); await load(); }
    catch (e: any) { notify(e.message, true); setBusy(false); }
  };
  const submit = async () => {
    if (dirty.current && !(await save(true))) return;
    const c = await Swal.fire({ icon: "question", title: "Submit for approval?", text: "It will go to L1 → L2 → L3 → L4 approvers of this branch.", showCancelButton: true, confirmButtonText: "Submit" });
    if (!c.isConfirmed) return;
    setBusy(true);
    try { const d = await call("submitVendor", { id }); notify(d.Message); await load(); }
    catch (e: any) { notify(e.message, true); setBusy(false); }
  };
  const act = async (action: "approve" | "reject" | "sendback") => {
    if (dirty.current && !(await save(true))) return;
    const text = { approve: "Approve this vendor at your level?", reject: "Reject this vendor? This closes the request.", sendback: "Send back to the requester for correction?" }[action];
    const c = await Swal.fire({ icon: action === "approve" ? "question" : "warning", title: "Are you sure?", text, showCancelButton: true, confirmButtonText: "OK" });
    if (!c.isConfirmed) return;
    setBusy(true);
    try {
      const d = await call("actOnVendor", { id, action, remark });
      notify(d.Message);
      setRemark("");
      setBusy(false);
      onBack();                       // go back to the main list (it refreshes itself)
      return;
    }
    catch (e: any) { notify(e.message, true); setBusy(false); }
  };
  const resend = async (channel: "whatsapp" | "email") => {
    setBusy(true);
    try {
      const d = await call("resendVendorLink", { id, channel });
      await navigator.clipboard?.writeText(d.link);
      notify(`Link ${d.sent[channel] ? "sent" : "could not be sent"} & copied`);
      await load();
    } catch (e: any) { notify(e.message, true); setBusy(false); }
  };
  const toggleActive = async (active: boolean) => {
    setBusy(true);
    try { await call("setVendorActive", { id, active }); await load(); }
    catch (e: any) { notify(e.message, true); setBusy(false); }
  };

  /* ---------- reorder ---------- */
  const openReorder = async (item: string) => {
    if (dirty.current && !(await save(true))) return;     // item pehle save hona chahiye
    setRoItem(item);
  };
  const saveReorder = async (p: any) => {
    setBusy(true);
    try { const d = await call("saveVendorReorder", { id, item_code: roItem, ...p }); setReorders(d.reorders || []); setRoItem(null); notify("Reorder saved"); }
    catch (e: any) { notify(e.message, true); }
    setBusy(false);
  };
  const removeReorder = async () => {
    setBusy(true);
    try { const d = await call("deleteVendorReorder", { id, item_code: roItem }); setReorders(d.reorders || []); setRoItem(null); notify("Reorder removed"); }
    catch (e: any) { notify(e.message, true); }
    setBusy(false);
  };

  const docApi = {
    upload: async (key: string, file: File | null, expiry?: string) => {
      const fd = new FormData();
      fd.append("id", String(id)); fd.append("doc_key", key); fd.append("expiry", expiry || "");
      if (file) fd.append("file", file);
      try { const d = await call("uploadVendorDoc", fd); setDocs(d.docs); } catch (e: any) { notify(e.message, true); }
    },
    remove: async (key: string) => {
      try { const d = await call("deleteVendorDoc", { id, doc_key: key }); setDocs(d.docs); } catch (e: any) { notify(e.message, true); }
    },
  };

  if (!v || !masters) return <HashloaderComponent isLoading={true} />;

  const st = STATUS_META[v.status] || { label: v.status, cls: TONE.gray };
  const editableSections = (editMode && v?.status === "ACTIVE" ? ["basic", "statutory", "bank", "rates", "docs"] : (perms.edit || [])) as SectionKey[];
  const tabs: { key: TabKey; label: string }[] = [
    ...masters.sections.filter((s) => v.kind !== "LOCAL" || s.key === "basic" || s.key === "rates").map((s) => ({ key: s.key as TabKey, label: s.label })),
    { key: "appr", label: "Approvals & Audit Trail" },
  ];
  const tabIdx = Math.max(0, tabs.findIndex((t) => t.key === tab));
  const isFinal = perms.level === 4;
  const showFormLink = !!formLink && (perms.canResendLink || canOpenView);

  // the one tab where this approver sees Approve / Reject (falls back to the last tab)
  const wantedTab = DECISION_TAB[perms.level] || "appr";
  const decisionTab: TabKey = tabs.some((t) => t.key === wantedTab) ? wantedTab : tabs[tabs.length - 1].key;

  const roRate = roItem ? rates.find((r) => String(r.item_code) === roItem) : undefined;
  const roMaster = roItem ? masters.items.find((x) => String(x.value) === roItem) : undefined;

  const decisionPanel = perms.isApprover && tab === decisionTab && (
    <div className="mt-4 rounded-2xl border-2 border-header bg-white dark:bg-[#0f172a] shadow-md p-5 space-y-3">
      <h3 className="font-bold text-xl text-header dark:text-white">Your decision – {LEVEL_TITLE[perms.level]}</h3>
      {isFinal && <p className="text-[15px] text-[#64748b]">You can review every section (read-only) and either approve or reject.</p>}
      <textarea rows={2} value={remark} onChange={(e) => setRemark(e.target.value)}
        placeholder="Remark (required for Reject)"
        className="w-full border border-[#b5bfcb] dark:border-[#334155] rounded-xl p-3 text-[16px] bg-white dark:bg-[#1e293b] focus:outline-none focus:border-b600 focus:ring-2 focus:ring-[#2563eb]/25" />
      <div className="flex flex-wrap gap-2">
        <button className={`${btn} bg-save hover:bg-[#22c55e] text-black`} onClick={() => act("approve")}><Check size={18} />Approve</button>
        <button className={`${btn} bg-exit hover:bg-[#dc2626] text-white`} onClick={() => act("reject")}><X size={18} />Reject</button>
      </div>
    </div>
  );

  return (
    <main className="w-full pb-10">
      {/* ───────── HEADER ───────── */}
      <section className="bg-gradient-to-r from-header to-b600 px-6 py-5 shadow-lg">
        <div className="flex flex-col xl:flex-row gap-4 xl:items-center xl:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white uppercase tracking-tight">Vendor Registration</h1>
              <span className={`text-[15px] px-3 py-1 rounded-full font-semibold ${st.cls}`}>● {st.label}</span>
              {v.kind === "LOCAL" && <span className={`text-[15px] px-3 py-1 rounded-full font-semibold ${TONE.primary}`}>Local supplier</span>}
            </div>
            <div className="text-[16px] text-white/85 flex flex-wrap gap-x-6 gap-y-1 mt-2">
              <span>Vendor: <b className="text-white">{v.vendor_name || "—"}</b></span>
              <span>Requested by: <b className="text-white">{v.created_by_name || v.created_by}</b></span>
              {v.ledg_code && <span>Ledger code: <b className="text-white">{v.ledg_code}</b></span>}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className={`${btn} bg-white hover:bg-off text-header shadow-md`} onClick={onBack}><ArrowLeft size={18} />Back</button>
            {showFormLink && <button className={`${btn} bg-b300 hover:bg-[#7fb5fb] text-header shadow-md`} onClick={() => setFormOpen(true)}><Link2 size={18} />Form link</button>}
            {editableSections.length > 0 && <button className={`${btn} bg-yellow hover:bg-[#f59e0b] text-black shadow-md`} onClick={() => save()}>Save</button>}
            {v.status === "ACTIVE" && user?.role1?.includes("26.4.4") && <button className={`${btn} bg-b300 hover:bg-[#7fb5fb] text-header shadow-md`} onClick={() => setEditMode((m) => !m)}>{editMode ? "Cancel Edit" : "Edit"}</button>}
            {perms.canSubmit && <button className={`${btn} bg-save hover:bg-[#22c55e] text-black shadow-md`} onClick={submit}><Send size={18} />Submit for Approval</button>}
            {v.status === "ACTIVE" && perms.isL4 && user?.role1?.includes("26.4.2") && <button className={`${btn} bg-exit hover:bg-[#dc2626] text-white shadow-md`} onClick={() => toggleActive(false)}>Deactivate</button>}
            {v.status === "INACTIVE" && perms.isL4 && user?.role1?.includes("26.4.2") && <button className={`${btn} bg-save hover:bg-[#22c55e] text-black shadow-md`} onClick={() => toggleActive(true)}>Re-activate</button>}
          </div>
        </div>
      </section>

      <div className="px-3 sm:px-5 lg:px-6">
        {perms.isApprover && (
          <div className={`mt-4 rounded-xl text-[16px] p-4 ${TONE.yellow}`}>
            It is your turn – <b>{LEVEL_TITLE[perms.level]}</b>.{" "}
            {perms.level === 1 ? "Complete Basic Info if the vendor left anything blank, then fill / verify Statutory & Compliance and approve."
              : perms.level < 4 ? "Fill / correct the sections open for you, verify and approve."
              : "Review all sections (read-only) and give the final approval or reject."}
          </div>
        )}
        {v.status === "SENT_BACK" && perms.isCreator && (
          <div className={`mt-4 rounded-xl text-[16px] p-4 ${TONE.orange}`}>
            Sent back for correction – see remark in <b>Approvals &amp; Audit Trail</b>, fix and submit again.
          </div>
        )}

        {/* TABS */}
        <div className="mt-4 flex gap-1 overflow-x-auto border-b-2 border-[#b5bfcb] dark:border-[#334155]">
          {tabs.map((t, i) => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`whitespace-nowrap flex items-center gap-3 px-6 py-4 text-[19px] font-bold border-b-[4px] -mb-[2px] transition ${tab === t.key ? "border-header text-header dark:text-white dark:border-white" : "border-[#00000000] text-[#64748b] hover:text-header dark:hover:text-white"}`}>
              <span className={`w-8 h-8 rounded-full text-[15px] flex items-center justify-center ${tab === t.key ? "bg-header text-white" : "bg-[#e2e8f0] text-[#475569] dark:bg-[#334155] dark:text-white"}`}>{i + 1}</span>
              {t.label}
              {t.key !== "appr" && canEdit(t.key as SectionKey) && <span className={`text-[12px] rounded-full px-2.5 py-0.5 font-bold ${TONE.green}`}>editable</span>}
              {t.key !== "appr" && !canEdit(t.key as SectionKey) && <Lock size={16} className="text-[#94a3b8]" />}
            </button>
          ))}
        </div>

        <div className="mt-4">
          {tab !== "appr" && (
            <>
              <div className="text-[16px] text-[#475569] dark:text-[#cbd5e1] mb-3">
                Filled / verified by: <b>{masters.sections.find((s) => s.key === tab)?.ownerLabel}</b>. Fields marked <b className="text-exit">*</b> are mandatory.
              </div>
              <SectionBody section={tab as SectionKey} data={v} setField={setField} rights={rights} masters={masters}
                editable={canEdit(tab as SectionKey)} docs={docs} docApi={docApi} rates={rates}
                setRates={(r) => { dirty.current = true; setRates(r); }}
                reorder={{ enabled: !!perms.canReorder && (editMode || !["ACTIVE", "INACTIVE", "REJECTED"].includes(v.status)), reorders, open: openReorder }}
                canCustomTerms={canCustomTerms} />

              {tab === "statutory" && v.kind !== "LOCAL" && v.gst_type && v.gst_type !== "Unregistered" && (
                <VerifyBox icon={<ShieldCheck size={22} />} title="GST verification" ok={!!v.gst_verified}
                  okText={`GSTIN checked${v.gst_verified_on ? " on " + fdt(v.gst_verified_on) : ""}.`} noText="GSTIN must be verified by the L1 approver before approving."
                  canAct={canEdit("statutory")} onClick={() => verify("verifyGst")} btn="Verify GST" />
              )}
              {tab === "bank" && v.kind !== "LOCAL" && (
                <VerifyBox icon={<Landmark size={22} />} title="Bank account verification" ok={!!v.bank_verified}
                  okText={`Account number & IFSC verified${v.bank_verified_on ? " on " + fdt(v.bank_verified_on) : ""}.`} noText="Account must be verified by the L2 approver before approving."
                  canAct={canEdit("bank")} onClick={() => verify("verifyBank")} btn="Verify Account" />
              )}
            </>
          )}

          {tab === "appr" && (
            <div className="space-y-5">
              <div className={`${card} p-5`}>
                <h3 className="font-bold text-xl text-header dark:text-white mb-3">Approval workflow</h3>
                {v.kind === "LOCAL" ? <p className="text-[16px] text-[#64748b]">Local suppliers are active immediately – no approval needed.</p>
                  : approvals.length === 0 ? <p className="text-[16px] text-[#64748b]">Not submitted yet. Fill all sections and click <b>Submit for Approval</b>.</p>
                  : (
                    <ol className="grid grid-cols-1 md:grid-cols-4 gap-3">
                      {approvals.map((a) => {
                        const cls = a.status === "APPROVED" ? "border-save bg-[#e6faee] dark:bg-[#0f172a]"
                          : a.status === "PENDING" ? "border-yellow bg-[#fff4de] dark:bg-[#0f172a]"
                          : a.status === "REJECTED" ? "border-exit bg-[#fdecec] dark:bg-[#0f172a]"
                          : a.status === "SENT_BACK" ? "border-[#fbc78f] bg-[#fff0e0] dark:bg-[#0f172a]"
                          : "border-[#b5bfcb] dark:border-[#334155]";
                        return (
                          <li key={a.level} className={`border-2 rounded-2xl p-4 text-[16px] ${cls}`}>
                            <div className="font-bold">{LEVEL_TITLE[a.level]}</div>
                            <div className="mt-0.5">{a.name || a.empcode}</div>
                            <div className="text-[14px] mt-1.5 font-bold uppercase">{a.status === "WAITING" ? "Waiting" : a.status.replace("_", " ")}</div>
                            {a.action_date && <div className="text-[14px] text-[#64748b]">{fdt(a.action_date)}</div>}
                            {a.remark && <div className="text-[14px] mt-1 italic">“{a.remark}”</div>}
                          </li>
                        );
                      })}
                    </ol>
                  )}
              </div>

              <div className={`${card} p-5`}>
                <h3 className="font-bold text-xl text-header dark:text-white mb-3">{perms.isL4 ? "Complete audit trail" : "Your activity"}</h3>
                <ul className="space-y-3">
                  {log.length === 0 && <li className="text-[16px] text-[#64748b]">No history yet.</li>}
                  {log.map((l, i) => (
                    <li key={i} className="flex gap-4 text-[16px] border-l-[3px] border-b600 pl-4">
                      <div className="min-w-[170px] text-[14px] text-[#64748b]">{fdt(l.at)}</div>
                      <div><b>{l.action}</b>{l.level ? <span className="text-[14px] text-[#64748b]"> · L{l.level}</span> : null}
                        <div className="text-[14px] text-[#64748b]">by {l.by_name || "—"}{l.note ? ` · ${l.note}` : ""}</div></div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>

        {decisionPanel}

        {tab !== "appr" && (
          <div className="flex justify-between mt-4">
            <button className={`${btn} bg-off dark:bg-[#1e293b] text-header dark:text-white border border-[#d5dde8] dark:border-[#334155]`} disabled={tabIdx === 0} onClick={() => setTab(tabs[tabIdx - 1].key)}>← Previous</button>
            <button className={`${btn} bg-header hover:bg-b600 text-white`} onClick={() => setTab(tabs[Math.min(tabs.length - 1, tabIdx + 1)].key)}>Next →</button>
          </div>
        )}
      </div>

      {/* Form link modal (copy / resend / open with vendor view) */}
      {formLink && (
        <FormLinkDialog open={formOpen} onOpenChange={setFormOpen} busy={busy} link={formLink} expired={formExpired}
          mobile={v.mobile} email={v.email} canResend={!!perms.canResendLink} canOpenView={canOpenView}
          onResend={resend} onOpenView={() => { setFormOpen(false); setVendorView(true); }} />
      )}

      {/* Reorder modal */}
      <ReorderDialog open={!!roItem} onClose={() => setRoItem(null)} busy={busy}
        itemName={roMaster?.label || roItem || ""} uom={roMaster?.uom || roRate?.uom || ""} moq={roRate?.moq}
        plan={reorders.find((p) => String(p.item_code) === roItem)} branches={masters.branches || []}
        defaultBranch={v.Loc_Code ? String(v.Loc_Code) : ""} onSave={saveReorder} onRemove={removeReorder} />

      {/* Vendor view: vendor ka form hamari hi window mein */}
      {vendorView && formLink && (
        <div className="fixed inset-0 z-[60] bg-white dark:bg-[#0f172a] flex flex-col">
          <div className="flex items-center justify-between gap-3 px-5 py-3 bg-gradient-to-r from-header to-b600 text-white">
            <div className="min-w-0 truncate font-bold">Vendor view – {v.vendor_name} <span className="font-normal text-white/80 text-[14px]">· same form the vendor sees</span></div>
            <div className="flex gap-2 shrink-0">
              <a href={formLink} target="_blank" rel="noreferrer" className={`${btn} bg-b300 hover:bg-[#7fb5fb] text-header`}>Open in new tab</a>
              <button className={`${btn} bg-white text-header`} onClick={() => { setVendorView(false); load(); }}><X size={18} />Close</button>
            </div>
          </div>
          <iframe src={formLink} title="Vendor form" className="flex-1 w-full border-0 bg-white" />
        </div>
      )}

      <HashloaderComponent isLoading={busy} />
    </main>
  );
};

const VerifyBox = ({ icon, title, ok, okText, noText, canAct, onClick, btn: btnText }: { icon: React.ReactNode; title: string; ok: boolean; okText: string; noText: string; canAct: boolean; onClick: () => void; btn: string }) => (
  <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-[#b5bfcb] dark:border-[#334155] rounded-2xl p-4 bg-off dark:bg-[#1e293b]">
    <div className="flex items-center gap-4">
      <span className={`p-3 rounded-xl ${ok ? TONE.green : TONE.yellow}`}>{icon}</span>
      <div>
        <div className="text-[18px]"><b>{title}</b> <span className={`ml-2 text-[14px] px-2.5 py-0.5 rounded-full font-semibold ${ok ? TONE.green : TONE.yellow}`}>{ok ? "Verified" : "Not verified"}</span></div>
        <div className="text-[15px] text-[#64748b] mt-0.5">{ok ? okText : noText}</div>
      </div>
    </div>
    {canAct
      ? <button className={`${btn} ${ok ? "bg-white text-header border border-[#b5bfcb]" : "bg-header hover:bg-b600 text-white"}`} onClick={onClick}>{ok ? "Verify again" : btnText}</button>
      : <span className="text-[15px] text-[#64748b] flex items-center gap-1"><Lock size={16} /> Verified by approver</span>}
  </div>
);

export default VendorDetail;