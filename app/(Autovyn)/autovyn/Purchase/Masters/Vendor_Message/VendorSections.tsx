"use client";
/**
 * Shared: types, constants, stable API hook (useVendorApi), validation helpers and the form renderer.
 * Used by: page.tsx, VendorDetail.tsx, AddVendorDialog.tsx, ReorderDialog.tsx, FormLinkDialog.tsx
 * and the approval-matrix page (LEVEL_TITLE).
 *
 * COLOURS: tailwind.config sets theme.colors (not extend), so only these exist:
 *   white, black(#0f172a), header(#193A69), b600(#2563eb), b300(#93c5fd), primary(#4A6CF7), primaryop(#162458),
 *   save(#4ade80), exit(#ef4444), yellow(#FBB040), front(#a5f3fc), off(#f3f8fc), grey(#9ca3af), input(#334155)
 * Anything else is written as #hex. Every border has an explicit colour (a bare `border` turns black).
 */
import React, { useCallback, useRef } from "react";
import axios from "axios";
import { Plus, Trash2, Upload, FileText, Lock, Repeat } from "lucide-react";
import { Button } from "@/components/ui/button";
import Ainput from "@/components/atoms/Input";
import CustomSelectSearch from "@/components/atoms/Select";
import { useCurrentUser } from "@/app/hooks/use-current-user";
import { useToast } from "@/components/ui/use-toast";

/* ---------------- types ---------------- */
export type SectionKey = "basic" | "statutory" | "bank" | "rates" | "docs";
export interface VSection { key: SectionKey; label: string; owner: number; misc: number; ownerLabel: string }
export interface VField {
  col: string; key: string; label: string; section: SectionKey;
  type: "text" | "number" | "email" | "tel" | "date" | "select" | "textarea" | "file" | "checkbox" | "items";
  opts?: string[]; src?: "states" | "groups" | "districts"; span?: number; up?: number; max?: number; num?: number;
  virtual?: number; g?: string; show?: { col: string; op: "eq" | "ne"; val: string };
  m: number; d: number;
}
export interface Rights { mandatory: Record<string, boolean>; disabled: Record<string, boolean> }
export interface Opt { value: string | number; label: string }
export interface ItemOpt extends Opt { uom?: string; hsn?: string; gst?: number; lead?: number }
export interface Rule { re: string; msg: string; skipIf?: { col: string; val: string } }
export interface Masters { states: Opt[]; districts?: Opt[]; groups: Opt[]; items: ItemOpt[]; fields: VField[]; sections: VSection[]; branches?: Opt[]; rules?: Record<string, Rule>; standardTerms?: string[] }
export interface RateRow { item_code: string; uom?: string; hsn?: string; rate: number | string; gst: number | string; moq: number | string; lead_days: number | string; disc: number | string }
export interface Reorder { item_code: string; qty: number | string; freq_days: number; loc_code?: number | string | null; next_date: string; active: boolean }
export interface ReorderApi { enabled: boolean; reorders: Reorder[]; open: (item_code: string) => void }
export interface DocRow { doc_key: string; path?: string | null; file_name?: string | null; expiry?: string | null }
export interface DocApi { upload: (key: string, file: File | null, expiry?: string) => Promise<void>; remove: (key: string) => Promise<void> }

/* ---------------- stable api hook (this stops the repeated API call / loader problem) ----------------
 * user / toast are kept in refs, so `call` and `notify` never change.
 * In effects only use `user?.Comp_Code` (a string) as a dependency. */
export const useVendorApi = () => {
  const user = useCurrentUser();
  const { toast } = useToast();
  const userRef = useRef<any>(user); userRef.current = user;
  const toastRef = useRef(toast); toastRef.current = toast;

  const call = useCallback(async (url: string, body: any = {}) => {
    const u = userRef.current;
    const r = await axios
      .post(`${process.env.NEXT_PUBLIC_URL}/vendor/${url}`, body, {
        headers: { compcode: u?.Comp_Code, name: u?.name, empcode: u?.EMPCODE, token: u?.email },
      })
      .catch((e: any) => { throw new Error(e?.response?.data?.Message || e?.message || "Network error"); });
    if (!r.data?.Status) throw new Error(r.data?.Message || "Something went wrong");
    return r.data;
  }, []);

  const notify = useCallback((title: string, isBad = false) => {
    toastRef.current({ title, ...(isBad ? { variant: "destructive" as const } : {}) });
  }, []);

  return { user, userRef, call, notify };
};

