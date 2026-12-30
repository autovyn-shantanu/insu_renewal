"use client";
import React, { useEffect, useMemo, useState } from "react";
import {
  Link2, PencilLine, Store, Plus, Trash2, Copy, Check, MessageCircle, Mail,
  CheckCircle2, AlertTriangle, UserPlus, ExternalLink, Loader2,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog2";
import { Button } from "@/components/ui/button";
import SelectSearch from "@/components/atoms/Select";
import { ItemOpt, Opt, TONE, useVendorApi } from "./VendorSections";

type Mode = "link" | "full" | "quick";
type Channel = "whatsapp" | "email";
const PAY = ["Weekly cash", "Daily cash", "Monthly", "Against delivery", "UPI on delivery"].map((x) => ({ value: x, label: x }));

// same rules as the backend (RULES in vendor.js)
const MOBILE_RE = /^[6-9]\d{9}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PERSON_RE = /^[A-Za-z][A-Za-z .'-]{1,59}$/;

const cleanMobile = (raw: string) => {
  let d = String(raw || "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return d.slice(0, 10);
};

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  branches: Opt[];
  items: ItemOpt[];
  onCreated: () => void;
  onOpenVendor: (id: number) => void;
}

interface DoneState { id: number; link: string; sent: { whatsapp: boolean; email: boolean }; name: string; channel: Channel }

/* every border has an explicit colour – a bare `border` would turn black in this project */
const inputCls = (bad: boolean) =>
  `w-full h-11 rounded-xl border-[1.5px] px-3.5 text-[15px] bg-white dark:bg-[#1e293b] focus:outline-none focus:ring-2 transition ${bad ? "border-exit focus:ring-[#ef4444]/25" : "border-[#b5bfcb] dark:border-[#334155] focus:border-b600 focus:ring-[#2563eb]/25"}`;

const Field = ({ label, required, error, hint, className = "", children }: { label: string; required?: boolean; error?: string; hint?: string; className?: string; children: React.ReactNode }) => (
  <div className={className}>
    <label className="block text-[12.5px] font-bold uppercase tracking-wide text-header dark:text-[#cbd5e1] mb-1.5">
      {label}{required && <span className="text-exit"> *</span>}
    </label>
    {children}
    {error ? <p className="mt-1 text-[12.5px] text-exit">{error}</p> : hint ? <p className="mt-1 text-[12.5px] text-[#64748b]">{hint}</p> : null}
  </div>
);

const AddVendorDialog = ({ open, onOpenChange, branches, items, onCreated, onOpenVendor }: Props) => {
  const { user, call, notify } = useVendorApi();
const canFull = !!(user as any)?.role1?.includes("26.4.6");  
const defaultMode: Mode = user?.role1?.includes("26.4.5")
    ? "link"
    : canFull && user?.role1?.includes("26.4.6")
      ? "full"
      : user?.role1?.includes("26.4.7")
        ? "quick"
        : "link";
  const [mode, setMode] = useState<Mode>(defaultMode);
  const [channel, setChannel] = useState<Channel>("whatsapp");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<DoneState | null>(null);
  const [copied, setCopied] = useState(false);
  const [tried, setTried] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const blank = { vendor_name: "", mobile: "", email: "", contact_person: "", remarks: "", loc_code: "", address1: "", payment_terms: "Weekly cash" };
  const [f, setF] = useState<any>(blank);
  const [rates, setRates] = useState([{ item_code: "", rate: "" }]);

  const reset = () => {
    setDone(null); setMode(defaultMode); setChannel("whatsapp"); setRates([{ item_code: "", rate: "" }]);
    setTried(false); setTouched({}); setCopied(false);
    setF({ ...blank, loc_code: branches.length === 1 ? String(branches[0].value) : "" });
  };

  useEffect(() => {
    if (open) reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const set = (name: string, value: any) => setF((p: any) => ({ ...p, [name]: value }));
  const touch = (name: string) => setTouched((p) => ({ ...p, [name]: true }));

  /* ---------- validation ---------- */
  const errors = useMemo(() => {
    const e: Record<string, string> = {};
    const name = String(f.vendor_name).trim();
    if (!name) e.vendor_name = mode === "quick" ? "Supplier name is required" : "Vendor / company name is required";
    else if (name.length < 3) e.vendor_name = "Enter at least 3 characters";
    else if (name.length > 100) e.vendor_name = "Maximum 100 characters";

    if (!f.loc_code) e.loc_code = "Select the branch";

    if (mode === "link") {
      const cp = String(f.contact_person).trim();
      if (cp && !PERSON_RE.test(cp)) e.contact_person = "Use letters only (2 to 60 characters)";
      if (channel === "whatsapp") {
        if (!f.mobile) e.mobile = "Mobile number is required";
        else if (!MOBILE_RE.test(f.mobile)) e.mobile = f.mobile.length < 10 ? `Enter all 10 digits (${f.mobile.length}/10)` : "Number must start with 6, 7, 8 or 9";
      } else {
        const em = String(f.email).trim();
        if (!em) e.email = "Email is required";
        else if (!EMAIL_RE.test(em)) e.email = "Enter a valid email address";
      }
      if (String(f.remarks).length > 200) e.remarks = "Maximum 200 characters";
    }
    if (mode === "quick") {
      if (!f.mobile) e.mobile = "Mobile number is required";
      else if (!MOBILE_RE.test(f.mobile)) e.mobile = f.mobile.length < 10 ? `Enter all 10 digits (${f.mobile.length}/10)` : "Number must start with 6, 7, 8 or 9";
      if (String(f.address1).length > 150) e.address1 = "Maximum 150 characters";
    }
    return e;
  }, [f, mode, channel]);

  const rateErrs = useMemo(() => rates.map((r, i) => {
    const hasItem = !!r.item_code, hasRate = String(r.rate).trim() !== "";
    if (!hasItem && !hasRate) return "";
    if (!hasItem) return "Select an item";
    if (!hasRate || !(Number(r.rate) > 0)) return "Enter a rate above 0";
    if (rates.findIndex((x) => x.item_code === r.item_code) !== i) return "Item already added";
    return "";
  }), [rates]);

  const show = (name: string) => (tried || touched[name] ? errors[name] : undefined);

  /* ---------- submit ---------- */
  const submit = async () => {
    setTried(true);
    const first = Object.values(errors)[0] || (mode === "quick" ? rateErrs.find(Boolean) : "");
    if (first) return notify(first, true);
    setBusy(true);
    try {
      if (mode === "link") {
        const d = await call("createVendorLink", { ...f, vendor_name: f.vendor_name.trim(), channel });
        setDone({ id: d.id, link: d.link, sent: d.sent, name: f.vendor_name.trim(), channel });
        onCreated();
      } else if (mode === "full") {
        const d = await call("createVendorManual", { vendor_name: f.vendor_name.trim(), loc_code: f.loc_code });
        onOpenChange(false); onCreated(); onOpenVendor(d.id);
      } else {
        const d = await call("createLocalSupplier", { ...f, vendor_name: f.vendor_name.trim(), rates });
        notify(`${f.vendor_name.trim()} added as local supplier`);
        onOpenChange(false); onCreated(); onOpenVendor(d.id);
      }
    } catch (e: any) { notify(e?.message || "Failed", true); }
    setBusy(false);
  };

  const copyLink = (link: string) => {
    navigator.clipboard?.writeText(link);
    setCopied(true); setTimeout(() => setCopied(false), 1500);
  };

  /* ---------- small UI pieces ---------- */
  const optionCard = (k: Mode, Icon: any, title: string, sub: string) => {
    const on = mode === k;
    return (
      <button type="button" onClick={() => setMode(k)}
        className={`relative text-left p-4 rounded-2xl border-2 transition-all ${on
          ? "border-header bg-off dark:bg-[#1e293b] shadow-md"
          : "border-[#d5dde8] dark:border-[#334155] hover:border-b600 hover:shadow-sm"}`}>
        <span className={`absolute top-3 right-3 w-5 h-5 rounded-full flex items-center justify-center border-2 ${on ? "bg-header border-header" : "border-[#cbd5e1]"}`}>
          {on && <Check size={12} className="text-white" strokeWidth={3} />}
        </span>
        <span className={`w-11 h-11 rounded-xl flex items-center justify-center mb-3 ${on ? "bg-header text-white" : "bg-off dark:bg-[#0f172a] text-header dark:text-white border border-[#d5dde8] dark:border-[#334155]"}`}>
          <Icon size={22} />
        </span>
        <div className="font-bold text-[16px] text-header dark:text-white">{title}</div>
        <div className="text-[13px] text-[#64748b] mt-0.5 leading-snug">{sub}</div>
      </button>
    );
  };

  const channelBtn = (k: Channel, Icon: any, label: string) => (
    <button type="button" onClick={() => setChannel(k)}
      className={`flex-1 flex items-center justify-center gap-2 h-11 rounded-xl text-[15px] font-semibold transition ${channel === k
        ? "bg-header text-white shadow" : "text-[#475569] dark:text-[#cbd5e1] hover:bg-white dark:hover:bg-[#0f172a]"}`}>
      <Icon size={17} /> {label}
    </button>
  );

  const mobileInput = (
    <div className={`flex h-11 rounded-xl border-[1.5px] overflow-hidden bg-white dark:bg-[#1e293b] transition focus-within:ring-2 ${show("mobile") ? "border-exit focus-within:ring-[#ef4444]/25" : "border-[#b5bfcb] dark:border-[#334155] focus-within:border-b600 focus-within:ring-[#2563eb]/25"}`}>
      <span className="flex items-center px-3.5 text-[15px] font-semibold text-[#475569] bg-off dark:bg-[#0f172a] border-r border-[#b5bfcb] dark:border-[#334155]">+91</span>
      <input inputMode="numeric" autoComplete="off" placeholder="10-digit mobile number" value={f.mobile}
        onChange={(e) => set("mobile", cleanMobile(e.target.value))} onBlur={() => touch("mobile")}
        className="flex-1 min-w-0 px-3.5 text-[15px] bg-white dark:bg-[#1e293b] focus:outline-none" />
      <span className={`flex items-center pr-3 text-[12px] bg-white dark:bg-[#1e293b] ${MOBILE_RE.test(f.mobile) ? "text-[#16a34a]" : "text-[#94a3b8]"}`}>{f.mobile.length}/10</span>
    </div>
  );

  const sectionTitle = (n: number, text: string) => (
    <div className="flex items-center gap-2.5 mb-3">
      <span className="w-6 h-6 rounded-full bg-header text-white text-[12px] font-bold flex items-center justify-center">{n}</span>
      <span className="text-[15px] font-bold text-header dark:text-white">{text}</span>
    </div>
  );

  const infoBox = "text-[13px] text-[#475569] dark:text-[#cbd5e1] bg-off dark:bg-[#1e293b] border border-[#d5dde8] dark:border-[#334155] rounded-xl px-3.5 py-2.5";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[860px] max-h-[92vh] overflow-y-auto p-0 rounded-2xl">
        {/* ───────── header band ───────── */}
        <DialogHeader className="px-6 pt-6 pb-5 bg-gradient-to-r from-header to-b600 rounded-t-2xl text-left space-y-0">
          <div className="flex items-center gap-4">
            <span className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0"><UserPlus size={24} className="text-white" /></span>
            <div>
              <DialogTitle className="text-2xl text-white">Add Vendor</DialogTitle>
              <DialogDescription className="text-[15px] text-white/80">Choose how you want to add this vendor</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* ───────── success ───────── */}
        {done ? (
          <div className="p-6 space-y-5">
            <div className="flex flex-col items-center text-center pt-2">
              <span className="w-16 h-16 rounded-full bg-[#e6faee] border border-[#b7efcb] flex items-center justify-center mb-3"><CheckCircle2 size={36} className="text-[#16a34a]" /></span>
              <h3 className="text-xl font-bold text-header dark:text-white">Vendor created</h3>
              <p className="text-[15px] text-[#64748b] mt-1"><b className="text-[#0f172a] dark:text-white">{done.name}</b> is added and now waits for the vendor to fill the form.</p>
            </div>

            {done.sent[done.channel] ? (
              <div className={`flex items-start gap-3 rounded-xl p-4 text-[15px] ${TONE.green}`}>
                {done.channel === "whatsapp" ? <MessageCircle size={20} className="mt-0.5 shrink-0" /> : <Mail size={20} className="mt-0.5 shrink-0" />}
                <div><b>Link sent on {done.channel === "whatsapp" ? "WhatsApp" : "Email"}.</b><div className="text-[13px] opacity-80">The vendor can open it, fill the form and submit. They can save and come back any time using the same link.</div></div>
              </div>
            ) : (
              <div className={`flex items-start gap-3 rounded-xl p-4 text-[15px] ${TONE.yellow}`}>
                <AlertTriangle size={20} className="mt-0.5 shrink-0" />
                <div><b>Could not send on {done.channel === "whatsapp" ? "WhatsApp" : "Email"}.</b><div className="text-[13px] opacity-80">Copy the link below and share it with the vendor manually.</div></div>
              </div>
            )}

            <Field label="Registration link (valid for 15 days)">
              <div className="flex gap-2">
                <input readOnly value={done.link} onFocus={(e) => e.target.select()} className={`${inputCls(false)} text-[13px]`} />
                <Button variant="print" className="h-11" onClick={() => copyLink(done.link)}>
                  {copied ? <Check size={15} /> : <Copy size={15} />}
                </Button>
              </div>
            </Field>

            <div className="flex flex-wrap gap-2 justify-end pt-1">
              <Button variant="print" onClick={reset}><Plus size={15} className="mr-1" /></Button>
              <Button variant="print" onClick={() => { onOpenChange(false); onOpenVendor(done.id); }}><ExternalLink size={15} className="mr-1" /></Button>
              <Button variant="save" onClick={() => onOpenChange(false)}>Done</Button>
            </div>
          </div>
        ) : (
          <div className="p-6 space-y-6">
            {/* ───────── step 1 ───────── */}
            <div>
              {sectionTitle(1, "How do you want to add?")}
              <div className={`grid grid-cols-1 gap-3 ${canFull ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
                {user?.role1?.includes("26.4.5") && optionCard("link", Link2, "Send form link", "Vendor fills own details. You enter only name and mobile or email.")}
                {canFull && user?.role1?.includes("26.4.6") && optionCard("full", PencilLine, "Fill details myself", "Enter the full registration without a link.")}
                {user?.role1?.includes("26.4.7") && optionCard("quick", Store, "Quick local supplier", "Tea stall, milkman, local shop – name, mobile & rates.")}
              </div>
            </div>

            {/* ───────── step 2 ───────── */}
            <div>
              {sectionTitle(2, mode === "quick" ? "Supplier details" : "Vendor details")}
              <div className="rounded-2xl border border-[#d5dde8] dark:border-[#334155] bg-off dark:bg-[#0f172a] p-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-4">
                  <Field className="sm:col-span-2" label={mode === "quick" ? "Supplier name" : "Vendor / Company name"} required error={show("vendor_name")}>
                    <input className={inputCls(!!show("vendor_name"))} maxLength={100} value={f.vendor_name} placeholder="e.g. Sharma Traders"
                      onChange={(e) => set("vendor_name", e.target.value)} onBlur={() => touch("vendor_name")} />
                  </Field>

                  <Field label="Branch" required error={show("loc_code")}>
                    <select className={inputCls(!!show("loc_code"))} value={String(f.loc_code || "")}
                      onChange={(e) => { set("loc_code", e.target.value); touch("loc_code"); }}>
                      <option value="">Select branch</option>
                      {branches.map((b) => <option key={String(b.value)} value={String(b.value)}>{b.label}</option>)}
                    </select>
                  </Field>

                  {mode === "link" && (
                    <Field label="Contact person" error={show("contact_person")}>
                      <input className={inputCls(!!show("contact_person"))} maxLength={60} value={f.contact_person} placeholder="Optional"
                        onChange={(e) => set("contact_person", e.target.value)} onBlur={() => touch("contact_person")} />
                    </Field>
                  )}
                  {mode === "quick" && (
                    <Field label="Mobile" required error={show("mobile")}>{mobileInput}</Field>
                  )}

                  {mode === "link" && (<>
                    <div className="sm:col-span-2">
                      <div className="text-[12.5px] font-bold uppercase tracking-wide text-header dark:text-[#cbd5e1] mb-1.5">Send link through (one only)</div>
                      <div className="flex gap-1 p-1 rounded-xl bg-white dark:bg-[#1e293b] border border-[#d5dde8] dark:border-[#334155]">
                        {channelBtn("whatsapp", MessageCircle, "WhatsApp")}{channelBtn("email", Mail, "Email")}
                      </div>
                    </div>

                    {channel === "whatsapp" ? (
                      <Field className="sm:col-span-2" label="Mobile (WhatsApp)" required error={show("mobile")} hint="The registration link is sent to this number.">{mobileInput}</Field>
                    ) : (
                      <Field className="sm:col-span-2" label="Email" required error={show("email")} hint="The registration link is sent to this address.">
                        <input type="email" className={inputCls(!!show("email"))} maxLength={100} value={f.email} placeholder="vendor@company.com"
                          onChange={(e) => set("email", e.target.value)} onBlur={() => touch("email")} />
                      </Field>
                    )}

                    <Field className="sm:col-span-2" label="Remarks (internal)" error={show("remarks")}
                      hint={`${String(f.remarks).length}/200 – only your team sees this`}>
                      <input className={inputCls(!!show("remarks"))} maxLength={200} value={f.remarks}
                        onChange={(e) => set("remarks", e.target.value)} onBlur={() => touch("remarks")} />
                    </Field>
                    <p className={`sm:col-span-2 ${infoBox}`}>
                      The vendor opens the link, fills the fields enabled for them and submits. All 4 approvers get a WhatsApp message after that.
                    </p>
                  </>)}

                  {mode === "full" && (
                    <p className={`sm:col-span-2 ${infoBox}`}>
                      You will go to the full vendor form (Basic, Statutory, Bank, Rate Contract, Documents). Submit it for approval when complete.
                    </p>
                  )}

                  {mode === "quick" && (<>
                    <Field label="Payment">
                      <select className={inputCls(false)} value={f.payment_terms} onChange={(e) => set("payment_terms", e.target.value)}>
                        {PAY.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
                      </select>
                    </Field>
                    <Field className="sm:col-span-2" label="Area / Address" error={show("address1")}>
                      <input className={inputCls(!!show("address1"))} maxLength={150} value={f.address1}
                        onChange={(e) => set("address1", e.target.value)} onBlur={() => touch("address1")} />
                    </Field>

                    <div className="sm:col-span-2 rounded-2xl border border-[#d5dde8] dark:border-[#334155] bg-white dark:bg-[#1e293b] p-4 space-y-2.5">
                      <div className="text-[15px] font-bold text-header dark:text-white">What do they supply, and at what rate?</div>
                      {rates.map((r, i) => (
                        <div key={i}>
                          <div className="flex gap-2 items-center">
                            <select className={`flex-1 min-w-0 ${inputCls(tried && !!rateErrs[i] && !r.item_code)}`} value={r.item_code}
                              onChange={(e) => setRates(rates.map((x, k) => (k === i ? { ...x, item_code: e.target.value } : x)))}>
                              <option value="">Select item</option>
                              {items.map((o) => <option key={String(o.value)} value={String(o.value)}>{o.label}</option>)}
                            </select>
                            <input type="number" min={0} step="0.01" placeholder="Rate ₹" className={`${inputCls(tried && !!rateErrs[i] && !!r.item_code)} !w-28 flex-shrink-0`} value={r.rate}
                              onChange={(e) => setRates(rates.map((x, k) => (k === i ? { ...x, rate: e.target.value } : x)))} />
                            <button type="button" aria-label="Remove" className="text-exit p-2 rounded-xl hover:bg-[#fdecec]"
                              onClick={() => setRates(rates.length > 1 ? rates.filter((_, k) => k !== i) : [{ item_code: "", rate: "" }])}><Trash2 size={17} /></button>
                          </div>
                          {(tried || r.item_code || r.rate) && rateErrs[i] && <p className="mt-1 text-[12.5px] text-exit">{rateErrs[i]}</p>}
                        </div>
                      ))}
                      <button type="button" className="text-[15px] font-semibold text-b600 dark:text-b300 flex items-center gap-1 pt-1"
                        onClick={() => setRates([...rates, { item_code: "", rate: "" }])}><Plus size={15} /> Add item</button>
                    </div>
                    <p className={`sm:col-span-2 ${infoBox}`}>
                      Local suppliers need no GST, bank or documents and become Active immediately.
                    </p>
                  </>)}
                </div>
              </div>
            </div>

            {/* ───────── footer ───────── */}
            <div className="flex gap-2 justify-end pt-1">
              <Button variant="print" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button variant="save" disabled={busy} onClick={submit}>
                {busy ? <><Loader2 size={15} className="mr-1.5 animate-spin" />Please wait…</>
                  : mode === "link" ? "Create & send link" : mode === "full" ? "Continue" : "Save supplier"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default AddVendorDialog;