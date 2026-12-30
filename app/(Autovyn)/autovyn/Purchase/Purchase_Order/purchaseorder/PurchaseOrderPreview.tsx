"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import axios from "axios";
import { ArrowLeft, Check, Eye, Printer, X } from "lucide-react";

// Same page se print: hidden iframe, koi naya tab nahi
export const printHtml = (head: string, body: string) => {
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  document.body.appendChild(frame);

  frame.onload = () => {
    const win = frame.contentWindow!;
    if (!win.document.body.childElementCount) return;
    win.onafterprint = () => frame.remove();
    // font aur style load hone ka wait
    setTimeout(() => {
      win.focus();
      win.print();
    }, 300);
  };

  const doc = frame.contentDocument!;
  doc.open();
  doc.write(
    `<!doctype html><html><head><meta charset="utf-8"><base href="${document.baseURI}">${head}</head><body>${body}</body></html>`,
  );
  doc.close();
};

type Props = {
  user: any;
  master: any;
  items: any[];
  lines: { gross: number; discount: number; taxable: number; gst: number }[];
  totals: {
    subTotal: number;
    discount: number;
    gst: number;
    roundOff: number;
    grandTotal: number;
    words: string;
  };
  branch: any;
  branchName: string;
  departmentName: string;
  vendor: any;
  terms: string;
  onClose: () => void;
};

const num = (n: number) =>
  n.toLocaleString("en-IN", { maximumFractionDigits: 2 });

