"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  FileSpreadsheet,
  Printer,
  Search,
  FileText,
} from "lucide-react";

import Ainput from "@/components/atoms/Input";
import SelectSearch from "@/components/atoms/Select";
import DataTable from "@/components/Templates/reactTable";
import { useCurrentUser } from "@/app/hooks/use-current-user";

// ======================================================
// TYPES
// ======================================================

type AnyRow = Record<string, any>;
type ReportKey = "pr" | "po" | "grn" | "vendor" | "stock";
type Option = { value: string; label: string; raw?: any };

type Col = {
  header: string;
  key: string;
  render?: (row: AnyRow) => React.ReactNode;
  text?: (row: AnyRow) => string;
};

type Summary = { label: string; value: string };

type Filters = {
  preset: string;
  from: string;
  to: string;
  branch: string;
  department: string;
  status: string;
  vendor: string;
};

// ======================================================
// CONSTANTS
// ======================================================

const ALL = "ALL";

const DATE_PRESETS = [
  "All dates",
  "Today",
  "Last 2 days",
  "Last 7 days",
  "Last 1 month",
  "Last 3 months",
  "Custom",
];

const REPORTS: {
  key: ReportKey;
  title: string;
  short: string;
  headerDesc: string;
  filters: ("vendor" | "branch" | "department" | "status")[];
}[] = [
  {
    key: "pr",
    title: "1. Purchase Request Report",
    short:
      "Every request with its items, status, who approved or rejected it, and the order made from it",
    headerDesc:
      "Every request with its items, status, who approved or rejected it, and the order made from it.",
    filters: ["branch", "department", "status"],
  },
  {
    key: "po",
    title: "2. Purchase Order Report",
    short: "Every order item with value, GST and delivery",
    headerDesc:
      "Every order item with value, GST and delivery – or a summary by vendor, category, branch, department or month.",
    filters: ["branch", "vendor"],
  },
  {
    key: "grn",
    title: "3. Goods Receipt & Pending Delivery Report",
    short:
      "What was ordered, received and returned (with dates) and what is still pending",
    headerDesc:
      "What was ordered, received and returned (with dates) and what is still pending.",
    filters: ["branch", "vendor"],
  },
  {
    key: "vendor",
    title: "4. Vendor (Dealer) Statement",
    short:
      "Everything about one vendor: profile, KYC, orders, deliveries, returns, performance and payment due dates",
    headerDesc:
      "Everything about one vendor: profile, KYC, orders, deliveries, returns, performance and payment due dates.",
    filters: [],
  },
  {
    key: "stock",
    title: "5. Stock & Consumption Report",
    short:
      "Opening, purchased, used, transferred and closing stock with value and min/max status",
    headerDesc:
      "Opening, purchased, used, transferred and closing stock with value and min/max status.",
    filters: ["branch"],
  },
];

const PO_VIEWS = [
  { value: "item", label: "Item-wise detail" },
  { value: "vendor", label: "By vendor" },
  { value: "category", label: "By category" },
  { value: "branch", label: "By branch" },
  { value: "department", label: "By department" },
  { value: "month", label: "By month" },
];

const GRN_VIEWS = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending only" },
  { value: "received", label: "Fully received" },
];

const PR_STATUS: Option[] = [
  { value: ALL, label: "All" },
  { value: "Waiting", label: "Waiting" },
  { value: "Approved", label: "Approved" },
  { value: "Ordered", label: "Ordered" },
  { value: "Rejected", label: "Rejected" },
];

// ======================================================
// UI CLASSES
// ======================================================

const CARD =
  "rounded-2xl border border-[#E3E8EF] bg-white shadow-sm dark:border-[#262626] dark:bg-[#0d0d0d]";
const DIVIDER = "border-[#E3E8EF] dark:border-[#262626]";
const TEXT = "text-[#171C2C] dark:text-[#FFFFFF]";
const MUTED = "text-[#697386] dark:text-[#A3A3A3]";
const LABEL =
  "mb-2 block text-[13px] font-semibold text-[#424B5D] dark:text-[#D4D4D4]";

const BTN =
  "inline-flex items-center justify-center gap-2 rounded-[10px] border border-[#CFD6E2] bg-white px-4 py-2.5 text-sm font-semibold text-[#171C2C] transition hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#404040] dark:bg-[#171717] dark:text-[#E5E5E5] dark:hover:bg-[#262626]";

const TONES: Record<string, string> = {
  green: "bg-[#DCFCE7] text-[#166534] dark:bg-[#10361F] dark:text-[#86EFAC]",
  red: "bg-[#FEE2E2] text-[#991B1B] dark:bg-[#45191D] dark:text-[#FCA5A5]",
  amber: "bg-[#FEF3C7] text-[#92400E] dark:bg-[#43300D] dark:text-[#FCD34D]",
  cyan: "bg-[#CFFAFE] text-[#155E75] dark:bg-[#0C3743] dark:text-[#67E8F9]",
  purple: "bg-[#F3E8FF] text-[#6B21A8] dark:bg-[#3B1D5A] dark:text-[#D8B4FE]",
  gray: "bg-[#F3F4F6] text-[#4B5563] dark:bg-[#273043] dark:text-[#C3CAD9]",
};

const TONE_PRINT: Record<string, string> = {
  green: "#166534",
  red: "#991b1b",
  amber: "#92400e",
  cyan: "#155e75",
  purple: "#6b21a8",
  gray: "#4b5563",
};

// ======================================================
// HELPERS
// ======================================================

const toISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;

const todayISO = () => toISO(new Date());

const presetRange = (preset: string) => {
  if (preset === "All dates") return { from: "", to: "" };
  const start = new Date();
  if (preset === "Last 2 days") start.setDate(start.getDate() - 1);
  if (preset === "Last 7 days") start.setDate(start.getDate() - 6);
  if (preset === "Last 1 month") start.setMonth(start.getMonth() - 1);
  if (preset === "Last 3 months") start.setMonth(start.getMonth() - 3);
  return { from: toISO(start), to: todayISO() };
};

const TYPE_LABELS: Record<string, string> = {
  "1": "Employee Waise",
  "2": "Branch Waise",
  "3": "Common",
};

const formatType = (v: any) => {
  const key = String(v ?? "").trim();
  return TYPE_LABELS[key] || key || "—";
};

const fmtDate = (v?: string) => {
  if (!v) return "—";
  const d = new Date(`${String(v).slice(0, 10)}T00:00:00`);
  return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleDateString("en-GB");
};

const num = (v: any) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const sum = (rows: AnyRow[], key: string) =>
  rows.reduce((t, r) => t + num(r[key]), 0);
const unique = (rows: AnyRow[], key: string) =>
  new Set(rows.map((r) => r[key])).size;

const inr = (v: any) =>
  `₹ ${num(v).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

const inrShort = (v: number) => {
  if (v >= 1e7) return `₹${(v / 1e7).toFixed(1)}Cr`;
  if (v >= 1e5) return `₹${(v / 1e5).toFixed(1)}L`;
  if (v >= 1e3) return `₹${(v / 1e3).toFixed(0)}K`;
  return `₹${v.toLocaleString("en-IN")}`;
};

const escapeHtml = (v: unknown) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const statusTone = (text: string) => {
  const t = text.toLowerCase();
  if (/(rejected|below|late|short)/.test(t)) return "red";
  if (/(waiting|pending|soon|due today|partial)/.test(t)) return "amber";
  if (/(above|excess)/.test(t)) return "purple";
  if (/(ordered)/.test(t)) return "cyan";
  if (/(approved|received|delivered|closed|on time|healthy|ok|active)/.test(t))
    return "green";
  return "gray";
};

const grnStatus = (r: AnyRow) => {
  if (num(r.pending) <= 0) return "Received";
  if (!r.expected) return "Pending";
  const diff = Math.ceil(
    (new Date(`${String(r.expected).slice(0, 10)}T00:00:00`).getTime() -
      new Date(`${todayISO()}T00:00:00`).getTime()) /
      86400000,
  );
  if (diff < 0) return `${Math.abs(diff)} days late`;
  if (diff === 0) return "Due today";
  return `Due in ${diff} days`;
};

const Pill = ({ text }: { text: string }) => (
  <span
    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[11.5px] font-semibold ${
      TONES[statusTone(text)]
    }`}
  >
    <span>●</span>
    {text}
  </span>
);

const textOf = (c: Col, r: AnyRow) =>
  c.text ? c.text(r) : String(r[c.key] ?? "");

// ======================================================
// COLUMN DEFINITIONS
// ======================================================

const bold = (v: any) => <b className="whitespace-nowrap">{v || "—"}</b>;
const strong = (v: any) => (
  <b className="whitespace-nowrap text-[#1F4E89] dark:text-[#93C5FD]">
    {v || "—"}
  </b>
);

