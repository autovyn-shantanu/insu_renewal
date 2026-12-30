"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import {
  ArrowLeft,
  CalendarDays,
  FileSpreadsheet,
  History,
  Printer,
  X,
  PackageSearch,
} from "lucide-react";

import { useCurrentUser } from "@/app/hooks/use-current-user";
import Ainput from "@/components/atoms/Input";
import SelectSearch from "@/components/atoms/Select";
import DataTable from "@/components/Templates/reactTable";

// ======================================================
// APIS
// ======================================================
const STOCK_VIEW_API = "/Purchase/getPurchaseStockView";
const PRICE_HISTORY_API = "/Purchase/getItemPriceDetails";
const BRANCH_API = "/Tvicm/findMasters";
const CATEGORY_API = "/Purchase/PurchaseEntryAsset";

const ALL_BRANCHES = "ALL";
const ALL_CATEGORIES = "ALL";

// ======================================================
// TYPES
// ======================================================

type StockRow = {
  itemId: string;
  itemCode: string;
  itemName: string;
  categoryId: string;
  categoryName: string;
  subCategoryId: string;
  subCategory: string;
  totalIn: number;
  totalOut: number;
  availableStock: number;
  min: number | null;
  max: number | null;
};

type CategoryRow = {
  categoryId: string;
  categoryName: string;
  items: number;
  totalIn: number;
  totalOut: number;
  availableStock: number;
};

type Purchase = {
  date: string;
  poNo: string;
  vendor: string;
  qty: number;
  uom: string;
  rate: number;
};

type Contract = {
  vendor: string;
  rate: number;
  discount: number;
  leadDays: number;
};

type PriceHistory = {
  purchases: Purchase[];
  contracts: Contract[];
};

type Filters = {
  preset: string;
  from: string;
  to: string;
  branch: string;
  view: string;
  category: string;
};

type SelectOption = {
  value: string;
  label: string;
};

// ======================================================
// UI CONSTANTS
// ======================================================

const PAGE_BG = "min-h-screen bg-[#f4f6fa] dark:bg-black";
const CARD =
  "rounded-2xl bg-white shadow-sm dark:border-[#262626] dark:bg-[#0d0d0d]";
const DIVIDER = "border-gray-200 dark:border-[#262626]";
const TEXT = "text-gray-900 dark:text-white";
const MUTED = "text-gray-500 dark:text-[#A3A3A3]";
const ACCENT = "text-[#24558c] dark:text-blue-400";

const BTN_OUTLINE =
  "flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-50 dark:border-[#404040] dark:bg-[#000000] dark:text-[#E5E5E5] dark:hover:bg-[#171717]";

const BTN_PRIMARY =
  "flex items-center justify-center gap-2 rounded-lg bg-[#1a7f3c] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#156a31] disabled:opacity-50";

const datePresets = [
  "All dates",
  "Today",
  "Last 2 days",
  "Last 7 days",
  "Last 1 month",
  "Last 3 months",
  "Custom",
];

const viewModes = [
  { value: "category", label: "By Category" },
  { value: "item", label: "By Item" },
];

// ======================================================
// HELPERS
// ======================================================

const toISO = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const showDate = (iso: string, locale = "en-US") =>
  iso ? new Date(`${iso}T00:00:00`).toLocaleDateString(locale) : "";

const fmt = (value: number) => String(Number((Number(value) || 0).toFixed(2)));
const inr = (value: number) => Number(value || 0).toLocaleString("en-IN");

function toTitle(value: string) {
  return String(value || "")
    .toLowerCase()
    .replace(/(^|\s)([a-z])/g, (_m, sp, ch) => sp + ch.toUpperCase());
}

const presetRange = (preset: string): { from: string; to: string } => {
  const end = new Date();
  const start = new Date();

  if (preset === "All dates") return { from: "", to: "" };
  if (preset === "Last 2 days") start.setDate(start.getDate() - 1);
  if (preset === "Last 7 days") start.setDate(start.getDate() - 6);
  if (preset === "Last 1 month") start.setMonth(start.getMonth() - 1);
  if (preset === "Last 3 months") start.setMonth(start.getMonth() - 3);

  return {
    from: toISO(start),
    to: toISO(end),
  };
};

const getApiRows = (response: any): any[] => {
  const data = response?.data?.Data ?? response?.data?.data ?? response?.data;
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (typeof data === "object") return [data]; // Backend single object bhej raha hai
  return [];
};