/* ---------------- colour tones (soft badges / banners) ---------------- */
export const TONE = {
  green: "bg-[#e6faee] text-[#166534] border border-[#b7efcb]",
  red: "bg-[#fdecec] text-[#b91c1c] border border-[#f9c5c5]",
  yellow: "bg-[#fff4de] text-[#92590a] border border-[#fbd994]",
  blue: "bg-[#e7effd] text-[#1d4ed8] border border-[#bcd0fa]",
  primary: "bg-[#ecf0fe] text-[#3b55c9] border border-[#c6d2fc]",
  teal: "bg-[#e0fbff] text-[#0e7490] border border-[#a5f3fc]",
  orange: "bg-[#fff0e0] text-[#9a4a07] border border-[#fbc78f]",
  gray: "bg-[#eef2f7] text-[#475569] border border-[#d5dde8]",
};

/* ---------------- constants ---------------- */
export const STATUS_META: Record<string, { label: string; cls: string }> = {
  ACTIVE: { label: "Active", cls: TONE.green },
  INVITED: { label: "Link sent", cls: TONE.blue },
  FILLED_BY_VENDOR: { label: "Filled by vendor", cls: TONE.teal },
  DRAFT: { label: "Draft", cls: TONE.gray },
  SENT_BACK: { label: "Sent back", cls: TONE.orange },
  PENDING_APPROVAL: { label: "Waiting approval", cls: TONE.yellow },
  REJECTED: { label: "Rejected", cls: TONE.red },
  INACTIVE: { label: "Inactive", cls: TONE.gray },
};
export const LEVEL_TITLE: Record<number, string> = {
  1: "L1 – Basic Info & Statutory",
  2: "L2 – Bank Details",
  3: "L3 – Rate Contract & Documents",
  4: "L4 – Final Review (CFO)",
};

export const freqText = (d: number | string) =>
  ({ 1: "Daily", 7: "Weekly", 15: "Fortnightly", 30: "Monthly" } as Record<number, string>)[Number(d)] || `Every ${d} days`;

export const isVisible = (f: VField, data: Record<string, any>) => {
  if (!f.show) return true;
  const v = (data && data[f.show.col]) || "";
  return f.show.op === "eq" ? v === f.show.val : v !== f.show.val;
};

/* ---------------- validation (rules come from the backend: getVendorMasters -> rules) ---------------- */
export const fieldError = (f: VField, data: Record<string, any>, rules?: Record<string, Rule>): string => {
  const rl = rules?.[f.col];
  if (!rl || !isVisible(f, data)) return "";
  const v = data[f.col];
  if (v === undefined || v === null || String(v).trim() === "") return "";
  if (rl.skipIf && data[rl.skipIf.col] === rl.skipIf.val) return "";
  try { return new RegExp(rl.re).test(String(v).trim()) ? "" : `${f.label} ${rl.msg}`; } catch { return ""; }
};

// checks every field of the given sections (the ones the current person can edit)
export const validateSections = (masters: Masters, data: Record<string, any>, sections: SectionKey[]) => {
  const out: { msg: string; section: SectionKey }[] = [];
  masters.fields.forEach((f) => {
    if (!sections.includes(f.section)) return;
    const m = fieldError(f, data, masters.rules);
    if (m) out.push({ msg: m, section: f.section });
  });
  return out;
};

// item rows: UOM master se na aaye to user ko likhna padega. HSN optional, par likha to 4-8 digits
export const rateProblems = (masters: Masters, rates: RateRow[]) => {
  for (let i = 0; i < rates.length; i++) {
    const r = rates[i];
    if (!r.item_code) continue;
    const it = masters.items.find((x) => String(x.value) === String(r.item_code));
    if (!it?.uom && !String(r.uom || "").trim()) return `Item rate row ${i + 1}: enter UOM`;
    if (r.hsn && !/^\d{4,8}$/.test(String(r.hsn).trim())) return `Item rate row ${i + 1}: HSN / SAC must be 4 to 8 digits`;
  }
  return "";
};