const PR_COLS: Col[] = [
  { header: "PR No.", key: "prNo", render: (r) => strong(r.prNo) },
  { header: "Date", key: "date", text: (r) => fmtDate(r.date) },
  { header: "Requested By", key: "requestedBy" },
  { header: "Department", key: "department" },
  { header: "Deliver To", key: "deliverTo" },
  {
    header: "Type",
    key: "type",
    render: (r) => (
      <span className="whitespace-nowrap font-semibold">
        {formatType(r.type)}
      </span>
    ),
    text: (r) => formatType(r.type),
  },
  { header: "Category", key: "category" },
  { header: "Item", key: "item", render: (r) => bold(r.item) },
  {
    header: "Qty",
    key: "qty",
    text: (r) => `${r.qty ?? ""} ${r.uom ?? ""}`.trim(),
  },
  {
    header: "Status",
    key: "status",
    render: (r) => <Pill text={r.status || "—"} />,
  },
  { header: "Approved / Rejected By", key: "actionBy" },
  { header: "Order No.", key: "orderNo" },
];

const PO_ITEM_COLS: Col[] = [
  { header: "PO No.", key: "poNo", render: (r) => bold(r.poNo) },
  { header: "PO Date", key: "poDate", text: (r) => fmtDate(r.poDate) },
  { header: "Vendor", key: "vendor" },
  { header: "Branch", key: "branch" },
  { header: "Department", key: "department" },
  { header: "Item", key: "item" },
  {
    header: "Qty",
    key: "qty",
    text: (r) => `${r.qty ?? ""} ${r.uom ?? ""}`.trim(),
  },
  {
    header: "Rate",
    key: "rate",
    text: (r) => (r.rate == null ? "—" : inr(r.rate)),
  },
  { header: "Taxable", key: "taxable", text: (r) => inr(r.taxable) },
  { header: "GST", key: "gst", text: (r) => inr(r.gst) },
  {
    header: "Total",
    key: "total",
    render: (r) => <b>{inr(r.total)}</b>,
    text: (r) => inr(r.total),
  },
  { header: "Delivery", key: "delivery", text: (r) => fmtDate(r.delivery) },
];

const poGroupCols = (label: string): Col[] => [
  { header: label, key: "group", render: (r) => bold(r.group) },
  { header: "Purchase Orders", key: "pos" },
  { header: "Item Lines", key: "lines" },
  { header: "Taxable", key: "taxable", text: (r) => inr(r.taxable) },
  { header: "GST", key: "gst", text: (r) => inr(r.gst) },
  {
    header: "Total",
    key: "total",
    render: (r) => <b>{inr(r.total)}</b>,
    text: (r) => inr(r.total),
  },
];

const GRN_COLS: Col[] = [
  {
    header: "PO No.",
    key: "poNo",
    render: (r) => (
      <div className="whitespace-nowrap">
        <b>{r.poNo || "—"}</b>
        <div className={`text-xs ${MUTED}`}>{fmtDate(r.poDate)}</div>
      </div>
    ),
    text: (r) => r.poNo,
  },
  { header: "Vendor", key: "vendor" },
  { header: "Item", key: "item", render: (r) => bold(r.item) },
  {
    header: "Ordered",
    key: "ordered",
    render: (r) => (
      <div className="whitespace-nowrap">
        <b>{r.ordered}</b> {r.uom}
        <div className={`text-xs ${MUTED}`}>on {fmtDate(r.poDate)}</div>
      </div>
    ),
    text: (r) => `${r.ordered ?? ""} ${r.uom ?? ""}`.trim(),
  },
  {
    header: "Received (Date · GRN)",
    key: "received",
    render: (r) =>
      num(r.received) > 0 ? (
        <div className="whitespace-nowrap">
          <b>{r.received}</b> {r.uom}
          <div className={`text-xs ${MUTED}`}>{r.receivedInfo}</div>
        </div>
      ) : (
        "—"
      ),
    text: (r) =>
      num(r.received) > 0
        ? `${r.received} ${r.uom ?? ""} ${r.receivedInfo ?? ""}`.trim()
        : "—",
  },
  {
    header: "Returned (Date · Reason)",
    key: "returned",
    render: (r) =>
      num(r.returned) > 0 ? (
        <div className="whitespace-nowrap">
          <b>{r.returned}</b> {r.uom}
          <div className={`text-xs ${MUTED}`}>{r.returnedInfo}</div>
        </div>
      ) : (
        "—"
      ),
    text: (r) =>
      num(r.returned) > 0
        ? `${r.returned} ${r.uom ?? ""} ${r.returnedInfo ?? ""}`.trim()
        : "—",
  },
  {
    header: "Pending",
    key: "pending",
    render: (r) => <b>{num(r.pending)}</b>,
    text: (r) => `${num(r.pending)} ${r.uom ?? ""}`.trim(),
  },
  { header: "Expected By", key: "expected", text: (r) => fmtDate(r.expected) },
  {
    header: "Status",
    key: "status",
    render: (r) => <Pill text={grnStatus(r)} />,
    text: (r) => grnStatus(r),
  },
];

const VENDOR_COLS: Col[] = [
  { header: "PO No.", key: "poNo", render: (r) => bold(r.poNo) },
  { header: "PO Date", key: "poDate", text: (r) => fmtDate(r.poDate) },
  { header: "Deliver To", key: "deliverTo" },
  { header: "Items", key: "items" },
  { header: "Order Value", key: "total", text: (r) => inr(r.total) },
  {
    header: "Received Value",
    key: "receivedValue",
    text: (r) => inr(r.receivedValue),
  },
  {
    header: "Pending Value",
    key: "pendingValue",
    text: (r) => inr(r.pendingValue),
  },
  { header: "Received", key: "receivedPct", text: (r) => `${r.receivedPct}%` },
  {
    header: "Last Receipt",
    key: "lastReceipt",
    text: (r) => fmtDate(r.lastReceipt),
  },
  {
    header: "Delivery",
    key: "delivery",
    render: (r) => <Pill text={r.delivery} />,
  },
  {
    header: "Payment Due By",
    key: "paymentDue",
    text: (r) => fmtDate(r.paymentDue),
  },
  {
    header: "Status",
    key: "status",
    render: (r) => <Pill text={r.status} />,
  },
];

const gradeOf = (pct: number | null) =>
  pct == null ? "—" : pct >= 90 ? "A" : pct >= 75 ? "B" : pct >= 50 ? "C" : "D";

const onTimePct = (rows: AnyRow[]) => {
  const done = rows.filter((x) => x.onTime != null);
  return done.length
    ? Math.round((done.filter((x) => x.onTime).length / done.length) * 100)
    : null;
};

const STOCK_COLS: Col[] = [
  { header: "Item Code", key: "itemCode" },
  { header: "Item", key: "item", render: (r) => bold(r.item) },
  { header: "Category", key: "category" },
  { header: "UOM", key: "uom" },
  { header: "Opening", key: "opening" },
  { header: "Purchased", key: "purchased" },
  { header: "Transfer In", key: "transferIn" },
  { header: "Consumed", key: "consumed" },
  { header: "Transfer Out", key: "transferOut" },
  {
    header: "Closing",
    key: "closing",
    render: (r) => <b>{r.closing}</b>,
    text: (r) => String(r.closing ?? ""),
  },
  { header: "Value", key: "value", text: (r) => inr(r.value) },
  { header: "Min / Max", key: "minMax" },
  {
    header: "Status",
    key: "status",
    render: (r) => <Pill text={r.status || "—"} />,
  },
];

// ======================================================
// SMALL COMPONENTS
// ======================================================

const SummaryGrid = ({ items }: { items: Summary[] }) => (
  <div
    className={`grid grid-cols-2 border-y sm:grid-cols-3 xl:grid-cols-6 ${DIVIDER} bg-[#F8FAFC] dark:bg-[#141414]`}
  >
    {items.map((s) => (
      <div key={s.label} className={`border-r p-4 last:border-r-0 ${DIVIDER}`}>
        <p className={`text-sm ${MUTED}`}>{s.label}</p>
        <p className={`mt-1 text-xl font-bold ${TEXT}`}>{s.value}</p>
      </div>
    ))}
  </div>
);

