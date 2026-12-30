"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import Swal from "sweetalert2";
import * as XLSX from "xlsx";
import {
  ArrowLeft,
  Check,
  Download,
  Edit3,
  Eye,
  Printer,
  Send,
} from "lucide-react";
import { useCurrentUser } from "@/app/hooks/use-current-user";

interface PoItem {
  SR_NO?: number;
  ITEM_ID?: number | string;
  ITEM_CODE?: string;
  ITEM_NAME?: string;
  ITEM_DESC?: string;
  HSN_CODE?: string;
  ORDER_QTY?: number;
  UOM?: string;
  RATE?: number;
  DISCOUNT?: number;
  GST_PERCT?: number;
  TAXABLE_AMOUNT?: number;
  GST_AMOUNT?: number;
  TOTAL_AMOUNT?: number;
  EXPECTED_DATE?: string;
}

interface PoRecord {
  TRAN_ID: number;
  DOC_NO?: string;
  DOC_DATE?: string;
  EXPECTED_DELIVERY_DATE?: string;
  PAYMENT_TERMS?: string;
  DOC_STATUS?: number;
  VENDOR_NAME?: string;
  VENDOR_CODE?: string;
  VENDOR_ADDRESS?: string;
  VENDOR_GSTIN?: string;
  VENDOR_CONTACT_NAME?: string;
  VENDOR_MOBILE?: string;
  VENDOR_EMAIL?: string;
  BRANCH_NAME?: string;
  LOC_NAME?: string;
  DEPARTMENT_NAME?: string;
  Comp_Name?: string;
  Comp_Add1?: string;
  Comp_Add2?: string;
  Comp_Add3?: string;
  Comp_City?: string;
  Comp_State?: string;
  Comp_GSTIN?: string;
  NET_AMOUNT?: number;
  REMARK?: string;
  CREATED_BY?: string;
  CREATED_AT?: string;
  ITEMS?: PoItem[];
}

function formatDate(val?: string) {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  return d.toLocaleDateString("en-GB");
}

