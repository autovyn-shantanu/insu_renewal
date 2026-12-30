"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import {
  Search,
  CalendarDays,
  FileSpreadsheet,
  Printer,
  Clock,
  Package,
  Truck,
  IndianRupee,
  RotateCcw,
  AlertCircle,
  ShoppingCart,
  RefreshCw,
  MessageCircle,
  ArrowLeft,
} from "lucide-react";

import DataTable from "@/components/Templates/reactTable";
import MediumTitle from "@/components/atoms/MediumTitle";
import { useCurrentUser } from "@/app/hooks/use-current-user";

// ======================================================
// API CONFIGURATION
// ======================================================
const API_URL = `${process.env.NEXT_PUBLIC_URL}/Purchase/getBackOrderView`;

// ======================================================
// TYPES
// ======================================================
type BackendItem = {
  PO_DTL_ID: number;
  SR_NO: number;
  ITEM_ID: number;
  ITEM_CODE: string;
  ITEM_NAME: string;
  ITEM_DESC: string;
  CATEGORY_ID: number;
  CATEGORY_NAME: string;
  SUB_CATEGORY_ID: number;
  SUB_CATEGORY_NAME: string;
  UOM: string;
  ORDER_QTY: number;
  RECEIVED_QTY: number;
  RETURN_QTY: number;
  PENDING_QTY: number;
  RATE: number;
  EXPECTED_DATE: string;
  RECEIVED_DATE: string;
};

type BackendPO = {
  PO_TRAN_ID: number;
  PO_NO: string;
  PO_DATE: string;
  VENDOR_NAME: string;
  VENDOR_CONTACT_NAME: string;
  DOC_STATUS: number;
  ITEMS: BackendItem[];
};

type FlatRow = BackendItem & {
  id: string;
  PO_NO: string;
  PO_DATE: string;
  VENDOR_NAME: string;
  VENDOR_CONTACT_NAME: string;
};

// ======================================================
// CONSTANTS & HELPERS
// ======================================================
const DATE_PRESETS = [
  "All dates",
  "Today",
  "Last 2 days",
  "Last 7 days",
  "Last 1 month",
  "Last 3 months",
  "Custom",
];

const parseDate = (value?: string) => {
  if (!value) return null;
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
};

const formatDate = (value?: string) => {
  const date = parseDate(value);
  return date ? date.toLocaleDateString("en-GB") : "—";
};

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value || 0);

const getDelay = (row: FlatRow) => {
  const expected = parseDate(row.EXPECTED_DATE);
  if (!expected || row.PENDING_QTY <= 0) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.max(
    0,
    Math.floor((today.getTime() - expected.getTime()) / 86400000),
  );
};

const todayString = () => {
  const today = new Date();
  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");
};

// print ke liye delay ka text
const delayLabel = (row: FlatRow) => {
  if (row.PENDING_QTY <= 0) return { text: "Completed", color: "#166534" };
  const delay = getDelay(row);
  if (delay > 0) return { text: `${delay} days late`, color: "#991b1b" };
  if (row.EXPECTED_DATE?.slice(0, 10) === todayString())
    return { text: "Due today", color: "#92400e" };
  return { text: "On time", color: "#166534" };
};

const csvEscape = (value: unknown) =>
  `"${String(value ?? "").replace(/"/g, '""')}"`;

