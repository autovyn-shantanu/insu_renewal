"use client";
import React, { useEffect, useState } from "react";
import { Link2, Copy, Check, MessageCircle, Mail, ExternalLink, AlertTriangle, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog2";
import { Button } from "@/components/ui/button";
import { TONE } from "./VendorSections";

type Channel = "whatsapp" | "email";
interface Props {
  open: boolean; onOpenChange: (o: boolean) => void; busy: boolean;
  link: string; expired: boolean; mobile?: string; email?: string;
  canResend: boolean;        // creator
  canOpenView: boolean;      // user right 24.1.3
  onResend: (c: Channel) => void; onOpenView: () => void;
}

const FormLinkDialog = ({ open, onOpenChange, busy, link, expired, mobile, email, canResend, canOpenView, onResend, onOpenView }: Props) => {
  const [copied, setCopied] = useState(false);
  const [channel, setChannel] = useState<Channel>("whatsapp");
  useEffect(() => { if (open) { setCopied(false); setChannel(mobile ? "whatsapp" : "email"); } }, [open, mobile]);

  const copy = () => { navigator.clipboard?.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 1500); };
  const chBtn = (k: Channel, Icon: any, label: string, val?: string) => (
    <button type="button" disabled={!val} onClick={() => setChannel(k)}
      className={`flex-1 flex flex-col items-center justify-center py-2 rounded-xl text-[14px] font-semibold transition disabled:opacity-40 ${channel === k ? "bg-header text-white shadow" : "text-[#475569] dark:text-[#cbd5e1] hover:bg-white dark:hover:bg-[#0f172a]"}`}>
      <span className="flex items-center gap-2"><Icon size={16} />{label}</span>
      <span className="text-[12px] font-normal opacity-80">{val || "not saved"}</span>
    </button>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[600px] max-h-[92vh] overflow-y-auto p-0 rounded-2xl">
        <DialogHeader className="px-6 pt-6 pb-5 bg-gradient-to-r from-header to-b600 rounded-t-2xl text-left space-y-0">
          <div className="flex items-center gap-4">
            <span className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center shrink-0"><Link2 size={24} className="text-white" /></span>
            <div>
              <DialogTitle className="text-xl text-white">Vendor form link</DialogTitle>
              <DialogDescription className="text-[14px] text-white/80">Copy, resend, or fill the form as the vendor</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="p-6 space-y-5">
          {expired && (
            <div className={`flex items-start gap-3 rounded-xl p-3.5 text-[14px] ${TONE.yellow}`}>
              <AlertTriangle size={18} className="mt-0.5 shrink-0" /><div>This link has expired. Use <b>Resend</b> to give the vendor a fresh 15-day link.</div>
            </div>
          )}

          <div>
            <div className="text-[12.5px] font-bold uppercase tracking-wide text-header dark:text-[#cbd5e1] mb-1.5">Registration link</div>
            <div className="flex gap-2">
              <input readOnly value={link} onFocus={(e) => e.target.select()} className="w-full h-11 rounded-xl border-[1.5px] border-[#b5bfcb] dark:border-[#334155] px-3.5 text-[13px] bg-white dark:bg-[#1e293b]" />
              <Button variant="print" className="h-11" onClick={copy}>{copied ? <Check size={15} /> : <Copy size={15} />}</Button>
            </div>
          </div>

          {canResend && (
            <div>
              <div className="text-[12.5px] font-bold uppercase tracking-wide text-header dark:text-[#cbd5e1] mb-1.5">Resend through</div>
              <div className="flex gap-1 p-1 rounded-xl bg-off dark:bg-[#1e293b] border border-[#d5dde8] dark:border-[#334155]">
                {chBtn("whatsapp", MessageCircle, "WhatsApp", mobile)}{chBtn("email", Mail, "Email", email)}
              </div>
              <Button variant="save" className="mt-3" disabled={busy || !(channel === "whatsapp" ? mobile : email)} onClick={() => onResend(channel)}>
                {busy ? <><Loader2 size={15} className="mr-1.5 animate-spin" />Please wait…</> : "Resend link"}
              </Button>
            </div>
          )}

          {canOpenView && !expired && (
            <div className="rounded-2xl border border-[#d5dde8] dark:border-[#334155] bg-off dark:bg-[#1e293b] p-4">
              <div className="font-bold text-[15px] text-header dark:text-white">Open with vendor view</div>
              <p className="text-[13px] text-[#64748b] mt-0.5 mb-3">Opens the same form the vendor sees, inside this window. Use it to fill the form on the vendor&apos;s behalf (for example over a phone call).</p>
              <Button variant="print" onClick={onOpenView}><ExternalLink size={15} className="mr-1.5" />Open vendor view</Button>
            </div>
          )}

          <div className="flex justify-end"><Button variant="print" onClick={() => onOpenChange(false)}>Close</Button></div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default FormLinkDialog;