// ======================================================
// NORMALIZE API DATA
// ======================================================
const normalizeRow = (r: any): StockRow => ({
  itemId: String(r.ITEM_CODE ?? ""),
  itemCode: String(r.ITEM_CODE ?? ""),
  itemName: String(r.ITEM_NAME ?? ""),
  categoryId: String(r.CATEGORY_ID ?? ""),
  categoryName: String(r.CATEGORY_NAME ?? ""),
  subCategoryId: String(r.SUB_CATEGORY_ID ?? ""),
  subCategory: String(r.SUB_CATEGORY_NAME ?? ""),
  totalIn: Number(r.TOTAL_IN ?? 0),
  totalOut: Number(r.TOTAL_OUT ?? 0),
  availableStock: Number(r.AVAILABLE_STOCK ?? 0),
  min: r.MIN_QTY != null ? Number(r.MIN_QTY) : null,
  max: r.MAX_QTY != null ? Number(r.MAX_QTY) : null,
});

const normalizeHistory = (data: any): PriceHistory => ({
  purchases: (data?.Purchases || []).map((p: any) => ({
    date: String(p.DOC_DATE ?? p.DATE ?? "").slice(0, 10),
    poNo: String(p.DOC_NO ?? p.PO_NO ?? ""),
    vendor: String(p.VENDOR_NAME ?? p.VENDOR ?? ""),
    qty: Number(p.ORDER_QTY ?? p.QTY ?? 0),
    uom: String(p.UOM ?? ""),
    rate: Number(p.RATE ?? 0),
  })),
  contracts: (data?.Contracts || []).map((c: any) => ({
    vendor: String(c.VENDOR_NAME ?? c.VENDOR ?? ""),
    rate: Number(c.RATE ?? 0),
    discount: Number(c.DISC_PERCENT ?? c.DISCOUNT ?? 0),
    leadDays: Number(c.LEAD_DAYS ?? 0),
  })),
});

// ======================================================
// PRICE HISTORY DIALOG
// ======================================================