const Segmented = ({
  options,
  value,
  onChange,
}: {
  options: { value: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
}) => (
  <div className="inline-flex max-w-full flex-wrap gap-1 rounded-xl bg-[#EEF2F7] p-1 dark:bg-[#171717]">
    {options.map((o) => (
      <button
        type="button"
        key={o.value}
        onClick={() => onChange(o.value)}
        className={`whitespace-nowrap rounded-lg px-4 py-2 text-[13px] font-semibold transition ${
          value === o.value
            ? "bg-white text-[#1F4E89] shadow-sm dark:bg-[#2563EB] dark:text-[#FFFFFF]"
            : "text-[#4B5563] hover:bg-white/60 dark:text-[#A3A3A3] dark:hover:bg-[#262626]"
        }`}
      >
        {o.label}
      </button>
    ))}
  </div>
);

// ======================================================
// MAIN COMPONENT
// ======================================================

export default function Reports() {
  const router = useRouter();
  const user = useCurrentUser();

  const [report, setReport] = useState<ReportKey>("pr");
  const [search, setSearch] = useState("");
  const [poView, setPoView] = useState("item");
  const [grnView, setGrnView] = useState("all");

  const [filters, setFilters] = useState<Filters>({
    preset: "All dates",
    from: "",
    to: "",
    branch: ALL,
    department: ALL,
    status: ALL,
    vendor: ALL,
  });

  const [branchOptions, setBranchOptions] = useState<Option[]>([
    { value: ALL, label: "All branches" },
  ]);
  const [departmentOptions, setDepartmentOptions] = useState<Option[]>([
    { value: ALL, label: "All departments" },
  ]);
  const [vendorOptions, setVendorOptions] = useState<Option[]>([
    { value: ALL, label: "All vendors" },
  ]);
  const [contractRates, setContractRates] = useState<Map<string, number>>(
    new Map(),
  );

  // Report data (now mutable)
  const [data, setData] = useState<Record<ReportKey, AnyRow[]>>({
    pr: [],
    po: [],
    grn: [],
    vendor: [],
    stock: [],
  });

  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState("");

  const active = REPORTS.find((r) => r.key === report)!;

  // ====================================================
  // HEADERS
  // ====================================================
  const apiHeaders = useMemo(
    () => ({
      compcode: user?.Comp_Code,
      name: user?.name || "",
    }),
    [user?.Comp_Code, user?.name],
  );

  // ====================================================
  // BRANCH + DEPARTMENT
  // ====================================================
  const loadMasters = useCallback(async () => {
    if (!user?.Comp_Code) return;
    try {
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Purchase/AssetRequestPoNumber`,
        { EmpCode: user?.EMPCODE },
        { headers: apiHeaders },
      );
      const result = res.data?.Data ?? res.data?.data ?? res.data;

      const toOptions = (list: any): Option[] =>
        (Array.isArray(list) ? list : [])
          .filter((i: any) => i?.value != null)
          .map((i: any) => ({
            value: String(i.value),
            label: String(i.label ?? i.value),
          }));

      setBranchOptions([
        { value: ALL, label: "All branches" },
        ...toOptions(result?.Branches),
      ]);
      setDepartmentOptions([
        { value: ALL, label: "All departments" },
        ...toOptions(result?.Department),
      ]);
    } catch (error: any) {
      console.error("Masters API Error:", error?.response?.data || error);
    }
  }, [apiHeaders, user?.Comp_Code, user?.EMPCODE]);

  useEffect(() => {
    loadMasters();
  }, [loadMasters]);

  // ====================================================
  // VENDORS
  // ====================================================
  const loadVendors = useCallback(async () => {
    if (!user?.Comp_Code) return;
    try {
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Purchase/getVendorList`,
        { compcode: user.Comp_Code, Export_Type: 1 },
        { headers: apiHeaders },
      );

      if (res.data?.Status === false) {
        throw new Error(res.data?.Message || "Unable to load vendors");
      }

      const list: any[] = Array.isArray(res.data?.Result)
        ? res.data.Result
        : Array.isArray(res.data?.Data)
          ? res.data.Data
          : Array.isArray(res.data?.data)
            ? res.data.data
            : Array.isArray(res.data)
              ? res.data
              : [];

      const mapped: Option[] = list
        .filter((v) => {
          const status = String(v.status || "").toUpperCase();
          return status === "ACTIVE";
        })
        .map((v) => ({
          value: String(v.id ?? ""),
          label: v.vendor_code
            ? `${v.vendor_name} (${v.vendor_code})`
            : String(v.vendor_name || ""),
          raw: {
            ...v,
            address: [v.address1, v.address2].filter(Boolean).join(", "),
          },
        }))
        .filter((v) => v.value && v.label);

      setVendorOptions([{ value: ALL, label: "All vendors" }, ...mapped]);
    } catch (error: any) {
      console.error("Vendor list error:", error?.response?.data || error);
    }
  }, [apiHeaders, user?.Comp_Code]);

  useEffect(() => {
    loadVendors();
  }, [loadVendors]);

  // ====================================================
  // LOAD REPORT DATA FROM APIs
  // ====================================================
  const fetchAllPages = useCallback(
    async (endpoint: string, baseBody: Record<string, any>) => {
      // Page 1
      const firstRes = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}${endpoint}`,
        { ...baseBody, PAGE: 1, LIMIT: 100 },
        { headers: apiHeaders, params: { PAGE: 1, LIMIT: 100 } },
      );

      if (firstRes.data?.Status === false) {
        throw new Error(firstRes.data?.Message || "Failed to load");
      }

      const firstData = firstRes.data?.Data || [];
      const totalPages = Number(firstRes.data?.Pagination?.TOTAL_PAGES || 1);

      let all: any[] = Array.isArray(firstData) ? [...firstData] : [];

      for (let p = 2; p <= totalPages; p++) {
        const nextRes = await axios.post(
          `${process.env.NEXT_PUBLIC_URL}${endpoint}`,
          { ...baseBody, PAGE: p, LIMIT: 100 },
          { headers: apiHeaders, params: { PAGE: p, LIMIT: 100 } },
        );
        const nextData = nextRes.data?.Data || [];
        if (Array.isArray(nextData)) all.push(...nextData);
      }

      return all;
    },
    [apiHeaders],
  );

  const loadReportData = useCallback(async () => {
    if (!user?.Comp_Code) return;
    setReportLoading(true);
    setReportError("");

    try {
      const headers = {
        compcode: user.Comp_Code,
        name: user.name || "",
      };
      const branchId = filters.branch !== ALL ? filters.branch : null;
      const deptId = filters.department !== ALL ? filters.department : null;

      const fetchAllPages = async (
        endpoint: string,
        baseBody: Record<string, any>,
      ) => {
        const firstRes = await axios.post(
          `${process.env.NEXT_PUBLIC_URL}${endpoint}`,
          { ...baseBody, PAGE: 1, LIMIT: 100 },
          { headers, params: { PAGE: 1, LIMIT: 100 } },
        );

        if (firstRes.data?.Status === false) {
          throw new Error(firstRes.data?.Message || "Failed to load");
        }

        const firstData = firstRes.data?.Data || [];
        const totalPages = Number(firstRes.data?.Pagination?.TOTAL_PAGES || 1);

        let all: any[] = Array.isArray(firstData) ? [...firstData] : [];

        for (let p = 2; p <= totalPages; p++) {
          const nextRes = await axios.post(
            `${process.env.NEXT_PUBLIC_URL}${endpoint}`,
            { ...baseBody, PAGE: p, LIMIT: 100 },
            { headers, params: { PAGE: p, LIMIT: 100 } },
          );
          const nextData = nextRes.data?.Data || [];
          if (Array.isArray(nextData)) all.push(...nextData);
        }

        return all;
      };

      // PR status mapping
      const prStatus = (row: any) => {
        if (row.PO_NO || row.ORDER_NO) return "Ordered";
        const s = Number(row.DOC_STATUS);
        if (s === 0) return "Draft";
        if (s === 1) return "Waiting";
        if (s === 2) return "Approved";
        if (s === 3) return "Rejected";
        if (s === 4) return "Ordered";
        return String(row.DOC_STATUS || "");
      };

      // ---------- PR ----------
      if (report === "pr") {
        const masters = await fetchAllPages(
          "/Purchase/getPurchaseRequestView",
          { compcode: user.Comp_Code },
        );

        const mapped: any[] = [];
        masters.forEach((m: any) => {
          const details: any[] = Array.isArray(m.PO_DTL) ? m.PO_DTL : [];
          const status = prStatus(m);

          // sabse last level jisne approve / reject kiya
          let actionBy = "";
          if (["Approved", "Ordered", "Rejected"].includes(status)) {
            for (let i = 3; i >= 1; i--) {
              const s = Number(m[`APPR_${i}_STATUS`]);
              if (m[`APPR_${i}_CODE`] && [2, 3, 4].includes(s)) {
                actionBy = String(
                  m[`APPR_${i}_NAME`] || m[`APPR_${i}_CODE`],
                );
                break;
              }
            }
          }

          const base = {
            prNo: m.DOC_NO || "",
            date: m.DOC_DATE || "",
            requestedBy: String(m.REQUESTED_BY_NAME || m.REQUESTED_BY || ""),
            department: String(m.DEPARTMENT_NAME || m.DEPARTMENT_ID || ""),
            departmentId: m.DEPARTMENT_ID ?? "",
            deliverTo: String(
              m.DELIVERY_BRANCH_NAME || m.DELIVERY_BRANCH_ID || "",
            ),
            deliverToId: m.DELIVERY_BRANCH_ID ?? "",
            branchId: m.BRANCH_ID ?? "",
            type: m.REQUEST_TYPE,
            status,
            actionBy,
            orderNo: m.ORDER_NO || m.PO_NO || "",
          };

          (details.length ? details : [{}]).forEach((it: any) => {
            mapped.push({
              ...base,
              category: it.CATEGORY_NAME || "",
              item: it.ITEM_NAME || it.ITEM_DESC || it.OTHER_ITEM || "",
              qty: it.REQUEST_QTY ?? 0,
              uom: it.UOM || "",
            });
          });
        });

        setData((prev) => ({ ...prev, pr: mapped }));
      }

      // ---------- PO ----------
      if (report === "po") {
        const masters = await fetchAllPages("/Purchase/getPurchaseOrderView", {
          compcode: user.Comp_Code,
          INCLUDE_ITEMS: 1,
        });

        const mapped: any[] = [];
        masters.forEach((m: any) => {
          const details: any[] = Array.isArray(m.PO_DTL) ? m.PO_DTL : [];
          const base = {
            poNo: m.DOC_NO || "",
            poDate: m.DOC_DATE || "",
            vendor: m.VENDOR_NAME || "",
            vendorId: m.VENDOR_ID ?? "",
            branch: String(m.BRANCH_NAME || m.BRANCH_ID || ""),
            branchId: m.BRANCH_ID ?? "",
            department: String(m.DEPARTMENT_NAME || m.DEPARTMENT_ID || ""),
            departmentId: m.DEPARTMENT_ID ?? "",
          };
          if (!details.length) {
            // list API me items nahi aate, to PO header ke totals
            const received = num(m.TOTAL_RECEIVED_QTY);
            const pending = num(m.TOTAL_PENDING_QTY);
            mapped.push({
              ...base,
              item: "",
              category: "",
              qty: received + pending,
              uom: "",
              rate: null,
              taxable:
                num(m.TAXABLE_AMOUNT) ||
                num(m.SUB_TOTAL) - num(m.DISCOUNT_AMOUNT),
              gst: num(m.GST_AMOUNT),
              total: num(m.NET_AMOUNT),
              pendingQty: pending,
              delivery: m.EXPECTED_DELIVERY_DATE || "",
            });
          } else {
            details.forEach((it: any) => {
              mapped.push({
                ...base,
                item: it.ITEM_NAME || it.ITEM_DESC || it.OTHER_ITEM || "",
                category: it.CATEGORY_NAME || "",
                qty: it.ORDER_QTY || it.REQUEST_QTY || 0,
                uom: it.UOM || "",
                rate: it.RATE ?? 0,
                taxable: num(it.TAXABLE_AMOUNT),
                gst: num(it.GST_AMOUNT),
                total: num(it.TOTAL_AMOUNT),
                pendingQty: num(it.PENDING_QTY),
                delivery: it.EXPECTED_DATE || m.EXPECTED_DELIVERY_DATE || "",
              });
            });
          }
        });

        setData((prev) => ({ ...prev, po: mapped }));
      }

      // ---------- GRN ----------
      if (report === "grn") {
        // vendor aur expected date GRN API me nahi hai, PO list se aayega
        const [res, poMasters] = await Promise.all([
          axios.post(
            `${process.env.NEXT_PUBLIC_URL}/Purchase/getGRNHistory`,
            { REF_TRAN_ID: null, GRN_TRAN_ID: null },
            { headers },
          ),
          fetchAllPages("/Purchase/getPurchaseOrderView", {
            compcode: user.Comp_Code,
            INCLUDE_ITEMS: 1,
          }).catch((err) => {
            console.error("PO lookup for GRN failed:", err);
            return [] as any[];
          }),
        ]);
        const poById = new Map(
          poMasters.map((p: any) => [String(p.TRAN_ID), p]),
        );

        if (res.data?.Status === false) {
          throw new Error(res.data?.Message || "Unable to load GRN history");
        }

        const grnRows: any[] = res.data?.Data || [];
        const grnPoIds = new Set(
          grnRows.map((g: any) => String(g.PO_TRAN_ID)),
        );
        const mapped: any[] = [];

        grnRows.forEach((grn: any) => {
          const items: any[] = grn.ITEMS || [];
          const po: any = poById.get(String(grn.PO_TRAN_ID)) || {};
          items.forEach((it: any) => {
            const received = num(it.RECEIVED_QTY);
            const returned = num(it.RETURN_QTY);
            const pending = num(it.PENDING_QTY);
            const ordered = received + pending; // fallback (GRN me ORDER_QTY nahi hota)
            mapped.push({
              poNo: grn.PO_NO || "",
              poDate: grn.PO_DATE || "",
              vendor: grn.VENDOR_NAME || po.VENDOR_NAME || "",
              vendorId: grn.VENDOR_ID ?? po.VENDOR_ID ?? "",
              branch: grn.BRANCH_NAME || "",
              branchId: po.BRANCH_ID ?? grn.LOC_CODE ?? "",
              item: it.ITEM_NAME || "",
              uom: it.UOM || "",
              ordered,
              received,
              receivedInfo: grn.GRN_NO
                ? `${fmtDate(grn.GRN_DATE)} · ${grn.GRN_NO}`
                : "",
              returned,
              returnedInfo:
                returned > 0
                  ? [
                      grn.GRN_DATE ? fmtDate(grn.GRN_DATE) : "",
                      it.RETURN_REASON || it.REMARK || "",
                    ]
                      .filter(Boolean)
                      .join(" · ")
                  : "",
              pending,
              expected: it.EXPECTED_DATE ||
                grn.EXPECTED_DATE ||
                po.EXPECTED_DELIVERY_DATE ||
                "",
            });
          });
        });

        // Approved POs (DOC_STATUS === 2) jinka abhi tak koi GRN nahi bana hai
        poMasters.forEach((po: any) => {
          if (
            Number(po.DOC_STATUS) !== 2 ||
            grnPoIds.has(String(po.TRAN_ID))
          ) {
            return;
          }
          const items: any[] = Array.isArray(po.PO_DTL) ? po.PO_DTL : [];
          items.forEach((it: any) => {
            const pending = num(it.PENDING_QTY ?? it.ORDER_QTY);
            if (pending <= 0) return;
            mapped.push({
              poNo: po.DOC_NO || "",
              poDate: po.DOC_DATE || "",
              vendor: po.VENDOR_NAME || "",
              vendorId: po.VENDOR_ID ?? "",
              branch: po.BRANCH_NAME || "",
              branchId: po.BRANCH_ID ?? "",
              item: it.ITEM_NAME || it.ITEM_DESC || it.OTHER_ITEM || "",
              uom: it.UOM || "",
              ordered: num(it.ORDER_QTY ?? pending),
              received: 0,
              receivedInfo: "",
              returned: 0,
              returnedInfo: "",
              pending,
              expected: it.EXPECTED_DATE || po.EXPECTED_DELIVERY_DATE || "",
            });
          });
        });

        setData((prev) => ({ ...prev, grn: mapped }));
      }

      // ---------- VENDOR ----------
      if (report === "vendor") {
        const [masters, grnRes, rateRes] = await Promise.all([
          fetchAllPages("/Purchase/getPurchaseOrderView", {
            compcode: user.Comp_Code,
            INCLUDE_ITEMS: 1,
          }),
          axios
            .post(
              `${process.env.NEXT_PUBLIC_URL}/Purchase/getGRNHistory`,
              { REF_TRAN_ID: null, GRN_TRAN_ID: null },
              { headers },
            )
            .catch((err) => {
              console.error("GRN lookup for vendor statement failed:", err);
              return null;
            }),
          filters.vendor !== ALL
            ? axios
                .post(
                  `${process.env.NEXT_PUBLIC_URL}/Purchase/getVendorRateContract`,
                  {
                    vendor_id: Number(filters.vendor),
                    LOC_CODE: Number(user?.branch) || null,
                  },
                  { headers },
                )
                .catch(() => null)
            : Promise.resolve(null),
        ]);

        const rateMap = new Map<string, number>();
        const rateRows: any[] = Array.isArray(rateRes?.data?.Result)
          ? rateRes!.data.Result
          : [];
        rateRows.forEach((r: any) => {
          const rt = Number(r.rate);
          if (!(rt > 0)) return;
          const nm = String(r.ITEM_NAME || r.item_name || "").trim().toLowerCase();
          const cd = String(r.item_code || "").trim().toLowerCase();
          if (nm) rateMap.set(nm, rt);
          if (cd) rateMap.set(cd, rt);
        });
        setContractRates(rateMap);

        const grns: any[] = Array.isArray(grnRes?.data?.Data)
          ? grnRes!.data.Data
          : [];
        const PO_STATUS: Record<number, string> = {
          0: "Draft",
          1: "Waiting",
          2: "Approved",
          3: "Rejected",
          6: "Closed",
        };

        const mapped = masters.map((m: any) => {
          const myGrns = grns.filter(
            (g) => String(g.PO_TRAN_ID) === String(m.TRAN_ID),
          );
          const received = num(m.TOTAL_RECEIVED_QTY);
          const pending = num(m.TOTAL_PENDING_QTY);
          const qty = received + pending;
          const net = num(m.NET_AMOUNT);
          const receivedValue = qty ? (net * received) / qty : 0;

          const lastReceipt = myGrns
            .map((g) => String(g.GRN_DATE || "").slice(0, 10))
            .filter(Boolean)
            .sort()
            .pop() || "";
          const expected = String(m.EXPECTED_DELIVERY_DATE || "").slice(0, 10);
          const complete = received > 0 && pending <= 0;

          let paymentDue = "";
          const days = String(m.PAYMENT_TERMS || "").match(/(\d+)\s*days?/i);
          if (lastReceipt && days) {
            const d = new Date(`${lastReceipt}T00:00:00`);
            d.setDate(d.getDate() + Number(days[1]));
            paymentDue = toISO(d);
          }

          // item lines: PO_DTL mile to wahan se, warna GRN se
          const fromPO = Array.isArray(m.PO_DTL) && m.PO_DTL.length > 0;
          const rawLines: any[] = fromPO
            ? m.PO_DTL
            : myGrns.flatMap((g) => g.ITEMS || []);
          const lineMap = new Map<string, AnyRow>();
          rawLines.forEach((it: any) => {
            const item = it.ITEM_NAME || it.ITEM_DESC || it.OTHER_ITEM || "";
            if (!item) return;
            const key = String(it.PO_DETAIL_UTD ?? it.UTD ?? item);
            const cur = lineMap.get(key) || {
              item,
              code: it.ITEM_CODE || "",
              uom: it.UOM || "",
              ordered: fromPO ? num(it.ORDER_QTY) : 0,
              received: 0,
              returned: 0,
              rate: fromPO ? num(it.RATE) : null,
            };
            cur.received += num(it.RECEIVED_QTY);
            cur.returned += num(it.RETURN_QTY);
            if (!fromPO)
              cur.ordered = Math.max(
                cur.ordered,
                cur.received + num(it.PENDING_QTY),
              );
            lineMap.set(key, cur);
          });
          const lines = Array.from(lineMap.values());

          return {
            poNo: m.DOC_NO || "",
            poDate: m.DOC_DATE || "",
            vendor: m.VENDOR_NAME || "",
            vendorId: String(m.VENDOR_ID ?? ""),
            deliverToId: m.DELIVERY_BRANCH_ID ?? "",
            deliverTo: String(m.DELIVERY_BRANCH_ID ?? ""),
            items: lines.length
              ? lines[0].item +
                (lines.length > 1 ? ` +${lines.length - 1} more` : "")
              : "",
            lines,
            total: net,
            receivedValue,
            pendingValue: net - receivedValue,
            receivedPct: qty ? Math.round((received / qty) * 100) : 0,
            lastReceipt,
            paymentDue,
            paymentTerms: m.PAYMENT_TERMS || "",
            returned: num(m.TOTAL_RETURN_QTY),
            onTime:
              complete && lastReceipt && expected
                ? lastReceipt <= expected
                : null,
            delivery: complete
              ? "Delivered"
              : received > 0
                ? "Partial"
                : "Pending",
            status:
              PO_STATUS[Number(m.DOC_STATUS)] || String(m.DOC_STATUS ?? "—"),
          };
        });

        setData((prev) => ({ ...prev, vendor: mapped }));
      }

      // ---------- STOCK ----------
      if (report === "stock") {
        const res = await axios.post(
          `${process.env.NEXT_PUBLIC_URL}/Purchase/getPurchaseStockView`,
          {
            CATEGORY_ID: null,
            SUB_CATEGORY_ID: null,
            ITEM_CODE: null,
            LOC_CODE: branchId,
            SEARCH: null,
            DATE_FROM: filters.from || null,
            DATE_TO: filters.to || null,
          },
          { headers },
        );

        if (res.data?.Status === false) {
          throw new Error(res.data?.Message || "Unable to fetch stock");
        }

        const dataRaw = res.data?.Data ?? res.data?.data ?? res.data;

        // API single object ya array — dono handle
        let list: any[] = [];
        if (Array.isArray(dataRaw)) list = dataRaw;
        else if (Array.isArray(dataRaw?.Data)) list = dataRaw.Data;
        else if (dataRaw && typeof dataRaw === "object") list = [dataRaw];

        const mapped = list
          .filter((r: any) => r && (r.ITEM_CODE || r.ITEM_NAME))
          .map((r: any) => ({
            itemCode: String(r.ITEM_CODE ?? ""),
            item: r.ITEM_NAME || "",
            category: r.CATEGORY_NAME || "",
            uom: r.UOM || "",
            opening: num(r.OPENING_STOCK ?? r.OPENING ?? 0),
            purchased: num(r.PURCHASED_QTY ?? r.PURCHASED ?? 0),
            transferIn: num(r.TRANSFER_IN_QTY ?? r.TRANSFER_IN ?? 0),
            consumed: num(r.CONSUMED_QTY ?? r.CONSUMED ?? 0),
            transferOut: num(r.TRANSFER_OUT_QTY ?? r.TRANSFER_OUT ?? 0),
            closing: num(r.AVAILABLE_STOCK ?? r.CLOSING_STOCK ?? 0),
            value: num(r.STOCK_VALUE ?? r.VALUE ?? 0),
            minMax: `${r.MIN_STOCK ?? "—"} / ${r.MAX_STOCK ?? "—"}`,
            status:
              num(r.AVAILABLE_STOCK ?? r.CLOSING_STOCK ?? 0) <= 0
                ? "Out of stock"
                : num(r.MIN_STOCK ?? 0) > 0 &&
                    num(r.AVAILABLE_STOCK ?? r.CLOSING_STOCK ?? 0) <
                      num(r.MIN_STOCK)
                  ? "Below minimum"
                  : "Healthy",
          }));

        setData((prev) => ({ ...prev, stock: mapped }));
      }
    } catch (error: any) {
      console.error("Report load error:", error);
      setReportError(
        error?.response?.data?.Message ||
          error?.message ||
          "Unable to load report data",
      );
    } finally {
      setReportLoading(false);
    }
  }, [
    report,
    filters.branch,
    filters.department,
    filters.vendor,
    filters.from,
    filters.to,
    user?.Comp_Code,
    user?.name,
  ]);

  // 🔑 Loop fix: only primitive deps
  useEffect(() => {
    loadReportData();
  }, [loadReportData]);

  // ====================================================
  // FILTER HANDLERS
  // ====================================================
  const setPreset = (preset: string) => {
    if (preset === "Custom") {
      setFilters((f) => ({ ...f, preset }));
      return;
    }
    const range = presetRange(preset);
    setFilters((f) => ({ ...f, preset, from: range.from, to: range.to }));
  };

  const pickReport = (key: ReportKey) => {
    setReport(key);
    setSearch("");
  };

  const pickValue = (v: any, fallback = ALL) =>
    String(v?.value ?? v ?? fallback);

  // ====================================================
  // ROWS (filter by period, branch, etc.)
  // ====================================================
  // PO ki VENDOR_ID vendor list me na ho (purani id), to unique naam se match
  const belongsToVendor = useCallback(
    (r: AnyRow, selected: string) => {
      if (selected === ALL) return false;
      if (String(r.vendorId) === selected) return true;
      const list = vendorOptions.filter((v) => v.value !== ALL);
      if (list.some((v) => v.value === String(r.vendorId))) return false;
      const norm = (x: any) => String(x ?? "").trim().toLowerCase();
      const same = list.filter(
        (v) => norm(v.raw?.vendor_name) === norm(r.vendor),
      );
      return same.length === 1 && same[0].value === selected;
    },
    [vendorOptions],
  );

  const baseRows = useMemo(() => {
    const text = search.trim().toLowerCase();
    const dateKey = report === "pr" ? "date" : "poDate";

    // PR me department / branch ki id aati hai, naam dropdown se lagao
    const nameOf = (options: Option[], id: any, fallback: string) =>
      options.find((o) => o.value === String(id))?.label || fallback;
    const source =
      report === "pr"
        ? data.pr.map((r) => ({
            ...r,
            department: nameOf(departmentOptions, r.departmentId, r.department),
            deliverTo: nameOf(branchOptions, r.deliverToId, r.deliverTo),
          }))
        : report === "po"
          ? data.po.map((r) => ({
              ...r,
              department: nameOf(
                departmentOptions,
                r.departmentId,
                r.department,
              ),
              branch: nameOf(branchOptions, r.branchId, r.branch),
            }))
          : report === "vendor"
            ? data.vendor
                .filter((r) => belongsToVendor(r, filters.vendor))
                .map((r) => ({
                  ...r,
                  deliverTo: nameOf(branchOptions, r.deliverToId, r.deliverTo),
                }))
            : data[report];

    return source.filter((r) => {
      const d = String(r[dateKey] ?? "").slice(0, 10);
      if (d) {
        if (filters.from && d < filters.from) return false;
        if (filters.to && d > filters.to) return false;
      }
      if (
        filters.branch !== ALL &&
        r.branchId != null &&
        String(r.branchId) !== filters.branch
      )
        return false;
      if (
        filters.department !== ALL &&
        r.departmentId != null &&
        String(r.departmentId) !== filters.department
      )
        return false;
      if (
        report !== "vendor" &&
        filters.vendor !== ALL &&
        (report === "po"
          ? !belongsToVendor(r, filters.vendor)
          : r.vendorId != null && String(r.vendorId) !== filters.vendor)
      )
        return false;
      if (
        report === "pr" &&
        filters.status !== ALL &&
        r.status !== filters.status
      )
        return false;
      if (report === "grn") {
        if (grnView === "pending" && num(r.pending) <= 0) return false;
        if (grnView === "received" && num(r.pending) > 0) return false;
      }
      if (text && !Object.values(r).join(" ").toLowerCase().includes(text))
        return false;
      return true;
    });
  }, [
    data,
    report,
    filters,
    search,
    grnView,
    branchOptions,
    departmentOptions,
    belongsToVendor,
  ]);

  // PO summary view
  const groupedPO = useMemo(() => {
    if (report !== "po" || poView === "item") return [];
    const map = new Map<string, AnyRow>();
    baseRows.forEach((r) => {
      const group =
        poView === "month"
          ? new Date(
              `${String(r.poDate || "").slice(0, 7)}-01T00:00:00`,
            ).toLocaleDateString("en-GB", { month: "short", year: "numeric" })
          : String(r[poView] || "—");
      const cur = map.get(group) || {
        group,
        poSet: new Set<string>(),
        lines: 0,
        taxable: 0,
        gst: 0,
        total: 0,
      };
      cur.poSet.add(r.poNo);
      cur.lines += 1;
      cur.taxable += num(r.taxable);
      cur.gst += num(r.gst);
      cur.total += num(r.total);
      map.set(group, cur);
    });
    return Array.from(map.values()).map((g) => ({ ...g, pos: g.poSet.size }));
  }, [baseRows, report, poView]);

  const vendorItems = useMemo(() => {
    if (report !== "vendor") return [];
    const nameById = new Map(
      vendorOptions.map((v) => [v.value, v.raw?.vendor_name || v.label]),
    );
    const lowest = new Map<string, { rate: number; vendor: string }>();
    data.vendor.forEach((po) =>
      (po.lines || []).forEach((l: AnyRow) => {
        if (!l.rate) return;
        const cur = lowest.get(l.item);
        if (!cur || l.rate < cur.rate)
          lowest.set(l.item, {
            rate: l.rate,
            vendor: po.vendor || nameById.get(po.vendorId) || "",
          });
      }),
    );

    const map = new Map<string, AnyRow>();
    baseRows.forEach((po) =>
      (po.lines || []).forEach((l: AnyRow) => {
        const cur = map.get(l.item) || {
          item: l.item,
          code: l.code,
          uom: l.uom,
          ordered: 0,
          received: 0,
          returned: 0,
          rateQty: 0,
          rateSum: 0,
          lastRate: null,
          lastDate: "",
        };
        cur.ordered += l.ordered;
        cur.received += l.received;
        cur.returned += l.returned;
        if (l.rate) {
          cur.rateQty += l.ordered;
          cur.rateSum += l.rate * l.ordered;
          if (String(po.poDate) >= cur.lastDate) {
            cur.lastRate = l.rate;
            cur.lastDate = String(po.poDate);
          }
        }
        map.set(l.item, cur);
      }),
    );
    return Array.from(map.values()).map((x) => ({
      ...x,
      avgRate: x.rateQty ? x.rateSum / x.rateQty : null,
      lowest: lowest.get(x.item) || null,
    }));
  }, [data.vendor, baseRows, report, vendorOptions]);

  const cols: Col[] = useMemo(() => {
    if (report === "pr") return PR_COLS;
    if (report === "po")
      return poView === "item"
        ? PO_ITEM_COLS
        : poGroupCols(
            PO_VIEWS.find((v) => v.value === poView)?.label.replace(
              "By ",
              "",
            ) || "Group",
          );
    if (report === "grn") return GRN_COLS;
    if (report === "vendor") return VENDOR_COLS;
    return STOCK_COLS;
  }, [report, poView]);

  const tableRows = report === "po" && poView !== "item" ? groupedPO : baseRows;

  const tableColumns = useMemo(
    () =>
      cols.map((c) => ({
        Header: c.header.toUpperCase(),
        accessor: c.key,
        Cell: ({ row }: any) =>
          c.render ? (
            c.render(row.original)
          ) : (
            <span className="whitespace-nowrap">
              {textOf(c, row.original) || "—"}
            </span>
          ),
      })),
    [cols],
  );

  // ====================================================
  // SUMMARY
  // ====================================================
  const summary: Summary[] = useMemo(() => {
    const r = baseRows;
    if (report === "pr") {
      const byPr = (list: AnyRow[]) => unique(list, "prNo");
      return [
        { label: "Requests", value: String(byPr(r)) },
        { label: "Items", value: String(r.length) },
        {
          label: "Approved / ordered",
          value: String(
            byPr(r.filter((x) => ["Approved", "Ordered"].includes(x.status))),
          ),
        },
        {
          label: "Waiting",
          value: String(byPr(r.filter((x) => x.status === "Waiting"))),
        },
        {
          label: "Rejected",
          value: String(byPr(r.filter((x) => x.status === "Rejected"))),
        },
      ];
    }
    if (report === "po")
      return [
        { label: "Purchase orders", value: String(unique(r, "poNo")) },
        { label: "Item lines", value: String(r.length) },
        { label: "Taxable value", value: inrShort(sum(r, "taxable")) },
        { label: "GST", value: inrShort(sum(r, "gst")) },
        { label: "Total value", value: inrShort(sum(r, "total")) },
        { label: "Pending qty", value: String(sum(r, "pendingQty")) },
      ];
    if (report === "grn") {
      const today = todayISO();
      return [
        { label: "Order lines", value: String(r.length) },
        {
          label: "Fully received",
          value: String(r.filter((x) => num(x.pending) <= 0).length),
        },
        {
          label: "Still pending",
          value: String(r.filter((x) => num(x.pending) > 0).length),
        },
        {
          label: "Late",
          value: String(
            r.filter(
              (x) =>
                num(x.pending) > 0 &&
                x.expected &&
                String(x.expected).slice(0, 10) < today,
            ).length,
          ),
        },
        { label: "Returned qty", value: String(sum(r, "returned")) },
      ];
    }
    if (report === "vendor") {
      const valid = r.filter((x) => x.status !== "Rejected");
      const pct = onTimePct(valid);
      const nextDue = valid
        .map((x) => String(x.paymentDue || ""))
        .filter((d) => d && d >= todayISO())
        .sort()[0];
      return [
        { label: "Purchase orders", value: String(unique(valid, "poNo")) },
        { label: "Order value", value: inrShort(sum(valid, "total")) },
        { label: "Received value", value: inrShort(sum(valid, "receivedValue")) },
        { label: "Pending value", value: inrShort(sum(valid, "pendingValue")) },
        { label: "Returned qty", value: String(sum(valid, "returned")) },
        { label: "On-time delivery", value: pct == null ? "—" : `${pct}%` },
        { label: "Grade", value: gradeOf(pct) },
        { label: "Next payment due", value: fmtDate(nextDue) },
      ];
    }
    return [
      { label: "Items", value: String(r.length) },
      { label: "Closing stock value", value: inrShort(sum(r, "value")) },
      { label: "Value consumed", value: inrShort(sum(r, "consumedValue")) },
      {
        label: "Below minimum",
        value:
          filters.branch === ALL
            ? "Pick a branch"
            : String(r.filter((x) => /below/i.test(String(x.status))).length),
      },
    ];
  }, [baseRows, report, filters.branch]);

  // ====================================================
  // EXPORT (CSV) + PRINT
  // ====================================================
  const exportExcel = () => {
    if (!tableRows.length) return;
    const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = [
      cols.map((c) => c.header),
      ...tableRows.map((r) => cols.map((c) => textOf(c, r))),
    ]
      .map((row) => row.map(esc).join(","))
      .join("\r\n");

    const url = URL.createObjectURL(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `${active.title.replace(/[^\w ]+/g, "").trim()}-${todayISO()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const printReport = () => {
    if (!tableRows.length) return;

    const head = cols.map((c) => `<th>${escapeHtml(c.header)}</th>`).join("");
    const body = tableRows
      .map(
        (r) =>
          `<tr>${cols
            .map((c) => {
              const t = textOf(c, r) || "—";
              const isStatus = ["status", "onTime"].includes(c.key);
              return isStatus
                ? `<td style="color:${TONE_PRINT[statusTone(t)]};font-weight:700">${escapeHtml(t)}</td>`
                : `<td>${escapeHtml(t)}</td>`;
            })
            .join("")}</tr>`,
      )
      .join("");

    const cards = summary
      .map(
        (s) =>
          `<div class="card"><div class="muted">${escapeHtml(s.label)}</div><b>${escapeHtml(s.value)}</b></div>`,
      )
      .join("");

    const html = `
      <html>
        <head>
          <title>${escapeHtml(active.title)}</title>
          <style>
            @page { size: A4 landscape; margin: 10mm; }
            body { font-family: Inter, Arial, sans-serif; font-size: 10px; color:#171c2c; margin:0; }
            header { display:flex; justify-content:space-between; align-items:flex-end; border-bottom:2px solid #1f4e89; padding-bottom:6px; margin-bottom:10px; }
            h1 { font-size:15px; color:#1f4e89; margin:0; }
            .cards { display:flex; gap:8px; margin-bottom:10px; flex-wrap:wrap; }
            .card { border:1px solid #d6dce6; border-radius:6px; padding:6px 10px; min-width:90px; }
            .card b { font-size:13px; }
            .muted { color:#697386; font-size:9px; }
            table { width:100%; border-collapse:collapse; }
            th, td { border:1px solid #d6dce6; padding:5px 6px; text-align:left; vertical-align:middle; }
            th { background:#f0f3f8; text-transform:uppercase; font-size:8.5px; }
            tr { page-break-inside:avoid; }
          </style>
        </head>
        <body>
          <header>
            <h1>${escapeHtml(user?.Comp_Name || "Company")}</h1>
            <span>${escapeHtml(active.title.replace(/^\d+\.\s*/, ""))} · Printed on ${escapeHtml(new Date().toLocaleDateString("en-GB"))}</span>
          </header>
          <div class="cards">${cards}</div>
          <table>
            <thead><tr>${head}</tr></thead>
            <tbody>${body}</tbody>
          </table>
        </body>
      </html>`;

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
    document.title = active.title.replace(/^\d+\.\s*/, "");
    frameWindow.onafterprint = () => {
      document.title = prevTitle;
      iframe.remove();
    };

    setTimeout(() => {
      frameWindow.focus();
      frameWindow.print();
    }, 300);
  };

  // ====================================================
  // RENDER HELPERS
  // ====================================================
  const branchSelect = (
    <div className="relative z-[40]">
      <SelectSearch
        title="Branch"
        name="branch"
        options={branchOptions}
        selectedValue={filters.branch}
        value={filters.branch}
        handleInputChange={(_n: string, v: any) =>
          setFilters((f) => ({ ...f, branch: pickValue(v) }))
        }
        placeholder="All branches"
      />
    </div>
  );

  const departmentSelect = (
    <div className="relative z-[39]">
      <SelectSearch
        title="Department"
        name="department"
        options={departmentOptions}
        selectedValue={filters.department}
        value={filters.department}
        handleInputChange={(_n: string, v: any) =>
          setFilters((f) => ({ ...f, department: pickValue(v) }))
        }
        placeholder="All departments"
      />
    </div>
  );

  const vendorSelect = (title = "Vendor") => (
    <div className="relative z-[38]">
      <SelectSearch
        title={title}
        name="vendor"
        options={
          report === "vendor"
            ? vendorOptions.filter((v) => v.value !== ALL)
            : vendorOptions
        }
        selectedValue={
          filters.vendor === ALL && report === "vendor" ? "" : filters.vendor
        }
        value={
          filters.vendor === ALL && report === "vendor" ? "" : filters.vendor
        }
        handleInputChange={(_n: string, v: any) =>
          setFilters((f) => ({ ...f, vendor: pickValue(v) }))
        }
        placeholder={report === "vendor" ? "Select vendor" : "All vendors"}
      />
    </div>
  );

  const statusSelect = (
    <div className="relative z-[37]">
      <SelectSearch
        title="Status"
        name="status"
        options={PR_STATUS}
        selectedValue={filters.status}
        value={filters.status}
        handleInputChange={(_n: string, v: any) =>
          setFilters((f) => ({ ...f, status: pickValue(v) }))
        }
        placeholder="All"
      />
    </div>
  );

  const periodBlock = (
    <>
      <div>
        <label className={LABEL}>Period</label>
        <div className="flex max-w-full items-center gap-1 overflow-x-auto rounded-xl bg-[#EEF2F7] p-1.5 dark:bg-[#171717]">
          <CalendarDays
            size={17}
            className="mx-2 shrink-0 text-[#6B7280] dark:text-[#A3A3A3]"
          />
          {DATE_PRESETS.map((p) => (
            <button
              type="button"
              key={p}
              onClick={() => setPreset(p)}
              className={`shrink-0 whitespace-nowrap rounded-lg px-4 py-2 text-[13px] font-semibold transition ${
                filters.preset === p
                  ? "bg-white text-[#1F4E89] shadow-sm dark:bg-[#2563EB] dark:text-[#FFFFFF]"
                  : "text-[#4B5563] hover:bg-white/60 dark:text-[#A3A3A3] dark:hover:bg-[#262626]"
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Ainput
          title="From"
          type="date"
          name="from"
          value={filters.from}
          handleInputChange={(_n: string, v: any) =>
            setFilters((f) => ({
              ...f,
              from: String(v ?? ""),
              preset: "Custom",
            }))
          }
        />
        <Ainput
          title="To"
          type="date"
          name="to"
          value={filters.to}
          handleInputChange={(_n: string, v: any) =>
            setFilters((f) => ({
              ...f,
              to: String(v ?? ""),
              preset: "Custom",
            }))
          }
        />
        {active.filters.includes("branch") && branchSelect}
        {active.filters.includes("department") && departmentSelect}
        {active.filters.includes("vendor") && vendorSelect()}
        {active.filters.includes("status") && statusSelect}
      </div>
    </>
  );

  // ====================================================
  // UI
  // ====================================================
  return (
    <div className="min-h-screen w-full min-w-0 bg-[#F4F6FA] p-3 font-[Inter,system-ui,sans-serif] text-[#171C2C] dark:bg-black dark:text-[#E5E5E5] sm:p-5">
      {/* HEADER */}

      <div className="mt-5 flex items-center justify-between gap-4">
        <div>
          <h1 className={`text-[28px] font-bold ${TEXT}`}>Reports</h1>
          <p className={`mt-1 text-sm ${MUTED}`}>
            5 simple reports. Pick one, set the period and filters, then Export
            to Excel or Print.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.history.back()}
          className={`${BTN} !px-4 !py-2 shrink-0`}
        >
          <ArrowLeft size={16} /> Back
        </button>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
        {/* LEFT: CHOOSE A REPORT */}
        <aside className={`${CARD} h-fit p-3 lg:sticky lg:top-4`}>
          <p className="px-3 pb-2 pt-2 text-[11.5px] font-bold uppercase tracking-wider text-[#8A94A6] dark:text-[#737373]">
            Choose a report
          </p>
          <div className="space-y-1">
            {REPORTS.map((r) => (
              <button
                type="button"
                key={r.key}
                onClick={() => pickReport(r.key)}
                className={`w-full rounded-xl px-3 py-3 text-left transition ${
                  report === r.key
                    ? "bg-[#EAF1FA] dark:bg-[#1E2D47]"
                    : "hover:bg-[#F8FAFC] dark:hover:bg-[#171717]"
                }`}
              >
                <span
                  className={`block text-[15px] font-semibold ${
                    report === r.key
                      ? "text-[#1F4E89] dark:text-[#93C5FD]"
                      : "text-[#374151] dark:text-[#E5E5E5]"
                  }`}
                >
                  {r.title}
                </span>
                <span className={`mt-1 block text-[13px] leading-5 ${MUTED}`}>
                  {r.short}
                </span>
              </button>
            ))}
          </div>
        </aside>

        {/* RIGHT: REPORT */}
        <section className={`${CARD} min-w-0`}>
          {/* Title + actions */}
          <div
            className={`flex flex-col justify-between gap-3 border-b p-5 sm:flex-row sm:items-start ${DIVIDER}`}
          >
            <div className="min-w-0">
              <h2 className={`text-lg font-bold ${TEXT}`}>{active.title}</h2>
              <p className={`mt-1 text-sm ${MUTED}`}>{active.headerDesc}</p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={exportExcel}
                disabled={!tableRows.length}
                className={BTN}
              >
                <FileSpreadsheet size={17} /> Export Excel
              </button>
              <button
                type="button"
                onClick={printReport}
                disabled={!tableRows.length}
                className={BTN}
              >
                <Printer size={17} /> Print
              </button>
            </div>
          </div>

          {/* Filters */}
          <div className="space-y-5 p-5">
            {report === "vendor" && (
              <div className="max-w-md">{vendorSelect()}</div>
            )}
            {report === "vendor" &&
              (() => {
                const vendor = vendorOptions.find(
                  (v) => v.value === filters.vendor,
                );
                const raw = vendor?.raw || {};
                const pick = (...keys: string[]) =>
                  keys
                    .map((k) => raw[k])
                    .find(
                      (x) =>
                        x !== undefined &&
                        x !== null &&
                        String(x).trim() !== "",
                    ) || "";

                const orders = baseRows.filter((x) => x.status !== "Rejected");
                const pct = onTimePct(orders);
                const latest = [...orders].sort((a, b) =>
                  String(b.poDate).localeCompare(String(a.poDate)),
                );
                const fields: [string, string][] = [
                  ["Vendor code", pick("vendor_code")],
                  ["Status", pick("status")],
                  [
                    "Type / Category",
                    [pick("vendor_type"), pick("vendor_category")]
                      .filter(Boolean)
                      .join(" · "),
                  ],
                  ["Contact", pick("contact_person", "contact_name")],
                  ["Mobile", pick("mobile", "phone")],
                  ["Email", pick("email")],
                  ["Address", pick("address")],
                  ["GSTIN", pick("gstin", "gst_no")],
                  ["PAN", pick("pan", "pan_no")],
                  ["MSME", pick("msme")],
                  ["Bank", pick("bank_name")],
                  [
                    "Payment terms",
                    pick("payment_terms") ||
                      latest.find((x) => x.paymentTerms)?.paymentTerms ||
                      "",
                  ],
                  ["Rate contract", pick("rate_contract")],
                  [
                    "Total orders",
                    orders.length
                      ? `${orders.length} · ${inr(sum(orders, "total"))}`
                      : "",
                  ],
                  [
                    "On-time delivery",
                    pct == null ? "" : `${pct}% · grade ${gradeOf(pct)}`,
                  ],
                  ["Last order", latest[0] ? fmtDate(latest[0].poDate) : ""],
                ];

                return (
                  <div className={`border-b p-5 ${DIVIDER}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-xl font-bold text-[#1F4E89] dark:text-[#93C5FD]">
                          {pick("vendor_name") || "Select a vendor"}
                        </h3>
                        <p className={`mt-1 text-sm ${MUTED}`}>
                          {vendor
                            ? [
                                pick("vendor_code"),
                                pick("vendor_type"),
                                pick("vendor_category"),
                              ]
                                .filter(Boolean)
                                .join(" · ")
                            : "Pick a vendor above to see the profile, KYC and payment details."}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={!vendor}
                        onClick={() =>
                          router.push(
                            `/autovyn/Purchase/Masters/Vendor_Message?id=${vendor?.id ?? filters.vendor}`,
                          )
                        }
                        className={BTN}
                      >
                        Open vendor record
                      </button>
                    </div>

                    {vendor && (
                      <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-4 border-t border-dashed border-[#E3E8EF] pt-4 dark:border-[#262626] sm:grid-cols-2 xl:grid-cols-3">
                        {fields.map(([label, value]) => (
                          <div key={label}>
                            <p className={`text-xs ${MUTED}`}>{label}</p>
                            <p
                              className={`mt-0.5 text-sm font-semibold ${TEXT}`}
                            >
                              {value || "—"}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}
            {periodBlock}

            {report === "po" && (
              <div>
                <label className={LABEL}>View</label>
                <Segmented
                  options={PO_VIEWS}
                  value={poView}
                  onChange={setPoView}
                />
              </div>
            )}

            {report === "grn" && (
              <div>
                <label className={LABEL}>View</label>
                <Segmented
                  options={GRN_VIEWS}
                  value={grnView}
                  onChange={setGrnView}
                />
              </div>
            )}
          </div>

          {/* Summary */}
          <SummaryGrid items={summary} />

          {/* Table */}
          <div className="w-full min-w-0 overflow-x-auto mt-4 px-3 pb-4 dark:text-[#E5E5E5]">
            {reportError && (
              <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                {reportError}
              </div>
            )}
            {reportLoading && (
              <div className="flex items-center justify-center py-10 text-sm text-[#697386] dark:text-[#A3A3A3]">
                Loading report...
              </div>
            )}
            {!reportLoading && !reportError && (
              <div className="report-table min-w-[1000px]" key={`${report}-${poView}`}>
                <style>{`.react-datepicker-popper { z-index: 999 !important; } .report-table thead { position: static !important; } .report-table thead:first-of-type th { padding: 8px 12px !important; } .report-table thead:nth-of-type(2) th { padding: 10px 14px !important; }`}</style>
                <DataTable
                  columns={tableColumns}
                  data={tableRows}
                  filterPosition="FilterData"
                  numericFilterColumns={[]}
                />
              </div>
            )}

            {report === "vendor" &&
              !reportLoading &&
              !reportError &&
              tableRows.length > 0 &&
              (() => {
                const valid = tableRows.filter((x) => x.status !== "Rejected");
                return (
                  <div
                    className={`mt-3 flex flex-wrap gap-x-8 gap-y-2 rounded-xl border bg-[#F8FAFC] px-4 py-3 text-sm dark:bg-[#141414] ${DIVIDER}`}
                  >
                    <b>Total</b>
                    <span>
                      Order value: <b>{inr(sum(valid, "total"))}</b>
                    </span>
                    <span>
                      Received value: <b>{inr(sum(valid, "receivedValue"))}</b>
                    </span>
                    <span>
                      Pending value: <b>{inr(sum(valid, "pendingValue"))}</b>
                    </span>
                  </div>
                );
              })()}

            {report === "vendor" &&
              !reportLoading &&
              !reportError &&
              vendorItems.length > 0 && (
                <div className={`mt-6 overflow-hidden rounded-2xl border ${DIVIDER}`}>
                  <div className="p-4">
                    <h3 className={`text-base font-bold ${TEXT}`}>
                      Item-wise summary
                    </h3>
                    <p className={`mt-1 text-sm ${MUTED}`}>
                      Quantities and rates for each item bought from this vendor
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[1000px] text-sm">
                      <thead className="bg-[#F0F3F8] text-xs uppercase dark:bg-[#171717]">
                        <tr>
                          {[
                            "Item",
                            "Ordered",
                            "Received",
                            "Returned",
                            "Avg rate",
                            "Last rate",
                            "Contract rate",
                            "Lowest any vendor",
                          ].map((h, i) => (
                            <th
                              key={h}
                              className={`px-4 py-3 font-semibold ${MUTED} ${i ? "text-right" : "text-left"}`}
                            >
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {vendorItems.map((x) => (
                          <tr key={x.item} className={`border-t ${DIVIDER}`}>
                            <td className="px-4 py-3">
                              <b>{x.item}</b>
                              {x.code && (
                                <div className={`text-xs ${MUTED}`}>{x.code}</div>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {x.ordered} {x.uom}
                            </td>
                            <td className="px-4 py-3 text-right">{x.received}</td>
                            <td className="px-4 py-3 text-right">{x.returned}</td>
                            <td className="px-4 py-3 text-right">
                              {x.avgRate == null ? "—" : inr(x.avgRate)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {x.lastRate == null ? "—" : inr(x.lastRate)}
                              {x.lastRate != null && (
                                <div className={`text-xs ${MUTED}`}>
                                  {fmtDate(x.lastDate)}
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {(() => {
                                const cRate =
                                  contractRates.get(
                                    String(x.item || "").trim().toLowerCase(),
                                  ) ??
                                  (x.code
                                    ? contractRates.get(
                                        String(x.code).trim().toLowerCase(),
                                      )
                                    : undefined);
                                return cRate != null ? inr(cRate) : "—";
                              })()}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {x.lowest ? (
                                <>
                                  <b>{inr(x.lowest.rate)}</b>
                                  <div className={`text-xs ${MUTED}`}>
                                    {x.lowest.vendor}
                                  </div>
                                </>
                              ) : (
                                "—"
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

            {!reportLoading && !reportError && tableRows.length === 0 && (
              <div className="flex flex-col items-center justify-center py-12">
                <FileText
                  size={36}
                  className="mb-3 text-[#CBD5E1] dark:text-[#525252]"
                />
                <p className="text-sm font-semibold text-[#475569] dark:text-[#D4D4D4]">
                  No data found
                </p>
                <p className="mt-1 text-xs text-[#94A3B8] dark:text-[#737373]">
                  Change the period or filters, or load this report's data.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