const money = (n: number) =>
  `₹ ${n.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const showDate = (date: string) =>
  date
    ? new Date(`${String(date).slice(0, 10)}T00:00:00`).toLocaleDateString(
      "en-GB",
    )
    : "—";

const Heading = ({ children }: { children: React.ReactNode }) => (
  <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-[#1f4e89]">
    {children}
  </p>
);

const Signature = ({
  mark,
  name,
  role,
}: {
  mark?: React.ReactNode;
  name: string;
  role: string;
}) => (
  <div>
    <div className="flex h-[56px] flex-col items-center justify-end border-b border-[#9aa4b8] pb-1">
      {mark}
    </div>
    <p className="mt-1.5 text-[10px] font-bold">{name}</p>
    <p className="text-[9.5px] text-[#5b6478]">{role}</p>
  </div>
);

const PurchaseOrderPreview = ({
  user,
  master,
  items,
  lines,
  totals,
  branch,
  branchName,
  departmentName,
  vendor,
  terms,
  onClose,
}: Props) => {
  const sheetRef = useRef<HTMLDivElement>(null);
  const [submitting, setSubmitting] = useState(false);

  const tranId = master?.TRAN_ID || master?.UTD || master?.id;
  const docNo = master?.DOC_NO;

  const handleSubmitForApproval = async () => {
    if (!tranId && !docNo) return;
    setSubmitting(true);
    try {
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Purchase/submitDraftPO`,
        {
          TRAN_ID: tranId,
          DOC_NO: docNo,
          MODIFIED_BY: user?.id || user?.EMPCODE,
        },
        {
          headers: {
            compcode: user?.Comp_Code,
            name: user?.name || "",
          },
        },
      );
      if (res.data?.Status) {
        alert("Draft PO submitted for approval successfully.");
        onClose();
        window.location.reload();
      } else {
        alert(res.data?.Message || "Failed to submit draft PO");
      }
    } catch (error: any) {
      console.error("Submit Draft PO Error:", error.response?.data || error);
      alert(error.response?.data?.Message || "Error submitting draft PO");
    } finally {
      setSubmitting(false);
    }
  };
  const areaRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);

  // Poora page bina scroll ke dikhe
  useLayoutEffect(() => {
    const fit = () => {
      const sheet = sheetRef.current;
      if (!sheet) return;
      const height = window.innerHeight - 175; // header + footer + padding
      const width = (areaRef.current?.clientWidth || 760) - 40;
      setZoom(
        Math.max(
          0.5,
          Math.min(1, height / sheet.offsetHeight, width / sheet.offsetWidth),
        ),
      );
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [items, terms]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const company = user?.Comp_Name || "";
  const approved = [2, 6, 7].includes(Number(master.DOC_STATUS));

  const watermark = approved
    ? ""
    : Number(master.DOC_STATUS) === 1
      ? "PENDING"
      : "DRAFT";

  const preparedBy = master.CREATED_BY || user?.name || "";
  const deliverBy = items
    .map((d) => d.EXPECTED_DATE)
    .filter(Boolean)
    .sort()
    .pop();

  const print = () => {
    if (!sheetRef.current) return;
    const styles = Array.from(
      document.querySelectorAll('style, link[rel="stylesheet"]'),
    )
      .map((node) => node.outerHTML)
      .join("");

    printHtml(
      `<title>${String(master.DOC_NO || "Purchase Order").replace(/[<>&]/g, "")}</title>${styles}
       <style>
         @page { size: A4 portrait; margin: 8mm; }
         html, body { background:#fff !important; margin:0; }
         * { -webkit-print-color-adjust:exact; print-color-adjust:exact; }
         .po-sheet { width:100% !important; box-shadow:none !important; padding:0 !important; }
         tr { page-break-inside:avoid; }
       </style>`,
      sheetRef.current.outerHTML,
    );
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-3 font-[Inter,system-ui,sans-serif]"
      role="dialog"
      aria-modal="true"
    >
      <div className="flex max-h-full w-full max-w-[820px] flex-col overflow-hidden rounded-[14px] bg-white shadow-2xl">
        {/* DIALOG HEADER */}
        <div className="flex items-center justify-between gap-3 border-b border-[#e3e8ef] px-5 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1 rounded-[8px] border border-[#cfd6e2] px-3 py-1.5 text-[12.5px] font-semibold"
            >
              <ArrowLeft size={14} /> Back
            </button>
            <p className="flex items-center gap-2 text-[14px] font-bold text-[#171c2c]">
              <Eye size={16} />
              Vendor copy – {master.DOC_NO || "New order"}
              <span className="text-[12px] font-normal text-[#5b6478]">
                · exactly what the vendor receives
              </span>
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="rounded-[8px] border border-[#cfd6e2] p-2"
          >
            <X size={16} />
          </button>
        </div>

        {/* SHEET */}
        <div ref={areaRef} className="overflow-auto bg-[#e9edf4] p-5">
          <div className="mx-auto w-[720px]" style={{ zoom }}>
            <div
              ref={sheetRef}
              className="po-sheet relative mx-auto w-[720px] bg-white p-8 text-[10.5px] leading-relaxed text-[#171c2c] shadow-lg"
            >
              {watermark && (
                <div
                  className="pointer-events-none absolute inset-x-0 top-[290px] text-center text-[96px] font-extrabold tracking-widest"
                  style={{
                    color: "rgba(220, 38, 38, 0.09)",
                    transform: "rotate(-28deg)",
                  }}
                >
                  {watermark}
                </div>
              )}

              {/* COMPANY + PO INFO */}
              <div className="flex justify-between gap-4 border-b-2 border-[#171c2c] pb-4">
                <div className="flex gap-3">
                  {company && (
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-[#1f4e89] text-[16px] font-bold text-white">
                      {company
                        .split(" ")
                        .map((w: string) => w[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()}
                    </span>
                  )}
                  <div>
                    <p className="text-[16px] font-bold text-[#1f4e89]">
                      {company}
                    </p>
                    <p className="text-[#5b6478]">{user?.Comp_Address}</p>
                    <p className="text-[#5b6478]">
                      {[
                        user?.Comp_Gst && `GSTIN: ${user.Comp_Gst}`,
                        user?.Comp_Phone,
                        user?.Comp_Email,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="inline-block rounded-[5px] bg-[#1f4e89] px-3 py-1 text-[13px] font-bold tracking-wide text-white">
                    PURCHASE ORDER
                  </p>
                  <div className="mt-2 grid grid-cols-[auto_auto] justify-end gap-x-4">
                    <span className="text-[#5b6478]">PO No.</span>
                    <b>{master.DOC_NO || "—"}</b>
                    <span className="text-[#5b6478]">PO Date</span>
                    <span>{showDate(master.DOC_DATE)}</span>
                    <span className="text-[#5b6478]">Deliver by</span>
                    <span>{showDate(deliverBy)}</span>
                    <span className="text-[#5b6478]">Payment</span>
                    <span>{master.PAYMENT_TERMS || "—"}</span>
                  </div>
                </div>
              </div>

              {/* VENDOR + SHIP TO */}
              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-[7px] border border-[#dbe2ee] p-3">
                  <Heading>Vendor / Supplier</Heading>
                  <p className="text-[11.5px] font-bold">
                    {master.VENDOR_NAME || "—"}
                  </p>
                  {vendor?.VENDOR_CODE && <p>Vendor code {vendor.VENDOR_CODE}</p>}
                  <p>{master.VENDOR_ADDRESS}</p>
                  {master.VENDOR_GSTIN && (
                    <p>
                      GSTIN: <b>{master.VENDOR_GSTIN}</b>
                    </p>
                  )}
                  <p>
                    {[master.VENDOR_CONTACT_NAME, master.VENDOR_MOBILE]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  <p>{master.VENDOR_EMAIL}</p>
                </div>
                <div className="rounded-[7px] border border-[#dbe2ee] p-3">
                  <Heading>Ship to / Deliver at</Heading>
                  <p className="text-[11.5px] font-bold">{branchName || "—"}</p>
                  <p>{branch?.address}</p>
                  {branch?.contact && <p>Contact: {branch.contact}</p>}
                  {departmentName && <p>Department: {departmentName}</p>}
                </div>
              </div>

              {/* ITEMS */}
              <table className="mt-3 w-full border-collapse text-[10px]">
                <thead className="bg-[#eef2f9] text-[9px] uppercase">
                  <tr>
                    {["#", "Item & description", "HSN/SAC", "Qty", "UOM", "Rate (₹)", "Disc %", "GST %", "Amount (₹)", "Deliver by"].map(
                      (h) => (
                        <th key={h} className="border border-[#dbe2ee] px-1.5 py-1.5 text-left">
                          {h}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {items.map((d, i) => (
                    <tr key={i}>
                      {[
                        i + 1,
                        <b key="item">{d.ITEM_DESC || d.ITEM_NAME}</b>,
                        d.HSN_CODE,
                        num(Number(d.ORDER_QTY) || 0),
                        d.UOM,
                        num(Number(d.RATE) || 0),
                        Number(d.DISC_PERCENT) || 0,
                        Number(d.GST_PERCT) || 0,
                        <b key="amount">{num(lines[i].taxable)}</b>,
                        showDate(d.EXPECTED_DATE),
                      ].map((cell, j) => (
                        <td key={j} className="border border-[#dbe2ee] px-1.5 py-1.5">
                          {cell}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* WORDS + TOTALS */}
              <div className="mt-3 flex justify-between gap-5">
                <div>
                  <Heading>Amount in words</Heading>
                  <p className="font-bold">Rupees {totals.words} only</p>
                  <div className="mt-3">
                    <Heading>Please note</Heading>
                    <p className="text-[#5b6478]">
                      Quote PO no. <b>{master.DOC_NO}</b> on invoice, delivery
                      challan and every package.
                    </p>
                  </div>
                </div>
                <div className="w-[220px] shrink-0 rounded-[7px] bg-[#f1f5fc] p-3">
                  {[
                    ["Sub total", money(totals.subTotal)],
                    ...(totals.discount
                      ? [["Discount", `– ${money(totals.discount)}`]]
                      : []),
                    ["Taxable value", money(totals.subTotal - totals.discount)],
                    ["GST", money(totals.gst)],
                    ["Round off", totals.roundOff.toFixed(2)],
                  ].map(([label, value]) => (
                    <div key={label} className="flex justify-between py-0.5">
                      <span className="text-[#5b6478]">{label}</span>
                      <span>{value}</span>
                    </div>
                  ))}
                  <div className="mt-1.5 flex justify-between border-t-2 border-[#1f4e89] pt-1.5 text-[12.5px] font-bold text-[#1f4e89]">
                    <span>Grand Total</span>
                    <span>{money(totals.grandTotal)}</span>
                  </div>
                </div>
              </div>

              {/* TERMS */}
              <div className="mt-4 border-t border-dashed border-[#cfd6e2] pt-3">
                <Heading>Terms &amp; Conditions</Heading>
                <p className="whitespace-pre-line">{terms}</p>
              </div>

              {/* SIGNATURES */}
              <div className="mt-4 break-inside-avoid">
                <Heading>Approvals &amp; Signatures</Heading>
                <div className="grid grid-cols-4 gap-3">
                  <Signature
                    mark={
                      <>
                        <span className="text-[18px] italic text-[#1f3a6e] [font-family:'Caveat','Segoe_Script',cursive]">
                          {preparedBy}
                        </span>
                        <span className="self-start text-[8.5px] text-[#1f4e89]">
                          Prepared {showDate(master.DOC_DATE)}
                        </span>
                      </>
                    }
                    name={preparedBy}
                    role="Prepared by"
                  />
                  <Signature
                    mark={
                      <span className="self-start text-[8.5px] text-[#5b6478]">
                        {approved ? "Approved" : "Waiting"}
                      </span>
                    }
                    name={master.APPR_1_CODE || "Purchase Head"}
                    role="L1 · Purchase Head"
                  />
                  <Signature
                    mark={
                      <span className="mb-4 text-[9px] font-semibold text-[#1f4e89]">
                        Stamp after final approval
                      </span>
                    }
                    name={`For ${company}`}
                    role="Authorised signatory"
                  />
                  <Signature
                    name={`For ${master.VENDOR_NAME || "Vendor"}`}
                    role="Vendor acceptance (sign & stamp)"
                  />
                </div>
              </div>

              <p className="mt-4 border-t border-[#e3e8ef] pt-2 text-center text-[8.5px] text-[#7c8598]">
                {approved
                  ? "This purchase order is system generated and digitally approved by the persons named above."
                  : "This purchase order is not yet approved."}
                {company && ` · ${company}`}
              </p>
            </div>
          </div>
        </div>

        {/* DIALOG FOOTER */}
        <div className="flex justify-end gap-2 border-t border-[#e3e8ef] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-[8px] border border-[#cfd6e2] px-4 py-2 text-[13px] font-semibold"
          >
            Close
          </button>
          {Number(master.DOC_STATUS) === 0 && (tranId || docNo) && (
            <button
              type="button"
              onClick={handleSubmitForApproval}
              disabled={submitting}
              style={{ backgroundColor: "#059669" }}
              className="flex items-center gap-2 rounded-[8px] px-4 py-2 text-[13px] font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              <Check size={15} />
              {submitting ? "Submitting..." : "Submit for Approval"}
            </button>
          )}
          <button
            type="button"
            onClick={print}
            className="flex items-center gap-2 rounded-[8px] bg-[#1f4e89] px-4 py-2 text-[13px] font-semibold text-white"
          >
            <Printer size={15} /> Print / Save as PDF
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default PurchaseOrderPreview;