const escapeHtml = (value: unknown) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// ======================================================
// COMPONENT
// ======================================================
const BackOrders = () => {
  const user = useCurrentUser();
  const router = useRouter();

  const [poData, setPoData] = useState<BackendPO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("All");
  const [search, setSearch] = useState("");
  const [datePreset, setDatePreset] = useState("All dates");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  // ====================================================
  // FETCH BACK ORDERS
  // ====================================================
  const fetchBackOrders = useCallback(async () => {
    // User/company code available nahi hai toh API call mat karo
    if (!user?.Comp_Code) {
      setPoData([]);
      setLoading(true);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const requestPayload = {
        LOC_CODE: user?.branch || null,
      };

      const headers = {
        compcode: user.Comp_Code,
        name: user.name || "",
        "Content-Type": "application/json",
      };

      const response = await axios.post(API_URL, requestPayload, { headers });

      if (response.data?.Status === false) {
        throw new Error(
          response.data?.Message || "Unable to load back orders.",
        );
      }

      const result = response.data?.Data;

      setPoData(Array.isArray(result) ? result : []);
    } catch (err: any) {
      console.error(
        "Back Orders API Error:",
        err.response?.data || err.message,
      );

      setPoData([]);

      setError(
        err.response?.data?.Message ||
          err.message ||
          "Unable to fetch back orders.",
      );
    } finally {
      setLoading(false);
    }
  }, [user?.Comp_Code, user?.branch, user?.name]); // Dependencies specific ki hain

  useEffect(() => {
    if (!user?.Comp_Code) return;
    fetchBackOrders();
  }, [user?.Comp_Code, fetchBackOrders]);

  // ====================================================
  // FLATTEN DATA
  // ====================================================
  const flatData = useMemo(() => {
    const rows: FlatRow[] = [];
    poData.forEach((po) => {
      if (po.ITEMS && Array.isArray(po.ITEMS)) {
        po.ITEMS.forEach((item) => {
          rows.push({
            ...item,
            id: `${po.PO_TRAN_ID}-${item.PO_DTL_ID}`,
            PO_NO: po.PO_NO,
            PO_DATE: po.PO_DATE,
            VENDOR_NAME: po.VENDOR_NAME,
            VENDOR_CONTACT_NAME: po.VENDOR_CONTACT_NAME,
          });
        });
      }
    });
    return rows;
  }, [poData]);

  // ====================================================
  // SUMMARY
  // ====================================================
  const summary = useMemo(() => {
    const pending = flatData.filter((row) => row.PENDING_QTY > 0);
    return {
      lines: pending.length,
      late: pending.filter((row) => getDelay(row) > 0).length,
      value: pending.reduce(
        (sum, row) => sum + row.PENDING_QTY * (row.RATE || 0),
        0,
      ),
      vendors: new Set(pending.map((row) => row.VENDOR_NAME)).size,
    };
  }, [flatData]);

  // ====================================================
  // FILTERS
  // ====================================================
  const isDueWithinSevenDays = (row: FlatRow) => {
    const expected = parseDate(row.EXPECTED_DATE);
    if (!expected || row.PENDING_QTY <= 0) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diff = Math.floor((expected.getTime() - today.getTime()) / 86400000);
    return diff >= 0 && diff <= 7;
  };

  const tabCount = (tab: string) => {
    if (tab === "All") return flatData.filter((r) => r.PENDING_QTY > 0 || r.RETURN_QTY > 0).length;
    if (tab === "Late")
      return flatData.filter((r) => r.PENDING_QTY > 0 && getDelay(r) > 0)
        .length;
    if (tab === "Due in 7 days")
      return flatData.filter(isDueWithinSevenDays).length;
    return 0;
  };

  const filteredData = useMemo(() => {
    let data = flatData.filter((row) => row.PENDING_QTY > 0 || row.RETURN_QTY > 0);

    if (activeTab === "Late") data = data.filter((row) => getDelay(row) > 0);
    if (activeTab === "Due in 7 days") data = data.filter(isDueWithinSevenDays);

    if (search.trim()) {
      const term = search.toLowerCase();
      data = data.filter((row) =>
        [
          row.PO_NO,
          row.VENDOR_NAME,
          row.ITEM_NAME,
          row.ITEM_CODE,
          row.CATEGORY_NAME,
        ].some((val) => String(val).toLowerCase().includes(term)),
      );
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let startDate: Date | null = null;

    switch (datePreset) {
      case "Today":
        startDate = new Date(today);
        break;
      case "Last 2 days":
        startDate = new Date(today);
        startDate.setDate(today.getDate() - 1);
        break;
      case "Last 7 days":
        startDate = new Date(today);
        startDate.setDate(today.getDate() - 6);
        break;
      case "Last 1 month":
        startDate = new Date(today);
        startDate.setMonth(today.getMonth() - 1);
        break;
      case "Last 3 months":
        startDate = new Date(today);
        startDate.setMonth(today.getMonth() - 3);
        break;
    }

    if (startDate) {
      data = data.filter((row) => {
        const date = parseDate(row.PO_DATE);
        return date && date >= startDate! && date <= today;
      });
    }

    if (datePreset === "Custom") {
      data = data.filter((row) => {
        return (
          (!customFrom || row.PO_DATE?.slice(0, 10) >= customFrom) &&
          (!customTo || row.PO_DATE?.slice(0, 10) <= customTo)
        );
      });
    }

    return data;
  }, [flatData, activeTab, search, datePreset, customFrom, customTo]);

  // ====================================================
  // EXPORT CSV
  // ====================================================
  const exportExcel = () => {
    if (!filteredData.length) return;
    const headers = [
      "PO No",
      "PO Date",
      "Vendor",
      "Item Name",
      "Item Code",
      "Category",
      "Ordered",
      "Received",
      "Returned",
      "Pending",
      "UOM",
      "Expected Date",
      "Delay Days",
      "Rate",
    ];
    const rows = filteredData.map((row) => [
      row.PO_NO,
      formatDate(row.PO_DATE),
      row.VENDOR_NAME,
      row.ITEM_NAME,
      row.ITEM_CODE,
      row.CATEGORY_NAME,
      row.ORDER_QTY,
      row.RECEIVED_QTY,
      row.RETURN_QTY,
      row.PENDING_QTY,
      row.UOM,
      formatDate(row.EXPECTED_DATE),
      getDelay(row),
      row.RATE,
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map(csvEscape).join(","))
      .join("\n");
    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "Back-Orders.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  // ====================================================
  // PRINT
  // ====================================================
   const printBackOrders = () => {
    if (!filteredData.length) return;

    const rows = filteredData
      .map((row) => {
        const delay = delayLabel(row);
        return `<tr>
          <td class="po">${escapeHtml(row.PO_NO)}</td>
          <td>${escapeHtml(row.VENDOR_NAME)}</td>
          <td>
            <b>${escapeHtml(row.ITEM_NAME)}</b>
            <div class="muted">${escapeHtml(row.ITEM_CODE)}</div>
          </td>
          <td>
            <b>${escapeHtml(row.ORDER_QTY)}</b> ${escapeHtml(row.UOM)}
            <div class="muted">on ${escapeHtml(formatDate(row.PO_DATE))}</div>
          </td>
          <td>
            <b>${escapeHtml(row.RECEIVED_QTY)}</b> ${escapeHtml(row.UOM)}
            ${
              row.RECEIVED_DATE
                ? `<div class="muted">last: ${escapeHtml(formatDate(row.RECEIVED_DATE))}</div>`
                : ""
            }
          </td>
          <td>${
            row.RETURN_QTY > 0
              ? `<b>${escapeHtml(row.RETURN_QTY)}</b> ${escapeHtml(row.UOM)}`
              : "—"
          }</td>
          <td><b>${escapeHtml(row.PENDING_QTY)}</b> ${escapeHtml(row.UOM)}</td>
          <td>${escapeHtml(formatDate(row.EXPECTED_DATE))}</td>
          <td style="color:${delay.color};font-weight:700">${escapeHtml(delay.text)}</td>
        </tr>`;
      })
      .join("");

    const html = `
      <html>
        <head>
          <title>Back Orders</title>
          <style>
            @page { size: A4 landscape; margin: 10mm; }
            body { font-family: Inter, Arial, sans-serif; font-size: 11px; color:#171c2c; margin:0; }
            header { display:flex; justify-content:space-between; align-items:flex-end; border-bottom:2px solid #1f4e89; padding-bottom:6px; margin-bottom:12px; }
            h1 { font-size:16px; color:#1f4e89; margin:0; }
            table { width:100%; border-collapse:collapse; }
            th, td { border:1px solid #d6dce6; padding:6px 7px; text-align:left; vertical-align:middle; }
            th { background:#f0f3f8; text-transform:uppercase; font-size:9.5px; }
            tr { page-break-inside:avoid; }
            .po { font-weight:700; color:#1f4e89; text-decoration:underline; white-space:nowrap; }
            .muted { color:#697386; font-size:9.5px; margin-top:2px; }
          </style>
        </head>
        <body>
          <header>
            <h1>${escapeHtml(user?.Comp_Name || "Company")}</h1>
            <span>Back Orders · Printed on ${escapeHtml(new Date().toLocaleDateString("en-GB"))}</span>
          </header>
          <table>
            <thead>
              <tr>
                <th>PO No.</th>
                <th>Vendor</th>
                <th>Item</th>
                <th>Ordered</th>
                <th>Received</th>
                <th>Returned</th>
                <th>Pending</th>
                <th>Expected by</th>
                <th>Delay</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </body>
      </html>
    `;

    // hidden iframe: naya tab nahi khulta, usi page par print dialog aata hai
    const iframe = document.createElement("iframe");
    iframe.style.cssText =
      "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
    document.body.appendChild(iframe);

    const frameWindow = iframe.contentWindow;
    const frameDoc = frameWindow?.document;
    if (!frameWindow || !frameDoc) {
      iframe.remove();
      return;
    }

    frameDoc.open();
    frameDoc.write(html);
    frameDoc.close();

    frameWindow.onafterprint = () => iframe.remove();
    setTimeout(() => {
      frameWindow.focus();
      frameWindow.print();
    }, 300);
  };

  // ====================================================
  // TABLE COLUMNS
  // ====================================================
  const columns = useMemo(
    () => [
      {
        Header: "PO NO.",
        accessor: "PO_NO",
        Cell: ({ value }: any) => (
          <span className="whitespace-nowrap font-bold text-[#24558C] underline underline-offset-2 dark:text-[#60A5FA]">
            {value || "—"}
          </span>
        ),
      },
      {
        Header: "VENDOR",
        accessor: "VENDOR_NAME",
        Cell: ({ value }: any) => (
          <div className="min-w-[140px] max-w-[180px] whitespace-normal font-medium text-[#374151] dark:text-[#E5E7EB]">
            {value || "—"}
          </div>
        ),
      },
      {
        Header: "ITEM",
        accessor: "ITEM_NAME",
        Cell: ({ row }: any) => (
          <div className="min-w-[180px] max-w-[240px] whitespace-normal">
            <div className="font-bold text-[#1F2937] dark:text-[#F3F4F6]">
              {row.original.ITEM_NAME || "—"}
            </div>
            <div className="mt-1 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              {row.original.ITEM_CODE} | {row.original.CATEGORY_NAME}
            </div>
          </div>
        ),
      },
      {
        Header: "ORDERED",
        accessor: "ORDER_QTY",
        Cell: ({ row }: any) => (
          <div className="whitespace-nowrap">
            <div className="font-bold text-[#374151] dark:text-[#E5E7EB]">
              {row.original.ORDER_QTY} {row.original.UOM}
            </div>
            <div className="mt-1 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
              on {formatDate(row.original.PO_DATE)}
            </div>
          </div>
        ),
      },
      {
        Header: "RECEIVED",
        accessor: "RECEIVED_QTY",
        Cell: ({ row }: any) => (
          <div className="whitespace-nowrap">
            <div className="font-semibold text-[#16A34A] dark:text-[#4ADE80]">
              {row.original.RECEIVED_QTY} {row.original.UOM}
            </div>
            {row.original.RECEIVED_QTY > 0 &&
              (row.original.RECEIVED_DATE || row.original.PO_DATE) && (
                <div className="mt-1 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  on {formatDate(row.original.RECEIVED_DATE || row.original.PO_DATE)}
                </div>
              )}
          </div>
        ),
      },
      {
        Header: "RETURNED",
        accessor: "RETURN_QTY",
        Cell: ({ row }: any) => (
          <div className="whitespace-nowrap">
            <div className="font-semibold text-[#DC2626] dark:text-[#F87171]">
              {row.original.RETURN_QTY > 0
                ? `${row.original.RETURN_QTY} ${row.original.UOM}`
                : "—"}
            </div>
            {row.original.RETURN_QTY > 0 &&
              (row.original.RETURN_DATE ||
                row.original.RECEIVED_DATE ||
                row.original.PO_DATE) && (
                <div className="mt-1 text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  on{" "}
                  {formatDate(
                    row.original.RETURN_DATE ||
                      row.original.RECEIVED_DATE ||
                      row.original.PO_DATE,
                  )}
                </div>
              )}
          </div>
        ),
      },
      {
        Header: "PENDING",
        accessor: "PENDING_QTY",
        Cell: ({ row }: any) => (
          <div className="whitespace-nowrap font-bold text-[#EAB308] dark:text-[#FDE047]">
            {row.original.PENDING_QTY}{" "}
            <span className="font-normal text-xs">{row.original.UOM}</span>
          </div>
        ),
      },
      {
        Header: "EXPECTED BY",
        accessor: "EXPECTED_DATE",
        Cell: ({ value }: any) => (
          <span className="whitespace-nowrap text-[#374151] dark:text-[#E5E7EB]">
            {formatDate(value)}
          </span>
        ),
      },
      {
        Header: "DELAY (DAYS)",
        accessor: "delay",
        Cell: ({ row }: any) => {
          const delay = getDelay(row.original);
          const pending = row.original.PENDING_QTY;
          if (!pending)
            return (
              <span className="whitespace-nowrap rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-semibold text-[#166534] dark:bg-[#14532D] dark:text-[#BBF7D0]">
                Completed
              </span>
            );
          if (delay > 0)
            return (
              <span className="whitespace-nowrap rounded-full bg-[#FEE2E2] px-3 py-1.5 text-xs font-bold text-[#991B1B] dark:bg-[#7F1D1D] dark:text-[#FECACA]">
                ● {delay} days late
              </span>
            );

          if (row.original.EXPECTED_DATE?.slice(0, 10) === todayString()) {
            return (
              <span className="whitespace-nowrap rounded-full bg-[#FEF3C7] px-3 py-1.5 text-xs font-bold text-[#92400E] dark:bg-[#78350F] dark:text-[#FDE68A]">
                ● Due today
              </span>
            );
          }
          return (
            <span className="whitespace-nowrap rounded-full bg-[#DCFCE7] px-3 py-1.5 text-xs font-semibold text-[#166534] dark:bg-[#14532D] dark:text-[#BBF7D0]">
              ● On time
            </span>
          );
        },
      },
      {
        Header: "ACTION",
        accessor: "action",
        Cell: () => (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                router.push(
                  "/autovyn/Purchase/Purchase_Order/Goods_Receipt_Note",
                )
              }
              className="flex min-w-[105px] items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#D1D5DB] bg-[#FFFFFF] px-3 py-2 text-sm font-semibold text-[#1F2937] transition hover:border-[#24558C] hover:bg-[#EFF6FF] dark:border-[#4B5563] dark:bg-[#1F2937] dark:text-[#F9FAFB] dark:hover:border-[#60A5FA] dark:hover:bg-[#263B55]"
            >
              <Package size={16} /> Receive
            </button>
            <button
              type="button"
              disabled
              title="Coming soon"
              className="flex min-w-[105px] cursor-not-allowed items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#16A34A] px-3 py-2 text-sm font-semibold text-[#FFFFFF] opacity-50"
            >
              <MessageCircle size={16} /> Remind
            </button>
          </div>
        ),
      },
    ],
    [router],
  );

  // ====================================================
  // UI RENDER
  // ====================================================
  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#F4F6FA] dark:bg-black">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw
            size={32}
            className="animate-spin text-[#24558C] dark:text-[#60A5FA]"
          />
          <p className="text-sm font-semibold text-[#4B5563] dark:text-[#D1D5DB]">
            Loading Back Orders...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F4F6FA] p-2 text-[#1F2937] dark:bg-black dark:text-[#F9FAFB] sm:p-3 md:p-4">
      {/* HEADER */}
      <div className="mb-5 flex flex-col justify-between gap-3 md:flex-row md:items-center print:hidden">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <ShoppingCart
              size={22}
              className="shrink-0 text-[#1F4E89] dark:text-[#60A5FA]"
            />
            <MediumTitle text="BACK ORDERS" />
          </div>
          <p className="mt-1 text-xs text-[#6B7280] dark:text-[#9CA3AF] sm:text-sm">
            Ordered but not fully delivered. Check pending items and receive
            them.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => window.history.back()}
            className="flex items-center justify-center gap-2 rounded-lg border border-[#D1D5DB] bg-[#FFFFFF] px-3 py-2.5 text-sm font-semibold text-[#374151] shadow-sm hover:bg-[#F3F4F6] dark:border-[#374151] dark:bg-[#1F2937] dark:text-[#E5E7EB] dark:hover:bg-[#374151]"
          >
            <ArrowLeft size={17} /> Back
          </button>
          <button
            type="button"
            onClick={exportExcel}
            disabled={!filteredData.length}
            className="flex items-center justify-center gap-2 rounded-lg border border-[#D1D5DB] bg-[#FFFFFF] px-3 py-2.5 text-sm font-semibold text-[#374151] shadow-sm hover:bg-[#F3F4F6] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#374151] dark:bg-[#1F2937] dark:text-[#E5E7EB] dark:hover:bg-[#374151]"
          >
            <FileSpreadsheet size={17} /> Export Excel
          </button>
          <button
            type="button"
            onClick={printBackOrders}
            disabled={!filteredData.length}
            className="flex items-center justify-center gap-2 rounded-lg border border-[#D1D5DB] bg-[#FFFFFF] px-3 py-2.5 text-sm font-semibold text-[#374151] shadow-sm hover:bg-[#F3F4F6] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#374151] dark:bg-[#1F2937] dark:text-[#E5E7EB] dark:hover:bg-[#374151]"
          >
            <Printer size={17} /> Print
          </button>
        </div>
      </div>

      {/* SUMMARY CARDS */}
      <div className="mb-5 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <div className="rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-3 shadow-sm dark:border-[#374151] dark:bg-[#1F2937] sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] sm:text-sm">
              Pending lines
            </p>
            <Package
              size={19}
              className="shrink-0 text-[#6B7280] dark:text-[#9CA3AF]"
            />
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#111827] dark:text-[#F9FAFB] sm:text-3xl">
            {summary.lines}
          </h2>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-3 shadow-sm dark:border-[#374151] dark:bg-[#1F2937] sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] sm:text-sm">
              Running late
            </p>
            <Clock
              size={19}
              className="shrink-0 text-[#DC2626] dark:text-[#F87171]"
            />
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#B91C1C] dark:text-[#FCA5A5] sm:text-3xl">
            {summary.late}
          </h2>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-3 shadow-sm dark:border-[#374151] dark:bg-[#1F2937] sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] sm:text-sm">
              Pending value
            </p>
            <IndianRupee
              size={19}
              className="shrink-0 text-[#6B7280] dark:text-[#9CA3AF]"
            />
          </div>
          <h2 className="mt-2 break-words text-xl font-bold text-[#111827] dark:text-[#F9FAFB] sm:text-3xl">
            {formatCurrency(summary.value)}
          </h2>
          <p className="mt-1 text-xs text-[#9CA3AF]">Before GST</p>
        </div>
        <div className="rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] p-3 shadow-sm dark:border-[#374151] dark:bg-[#1F2937] sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#6B7280] dark:text-[#9CA3AF] sm:text-sm">
              Vendors involved
            </p>
            <Truck
              size={19}
              className="shrink-0 text-[#6B7280] dark:text-[#9CA3AF]"
            />
          </div>
          <h2 className="mt-2 text-2xl font-bold text-[#111827] dark:text-[#F9FAFB] sm:text-3xl">
            {summary.vendors}
          </h2>
        </div>
      </div>

      {/* MAIN TABLE CARD */}
      <div className="min-w-0 overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] shadow-sm dark:border-[#262626] dark:bg-[#0d0d0d]">
        {/* TABS */}
        <div className="flex gap-1 overflow-x-auto border-b border-[#E5E7EB] px-2 pt-2 dark:border-[#262626] print:hidden sm:px-4">
          {["All", "Late", "Due in 7 days"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-xs font-semibold transition sm:px-4 sm:text-sm ${activeTab === tab ? "border-[#24558C] text-[#24558C] dark:border-[#60A5FA] dark:text-[#93C5FD]" : "border-transparent text-[#6B7280] hover:text-[#111827] dark:text-[#A3A3A3] dark:hover:text-[#FFFFFF]"}`}
            >
              {tab}
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${activeTab === tab ? "bg-[#24558C] text-[#FFFFFF] dark:bg-[#2563EB]" : "bg-[#F3F4F6] text-[#4B5563] dark:bg-[#262626] dark:text-[#D4D4D4]"}`}
              >
                {tabCount(tab)}
              </span>
            </button>
          ))}
        </div>

        {/* FILTERS */}
        <div className="flex flex-col gap-3 border-b border-[#E5E7EB] p-3 dark:border-[#262626] sm:p-4 print:hidden">
          <div className="relative w-full">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search PO, vendor, item..."
              className="w-full rounded-lg border border-[#D1D5DB] bg-[#FFFFFF] py-3 pl-10 pr-3 text-sm text-[#1F2937] outline-none placeholder:text-[#9CA3AF] focus:border-[#24558C] focus:ring-1 focus:ring-[#24558C] dark:border-[#404040] dark:bg-[#000000] dark:text-[#FFFFFF] dark:focus:border-[#3B82F6]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#F3F4F6] p-1 dark:bg-[#171717]">
            <CalendarDays
              size={17}
              className="mx-2 shrink-0 text-[#6B7280] dark:text-[#A3A3A3]"
            />
            {DATE_PRESETS.map((preset) => (
              <button
                key={preset}
                onClick={() => setDatePreset(preset)}
                className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${datePreset === preset ? "bg-[#FFFFFF] text-[#24558C] shadow-sm dark:bg-[#2563EB] dark:text-[#FFFFFF]" : "text-[#4B5563] hover:bg-[#FFFFFF] dark:text-[#A3A3A3] dark:hover:bg-[#262626] dark:hover:text-[#E5E5E5]"}`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* CUSTOM DATE */}
        {datePreset === "Custom" && (
          <div className="flex flex-wrap items-end gap-3 border-b border-[#E5E7EB] bg-[#F9FAFB] p-4 dark:border-[#262626] dark:bg-[#171717] print:hidden">
            <div className="min-w-[150px] flex-1 sm:flex-none">
              <label className="mb-1 block text-xs font-semibold text-[#4B5563] dark:text-[#D4D4D4]">
                From Date
              </label>
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                max={customTo || undefined}
                className="w-full rounded-lg border border-[#D1D5DB] bg-[#FFFFFF] p-2 text-sm text-[#1F2937] outline-none focus:border-[#24558C] dark:border-[#404040] dark:bg-[#000000] dark:text-[#FFFFFF] dark:[color-scheme:dark]"
              />
            </div>
            <div className="min-w-[150px] flex-1 sm:flex-none">
              <label className="mb-1 block text-xs font-semibold text-[#4B5563] dark:text-[#D4D4D4]">
                To Date
              </label>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                min={customFrom || undefined}
                className="w-full rounded-lg border border-[#D1D5DB] bg-[#FFFFFF] p-2 text-sm text-[#1F2937] outline-none focus:border-[#24558C] dark:border-[#404040] dark:bg-[#000000] dark:text-[#FFFFFF] dark:[color-scheme:dark]"
              />
            </div>
            <button
              onClick={() => {
                setCustomFrom("");
                setCustomTo("");
              }}
              className="flex items-center gap-2 rounded-lg border border-[#D1D5DB] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#4B5563] hover:bg-[#F3F4F6] dark:border-[#404040] dark:bg-[#000000] dark:text-[#E5E5E5] dark:hover:bg-[#171717]"
            >
              <RotateCcw size={14} /> Clear
            </button>
          </div>
        )}

        {/* TABLE */}
        <div className="back-orders-table w-full min-w-0 overflow-x-auto p-2 sm:p-3 dark:text-[#E5E5E5]">
          <div className="min-w-[1050px]">
            <DataTable
            height="auto"
              columns={columns}
              data={filteredData}
              filterPosition="FilterData"
            numericFilterColumns={[]}
            />
          </div>
          {!error && filteredData.length === 0 && (
            <div className="py-10 text-center">
              <AlertCircle size={30} className="mx-auto mb-2 text-[#9CA3AF]" />
              <p className="text-sm font-semibold text-[#4B5563] dark:text-[#E5E7EB]">
                No back orders found
              </p>
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div className="flex flex-col gap-2 border-t border-[#E5E7EB] px-3 py-4 text-xs text-[#6B7280] dark:border-[#262626] dark:text-[#A3A3A3] sm:flex-row sm:items-center sm:justify-between sm:px-5 print:hidden">
          <div className="flex items-start gap-2">
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <span>
              Total pending quantities are calculated based on ordered minus
              received.
            </span>
          </div>
          <div className="font-semibold text-[#374151] dark:text-[#E5E5E5]">
            {filteredData.length} pending line(s)
          </div>
        </div>
      </div>
    </div>
  );
};

export default BackOrders;