// backend already sends full urls; this is only a safety net
export const fileUrl = (p?: string | null) =>
  !p ? "#" : /^https?:/i.test(p) ? p : `${process.env.NEXT_PUBLIC_FILE_URL || process.env.NEXT_PUBLIC_URL}/${String(p).replace(/^\/+/, "")}`;

const SPAN: Record<number, string> = { 1: "md:col-span-1", 2: "md:col-span-2", 4: "md:col-span-4" };
const TERMS_LABEL: Record<string, string> = { standard: "Use standard terms", custom: "Custom terms for this vendor" };

/* ---------------- shared look of every field (label on top, value inside the box) ---------------- */
const LBL = "block text-[15px] font-bold uppercase tracking-wide text-header dark:text-[#cbd5e1] mb-2";
const INP = "w-full h-12 rounded-xl border-[1.5px] border-[#b5bfcb] dark:border-[#334155] px-4 text-[16px] font-medium bg-white dark:bg-[#1e293b] text-black dark:text-white disabled:bg-off dark:disabled:bg-black disabled:text-[#64748b] focus:outline-none focus:border-b600 focus:ring-2 focus:ring-[#2563eb]/25";

/* ---------------- section body ---------------- */
interface Props {
  section: SectionKey;
  data: Record<string, any>;
  setField: (k: string, v: any) => void;
  rights: Rights;
  masters: Masters;
  editable: boolean;            // is this section open for the current person?
  vendorMode?: boolean;         // (public form only) master-disabled fields locked. Internal users => ignore IsDisabled
  docs: DocRow[];
  docApi: DocApi;
  rates: RateRow[];
  setRates: (r: RateRow[]) => void;
  reorder?: ReorderApi;         // item reorder plans (button in the rate table)
  canCustomTerms?: boolean;     // user right 24.1.1
}