function formatCurrency(val?: number) {
  const num = Number(val || 0);
  return `₹ ${num.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function numberToWords(num: number): string {
  const ones = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];

  const convertBelowThousand = (n: number): string => {
    if (n === 0) return "";
    if (n < 20) return ones[n];
    if (n < 100)
      return `${tens[Math.floor(n / 10)]}${n % 10 ? " " + ones[n % 10] : ""}`;
    return `${ones[Math.floor(n / 100)]} Hundred${
      n % 100 ? " " + convertBelowThousand(n % 100) : ""
    }`;
  };

  const integerPart = Math.round(Number(num || 0));
  if (integerPart === 0) return "Rupees Zero only";

  const crore = Math.floor(integerPart / 10000000);
  const lakh = Math.floor((integerPart % 10000000) / 100000);
  const thousand = Math.floor((integerPart % 100000) / 1000);
  const rest = integerPart % 1000;

  const parts: string[] = [];
  if (crore) parts.push(`${convertBelowThousand(crore)} Crore`);
  if (lakh) parts.push(`${convertBelowThousand(lakh)} Lakh`);
  if (thousand) parts.push(`${convertBelowThousand(thousand)} Thousand`);
  if (rest) parts.push(convertBelowThousand(rest));

  return `Rupees ${parts.join(" ")} only`;
}

export default function PoPreview({
  tranId,
  onBack,
  viewOnly = false,
}: {
  tranId: string;
  onBack: () => void;
  viewOnly?: boolean;
}) {
  const router = useRouter();
  const user = useCurrentUser();

  const [po, setPo] = useState<PoRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!tranId || !user?.Comp_Code) return;
    const fetchPo = async () => {
      try {
        setLoading(true);
        const res = await axios.post(
          `${process.env.NEXT_PUBLIC_URL}/Purchase/getPurchaseOrderView?TRAN_ID=${tranId}`,
          {},
          {
            headers: {
              compcode: user.Comp_Code,
              name: user.name || "",
            },
          },
        );
        const payload = res.data?.Data || res.data?.Result || res.data?.data;
        if (payload?.PO_MST) {
          setPo({
            ...payload.PO_MST,
            ITEMS: payload.PO_DTL || [],
          });
        } else {
          const list = Array.isArray(payload) ? payload : [];
          const matched =
            list.find((r: any) => String(r.TRAN_ID) === String(tranId)) ||
            list[0] ||
            null;
          setPo(matched);
        }
      } catch (err) {
        console.error("PO Preview fetch error:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchPo();
  }, [tranId, user?.Comp_Code, user?.name]);

  const items = useMemo(
    () => po?.ITEMS || (po as any)?.PO_DTL || (po as any)?.items || [],
    [po],
  );

  const totals = useMemo(() => {
    let subTotal = 0;
    let taxableValue = 0;
    let gstTotal = 0;

    for (const it of items) {
      const qty = Number(it.ORDER_QTY || 0);
      const rate = Number(it.RATE || 0);
      const disc = Number(it.DISCOUNT || 0);
      const gstPct = Number(it.GST_PERCT || 0);

      const lineBase = qty * rate;
      const lineTaxable =
        Number(it.TAXABLE_AMOUNT || 0) > 0
          ? Number(it.TAXABLE_AMOUNT)
          : lineBase - (lineBase * disc) / 100;
      const lineGst =
        Number(it.GST_AMOUNT || 0) > 0
          ? Number(it.GST_AMOUNT)
          : (lineTaxable * gstPct) / 100;

      subTotal += lineTaxable;
      taxableValue += lineTaxable;
      gstTotal += lineGst;
    }

    const rawGrand = taxableValue + gstTotal;
    const grandTotal = Number(po?.NET_AMOUNT || rawGrand);
    const roundOff = Number((grandTotal - rawGrand).toFixed(2));

    return { subTotal, taxableValue, gstTotal, roundOff, grandTotal };
  }, [items, po?.NET_AMOUNT]);

  const handleExportExcel = () => {
    if (!po) return;
    const rows = items.map((it, idx) => ({
      "#": idx + 1,
      "Item Name": it.ITEM_NAME || "",
      "Item Code": it.ITEM_CODE || "",
      "HSN/SAC": it.HSN_CODE || "",
      Qty: Number(it.ORDER_QTY || 0),
      UOM: it.UOM || "",
      Rate: Number(it.RATE || 0),
      "Disc %": Number(it.DISCOUNT || 0),
      "GST %": Number(it.GST_PERCT || 0),
      Amount: Number(it.TOTAL_AMOUNT || 0),
      "Deliver By": formatDate(it.EXPECTED_DATE || po.EXPECTED_DELIVERY_DATE),
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "PurchaseOrder");
    XLSX.writeFile(wb, `${po.DOC_NO || `PO_${po.TRAN_ID}`}.xlsx`);
  };

  const handleSubmitForApproval = async () => {
    if (!po) return;
    try {
      setSubmitting(true);
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Purchase/submitDraftPO`,
        {
          TRAN_ID: Number(po.TRAN_ID),
        },
        {
          headers: {
            compcode: user?.Comp_Code,
            name: user?.name || "",
          },
        },
      );
      if (res.data?.Status) {
        Swal.fire({
          icon: "success",
          title: "Success",
          text: res.data?.Message || "PO submitted for approval successfully",
        });
        setPo((prev) => (prev ? { ...prev, DOC_STATUS: 1 } : prev));
      } else {
        Swal.fire({
          icon: "error",
          title: "Error",
          text: res.data?.Message || "Failed to submit PO for approval",
        });
      }
    } catch (err: any) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text:
          err?.response?.data?.Message ||
          err?.message ||
          "Error submitting PO for approval",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const isDraft = !po?.DOC_STATUS || po.DOC_STATUS === 0;
  const isPendingApproval = po?.DOC_STATUS === 1;
  const statusLabel =
    po?.DOC_STATUS === 2
      ? "Approved"
      : isPendingApproval
      ? "Pending Approval"
      : "Draft";

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-sm text-slate-500">
        Loading Purchase Order preview...
      </div>
    );
  }

  if (!po) {
    return (
      <div className="p-6">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft size={16} /> Back
        </button>
        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Purchase Order not found.
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f6f9] p-4 md:p-6 dark:bg-[#0f172a]">
      <style jsx global>{`
        @media print {
          @page {
            size: A4;
            margin: 10mm;
          }
          body * {
            visibility: hidden !important;
          }
          .po-print-area,
          .po-print-area * {
            visibility: visible !important;
          }
          .po-print-area {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
          }
          .po-print-table-wrap {
            overflow: visible !important;
          }
        }
      `}</style>
      {/* TOP BAR */}
      <div className="mx-auto mb-5 flex max-w-7xl flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <div className="mb-1 flex items-center gap-2 text-xs text-slate-500">
            <button
              onClick={onBack}
              className="inline-flex items-center gap-1 rounded-md border bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100"
              style={{ borderColor: "#e2e8f0" }}
            >
              <ArrowLeft size={14} /> Back
            </button>
            <span>Purchase Orders</span>
            <span>&rsaquo;</span>
            <span className="font-medium text-slate-700">
              {po.DOC_NO || `PO/${po.TRAN_ID}`}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              {po.DOC_NO || `PO/${po.TRAN_ID}`}
            </h1>
            <span
              className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
              style={
                isPendingApproval
                  ? { backgroundColor: "#fef3c7", color: "#b45309" }
                  : po.DOC_STATUS === 2
                  ? { backgroundColor: "#dcfce7", color: "#15803d" }
                  : { backgroundColor: "#e2e8f0", color: "#334155" }
              }
            >
              • {statusLabel}
            </span>
          </div>

          <p className="mt-0.5 text-xs text-slate-500">
            {po.VENDOR_NAME || "Vendor"} &middot; {formatDate(po.DOC_DATE)} &middot;{" "}
            {formatCurrency(totals.grandTotal)} &middot; created from Suggested order
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d3f72] px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#16325c]"
          >
            <Eye size={14} /> Print Preview
          </button>
          <button
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 rounded-lg border bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            style={{ borderColor: "#e2e8f0" }}
          >
            <Download size={14} /> Excel
          </button>
          {!viewOnly && isDraft && (
            <>
              <button
                onClick={() =>
                  router.push(
                    `/autovyn/Purchase/Purchase_Order/purchaseorder?TRAN_ID=${po.TRAN_ID}&from=suggested_preview`,
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-lg border bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
                style={{ borderColor: "#e2e8f0" }}
              >
                <Edit3 size={14} /> Edit
              </button>
              <button
                onClick={handleSubmitForApproval}
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d3f72] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#16325c] disabled:opacity-60"
              >
                <Check size={14} /> {submitting ? "Submitting..." : "Submit for Approval"}
              </button>
            </>
          )}
        </div>
      </div>

      {/* MAIN CONTENT */}
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT: PO DOCUMENT */}
        <div
          className="po-print-area relative overflow-hidden rounded-xl border bg-white p-6 shadow-sm md:p-8 lg:col-span-9"
          style={{ borderColor: "#e2e8f0" }}
        >
          {(isDraft || isPendingApproval) && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <span
                className="select-none text-7xl font-extrabold tracking-widest md:text-8xl"
                style={{
                  transform: "rotate(-25deg)",
                  color: "rgba(239, 68, 68, 0.09)",
                }}
              >
                {isPendingApproval ? "NOT APPROVED" : "DRAFT"}
              </span>
            </div>
          )}

          {/* DOCUMENT HEADER */}
          <div
            className="flex flex-wrap items-start justify-between gap-4 border-b pb-5"
            style={{ borderColor: "#e2e8f0" }}
          >
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#1d3f72] text-sm font-bold text-white">
                PO
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {po.Comp_Name || po.BRANCH_NAME || po.LOC_NAME || "Company"}
                </h2>
                <p className="text-xs text-slate-500">
                  {[po.Comp_Add1, po.Comp_Add2, po.Comp_Add3, po.Comp_City, po.Comp_State]
                    .filter(Boolean)
                    .join(", ") || "Purchase Order Document"}
                </p>
                {po.Comp_GSTIN && (
                  <p className="text-[11px] text-slate-500">
                    GSTIN: <span className="font-medium text-slate-700">{po.Comp_GSTIN}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="text-right">
              <span className="inline-block rounded-md bg-[#1d3f72] px-3 py-1 text-xs font-bold tracking-wide text-white">
                PURCHASE ORDER
              </span>
              <div className="mt-2 space-y-0.5 text-xs text-slate-600">
                <div>
                  <span className="text-slate-400">PO No.</span>{" "}
                  <span className="font-semibold text-slate-800">
                    {po.DOC_NO || `PO/${po.TRAN_ID}`}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400">PO Date</span>{" "}
                  <span className="font-medium text-slate-800">
                    {formatDate(po.DOC_DATE)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400">Deliver by</span>{" "}
                  <span className="font-medium text-slate-800">
                    {formatDate(po.EXPECTED_DELIVERY_DATE)}
                  </span>
                </div>
                {po.PAYMENT_TERMS && (
                  <div>
                    <span className="text-slate-400">Payment</span>{" "}
                    <span className="font-medium text-slate-800">
                      {po.PAYMENT_TERMS}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* VENDOR & SHIP TO */}
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-lg border p-4" style={{ borderColor: "#e2e8f0" }}>
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Vendor / Supplier
              </div>
              <div className="text-sm font-bold text-slate-900">
                {po.VENDOR_NAME || "—"}
              </div>
              {po.VENDOR_CODE && (
                <div className="text-xs text-slate-500">
                  Vendor code {po.VENDOR_CODE}
                </div>
              )}
              {po.VENDOR_ADDRESS && (
                <div className="mt-1 text-xs text-slate-600">
                  {po.VENDOR_ADDRESS}
                </div>
              )}
              {po.VENDOR_GSTIN && (
                <div className="mt-1 text-xs text-slate-700">
                  GSTIN: <span className="font-medium">{po.VENDOR_GSTIN}</span>
                </div>
              )}
              {(po.VENDOR_CONTACT_NAME || po.VENDOR_MOBILE) && (
                <div className="mt-1 text-xs text-slate-500">
                  {po.VENDOR_CONTACT_NAME || ""}{" "}
                  {po.VENDOR_MOBILE ? `· ${po.VENDOR_MOBILE}` : ""}
                </div>
              )}
              {po.VENDOR_EMAIL && (
                <div className="text-xs text-slate-500">{po.VENDOR_EMAIL}</div>
              )}
            </div>

            <div className="rounded-lg border p-4" style={{ borderColor: "#e2e8f0" }}>
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Ship To / Deliver At
              </div>
              <div className="text-sm font-bold text-slate-900">
                {po.Comp_Name || po.BRANCH_NAME || po.LOC_NAME || "Head Office"}
              </div>
              {[po.Comp_Add1, po.Comp_Add2, po.Comp_Add3, po.Comp_City, po.Comp_State]
                .filter(Boolean)
                .length > 0 && (
                <div className="mt-1 text-xs text-slate-600">
                  {[po.Comp_Add1, po.Comp_Add2, po.Comp_Add3, po.Comp_City, po.Comp_State]
                    .filter(Boolean)
                    .join(", ")}
                </div>
              )}
              {po.DEPARTMENT_NAME && (
                <div className="mt-1 text-xs text-slate-600">
                  Department: {po.DEPARTMENT_NAME}
                </div>
              )}
            </div>
          </div>

          {/* ITEMS TABLE */}
          <div
            className="po-print-table-wrap mt-6 overflow-x-auto rounded-lg border"
            style={{ borderColor: "#e2e8f0" }}
          >
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="border-b border-slate-200 px-3 py-2.5">#</th>
                  <th className="border-b border-slate-200 px-3 py-2.5">
                    Item &amp; Description
                  </th>
                  <th className="border-b border-slate-200 px-3 py-2.5">
                    HSN/SAC
                  </th>
                  <th className="border-b border-slate-200 px-3 py-2.5 text-right">
                    Qty
                  </th>
                  <th className="border-b border-slate-200 px-3 py-2.5">UOM</th>
                  <th className="border-b border-slate-200 px-3 py-2.5 text-right">
                    Rate (₹)
                  </th>
                  <th className="border-b border-slate-200 px-3 py-2.5 text-right">
                    Disc %
                  </th>
                  <th className="border-b border-slate-200 px-3 py-2.5 text-right">
                    GST %
                  </th>
                  <th className="border-b border-slate-200 px-3 py-2.5 text-right">
                    Amount (₹)
                  </th>
                  <th className="border-b border-slate-200 px-3 py-2.5">
                    Deliver By
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((it, idx) => (
                  <tr
                    key={`${it.ITEM_ID || idx}-${idx}`}
                    className="border-b border-slate-100 last:border-b-0"
                  >
                    <td className="px-3 py-2.5 text-slate-500">{idx + 1}</td>
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-slate-900">
                        {it.ITEM_NAME || it.ITEM_DESC || "—"}
                      </div>
                      {it.ITEM_CODE && (
                        <div className="text-[11px] text-slate-400">
                          {it.ITEM_CODE}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">
                      {it.HSN_CODE || "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right font-medium text-slate-800">
                      {Number(it.ORDER_QTY || 0)}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">
                      {it.UOM || "—"}
                    </td>
                    <td className="px-3 py-2.5 text-right text-slate-700">
                      {Number(it.RATE || 0).toLocaleString("en-IN")}
                    </td>
                    <td className="px-3 py-2.5 text-right text-slate-600">
                      {Number(it.DISCOUNT || 0)}
                    </td>
                    <td className="px-3 py-2.5 text-right text-slate-600">
                      {Number(it.GST_PERCT || 0)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold text-slate-900">
                      {Number(
                        it.TOTAL_AMOUNT ||
                          Number(it.ORDER_QTY || 0) * Number(it.RATE || 0),
                      ).toLocaleString("en-IN")}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">
                      {formatDate(it.EXPECTED_DATE || po.EXPECTED_DELIVERY_DATE)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* AMOUNT IN WORDS + TOTALS */}
          <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-12">
            <div className="space-y-4 md:col-span-7">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Amount in Words
                </div>
                <div className="mt-1 text-xs font-semibold text-slate-800">
                  {numberToWords(totals.grandTotal)}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Please Note
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Quote PO no.{" "}
                  <span className="font-semibold text-slate-700">
                    {po.DOC_NO || `PO/${po.TRAN_ID}`}
                  </span>{" "}
                  on invoice, delivery challan and every package.
                </div>
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 p-4 text-xs md:col-span-5">
              <div className="flex justify-between py-1 text-slate-600">
                <span>Sub total</span>
                <span>{formatCurrency(totals.subTotal)}</span>
              </div>
              <div className="flex justify-between py-1 text-slate-600">
                <span>Taxable value</span>
                <span>{formatCurrency(totals.taxableValue)}</span>
              </div>
              <div className="flex justify-between py-1 text-slate-600">
                <span>GST</span>
                <span>{formatCurrency(totals.gstTotal)}</span>
              </div>
              <div className="flex justify-between py-1 text-slate-600">
                <span>Round off</span>
                <span>{totals.roundOff}</span>
              </div>
              <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
                <span>Grand Total</span>
                <span>{formatCurrency(totals.grandTotal)}</span>
              </div>
            </div>
          </div>

          {/* TERMS & CONDITIONS */}
          <div className="mt-6 border-t border-dashed border-slate-200 pt-5">
            <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#1d3f72]">
              Terms &amp; Conditions
            </div>
            <ol className="list-decimal space-y-1 pl-4 text-[11px] text-slate-600">
              <li>
                Prices are firm and include packing. Freight as mentioned in
                this order.
              </li>
              <li>
                Deliver on or before the date given against each item. Late
                delivery may lead to cancellation of the pending quantity.
              </li>
              <li>
                Goods must match the approved sample / specification. Rejected
                goods will be returned at the vendor&apos;s cost.
              </li>
              <li>
                Mention our PO number on the invoice, delivery challan and every
                package.
              </li>
              <li>
                Payment as per the payment terms, after receipt and acceptance
                of goods and a valid GST invoice.
              </li>
              <li>Quantity accepted at our stores will be final.</li>
              <li>MSME vendors will be paid within 45 days as per the MSMED Act.</li>
            </ol>
          </div>

          {/* APPROVALS & SIGNATURES */}
          <div className="mt-6 border-t border-slate-200 pt-5">
            <div className="mb-4 text-[10px] font-bold uppercase tracking-wider text-[#1d3f72]">
              Approvals &amp; Signatures
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <div>
                <div className="border-b pb-1" style={{ borderColor: "#cbd5e1" }}>
                  <div
                    className="text-xl italic leading-tight"
                    style={{
                      fontFamily: "'Caveat', 'Segoe Script', 'Brush Script MT', cursive",
                      color: "#1d3f72",
                    }}
                  >
                    {user?.name || po.CREATED_BY || "Prepared"}
                  </div>
                  <div className="mt-0.5 text-[10px] text-slate-500">
                    Prepared {formatDate(po.DOC_DATE)}
                  </div>
                </div>
                <div className="mt-1.5 text-xs font-semibold text-slate-800">
                  {user?.name || po.CREATED_BY || "—"}
                </div>
              </div>

              <div>
                <div className="flex h-12 items-center justify-center border-b border-slate-300 text-[11px] font-medium text-[#1d3f72]">
                  Stamp after final approval
                </div>
                <div className="mt-1.5 text-xs font-semibold text-slate-800">
                  Authorised signatory
                </div>
                <div className="text-[11px] text-slate-400">Company</div>
              </div>

              <div>
                <div className="h-12 border-b border-slate-300 bg-slate-50" />
                <div className="mt-1.5 text-xs font-semibold text-slate-800">
                  For {po.VENDOR_NAME || "Vendor"}
                </div>
                <div className="text-[11px] text-slate-400">
                  Vendor acceptance (sign &amp; stamp)
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: APPROVAL ROUTE & ACTIVITY */}
        <div className="space-y-4 lg:col-span-3 print:hidden">
          <div
            className="rounded-xl border bg-white p-4 shadow-sm"
            style={{ borderColor: "#e2e8f0" }}
          >
            <h3 className="text-sm font-bold text-slate-900">Approval route</h3>
            <div className="mt-3 space-y-3 text-xs">
              <div className="flex items-start gap-2.5">
                <span
                  className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
                  style={{ backgroundColor: "#059669", color: "#ffffff" }}
                >
                  <Check size={12} />
                </span>
                <div>
                  <div className="font-semibold text-slate-800">
                    Raised by {user?.name || po.CREATED_BY || "User"}
                  </div>
                  <div className="text-slate-400">
                    {formatDate(po.DOC_DATE)}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <span
                  className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold"
                  style={
                    isPendingApproval
                      ? { backgroundColor: "#1d3f72", color: "#ffffff" }
                      : { backgroundColor: "#e2e8f0", color: "#64748b" }
                  }
                >
                  {isPendingApproval ? "L1" : "•••"}
                </span>
                <div>
                  <div className="flex flex-wrap items-center gap-1.5 font-semibold text-slate-700">
                    <span>{isPendingApproval ? "Approval Pending" : statusLabel}</span>
                    {isPendingApproval && (
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                        style={{ backgroundColor: "#fef3c7", color: "#b45309" }}
                      >
                        • Waiting for decision
                      </span>
                    )}
                  </div>
                  <div className="text-slate-400">
                    {isPendingApproval
                      ? "Waiting for approver decision"
                      : "Route is decided by the approval matrix when you submit."}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div
            className="rounded-xl border bg-white p-4 shadow-sm"
            style={{ borderColor: "#e2e8f0" }}
          >
            <h3 className="text-sm font-bold text-slate-900">Activity</h3>
            <div className="mt-3 space-y-3 text-xs">
              {isPendingApproval && (
                <div className="flex items-start gap-2">
                  <span
                    className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: "#f59e0b" }}
                  />
                  <div>
                    <div className="font-semibold text-slate-800">
                      Submitted for approval
                    </div>
                    <div className="text-slate-400">
                      {user?.name || po.CREATED_BY || "User"} &middot;{" "}
                      {formatDate(po.DOC_DATE)}
                    </div>
                  </div>
                </div>
              )}
              <div className="flex items-start gap-2">
                <span
                  className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: "#f59e0b" }}
                />
                <div>
                  <div className="font-semibold text-slate-800">
                    Created from suggested orders
                  </div>
                  <div className="text-slate-400">
                    {user?.name || po.CREATED_BY || "User"} &middot;{" "}
                    {formatDate(po.DOC_DATE)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

