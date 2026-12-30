"use client";
import React, { useEffect, useState } from "react";
import { Repeat, Loader2, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog2";
import { Button } from "@/components/ui/button";
import { Opt, Reorder } from "./VendorSections";

const CHIPS: [number, string][] = [[1, "Daily"], [7, "Weekly"], [15, "Every 15 days"], [20, "Every 20 days"], [30, "Monthly"]];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const inp = "w-full h-11 rounded-xl border-[1.5px] border-[#b5bfcb] dark:border-[#334155] px-3.5 text-[15px] bg-white dark:bg-[#1e293b] focus:outline-none focus:border-b600 focus:ring-2 focus:ring-[#2563eb]/25";
const lbl = "block text-[12.5px] font-bold uppercase tracking-wide text-header dark:text-[#cbd5e1] mb-1.5";

interface Props {
  open: boolean; onClose: () => void; busy: boolean;
  itemName: string; uom: string; moq?: number | string;
  plan?: Reorder; branches: Opt[]; defaultBranch?: string;
  onSave: (p: { qty: number; freq_days: number; loc_code: string; next_date: string; active: boolean }) => void;
  onRemove: () => void;
}

const ReorderDialog = ({ open, onClose, busy, itemName, uom, moq, plan, branches, defaultBranch, onSave, onRemove }: Props) => {
  const [qty, setQty] = useState("");
  const [days, setDays] = useState("7");
  const [loc, setLoc] = useState("");
  const [next, setNext] = useState(today());
  const [active, setActive] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!open) return;
    setErr("");
    setQty(plan ? String(plan.qty) : Number(moq) > 1 ? String(moq) : "1");
    setDays(plan ? String(plan.freq_days) : "7");
    setLoc(plan?.loc_code ? String(plan.loc_code) : defaultBranch || (branches.length === 1 ? String(branches[0].value) : ""));
    setNext(plan?.next_date || today());
    setActive(plan ? plan.active : true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, plan]);

  const submit = () => {
    if (!(Number(qty) > 0)) return setErr("Enter quantity above 0");
    const d = Number(days);
    if (!Number.isInteger(d) || d < 1 || d > 365) return setErr("Frequency must be 1 to 365 days");
    if (!loc) return setErr("Select the branch to deliver to");
    if (!next) return setErr("Select the first order date");
    setErr("");
    onSave({ qty: Number(qty), freq_days: d, loc_code: loc, next_date: next, active });
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-[560px] max-h-[92vh] overflow-y-auto p-0 rounded-2xl">
        <DialogHeader className="px-6 pt-6 pb-5 bg-gradient-to-r from-header to-b600 rounded-t-2xl text-left space-y-0">
          <div className="flex items-center gap-4">
            <span className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0"><Repeat size={24} className="text-white" /></span>
            <div className="min-w-0">
              <DialogTitle className="text-xl text-white truncate">Delivery reordering</DialogTitle>
              <DialogDescription className="text-[14px] text-white/80 truncate">{itemName}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="p-6 space-y-5">
          <p className="text-[13.5px] text-[#64748b]">Set how much and how often. When it is due, the purchase order is pre-filled for you.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={lbl}>Minimum order quantity <span className="text-exit">*</span></label>
              <input type="number" min={0} step="any" className={inp} value={qty} onChange={(e) => setQty(e.target.value)} />
              <p className="mt-1 text-[12.5px] text-[#64748b]">{uom || "units"} per order</p>
            </div>
            <div>
              <label className={lbl}>Deliver to <span className="text-exit">*</span></label>
              <select className={inp} value={loc} onChange={(e) => setLoc(e.target.value)}>
                <option value="">Select branch</option>
                {branches.map((b) => <option key={String(b.value)} value={String(b.value)}>{b.label}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className={lbl}>Frequency <span className="text-exit">*</span></label>
            <div className="flex flex-wrap gap-2">
              {CHIPS.map(([d, l]) => (
                <button key={d} type="button" onClick={() => setDays(String(d))}
                  className={`px-3.5 py-2 rounded-xl text-[14px] font-semibold border transition ${Number(days) === d ? "bg-header text-white border-header" : "bg-white dark:bg-[#1e293b] text-[#475569] dark:text-[#cbd5e1] border-[#d5dde8] dark:border-[#334155] hover:border-b600"}`}>{l}</button>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2">
              <span className="text-[14px] text-[#475569] dark:text-[#cbd5e1]">Or every</span>
              <input type="number" min={1} max={365} className={`${inp} !w-28`} value={days} onChange={(e) => setDays(e.target.value)} />
              <span className="text-[14px] text-[#475569] dark:text-[#cbd5e1]">days</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div>
              <label className={lbl}>First order date <span className="text-exit">*</span></label>
              <input type="date" className={inp} value={next} onChange={(e) => setNext(e.target.value)} />
            </div>
            <label className="flex items-center gap-2 text-[15px] font-medium h-11 cursor-pointer select-none">
              <input type="checkbox" className="w-4 h-4 accent-[#193A69]" checked={active} onChange={(e) => setActive(e.target.checked)} /> Active (untick to pause)
            </label>
          </div>

          {err && <p className="text-[13.5px] text-exit">{err}</p>}

          <div className="flex gap-2 justify-end pt-1">
            {plan && <Button variant="print" disabled={busy} onClick={onRemove}><Trash2 size={15} className="mr-1.5" />Remove</Button>}
            <Button variant="print" onClick={onClose}>Cancel</Button>
            <Button variant="save" disabled={busy} onClick={submit}>{busy ? <><Loader2 size={15} className="mr-1.5 animate-spin" />Please wait…</> : "OK"}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ReorderDialog;