export const SectionBody = ({ section, data, setField, rights, masters, editable, vendorMode, docs, docApi, rates, setRates, reorder, canCustomTerms }: Props) => {
  const all = masters.fields.filter((f) => f.section === section && isVisible(f, data));
  // approver: ALL fields of his own section are open (IsDisabled is only for the vendor link)
  const off = (f: VField) => !editable || (!!vendorMode && !!rights.disabled[f.key]);
  const req = (f: VField) => !!rights.mandatory[f.key] && !off(f);
  const title = (f: VField) => f.label + (req(f) ? " *" : "");

  const onChange = (f: VField) => (_: string, value: any) => {
    let v = value;
    if (typeof v === "string") {
      if (f.num) {
        v = v.replace(/\D/g, "");
        if (f.col === "mobile") {
          if (v.length === 12 && v.startsWith("91")) v = v.slice(2);
          else if (v.length === 11 && v.startsWith("0")) v = v.slice(1);
        }
      }
      if (f.up) v = v.toUpperCase();
      if (f.max) v = v.slice(0, f.max);
    }
    setField(f.col, v);
  };

  const renderInput = (f: VField) => {
    const span = SPAN[f.span || 1];
    const err = !off(f) ? fieldError(f, data, masters.rules) : "";
    if (f.type === "select") {
      const base: Opt[] = f.src
        ? (masters as any)[f.src] || []
        : (f.opts || []).map((o) => ({ value: o, label: TERMS_LABEL[o] || o }));
      const cur = String(data[f.col] ?? "");
      // old saved value that is not in the master list is still shown (so nothing looks blank)
      const options: Opt[] = cur && !base.some((o) => String(o.value) === cur) ? [{ value: cur, label: cur }, ...base] : base;
      return (
        <div key={f.col} className={`col-span-1 ${span}`}>
          <CustomSelectSearch
            title={f.label}
            redlabel={req(f) ? "*" : undefined}
            name={f.col}
            options={options}
            selectedValue={cur}
            disabled={off(f)}
            handleInputChange={(name: string, val: any) => onChange(f)(name, val)}
            ShortName
          />
        </div>
      );
    }
    if (f.type === "textarea") {
      return (
        <div key={f.col} className={`col-span-1 ${span}`}>
          <label className={LBL}>{title(f)}</label>
          <textarea rows={3} disabled={off(f)} value={data[f.col] ?? ""} maxLength={f.max}
            onChange={(e) => setField(f.col, e.target.value)}
            className="w-full border-[1.5px] border-[#b5bfcb] dark:border-[#334155] rounded-xl p-3.5 text-[16px] font-medium bg-white dark:bg-[#1e293b] disabled:bg-off dark:disabled:bg-black disabled:text-[#64748b] focus:outline-none focus:border-b600 focus:ring-2 focus:ring-[#2563eb]/25" />
          {f.max && !off(f) && <div className="text-right text-[13px] text-[#94a3b8]">{String(data[f.col] ?? "").length}/{f.max}</div>}
        </div>
      );
    }
    if (f.type === "checkbox") {
      return (
        <label key={f.col} className={`col-span-1 ${span} flex items-start gap-3 text-[16px] mt-2`}>
          <input type="checkbox" className="mt-1 w-5 h-5 accent-[#193A69]" disabled={off(f)} checked={!!data[f.col] && data[f.col] !== "0"}
            onChange={(e) => setField(f.col, e.target.checked ? 1 : 0)} />
          <span>{title(f)}</span>
        </label>
      );
    }
    const t = f.type === "number" || f.type === "date" ? f.type : "text";
    const mismatch = f.col === "bank_acc2" && data.bank_acc && data.bank_acc2 && data.bank_acc !== data.bank_acc2 ? "Account numbers do not match" : "";
    return (
      <div key={f.col} className={`col-span-1 ${span}`}>
        <Ainput
          title={f.label}
          redlabel={req(f) ? "*" : undefined}
          type={t}
          name={f.col}
          value={data[f.col] ?? ""}
          disabled={off(f)}
          max={t === "text" && !f.num ? f.max : undefined}
          handleInputChange={(name: string, val: string) => onChange(f)(name, val)}
          errorMessage={err || mismatch || undefined}
          ShortName
        />
      </div>
    );
  };

  const nothingForVendor = !!vendorMode && all.length > 0 && all.every((f) => rights.disabled[f.key]);

  const groups: string[] = [];
  all.forEach((f) => { const g = f.g || ""; if (!groups.includes(g)) groups.push(g); });

  return (
    <div className="space-y-5">
      {!editable && !vendorMode && (
        <div className="flex items-center gap-2 text-[16px] text-[#475569] dark:text-[#cbd5e1] bg-off dark:bg-[#0f172a] border border-[#b5bfcb] dark:border-[#334155] rounded-xl px-4 py-3">
          <Lock size={17} /> This section is <b>read-only</b> for you right now.
        </div>
      )}
      {nothingForVendor && <div className="text-[16px] text-[#64748b]">This section will be filled by our team. Nothing is needed from you here.</div>}

      {groups.map((g) => {
        const list = all.filter((f) => (f.g || "") === g);
        const inputs = list.filter((f) => f.type !== "file" && f.type !== "items");
        const files = list.filter((f) => f.type === "file");
        const items = list.find((f) => f.type === "items");
        const isTerms = list.some((f) => f.col === "terms_mode");
        return (
          <div key={g || "main"} className="rounded-2xl border border-[#b5bfcb] dark:border-[#334155] bg-white dark:bg-[#0f172a] shadow-sm">
            {g && (
              <div className="px-5 py-3.5 bg-off dark:bg-[#1e293b] border-b border-[#b5bfcb] dark:border-[#334155] flex items-center gap-2.5">
                <span className="w-1.5 h-6 rounded-full bg-b600" />
                <span className="font-bold text-[21px] text-header dark:text-white">{g}</span>
              </div>
            )}
            <div className="p-5 space-y-5">
              {isTerms ? (
                <TermsBlock data={data} setField={setField} std={masters.standardTerms || []} editable={editable} canCustom={!!canCustomTerms} />
              ) : (
                <>
                  {inputs.length > 0 && <div className="grid grid-cols-1 md:grid-cols-4 gap-x-5 gap-y-5">{inputs.map(renderInput)}</div>}
                  {items && <ItemsEditor rates={rates} setRates={setRates} items={masters.items} disabled={off(items)} required={req(items)} reorder={reorder} />}
                  {files.length > 0 && <FilesTable files={files} docs={docs} docApi={docApi} off={off} req={req} showExpiry={section === "docs"} />}
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

/* ---------------- Item rates ---------------- */
const blankRate = (): RateRow => ({ item_code: "", uom: "", hsn: "", rate: "", gst: 18, moq: 1, lead_days: "", disc: 0 });
const cell = "w-full border border-[#b5bfcb] dark:border-[#334155] rounded-xl px-2.5 py-2 text-[15px] bg-white dark:bg-[#1e293b] disabled:bg-off dark:disabled:bg-black focus:outline-none focus:border-b600";

const ItemsEditor = ({ rates, setRates, items, disabled, required, reorder }: { rates: RateRow[]; setRates: (r: RateRow[]) => void; items: ItemOpt[]; disabled: boolean; required: boolean; reorder?: ReorderApi }) => {
  const upd = (i: number, k: keyof RateRow, v: any) => setRates(rates.map((r, x) => (x === i ? { ...r, [k]: v } : r)));
  const pick = (i: number, code: string) => {
    const it = items.find((x) => String(x.value) === code);
    // master se jo mile wo bharo; jo na mile wo khali chhodo, user khud likhega
    setRates(rates.map((r, x) => (x === i ? { ...r, item_code: code, uom: it?.uom || "", hsn: it?.hsn || "", gst: it?.gst ?? r.gst, lead_days: it?.lead ?? r.lead_days } : r)));
  };
  // quick row checks so the user sees the problem before pressing Save
  const rowErr = (r: RateRow, i: number) => {
    if (!r.item_code) return "";
    if (rates.findIndex((x) => x.item_code === r.item_code) !== i) return "Item added twice";
    if (r.rate === "" || !(Number(r.rate) > 0)) return "Rate must be above 0";
    if (Number(r.gst) < 0 || Number(r.gst) > 100) return "GST % must be 0–100";
    if (Number(r.disc) < 0 || Number(r.disc) > 100) return "Disc % must be 0–100";
    const it = items.find((x) => String(x.value) === String(r.item_code));
    if (!it?.uom && !String(r.uom || "").trim()) return "Enter UOM";
    if (r.hsn && !/^\d{4,8}$/.test(String(r.hsn).trim())) return "HSN / SAC must be 4–8 digits";
    return "";
  };
  // master se value aaye to plain text (locked), warna user ke liye input
  const manual = (r: RateRow, i: number, key: "uom" | "hsn", from: string | undefined, ph: string) => {
    if (!r.item_code) return "—";
    if (from) return from;
    if (disabled) return r[key] || "—";
    return (
      <input className={`${cell} min-w-[90px]`} placeholder={ph} maxLength={key === "uom" ? 30 : 20} value={r[key] || ""}
        onChange={(e) => upd(i, key, key === "hsn" ? e.target.value.replace(/\D/g, "") : e.target.value)} />
    );
  };
  return (
    <div className="border border-[#b5bfcb] dark:border-[#334155] rounded-2xl overflow-visible">
      <div className="flex justify-between items-center px-4 py-3 bg-off dark:bg-[#1e293b] border-b border-[#b5bfcb] dark:border-[#334155] rounded-t-2xl">
        <b className="text-[18px] text-header dark:text-white">Item Rates {required ? "*" : ""} <span className="font-normal text-[#64748b]">({rates.length} item{rates.length === 1 ? "" : "s"})</span></b>
        {!disabled && <Button size="sm" variant="save" onClick={() => setRates([...rates, blankRate()])}><Plus size={16} className="mr-1" />Add Item</Button>}
      </div>
      <div className="overflow-x-auto lg:overflow-visible">
        <table className="w-full text-[15px] min-w-[1180px]">
          <thead className="bg-off dark:bg-[#0f172a] text-left text-[13px] uppercase tracking-wide text-header dark:text-[#cbd5e1]">
            <tr>{["#", "Item", "UOM", "HSN / SAC", "Rate (₹)", "GST %", "MOQ", "Lead (days)", "Disc %", "Reorder", ""].map((h) => <th key={h} className="px-3 py-3.5 font-bold whitespace-nowrap">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rates.length === 0 && <tr><td colSpan={11} className="text-center text-[#64748b] py-8 text-[16px]">No items yet. Add the items this vendor supplies with agreed rates.</td></tr>}
            {rates.map((r, i) => {
              const it = items.find((x) => String(x.value) === String(r.item_code));
              const err = !disabled ? rowErr(r, i) : "";
              const plan = reorder?.reorders.find((p) => String(p.item_code) === String(r.item_code));
              const uomTxt = it?.uom || r.uom || "";
              const usedElsewhere = new Set(rates.filter((_, idx) => idx !== i).map((x) => String(x.item_code)).filter(Boolean));
              const rowOptions = items.filter((o) => !usedElsewhere.has(String(o.value)));
              return (
                <tr key={i} className="border-t border-[#e2e8f0] dark:border-[#334155] hover:bg-off/50 dark:hover:bg-[#1e293b]/50 transition-colors">
                  <td className="px-3 py-2.5 align-middle font-semibold text-[#64748b]">{i + 1}</td>
                  <td className="px-2 min-w-[260px] py-2.5 align-middle">
                    <CustomSelectSearch
                      title=""
                      name={`item_${i}`}
                      options={rowOptions}
                      selectedValue={String(r.item_code || "")}
                      disabled={disabled}
                      handleInputChange={(_: string, val: any) => pick(i, String(val || ""))}
                      ShortName
                    />
                    {err && <div className="text-[12.5px] text-exit mt-1 font-medium">{err}</div>}
                  </td>
                  <td className="px-2 w-28">{manual(r, i, "uom", it?.uom, "e.g. Nos")}</td>
                  <td className="px-2 w-32">{manual(r, i, "hsn", it?.hsn, "HSN / SAC")}</td>
                  {(["rate", "gst", "moq", "lead_days", "disc"] as (keyof RateRow)[]).map((k) => (
                    <td key={k} className="px-2 w-24">
                      <input type="number" min={0} step="0.01" disabled={disabled} className={cell} value={r[k] as any} onChange={(e) => upd(i, k, e.target.value)} />
                    </td>
                  ))}
                  <td className="px-2 whitespace-nowrap">
                    {r.item_code && (plan || reorder?.enabled) && (
                      <button type="button" disabled={!reorder?.enabled} onClick={() => reorder?.open(String(r.item_code))}
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[14px] font-semibold disabled:cursor-default ${plan ? (plan.active ? TONE.green : TONE.gray) : TONE.primary}`}>
                        <Repeat size={15} />
                        {plan ? `${freqText(plan.freq_days)} · ${plan.qty} ${uomTxt}${plan.active ? "" : " (paused)"}` : "Reorder"}
                      </button>
                    )}
                  </td>
                  <td className="px-2">
                    {!disabled && <button type="button" onClick={() => setRates(rates.filter((_, x) => x !== i))} className="text-exit p-1.5 rounded-xl hover:bg-[#fdecec]" aria-label="Remove"><Trash2 size={18} /></button>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ---------------- Terms & Conditions ---------------- */
// standard terms = TERMS_MST (backend). Custom terms: sirf user right 24.1.1 wala likh sakta hai
const TermsBlock = ({ data, setField, std, editable, canCustom }: { data: Record<string, any>; setField: (k: string, v: any) => void; std: string[]; editable: boolean; canCustom: boolean }) => {
  const mode = data.terms_mode === "custom" ? "custom" : "standard";
  const canSwitch = editable && canCustom;
  const numbered = std.map((t, i) => (/^\d+[.)]/.test(t) ? t : `${i + 1}. ${t}`));
  const choose = (m: "standard" | "custom") => {
    setField("terms_mode", m);
    if (m === "custom" && !String(data.terms || "").trim()) setField("terms", numbered.join("\n"));   // standard se start, phir edit
  };
  return (
    <div className="space-y-4">
      {canSwitch && (
        <div className="inline-flex gap-1 p-1 rounded-xl bg-off dark:bg-[#1e293b] border border-[#d5dde8] dark:border-[#334155]">
          {([["standard", "Use standard terms"], ["custom", "Custom terms for this vendor"]] as const).map(([k, l]) => (
            <button key={k} type="button" onClick={() => choose(k)}
              className={`px-5 py-2.5 rounded-xl text-[16px] font-semibold transition ${mode === k ? "bg-header text-white shadow" : "text-[#475569] dark:text-[#cbd5e1] hover:bg-white dark:hover:bg-[#0f172a]"}`}>{l}</button>
          ))}
        </div>
      )}
      {mode === "custom" ? (
        <div>
          {!canCustom && <div className="mb-2 text-[14px] text-[#64748b] flex items-center gap-1.5"><Lock size={15} /> Custom terms are set for this vendor. You do not have the right to change them.</div>}
          <textarea rows={12} maxLength={2000} disabled={!canSwitch} value={data.terms ?? ""} onChange={(e) => setField("terms", e.target.value)}
            className="w-full border-[1.5px] border-[#b5bfcb] dark:border-[#334155] rounded-xl p-3.5 text-[16px] bg-white dark:bg-[#1e293b] disabled:bg-off dark:disabled:bg-black focus:outline-none focus:border-b600 focus:ring-2 focus:ring-[#2563eb]/25" />
          {canSwitch && <div className="text-right text-[13px] text-[#94a3b8]">{String(data.terms ?? "").length}/2000</div>}
        </div>
      ) : numbered.length ? (
        <ol className="list-none space-y-2 rounded-xl border border-[#d5dde8] dark:border-[#334155] bg-off dark:bg-[#1e293b] p-4 text-[16px] leading-relaxed">
          {numbered.map((t, i) => <li key={i}>{t}</li>)}
        </ol>
      ) : (
        <div className="text-[16px] text-[#64748b]">Standard terms are not set yet in Terms master.</div>
      )}
      <p className="text-[14px] text-[#64748b]">Standard terms come from the Terms master and are printed on every purchase order to this vendor.</p>
    </div>
  );
};

/* ---------------- Files / documents ---------------- */
const FilesTable = ({ files, docs, docApi, off, req, showExpiry }: { files: VField[]; docs: DocRow[]; docApi: DocApi; off: (f: VField) => boolean; req: (f: VField) => boolean; showExpiry: boolean }) => (
  <div className="border border-[#b5bfcb] dark:border-[#334155] rounded-2xl overflow-x-auto">
    <table className="w-full text-[16px] min-w-[680px]">
      <thead className="bg-off dark:bg-[#1e293b] text-left text-[14px] uppercase text-header dark:text-[#cbd5e1]">
        <tr><th className="px-4 py-3">Document</th><th className="px-4 py-3">File</th>{showExpiry && <th className="px-4 py-3">Expiry date</th>}<th className="px-4 py-3">Status</th></tr>
      </thead>
      <tbody>{files.map((f) => <FileRow key={f.col} f={f} doc={docs.find((d) => d.doc_key === f.col)} docApi={docApi} disabled={off(f)} required={req(f)} showExpiry={showExpiry} />)}</tbody>
    </table>
  </div>
);

const FileRow = ({ f, doc, docApi, disabled, required, showExpiry }: { f: VField; doc?: DocRow; docApi: DocApi; disabled: boolean; required: boolean; showExpiry: boolean }) => {
  const ref = useRef<HTMLInputElement>(null);
  const has = !!doc?.path;
  const expSoon = doc?.expiry && (new Date(doc.expiry).getTime() - Date.now()) / 86400000 <= 30;
  return (
    <tr className="border-t border-[#e2e8f0] dark:border-[#334155]">
      <td className="px-4 py-3 font-semibold">{f.label}{required ? " *" : ""}</td>
      <td className="px-4 py-3">
        <input ref={ref} type="file" hidden accept=".pdf,.jpg,.jpeg,.png"
          onChange={(e) => { const file = e.target.files?.[0]; if (file) docApi.upload(f.col, file, doc?.expiry || ""); e.target.value = ""; }} />
        <div className="flex items-center gap-3 flex-wrap">
          {has && <a href={fileUrl(doc?.path)} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-b600 dark:text-b300 underline"><FileText size={17} />{doc?.file_name || "View file"}</a>}
          {!disabled && <Button size="sm" variant="print" onClick={() => ref.current?.click()}><Upload size={15} className="mr-1" /></Button>}
          {!disabled && has && <button type="button" className="text-exit p-1.5 rounded-xl hover:bg-[#fdecec]" onClick={() => docApi.remove(f.col)} aria-label="Remove"><Trash2 size={18} /></button>}
        </div>
      </td>
      {showExpiry && (
        <td className="px-4 py-3 w-52">
          <input type="date" disabled={disabled || !has} value={doc?.expiry || ""} className={cell} onChange={(e) => docApi.upload(f.col, null, e.target.value)} />
        </td>
      )}
      <td className="px-4 py-3">
        <span className={`px-2.5 py-1 rounded-full text-[14px] font-semibold ${has ? (expSoon ? TONE.yellow : TONE.green) : TONE.gray}`}>
          {has ? (expSoon ? "Expiring soon" : "Uploaded") : "Not uploaded"}
        </span>
      </td>
    </tr>
  );
};