const PriceHistoryDialog = ({
  item,
  history,
  loading,
  onClose,
}: {
  item: StockRow;
  history: PriceHistory | null;
  loading: boolean;
  onClose: () => void;
}) => {
  const purchases = history?.purchases || [];
  const contracts = history?.contracts || [];

  // Graph ke liye chronological order (purana pehle)
  const graphPurchases = useMemo(() => [...purchases].reverse(), [purchases]);

  const rates = purchases.map((p) => p.rate);
  const lowest = rates.length ? Math.min(...rates) : 0;
  const highest = rates.length ? Math.max(...rates) : 0;

  const netRate = (c: Contract) => c.rate - (c.rate * c.discount) / 100;
  const cheapest = contracts.length ? Math.min(...contracts.map(netRate)) : 0;

  // ============================
  // LINE GRAPH (SVG)
  // ============================
  const graph = useMemo(() => {
    if (graphPurchases.length < 2) return null;
    const W = 600;
    const H = 80;
    const padX = 24;
    const padY = 12;
    const maxRate = Math.max(...graphPurchases.map((p) => p.rate), 1);
    const minRate = Math.min(...graphPurchases.map((p) => p.rate), 0);
    const range = Math.max(maxRate - minRate, 1);

    const points = graphPurchases.map((p, i) => {
      const x =
        graphPurchases.length === 1
          ? W / 2
          : padX + (i * (W - padX * 2)) / (graphPurchases.length - 1);
      const y = H - padY - ((p.rate - minRate) / range) * (H - padY * 2);
      return {
        ...p,
        x,
        y,
        isLowest: p.rate === lowest,
        isHighest: p.rate === highest,
      };
    });

    return { W, H, points };
  }, [graphPurchases, lowest, highest]);

  // ============================
  // PURCHASE TABLE COLUMNS
  // ============================
  const purchaseColumns = useMemo(
    () => [
      {
        Header: "#",
        accessor: (_row: Purchase, index: number) => index + 1,
        Cell: ({ row }: any) => (
          <span className="text-gray-700 dark:text-neutral-300">
            {purchases.indexOf(row.original) + 1}
          </span>
        ),
      },
      {
        Header: "DATE",
        accessor: (row: Purchase) => showDate(row.date, "en-GB"),
      },
      { Header: "PO NO.", accessor: "poNo" },
      { Header: "VENDOR", accessor: "vendor" },
      {
        Header: "QTY",
        accessor: (row: Purchase) => `${fmt(row.qty)} ${row.uom}`,
      },
      {
        Header: "RATE (₹)",
        accessor: (row: Purchase) => inr(row.rate),
        Cell: ({ row }: any) => {
          const rate = row.original.rate;
          const isLowest = rate === lowest && highest !== lowest;
          const isHighest = rate === highest && highest !== lowest;
          return (
            <span
              className={`inline-flex items-center justify-end gap-1 rounded-md px-2 py-1 font-bold ${
                isHighest
                  ? "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400"
                  : isLowest
                    ? "bg-green-50 text-green-700 dark:bg-green-950/40 dark:text-green-400"
                    : ""
              }`}
            >
              {inr(rate)}
              {isHighest && <span>▲</span>}
              {isLowest && <span>▼</span>}
            </span>
          );
        },
      },
    ],
    [highest, lowest, purchases],
  );

  // ============================
  // CONTRACT TABLE COLUMNS
  // ============================
  const contractColumns = useMemo(
    () => [
      {
        Header: "VENDOR",
        accessor: "vendor",
        Cell: ({ row }: any) => (
          <span className="flex items-center gap-2">
            <span className="font-medium">{row.original.vendor}</span>
            {netRate(row.original) === cheapest && (
              <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-semibold text-green-700 dark:bg-green-950/40 dark:text-green-400">
                ● Cheapest
              </span>
            )}
          </span>
        ),
      },
      { Header: "RATE", accessor: (row: Contract) => inr(row.rate) },
      { Header: "DISC %", accessor: (row: Contract) => fmt(row.discount) },
      {
        Header: "NET RATE",
        accessor: (row: Contract) => inr(netRate(row)),
        Cell: ({ row }: any) => (
          <span className="font-bold">{inr(netRate(row.original))}</span>
        ),
      },
      {
        Header: "LEAD TIME",
        accessor: (row: Contract) =>
          row.leadDays ? `${row.leadDays} days` : "—",
      },
    ],
    [cheapest],
  );

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-3 dark:bg-black/70"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-[1000px] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl dark:border dark:border-neutral-800 dark:bg-[#0d0d0d]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div
          className={`flex items-center justify-between gap-3 border-b px-5 py-4 ${DIVIDER}`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className={`${BTN_OUTLINE} shrink-0 !px-3 !py-1.5`}
            >
              <ArrowLeft size={15} /> Back
            </button>
            <h3 className={`truncate text-base font-bold ${TEXT}`}>
              Price history – {item.itemName}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={`${BTN_OUTLINE} shrink-0 !p-2.5`}
          >
            <X size={18} />
          </button>
        </div>

        {/* BODY */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {loading ? (
            <p className={`py-10 text-center ${MUTED}`}>
              Loading price history...
            </p>
          ) : (
            <>
              <p className={`mb-2 text-sm ${MUTED}`}>
                Last {purchases.length} purchases of{" "}
               <b className={TEXT}>{item.itemName}</b>.{" "}
                <span className="font-semibold text-green-700">
                  Green = lowest rate
                </span>
                ,{" "}
                <span className="font-semibold text-red-700">
                  red = highest rate
                </span>
                . Use this to pick the right vendor.
              </p>

              {/* LINE GRAPH */}
              {graph && (
                <div className="mb-4 w-full overflow-x-auto">
                  <svg
                    viewBox={`0 0 ${graph.W} ${graph.H}`}
                    className="h-[80px] w-full min-w-[500px]"
                  >
                    <polyline
                      points={graph.points
                        .map((p) => `${p.x},${p.y}`)
                        .join(" ")}
                      fill="none"
                      stroke="#1f4e89"
                      strokeWidth="2"
                      strokeLinejoin="round"
                    />
                    {graph.points.map((p, i) => (
                      <circle
                        key={i}
                        cx={p.x}
                        cy={p.y}
                        r={4.5}
                        fill={
                          p.isLowest
                            ? "#16a34a"
                            : p.isHighest
                              ? "#dc2626"
                              : "#1f4e89"
                        }
                        stroke="#fff"
                        strokeWidth="1.5"
                      />
                    ))}
                  </svg>
                </div>
              )}

              {/* PURCHASE HISTORY TABLE */}
              <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-neutral-800">
                <DataTable
                  columns={purchaseColumns}
                  data={purchases}
                  selectValue="poNo"
                  filterPosition="FilterData"
                  numericFilterColumns={[]}
                />
              </div>

              {/* CURRENT RATE CONTRACTS */}
              <h4 className={`mb-2 mt-6 text-base font-bold ${TEXT}`}>
                Current rate contracts
              </h4>
              <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-neutral-800">
                <DataTable
                  columns={contractColumns}
                  data={contracts}
                  selectValue="vendor"
                  filterPosition="FilterData"
                  numericFilterColumns={[]}
                />
              </div>

              {!purchases.length && !contracts.length && (
                <p className={`py-6 text-center ${MUTED}`}>
                  No price history available.
                </p>
              )}
            </>
          )}
        </div>

        {/* FOOTER */}
        <div className={`flex justify-end border-t px-5 py-4 ${DIVIDER}`}>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#1f4e89] px-7 py-2.5 text-sm font-bold text-white hover:bg-[#193f70]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

// ======================================================
// MAIN STOCK VIEW PAGE
// ======================================================

export default function StockView() {
  const user = useCurrentUser();

  const [rows, setRows] = useState<StockRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState("");

  const [branchOptions, setBranchOptions] = useState<SelectOption[]>([
    { value: ALL_BRANCHES, label: "All branches" },
  ]);
  const [categoryOptions, setCategoryOptions] = useState<SelectOption[]>([
    { value: ALL_CATEGORIES, label: "All Categories" },
  ]);

  const initialRange = presetRange("Last 1 month");
  const initialFilters = {
    preset: "Last 1 month",
    from: initialRange.from,
    to: initialRange.to,
    branch: ALL_BRANCHES,
    view: "category",
    category: ALL_CATEGORIES,
  };

  const [draft, setDraft] = useState<Filters>(initialFilters);
  const [applied, setApplied] = useState<Filters>(initialFilters);

  const [activeCategory, setActiveCategory] = useState<CategoryRow | null>(
    null,
  );
  const [search, setSearch] = useState("");

  const [historyItem, setHistoryItem] = useState<StockRow | null>(null);
  const [history, setHistory] = useState<PriceHistory | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  const printStock = () => {
    // Print me hamesha item-wise data dikhana hai (jaisa screenshot me hai)
    const printRows = visibleItems.length ? visibleItems : rows;

    if (!printRows.length) {
      Swal.fire("No Data", "There is no stock data to print.", "info");
      return;
    }

    const escapeHtml = (v: any) =>
      String(v ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

    const today = new Date();
    const printedOn = today.toLocaleDateString("en-GB"); // dd/mm/yyyy
    const printedTime = today.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
    });

    // Status derive (screenshot me "pick a branch" / "Not Available" jaisa)
    const getStatus = (r: StockRow) => {
      if (r.availableStock <= 0) return "Out of Stock";
      if (r.min != null && r.availableStock < r.min) return "Low Stock";
      return "Available";
    };

    const bodyRows = printRows
      .map(
        (r, i) => `
        <tr>
          <td>${escapeHtml(r.itemCode || "—")}</td>
          <td>${escapeHtml(r.itemName || "—")}</td>
          <td>${escapeHtml(r.categoryName || "—")}</td>
          <td>${escapeHtml(r.subCategory || "—")}</td>
          <td>${escapeHtml(r.totalIn)}</td>
          <td>${escapeHtml(r.totalOut)}</td>
          <td>${escapeHtml(r.availableStock)}</td>
          <td>${escapeHtml(r.min ?? "—")}</td>
          <td>${escapeHtml(r.max ?? "—")}</td>
          <td>${escapeHtml(getStatus(r))}</td>
        </tr>`,
      )
      .join("");

    const html = `
  <html>
    <head>
      <title>Stock View - ${escapeHtml(printedOn)}</title>
      <style>
        @page { size: A4 landscape; margin: 8mm; }
        * { box-sizing: border-box; }
        body {
          font-family: Arial, Helvetica, sans-serif;
          color: #111;
          margin: 0;
          font-size: 10px;
        }
        .topbar {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 6px;
        }
        .title-center {
          text-align: center;
          flex: 1;
        }
        .title-center h1 {
          font-size: 13px;
          margin: 0 0 2px 0;
          font-weight: 700;
        }
        .sub {
          font-size: 9.5px;
          color: #333;
        }
        .company-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 2px solid #1f4e89;
          padding-bottom: 6px;
          margin-bottom: 8px;
        }
        .company-name {
          font-size: 14px;
          font-weight: 700;
          color: #1f4e89;
        }
        .printed-info {
          text-align: right;
          font-size: 9.5px;
          line-height: 1.4;
        }
        .loggedin {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 9px;
          margin-bottom: 4px;
        }
        .avatar {
          width: 16px;
          height: 16px;
          border-radius: 50%;
          background: #e5e7eb;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 8px;
          color: #374151;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          table-layout: auto;
        }
        th, td {
          border: 1px solid #cbd5e1;
          padding: 4px 6px;
          text-align: left;
          vertical-align: top;
          font-size: 9.5px;
        }
        th {
          background: #eef2f7;
          text-transform: uppercase;
          font-size: 8.5px;
          font-weight: 700;
          color: #1f2937;
          white-space: nowrap;
        }
        td.num {
          text-align: right;
        }
        tr:nth-child(even) td {
          background: #fafbfc;
        }
        .footer {
          margin-top: 10px;
          font-size: 9px;
          color: #444;
          border-top: 1px solid #cbd5e1;
          padding-top: 4px;
          display: flex;
          justify-content: space-between;
        }
      </style>
    </head>
    <body>
      <div class="topbar">
        <div style="font-size:9.5px;">
          ${escapeHtml(printedOn)}, ${escapeHtml(printedTime)}
        </div>
        <div class="title-center">
          <h1>Purchase Management System</h1>
          <div class="sub">Stock View – Printed on ${escapeHtml(printedOn)}</div>
        </div>
        
      </div>

      <div class="company-row">
       
      </div>

      <table>
        <thead>
          <tr>
            <th>Item Code</th>
            <th>Item</th>
            <th>Category</th>
            <th>Sub Category</th>
            <th>Total In</th>
            <th>Total Out</th>
            <th>Available Stock</th>
            <th>Min</th>
            <th>Max</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${bodyRows}
        </tbody>
      </table>

      <div class="footer">
        <div>Stock View</div>
        <div>Page 1 / 1</div>
      </div>
    </body>
  </html>`;

    // Hidden iframe → usi tab me print dialog (Save as PDF bhi)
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

    const prevTitle = document.title;
    document.title = `Stock View - ${printedOn}`;
    frameWindow.onafterprint = () => {
      document.title = prevTitle;
      iframe.remove();
    };

    setTimeout(() => {
      frameWindow.focus();
      frameWindow.print();
    }, 300);
  };

  const apiHeaders = useMemo(
    () => ({
      compcode: user?.Comp_Code,
      name: user?.name,
    }),
    [user?.Comp_Code, user?.name],
  );

  // ====================================================
  // LOAD STOCK DATA
  // ====================================================
  const load = useCallback(
    async (filters: typeof initialFilters) => {
      if (!user?.Comp_Code) return;

      setLoading(true);
      setApiError("");

      try {
        const payload = {
          CATEGORY_ID:
            filters.category !== ALL_CATEGORIES ? filters.category : null,
          SUB_CATEGORY_ID: null,
          ITEM_CODE: null,
          LOC_CODE: filters.branch !== ALL_BRANCHES ? filters.branch : null,
          SEARCH: null,
          DATE_FROM: filters.from || null,
          DATE_TO: filters.to || null,
        };

        const res = await axios.post(
          `${process.env.NEXT_PUBLIC_URL}${STOCK_VIEW_API}`,
          payload,
          { headers: apiHeaders },
        );

        if (res.data?.Status === false) {
          throw new Error(res.data?.Message || "Unable to fetch stock");
        }

        const data = getApiRows(res);
        setRows(data.map(normalizeRow));
      } catch (error: any) {
        console.error("Stock View API Error:", error);
        setRows([]);
        setApiError("Unable to load stock.");
      } finally {
        setLoading(false);
      }
    },
    [user?.Comp_Code, apiHeaders],
  );

  useEffect(() => {
    if (user?.Comp_Code) {
      load(applied);
    }
  }, [user?.Comp_Code, load]); // eslint-disable-line react-hooks/exhaustive-deps

  // ====================================================
  // LOAD BRANCHES
  // ====================================================
  useEffect(() => {
    if (!user?.Comp_Code) return;
    let cancelled = false;

    const loadBranches = async () => {
      try {
        const response = await axios.post(
          `${process.env.NEXT_PUBLIC_URL}${BRANCH_API}`,
          { multi_loc: 1, DMSMode: true },
          { headers: apiHeaders },
        );

        const findBranches = (obj: any): any[] => {
          if (!obj || typeof obj !== "object") return [];
          for (const [key, value] of Object.entries(obj)) {
            if (/^branch/i.test(key) && Array.isArray(value))
              return value.flat(Infinity);
            const nested = findBranches(value);
            if (nested.length) return nested;
          }
          return [];
        };

        const list = findBranches(response.data)
          .filter((b) => b?.value !== undefined && b?.value !== null)
          .map((b) => ({
            value: String(b.value),
            label: String(b.label ?? b.value),
          }));

        if (!cancelled) {
          const unique = Array.from(
            new Map(list.map((b) => [b.value, b])).values(),
          );
          setBranchOptions([
            { value: ALL_BRANCHES, label: "All branches" },
            ...unique,
          ]);
        }
      } catch (error) {
        console.error("Branch API Error:", error);
      }
    };

    loadBranches();
    return () => {
      cancelled = true;
    };
  }, [user?.Comp_Code, apiHeaders]);

  // ====================================================
  // LOAD CATEGORIES
  // ====================================================
  useEffect(() => {
    if (!user?.Comp_Code) return;

    const loadCategories = async () => {
      try {
        const res = await axios.post(
          `${process.env.NEXT_PUBLIC_URL}${CATEGORY_API}`,
          {},
          { headers: apiHeaders },
        );

        const data =
          res.data?.Data ?? res.data?.data ?? res.data?.Result ?? res.data;
        const options = Array.isArray(data)
          ? data.map((item: any) => ({
              value: String(item.value),
              label: String(item.label),
            }))
          : [];

        setCategoryOptions([
          { value: ALL_CATEGORIES, label: "All Categories" },
          ...options,
        ]);
      } catch (error) {
        console.error("Category loading error:", error);
      }
    };

    loadCategories();
  }, [user?.Comp_Code, apiHeaders]);

  // ====================================================
  // FILTER HANDLERS
  // ====================================================
  const setPreset = (preset: string) => {
    if (preset === "Custom") {
      setDraft((prev) => ({ ...prev, preset }));
      return;
    }
    const range = presetRange(preset);
    setDraft((prev) => ({ ...prev, preset, from: range.from, to: range.to }));
  };

  const show = () => {
    if (draft.from && draft.to && draft.from > draft.to) {
      Swal.fire("Check Dates", "Date From cannot be after Date To.", "warning");
      return;
    }
    setApplied({ ...draft });
    setActiveCategory(null);
    setSearch("");
    load(draft);
  };

  const resetFilters = () => {
    setDraft(initialFilters);
    setApplied(initialFilters);
    setActiveCategory(null);
    setSearch("");
    load(initialFilters);
  };

  // ====================================================
  // COMPUTED DATA
  // ====================================================
  const categories = useMemo<CategoryRow[]>(() => {
    const map = new Map<string, CategoryRow>();

    rows.forEach((r) => {
      const cur = map.get(r.categoryId) || {
        categoryId: r.categoryId,
        categoryName: r.categoryName,
        items: 0,
        totalIn: 0,
        totalOut: 0,
        availableStock: 0,
      };
      cur.items += 1;
      cur.totalIn += r.totalIn;
      cur.totalOut += r.totalOut;
      cur.availableStock += r.availableStock;
      map.set(r.categoryId, cur);
    });

    return Array.from(map.values());
  }, [rows]);

  const text = search.trim().toLowerCase();
  const showItems = applied.view === "item" || !!activeCategory;

  const visibleCategories = categories.filter((category) => {
    return (
      !text ||
      `${category.categoryId} ${category.categoryName}`
        .toLowerCase()
        .includes(text)
    );
  });

  const visibleItems = rows.filter(
    (r) =>
      (applied.category === ALL_CATEGORIES ||
        r.categoryId === applied.category) &&
      (!activeCategory ||
        applied.category !== ALL_CATEGORIES ||
        r.categoryId === activeCategory.categoryId) &&
      (!text ||
        `${r.itemName} ${r.itemCode} ${r.categoryName} ${r.subCategory}`
          .toLowerCase()
          .includes(text)),
  );

  // ====================================================
  // PRICE HISTORY
  // ====================================================
  const openHistory = async (item: StockRow) => {
    setHistoryItem(item);
    setHistory(null);

    if (!PRICE_HISTORY_API) {
      setHistoryLoading(false);
      Swal.fire(
        "API Not Configured",
        "Set NEXT_PUBLIC_PRICE_HISTORY_API in .env.local.",
        "info",
      );
      return;
    }

    setHistoryLoading(true);

    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}${PRICE_HISTORY_API}`,
        {
          multi_loc:
            applied.branch !== ALL_BRANCHES ? applied.branch : user?.branch,
          ITEM_ID: item.itemId,
          ITEM_CODE: item.itemCode,
          ITEM_NAME: item.itemName,
          LIMIT: 7,
        },
        { headers: apiHeaders },
      );

      const data = response.data?.Data || response.data?.data || response.data;
      setHistory(normalizeHistory(data));
    } catch (error: any) {
      console.error("Price History API Error:", error);
      setHistory({ purchases: [], contracts: [] });
      Swal.fire(
        "Error",
        error?.response?.data?.Message || "Unable to load price history.",
        "error",
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  // ====================================================
  // TABLE COLUMNS
  // ====================================================
  const categoryColumns = useMemo(
    () => [
      { Header: "Category ID", accessor: "categoryId" },
      {
        Header: "Category Name",
        accessor: "categoryName",
        Cell: ({ row }: any) => (
          <button
            type="button"
            onClick={() => {
              setActiveCategory(row.original);
              setDraft((d) => ({
                ...d,
                view: "item",
                category: row.original.categoryId,
              }));
              setApplied((d) => ({
                ...d,
                view: "item",
                category: row.original.categoryId,
              }));
            }}
            className="font-semibold text-[#24558c] hover:underline"
          >
            {row.original.categoryName}
          </button>
        ),
      },
      { Header: "Items", accessor: "items" },
      { Header: "Total In", accessor: "totalIn" },
      { Header: "Total Out", accessor: "totalOut" },
      { Header: "Available Stock", accessor: "availableStock" },
    ],
    [],
  );

  const itemColumns = useMemo(
    () => [
      { Header: "Item Code", accessor: "itemCode" },
      { Header: "Item", accessor: "itemName" },
      { Header: "Category", accessor: "categoryName" },
      { Header: "Sub Category", accessor: "subCategory" },
      { Header: "Total In", accessor: "totalIn" },
      { Header: "Total Out", accessor: "totalOut" },
      {
        Header: "Available Stock",
        accessor: "availableStock",
        Cell: ({ value }: any) => <span className="font-bold">{value}</span>,
      },
      { Header: "Min", accessor: "min", Cell: ({ value }: any) => (value != null ? value : "—") },
      { Header: "Max", accessor: "max", Cell: ({ value }: any) => (value != null ? value : "—") },
    
      {
        Header: "Price History",
        accessor: "action",
        Cell: ({ row }: any) => (
          <button
            type="button"
            onClick={() => openHistory(row.original)}
            className="font-semibold text-[#24558c]"
          >
            <History size={15} className="mr-1 inline" />
            Prices
          </button>
        ),
      },
    ],
    [openHistory],
  );

  // ====================================================
  // EXPORT CSV
  // ====================================================
  const exportExcel = () => {
    const headers = showItems
      ? [
          "Item Code",
          "Item",
          "Category",
          "Sub Category",
          "Total In",
          "Total Out",
          "Available Stock",
        ]
      : [
          "Category ID",
          "Category Name",
          "Items",
          "Total In",
          "Total Out",
          "Available Stock",
        ];

    const body = showItems
      ? visibleItems.map((r) => [
          r.itemCode,
          r.itemName,
          r.categoryName,
          r.subCategory,
          r.totalIn,
          r.totalOut,
          r.availableStock,
        ])
      : visibleCategories.map((c) => [
          c.categoryId,
          c.categoryName,
          c.items,
          c.totalIn,
          c.totalOut,
          c.availableStock,
        ]);

    const escapeCell = (value: any) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;
    const csv = [headers, ...body]
      .map((row) => row.map(escapeCell).join(","))
      .join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `stock-view-${toISO(new Date())}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  // ====================================================
  // RENDER
  // ====================================================
  return (
    <div className={`${PAGE_BG} w-full min-w-0 p-3 md:p-5`}>
      {/* HEADER */}
      <div className="mb-5 flex flex-col justify-between gap-4 md:flex-row md:items-start">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#24558c] dark:bg-[#172033] dark:text-blue-400">
            <PackageSearch size={30} strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-bold uppercase leading-tight text-gray-900 dark:text-white">
              Stock View
            </h1>
            <p className="mt-1 text-sm leading-5 text-gray-600 dark:text-[#A3A3A3]">
              Stock summary &amp; movement for any period. Click a category to
              see its items.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={exportExcel} className={BTN_OUTLINE}>
            <FileSpreadsheet size={18} /> Export Excel
          </button>
          <button type="button" onClick={printStock} className={BTN_OUTLINE}>
            <Printer size={18} /> Print
          </button>
          <button
            type="button"
            onClick={() => window.history.back()}
            className={BTN_OUTLINE}
          >
            <ArrowLeft size={18} />
            Back
          </button>
        </div>
      </div>

      {/* FILTER CARD */}
      <section className={`mb-5 w-full p-4 md:p-6 ${CARD}`}>
        <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-xl bg-[#eef2f7] p-1.5 dark:bg-[#141414]">
          <CalendarDays
            size={17}
            className="mx-2 shrink-0 text-gray-500 dark:text-[#A3A3A3]"
          />
          {datePresets.map((preset) => (
            <button
              type="button"
              key={preset}
              onClick={() => setPreset(preset)}
              className={`shrink-0 whitespace-nowrap rounded-lg px-4 py-2 text-[13.5px] font-semibold ${
                draft.preset === preset
                  ? "bg-white text-[#24558c] shadow-sm dark:bg-[#2563EB] dark:text-[#FFFFFF]"
                  : "text-gray-700 hover:bg-white/60 dark:text-[#A3A3A3] dark:hover:bg-[#262626]"
              }`}
            >
              {preset}
            </button>
          ))}
        </div>

        <div className="mt-4 grid w-full grid-cols-1 items-end gap-4 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end">
          <div>
            <Ainput
              title="Date From"
              type="date"
              name="from"
              value={draft.from}
              handleInputChange={(_name: string, value: any) =>
                setDraft((prev) => ({
                  ...prev,
                  from: String(value || ""),
                  preset: "Custom",
                }))
              }
            />
          </div>

          <div>
            <Ainput
              title="Date To"
              type="date"
              name="to"
              value={draft.to}
              handleInputChange={(_name: string, value: any) =>
                setDraft((prev) => ({
                  ...prev,
                  to: String(value || ""),
                  preset: "Custom",
                }))
              }
            />
          </div>

          <div className="relative z-40">
            <SelectSearch
              title="Branch"
              name="branch"
              options={branchOptions}
              selectedValue={draft.branch}
              value={draft.branch}
              handleInputChange={(_name: string, value: any) =>
                setDraft((prev) => ({
                  ...prev,
                  branch: String(value?.value ?? value ?? ALL_BRANCHES),
                }))
              }
              placeholder="All branches"
            />
          </div>

          {draft.view === "item" && (
            <div className="relative z-30">
              <SelectSearch
                title="Category"
                name="category"
                options={categoryOptions}
                selectedValue={draft.category}
                value={draft.category}
                handleInputChange={(_n: string, v: any) => {
                  setDraft((d) => ({
                    ...d,
                    category: String(v?.value ?? v ?? ALL_CATEGORIES),
                  }));
                }}
                placeholder="All Categories"
              />
            </div>
          )}

          <div>
            <label className="mb-2 block text-xs font-semibold text-gray-700 dark:text-white">
              View
            </label>
            <div className="flex gap-1 rounded-xl bg-[#eef2f7] p-1.5 dark:bg-[#141414]">
              {viewModes.map((mode) => (
                <button
                  type="button"
                  key={mode.value}
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      view: mode.value,
                      category:
                        mode.value === "item" ? prev.category : ALL_CATEGORIES,
                    }))
                  }
                  className={`flex-1 whitespace-nowrap rounded-lg px-3 py-2 text-[13px] font-bold ${
                    draft.view === mode.value
                      ? "bg-white text-[#24558c] shadow-sm dark:bg-[#2563EB] dark:text-[#FFFFFF]"
                      : "text-gray-600 hover:bg-white/60 dark:text-[#A3A3A3] dark:hover:bg-[#262626]"
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={show}
            disabled={loading}
            className={`${BTN_PRIMARY} h-[50px]`}
          >
            {loading ? "Loading..." : "Show"}
          </button>

          <button
            type="button"
            onClick={resetFilters}
            className={`${BTN_OUTLINE} h-[50px]`}
          >
            Reset Filters
          </button>
        </div>
      </section>

      {/* RESULT CARD */}
      <section className={`w-full min-w-0 overflow-hidden ${CARD}`}>
        <div className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center md:p-6">
          <div>
            {activeCategory && (
              <button
                type="button"
                onClick={() => {
                  setActiveCategory(null);
                  setSearch("");
                }}
                className={`mt-2 flex items-center gap-1 text-sm font-semibold ${ACCENT}`}
              >
                <ArrowLeft size={15} /> All categories
              </button>
            )}
          </div>
        </div>

        {/* TABLE */}
        <div className="w-full min-w-0 overflow-x-auto px-3 pb-4 md:px-4">
          {!showItems ? (
            <DataTable
              title={`Category-wise Stock (${visibleCategories.length})`}
              columns={categoryColumns}
              data={visibleCategories}
              selectValue="categoryId"
              filterPosition="FilterData"
              numericFilterColumns={[]}
              showTopSearch={false}
              showExcelExport={false}
              showColumnFilters={true}
              showPageSizeInFooter={true}
              initialPageSize={10}
            />
          ) : (
            <DataTable
              title={`Item-wise Stock (${visibleItems.length})`}
              columns={itemColumns}
              data={visibleItems}
              selectValue="itemId"
              filterPosition="FilterData"
              numericFilterColumns={[]}
              showTopSearch={false}
              showExcelExport={false}
              showColumnFilters={true}
              showPageSizeInFooter={true}
              initialPageSize={10}
            />
          )}

          {!loading &&
            !apiError &&
            ((showItems && !visibleItems.length) ||
              (!showItems && !visibleCategories.length)) && (
              <p className={`py-8 text-center text-sm ${MUTED}`}>
                No data found.
              </p>
            )}

          {apiError && (
            <p className={`py-8 text-center text-sm text-red-500`}>
              {apiError}
            </p>
          )}
        </div>
      </section>

      {/* PRICE HISTORY MODAL */}
      {historyItem && (
        <PriceHistoryDialog
          item={historyItem}
          history={history}
          loading={historyLoading}
          onClose={() => {
            setHistoryItem(null);
            setHistory(null);
          }}
        />
      )}
    </div>
  );
}
