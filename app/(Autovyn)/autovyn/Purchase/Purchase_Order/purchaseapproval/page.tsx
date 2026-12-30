"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Inbox,
  Info,
  Package,
  Pause,
  PauseCircle,
  Search,
  X,
  XCircle,
} from "lucide-react";

import { useCurrentUser } from "@/app/hooks/use-current-user";
import ATextArea from "@/components/atoms/textArea";
import DataTable from "@/components/Templates/reactTable";
import FileViewer from "@/components/atoms/Fileviewer";

// ==================================================
// TYPES
// ==================================================
type Status = "Pending" | "On Hold" | "Sent Back" | "Approved" | "Rejected";
type LevelState =
  | "approved"
  | "current"
  | "waiting"
  | "hold"
  | "sentback"
  | "rejected";
type Decision = "approve" | "sendback" | "reject";

type Level = {
  level: number;
  role: string;
  approver: string;
  approverCode?: string;
  state: LevelState;
  actionAt?: string;
  remark?: string;
};

type POItem = {
  category: string;
  name: string;
  quantity: number;
  rate: number;
  amount: number;
  uom?: string;
};

type ApprovalRecord = {
  id: number;
  number: string;
  date: string;
  vendor: string;
  vendorCode?: string;
  amount: number;
  raisedBy: string;
  department: string;
  deliverTo: string;
  location: string;
  items: POItem[];
  status: Status;
  pendingSince: string;
  pendingHours: number;
  levels: Level[];
  documents: string[];
};

// ==================================================
// CONSTANTS
// ==================================================
const LIST_API = "/Purchase/PurchaseOrderApprovalView";
const AUDIT_TRAIL_API = "/Purchase/getPurchaseRequestAuditTrail";
const ACTION_API = "/Purchase/PurchaseOrderApprovalUpdate";

const STATUS_BY_CODE: Record<number, Status> = {
  1: "Pending",
  2: "Approved",
  3: "Rejected",
  4: "On Hold",
  5: "Approved",
  6: "Approved",
  7: "Approved",
};

const DELAY_AFTER_DAYS = 2;
const FILE_FETCH_URL = "https://erp.autovyn.com/backend/fetch?filePath=";
const MOBILE_PAGE_SIZE = 10;

// Naye Tabs
const tabs = [
  "Waiting for me",
  "Pending",
  "Approved",
  "Rejected",
  "On Hold",
  "All",
];

const datePresets = [
  "All dates",
  "Today",
  "Last 2 days",
  "Last 7 days",
  "Last 1 month",
  "Last 3 months",
  "Custom",
];

// ==================================================
// THEME
// ==================================================
const tones = {
  gray: "bg-[#f3f4f6] text-[#4b5563] dark:bg-[#273043] dark:text-[#c3cad9]",
  blue: "bg-[#eff6ff] text-[#1f4e89] dark:bg-[#1e2d47] dark:text-[#93c5fd]",
  green: "bg-[#dcfce7] text-[#166534] dark:bg-[#10361f] dark:text-[#86efac]",
  amber: "bg-[#fef3c7] text-[#92400e] dark:bg-[#43300d] dark:text-[#fcd34d]",
  purple: "bg-[#f3e8ff] text-[#7e22ce] dark:bg-[#33194d] dark:text-[#d8b4fe]",
  orange: "bg-[#ffedd5] text-[#c2410c] dark:bg-[#43220d] dark:text-[#fdba74]",
  red: "bg-[#fee2e2] text-[#991b1b] dark:bg-[#45191d] dark:text-[#fca5a5]",
};

// Naye Cards Add Kiye Hain
const cards = [
  { tab: "Waiting for me", icon: Inbox, color: tones.blue },
  { tab: "Pending", icon: Clock, color: tones.amber },
  { tab: "Approved", icon: CheckCircle2, color: tones.green },
  { tab: "Rejected", icon: XCircle, color: tones.red },
  { tab: "On Hold", icon: PauseCircle, color: tones.purple },
];

const statusColors: Record<Status, string> = {
  Pending: tones.amber,
  "On Hold": tones.purple,
  "Sent Back": tones.orange,
  Approved: tones.green,
  Rejected: tones.red,
};

const levelStyles: Record<
  LevelState,
  { chip: string; circle: string; symbol: string; label: string }
> = {
  approved: {
    chip: tones.green,
    circle: "bg-[#15803d] text-[#ffffff]",
    symbol: "✓",
    label: "Approved",
  },
  current: {
    chip: tones.amber,
    circle: "bg-[#f59e0b] text-[#ffffff]",
    symbol: "●",
    label: "Pending",
  },
  waiting: {
    chip: tones.gray,
    circle: "bg-[#e5e7eb] text-[#4b5563] dark:bg-[#354056] dark:text-[#c3cad9]",
    symbol: "○",
    label: "Not started",
  },
  hold: {
    chip: tones.purple,
    circle: "bg-[#7e22ce] text-[#ffffff]",
    symbol: "❚❚",
    label: "On Hold",
  },
  sentback: {
    chip: tones.orange,
    circle: "bg-[#ea580c] text-[#ffffff]",
    symbol: "↩",
    label: "Sent Back",
  },
  rejected: {
    chip: tones.red,
    circle: "bg-[#b91c1c] text-[#ffffff]",
    symbol: "✗",
    label: "Rejected",
  },
};

const pageClass =
  "min-h-screen w-full min-w-0 bg-[#f4f6fa] p-3 font-[Inter,system-ui,sans-serif] text-[#171c2c] dark:bg-[#0b0f19] dark:text-[#e5e9f0] sm:p-[14px] md:p-[22px]";

const cardClass =
  "min-w-0 rounded-[14px] border border-[#e3e8ef] bg-[#ffffff] shadow-[0_1px_3px_#1018280f] dark:border-[#2a3347] dark:bg-[#151b28]";

const sectionClass = `${cardClass} p-4 sm:p-6`;
const headingClass = "font-bold text-[#1f2937] dark:text-[#f3f5f9]";
const mutedClass = "text-[#5b6478] dark:text-[#9aa4b8]";
const borderClass = "border-[#e3e8ef] dark:border-[#2a3347]";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-[#cfd6e2] bg-[#ffffff] px-4 py-2 text-[13px] font-semibold text-[#171c2c] hover:bg-[#f9fafb] dark:border-[#354056] dark:bg-[#1b2333] dark:text-[#e5e9f0] dark:hover:bg-[#242e42]";

const actionButton =
  "inline-flex w-full items-center justify-center gap-2 rounded-md border px-5 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto";

const fieldClass =
  "rounded-lg border border-[#d1d5db] bg-[#ffffff] text-[#171c2c] outline-none placeholder:text-[#9ca3af] focus:border-[#1f4e89] dark:border-[#354056] dark:bg-[#0f1420] dark:text-[#e5e9f0] dark:placeholder:text-[#6b7589] dark:focus:border-[#60a5fa] dark:[color-scheme:dark]";

const segmentWrap =
  "flex w-full max-w-full items-center gap-1 overflow-x-auto rounded-lg bg-[#eef2f7] p-1 dark:bg-[#0f1420] xl:w-auto";

const segmentButton = (active: boolean) =>
  `shrink-0 whitespace-nowrap rounded-[8px] px-[11px] py-[7px] text-[12px] font-semibold ${
    active
      ? "bg-[#ffffff] text-[#1f4e89] shadow-sm dark:bg-[#26324a] dark:text-[#93c5fd]"
      : "text-[#4b5563] hover:bg-[#ffffff99] dark:text-[#9aa4b8] dark:hover:bg-[#1b2333]"
  }`;

const dataTableClass = [
  "w-full min-w-0 overflow-x-auto",
  "[&_table]:!w-full [&_table]:!border-collapse [&_table]:!border-0",
  "[&_th]:!whitespace-nowrap [&_th]:!border-0 [&_th]:!border-b [&_th]:!border-solid [&_th]:!border-[#e3e8ef] [&_th]:!bg-[#f1f4f9] [&_th]:!px-[14px] [&_th]:!py-3 [&_th]:!text-left [&_th]:!text-[11.5px] [&_th]:!font-semibold [&_th]:!uppercase [&_th]:!tracking-[0.04em] [&_th]:!text-[#3d4659]",
  "[&_td]:!border-0 [&_td]:!border-b [&_td]:!border-solid [&_td]:!border-[#eef1f6] [&_td]:!bg-[#ffffff] [&_td]:!px-[14px] [&_td]:!py-3 [&_td]:!text-left [&_td]:!align-middle [&_td]:!text-[13px] [&_td]:!text-[#171c2c]",
  "[&_th:nth-child(4)]:!text-right [&_td:nth-child(4)]:!text-right",
  "[&_tbody_tr]:cursor-pointer [&_tbody_tr:hover_td]:!bg-[#f8fafd]",
  "dark:[&_div]:!border-[#2a3347] dark:[&_div]:!bg-[#151b28] dark:[&_div]:!text-[#e5e9f0]",
  "dark:[&_table]:!bg-[#151b28] dark:[&_tr]:!bg-[#151b28]",
  "dark:[&_th]:!border-[#2a3347] dark:[&_th]:!bg-[#1e2739] dark:[&_th]:!text-[#c3cad9]",
  "dark:[&_td]:!border-[#232c3f] dark:[&_td]:!bg-[#151b28] dark:[&_td]:!text-[#e5e9f0]",
  "dark:[&_tbody_tr:hover_td]:!bg-[#1a2232]",
  "dark:[&_select]:!border-[#354056] dark:[&_select]:!bg-[#0f1420] dark:[&_select]:!text-[#e5e9f0]",
  "dark:[&_input]:!border-[#354056] dark:[&_input]:!bg-[#0f1420] dark:[&_input]:!text-[#e5e9f0]",
  "dark:[&_button]:!border-[#354056] dark:[&_button]:!bg-[#1b2333] dark:[&_button]:!text-[#e5e9f0]",
].join(" ");

const alertTheme = () => {
  const dark =
    typeof document !== "undefined" &&
    document.documentElement.classList.contains("dark");
  return {
    background: dark ? "#151b28" : "#ffffff",
    color: dark ? "#e5e9f0" : "#171c2c",
    confirmButtonColor: dark ? "#2f6fbd" : "#1f4e89",
    cancelButtonColor: dark ? "#4b5568" : "#6b7280",
  };
};

// ==================================================
// HELPERS
// ==================================================
const normalizeLevelState = (
  status: any,
  level: number,
  currentLevel: number,
  docStatus: number,
): LevelState => {
  const value = Number(status);
  if (value === 2) return "approved";
  if (value === 3) return "rejected";
  if (value === 4) return "hold";
  if (value === 1) return level === currentLevel ? "current" : "waiting";
  if (value === 0 && level === currentLevel && [1, 4].includes(docStatus)) {
    return docStatus === 4 ? "hold" : "current";
  }
  return "waiting";
};

const toISODate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;

const formatDate = (date: string) => {
  if (!date || date === "null" || date === "undefined") return "-";
  const d = date.includes("T") ? new Date(date) : new Date(date + "T00:00:00");
  return isNaN(d.getTime()) ? "-" : d.toLocaleDateString("en-GB");
};

const apiDate = (value: any) => {
  const text = String(value || "");
  const dmy = text.match(/^(\d{2})[/-](\d{2})[/-](\d{4})/);
  return dmy ? `${dmy[3]}-${dmy[2]}-${dmy[1]}` : text.slice(0, 10);
};

const daysSince = (date: string) => {
  if (!date) return 0;
  const today = new Date(toISODate(new Date()) + "T00:00:00");
  const from = new Date(date + "T00:00:00");
  return Math.max(0, Math.round((today.getTime() - from.getTime()) / 86400000));
};

const detailsText = (r: ApprovalRecord) => {
  const first = r.items[0]?.name || "—";
  return r.items.length > 1 ? `${first} +${r.items.length - 1} more` : first;
};

const recordKey = (r: ApprovalRecord) => `PO-${r.id}`;

const parseDocuments = (value: any): string[] => {
  let list: any = value;
  if (typeof value === "string") {
    try {
      let parsed = JSON.parse(value);
      if (typeof parsed === "string") {
        try {
          parsed = JSON.parse(parsed);
        } catch {}
      }
      list = parsed;
    } catch {
      list = value;
    }
  }
  return (Array.isArray(list) ? list : [list])
    .map((path) =>
      String(path || "")
        .trim()
        .replace(/^"|"$/g, ""),
    )
    .filter(Boolean);
};

const fileUrl = (path: string) =>
  `${FILE_FETCH_URL}${encodeURIComponent(path)}`;

// ==================================================
// MAP ROW
// ==================================================
const mapRow = (row: any): ApprovalRecord => {
  const status: Status = STATUS_BY_CODE[Number(row.DOC_STATUS)] || "Pending";
  const date = apiDate(row.DOC_DATE);
  const raisedBy = String(row.REQUESTED_BY || row.CREATED_BY || "—");

  const currentLevel = Number(row.CURRENT_APPR_LEVEL || 1);
  let totalLevels = Number(row.TOTAL_APPR_LEVELS || 0);

  if (totalLevels === 0 && row.APPR_1_CODE) {
    totalLevels = row.APPR_3_CODE ? 3 : row.APPR_2_CODE ? 2 : 1;
  }
  totalLevels = Math.min(3, Math.max(0, totalLevels));
  const docStatus = Number(row.DOC_STATUS);

  const levels: Level[] = Array.from({ length: totalLevels }, (_, index) => {
    const levelNo = index + 1;
    const approverCode = String(row[`APPR_${levelNo}_CODE`] || "").trim();
    const levelStatus = Number(row[`APPR_${levelNo}_STATUS`] ?? 0);

    return {
      level: levelNo,
      role: `Level ${levelNo}`,
      approver: approverCode || "—",
      approverCode,
      state: normalizeLevelState(levelStatus, levelNo, currentLevel, docStatus),
      actionAt: row[`APPR_${levelNo}_DATE`] || "",
      remark: row[`APPR_${levelNo}_REMARK`] || "",
    };
  });

  const items: POItem[] = Array.isArray(row.PO_DTL)
    ? row.PO_DTL.map((d: any) => {
        const qty = Number(d.ORDER_QTY || d.REQUEST_QTY || 0);
        const rate = Number(d.RATE || 0);
        return {
          category: String(d.CATEGORY_NAME || "—"),
          name: d.ITEM_NAME || d.ITEM_DESC || "—",
          quantity: qty,
          rate,
          amount: Number(d.TOTAL_AMOUNT || qty * rate || 0),
          uom: d.UOM || "",
        };
      })
    : [];

  return {
    id: Number(row.TRAN_ID),
    number: row.DOC_NO || "",
    date,
    vendor: row.VENDOR_NAME || "—",
    vendorCode: row.VENDOR_ID ? String(row.VENDOR_ID) : "",
    amount: Number(row.NET_AMOUNT || 0),
    raisedBy,
    department: row.DEPARTMENT_NAME || "—",
    deliverTo: row.DELIVERY_BRANCH_NAME || "—",
    location: row.LOCATION_NAME || "—",
    items,
    status,
    pendingSince: apiDate(row.APPR_PENDING_SINCE) || date,
    pendingHours: Number(row.PENDING_HOURS || 0),
    levels,
    documents: parseDocuments(row.DOCUMENT_PATH),
  };
};

// ==================================================
// SMALL COMPONENTS
// ==================================================
const Badge = ({ text, color }: { text: string; color: string }) => (
  <span
    className={`inline-block whitespace-nowrap rounded-full px-[10px] py-[3px] text-[11.5px] font-semibold ${color}`}
  >
    ● {text}
  </span>
);

const LevelChips = ({ levels }: { levels: Level[] }) => (
  <span className="flex flex-wrap gap-1">
    {levels.map((l) => (
      <span
        key={l.level}
        className={`whitespace-nowrap rounded-md px-2 py-1 text-xs font-semibold ${levelStyles[l.state].chip}`}
      >
        L{l.level} {levelStyles[l.state].symbol}{" "}
        {l.approver === l.role ? l.role : l.approver.split(" ")[0]}
      </span>
    ))}
  </span>
);

const Field = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="min-w-0">
    <p className={`text-xs ${mutedClass}`}>{label}</p>
    <p className={`mt-1 break-words text-sm ${headingClass}`}>{value}</p>
  </div>
);

const WorkflowStep = ({
  circle,
  icon,
  title,
  subtitle,
  approver,
  badge,
  actionAt,
  remark,
}: {
  circle: string;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  approver?: string;
  badge: React.ReactNode;
  actionAt?: string;
  remark?: string;
}) => (
  <div className="min-w-0 break-words rounded-xl border border-[#e5e7eb] bg-[#f9fafb] p-4 dark:border-[#2a3347] dark:bg-[#1a2232]">
    <div className="flex items-center gap-3">
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${circle}`}
      >
        {icon}
      </span>
      <p className={headingClass}>{title}</p>
    </div>
    <p className={`mt-3 text-sm ${mutedClass}`}>{subtitle}</p>
    {approver && (
      <p className={`mt-2 text-sm ${mutedClass}`}>
        Approver: <b>{approver}</b>
      </p>
    )}
    <div className="mt-2">{badge}</div>
    {actionAt && <p className={`mt-2 text-sm ${mutedClass}`}>{actionAt}</p>}
    {remark && <p className={`mt-2 text-sm ${mutedClass}`}>“{remark}”</p>}
  </div>
);

const DocumentTile = ({ path, index }: { path: string; index: number }) => {
  const [failed, setFailed] = useState(false);
  const url = fileUrl(path);
  const extension = path.split(".").pop()?.toLowerCase() || "";
  const isImage = ["png", "jpg", "jpeg", "gif"].includes(extension);

  return (
    <div
      className={`min-w-0 overflow-hidden rounded-[10px] border bg-[#ffffff] dark:bg-[#1a2232] ${borderClass}`}
    >
      <div className="flex h-[110px] items-center justify-center bg-[#f1f4f9] dark:bg-[#0f1420] sm:h-[130px]">
        {isImage && !failed ? (
          <img
            src={url}
            alt={`Document ${index + 1}`}
            onError={() => setFailed(true)}
            className="h-full w-full object-contain p-2"
          />
        ) : (
          <span className={`px-2 text-center text-xs ${mutedClass}`}>
            {failed ? "Preview not available" : extension.toUpperCase()}
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1 px-3 py-2 text-xs dark:[&_a]:!text-[#93c5fd] dark:[&_button]:!text-[#93c5fd]">
        <span className={mutedClass}>Doc {index + 1} ·</span>
        {isImage ? (
          <FileViewer fileLink={url} celldata="View Image" />
        ) : (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[#1f4e89] hover:underline"
          >
            Open File
          </a>
        )}
      </div>
    </div>
  );
};

// ==================================================
// MAIN COMPONENT
// ==================================================
const PurchaseOrderApprovalsPage = () => {
  const user = useCurrentUser();

  const [records, setRecords] = useState<ApprovalRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("Waiting for me");
  const [search, setSearch] = useState("");
  const [datePreset, setDatePreset] = useState("All dates");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [auditTrail, setAuditTrail] = useState<any[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [remarks, setRemarks] = useState("");
  const [mobileCount, setMobileCount] = useState(MOBILE_PAGE_SIZE);

  const selected = records.find((r) => recordKey(r) === selectedId) || null;

  const showAlert = (title: string, icon: "warning" | "error" | "success") => {
    Swal.fire({
      toast: true,
      position: "top-end",
      icon,
      title,
      showConfirmButton: false,
      timer: 3000,
      ...alertTheme(),
    });
  };

  const loadRecords = useCallback(async () => {
    const empCode = String(
      user?.EMPCODE ?? user?.Emp_Code ?? user?.emp_code ?? "",
    ).trim();
    const compCode = String(user?.Comp_Code ?? "").trim();

    if (!compCode || !empCode) return;

    let from_date: string | null = null;
    let to_date: string | null = null;

    if (datePreset === "Today") {
      from_date = toISODate(new Date());
    } else if (datePreset === "Last 2 days") {
      const d = new Date();
      d.setDate(d.getDate() - 1);
      from_date = toISODate(d);
    } else if (datePreset === "Last 7 days") {
      const d = new Date();
      d.setDate(d.getDate() - 6);
      from_date = toISODate(d);
    } else if (datePreset === "Last 1 month") {
      const d = new Date();
      d.setMonth(d.getMonth() - 1);
      from_date = toISODate(d);
    } else if (datePreset === "Last 3 months") {
      const d = new Date();
      d.setMonth(d.getMonth() - 3);
      from_date = toISODate(d);
    } else if (datePreset === "Custom") {
      from_date = customFrom || null;
      to_date = customTo || null;
      if (from_date && to_date && from_date > to_date) {
        showAlert("From date cannot be after To date", "warning");
        return;
      }
    }

    const baseUrl = String(process.env.NEXT_PUBLIC_URL || "").replace(
      /\/$/,
      "",
    );
    const url = `${baseUrl}${LIST_API}`;
    const body = { empcode: empCode, loc_code: null, from_date, to_date };
    const headers = {
      compcode: compCode,
      name: String(user?.name ?? ""),
      "Content-Type": "application/json",
    };

    setLoading(true);
    try {
      const res = await axios.post(url, body, { headers, timeout: 30000 });
      if (res.data?.Status !== true)
        throw new Error(res.data?.Message || "API error");
      const rows = Array.isArray(res.data?.Data) ? res.data.Data : [];
      setRecords(rows.map((row: any) => mapRow(row)));
    } catch (error: any) {
      setRecords([]);
      showAlert(
        error?.response?.data?.Message ||
          error?.message ||
          "Unable to load POs",
        "error",
      );
    } finally {
      setLoading(false);
    }
  }, [
    user?.Comp_Code,
    user?.EMPCODE,
    user?.Emp_Code,
    user?.emp_code,
    user?.name,
    datePreset,
    customFrom,
    customTo,
  ]);

  useEffect(() => {
    const empCode = user?.EMPCODE || user?.Emp_Code || user?.emp_code;
    if (user?.Comp_Code && empCode) loadRecords();
  }, [
    loadRecords,
    user?.Comp_Code,
    user?.EMPCODE,
    user?.Emp_Code,
    user?.emp_code,
  ]);

  useEffect(() => {
    setMobileCount(MOBILE_PAGE_SIZE);
  }, [activeTab, search, datePreset, customFrom, customTo]);

  const myEmpCode = String(
    user?.EMPCODE || user?.Emp_Code || user?.emp_code || "",
  )
    .trim()
    .toLowerCase();

  const isMine = (r: ApprovalRecord) => {
    const approverCode = String(
      r.levels.find((l) => l.state === "current" || l.state === "hold")
        ?.approverCode || "",
    )
      .trim()
      .toLowerCase();
    return !!approverCode && approverCode === myEmpCode;
  };

  const matchesTab = (r: ApprovalRecord, tab: string) => {
    if (tab === "All") return true;
    if (tab === "Waiting for me") return isMine(r);
    return r.status === tab;
  };

  const tabCount = (tab: string) =>
    records.filter((r) => matchesTab(r, tab)).length;

  const filtered = useMemo(() => {
    const value = search.trim().toLowerCase();
    return records.filter((r) => {
      if (!matchesTab(r, activeTab)) return false;
      if (value) {
        const text = [
          r.number,
          r.vendor,
          r.vendorCode,
          r.raisedBy,
          r.department,
          ...r.items.map((i) => i.name),
        ]
          .join(" ")
          .toLowerCase();
        if (!text.includes(value)) return false;
      }
      return true;
    });
  }, [records, activeTab, search, myEmpCode]);

  const openRecord = async (r: ApprovalRecord) => {
    setSelectedId(recordKey(r));
    setRemarks("");
    setAuditTrail([]);
    setAuditLoading(true);
    try {
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}${AUDIT_TRAIL_API}`,
        { tran_id: r.id },
        { headers: { compcode: user?.Comp_Code, name: user?.name } },
      );
      if (res.data?.Status) setAuditTrail(res.data.Data || []);
    } catch (error) {
      console.error("Audit Trail Error:", error);
    } finally {
      setAuditLoading(false);
    }
  };

  const applyDecision = async (action: Decision) => {
    if (!selected) return;
    const empCode = user?.EMPCODE || user?.Emp_Code || user?.emp_code;
    if (!empCode) return showAlert("Employee code not found", "warning");
    if (!remarks.trim()) return showAlert("Please enter remarks", "warning");

    const actionMap: Record<Decision, string> = {
      approve: "APPROVE",
      sendback: "HOLD",
      reject: "REJECT",
    };
    const label =
      action === "approve"
        ? "Approve"
        : action === "sendback"
          ? "Hold"
          : "Reject";

    const confirmation = await Swal.fire({
      icon: "question",
      title: `${label}?`,
      text: selected.number,
      showCancelButton: true,
      confirmButtonText: "Yes",
      cancelButtonText: "Cancel",
      ...alertTheme(),
    });

    if (!confirmation.isConfirmed) return;
    setLoading(true);

    try {
      const payload = {
        TRAN_ID: Number(selected.id),
        empcode: String(empCode),
        ACTION: actionMap[action],
        REMARK: remarks.trim(),
      };

      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}${ACTION_API}`,
        payload,
        { headers: { compcode: user?.Comp_Code, name: user?.name } },
      );

      if (response.data?.Status === false)
        throw new Error(response.data?.Message || "Action failed");

      await Swal.fire({
        icon: "success",
        title: "Success",
        text: response.data?.Message || "Action completed",
        timer: 1800,
        showConfirmButton: false,
        ...alertTheme(),
      });
      setSelectedId(null);
      setRemarks("");
      await loadRecords();
    } catch (error: any) {
      showAlert(
        error?.response?.data?.Message ||
          error?.message ||
          "Error while updating approval",
        "error",
      );
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      Header: "PO NUMBER",
      accessor: "number",
      Cell: ({ row }: any) => (
        <div>
          <span className="block whitespace-nowrap font-bold text-[#1f4e89] dark:text-[#93c5fd]">
            {row.original.number}
          </span>
          <span className={`block text-xs ${mutedClass}`}>
            {formatDate(row.original.date)}
          </span>
        </div>
      ),
    },
    {
      Header: "VENDOR",
      accessor: "vendor",
      Cell: ({ row }: any) => (
        <div>
          <span className="block">{row.original.vendor}</span>
          {row.original.vendorCode && (
            <span className={`block text-xs ${mutedClass}`}>
              {row.original.vendorCode}
            </span>
          )}
        </div>
      ),
    },
    {
      Header: "DETAILS",
      accessor: "items",
      Cell: ({ row }: any) => (
        <div>
          <span className="block">{detailsText(row.original)}</span>
          <span className={`block text-xs ${mutedClass}`}>
            {row.original.location}
          </span>
        </div>
      ),
    },
    {
      Header: "AMOUNT",
      accessor: "amount",
      Cell: ({ value }: any) => (
        <div className="whitespace-nowrap text-left">
          {value ? `₹ ${Number(value).toLocaleString("en-IN")}` : "—"}
        </div>
      ),
    },
    {
      Header: "RAISED BY",
      accessor: "raisedBy",
      Cell: ({ row }: any) => (
        <div>
          <span className="block">{row.original.raisedBy}</span>
          <span className={`block text-xs ${mutedClass}`}>
            {row.original.department}
          </span>
        </div>
      ),
    },
    {
      Header: "APPROVAL LEVELS",
      accessor: "levels",
      Cell: ({ value }: any) => <LevelChips levels={value} />,
    },
    {
      Header: "STATUS",
      accessor: "status",
      Cell: ({ value }: any) => (
        <Badge text={value} color={statusColors[value as Status]} />
      ),
    },
    {
      Header: "WAITING",
      accessor: "pendingSince",
      Cell: ({ row }: any) => {
        const days = daysSince(row.original.pendingSince);
        return (
          <div>
            <span className="block whitespace-nowrap">
              {days} {days === 1 ? "day" : "days"}
            </span>
            {days >= DELAY_AFTER_DAYS && (
              <Badge text="Delayed" color={tones.red} />
            )}
          </div>
        );
      },
    },
    {
      Header: "",
      accessor: "id",
      Cell: ({ row }: any) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openRecord(row.original);
          }}
          className={`${secondaryButton} !px-[14px] !py-[6px]`}
        >
          {isMine(row.original) ? "Review" : "View"}
        </button>
      ),
    },
  ];

  if (selected) {
    const current = selected.levels.find(
      (l) => l.state === "current" || l.state === "hold",
    );
    const myLevel = selected.levels.find(
      (level) =>
        String(level.approverCode || "")
          .trim()
          .toLowerCase() === myEmpCode,
    );

    const isActuallyMine =
      myLevel ||
      String(selected.levels[0]?.approverCode || "").toLowerCase() ===
        myEmpCode;
    const hasAlreadyActed = Boolean(
      myLevel && ["approved", "rejected"].includes(myLevel.state),
    );
    const canAct = isActuallyMine && !loading && !hasAlreadyActed;
    const showMyAction = isActuallyMine && (canAct || hasAlreadyActed);

    const infoText =
      selected.status === "Rejected"
        ? "This purchase order was rejected."
        : selected.status === "Approved"
          ? "This purchase order was approved."
          : `Waiting for ${current?.approver || "approver"}.`;

    return (
      <div className={pageClass}>
        <div className="mx-auto max-w-[1160px] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 flex-wrap items-center gap-3">
              <h2 className={`break-all text-lg sm:text-xl ${headingClass}`}>
                {selected.number}
              </h2>
              <Badge
                text={selected.status}
                color={statusColors[selected.status]}
              />
            </div>
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className={secondaryButton}
            >
              <ArrowLeft size={16} /> Back
            </button>
          </div>

          <section className={sectionClass}>
            <h3 className={`mb-4 ${headingClass}`}>Purchase Order Summary</h3>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              <Field label="Vendor" value={selected.vendor} />
              {selected.vendorCode && (
                <Field label="Vendor Code" value={selected.vendorCode} />
              )}
              <Field
                label="Amount"
                value={`₹ ${selected.amount.toLocaleString("en-IN")}`}
              />
              <Field label="Raised by" value={selected.raisedBy} />
              <Field label="Department" value={selected.department} />
              <Field label="Deliver to" value={selected.deliverTo} />
              <Field label="Location" value={selected.location} />
            </div>
          </section>

          <section className={sectionClass}>
            <h3 className={`mb-4 ${headingClass}`}>
              Items ({selected.items.length})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px] sm:text-sm">
                <thead className="bg-[#eef2f7] text-xs uppercase text-[#4b5563] dark:bg-[#1e2739] dark:text-[#c3cad9]">
                  <tr>
                    <th className="px-2 py-3 sm:px-4">Category</th>
                    <th className="px-2 py-3 sm:px-4">Item</th>
                    <th className="px-2 py-3 text-right sm:px-4">Qty</th>
                    <th className="px-2 py-3 text-right sm:px-4">Rate</th>
                    <th className="px-2 py-3 text-right sm:px-4">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {selected.items.map((item, i) => (
                    <tr key={i} className={`border-b ${borderClass}`}>
                      <td className="break-words px-2 py-3 sm:px-4">
                        {item.category}
                      </td>
                      <td className="break-words px-2 py-3 font-bold sm:px-4">
                        {item.name}
                      </td>
                      <td className="px-2 py-3 text-right sm:px-4">
                        {item.quantity} {item.uom || ""}
                      </td>
                      <td className="px-2 py-3 text-right sm:px-4">
                        {item.rate
                          ? `₹ ${item.rate.toLocaleString("en-IN")}`
                          : "—"}
                      </td>
                      <td className="px-2 py-3 text-right font-semibold sm:px-4">
                        {item.amount
                          ? `₹ ${item.amount.toLocaleString("en-IN")}`
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-[#f1f4f9] dark:bg-[#1e2739]">
                    <td
                      colSpan={4}
                      className="px-2 py-3 text-right font-bold sm:px-4"
                    >
                      Total
                    </td>
                    <td className="px-2 py-3 text-right font-bold sm:px-4">
                      ₹ {selected.amount.toLocaleString("en-IN")}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          <section className={sectionClass}>
            <h3 className={`mb-4 ${headingClass}`}>
              Uploaded Documents ({selected.documents.length})
            </h3>
            {selected.documents.length === 0 ? (
              <p className={`text-sm ${mutedClass}`}>No document uploaded.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-5">
                {selected.documents.map((path, i) => (
                  <DocumentTile key={path} path={path} index={i} />
                ))}
              </div>
            )}
          </section>

          <section className={sectionClass}>
            <h3 className={headingClass}>Approval Workflow</h3>
            <p className={`mb-4 text-sm ${mutedClass}`}>
              Each level must approve before the PO moves ahead.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <WorkflowStep
                circle="bg-[#15803d] text-[#ffffff]"
                icon="✓"
                title="Raised by"
                subtitle="Purchase Order created"
                approver={selected.raisedBy}
                badge={<Badge text="Submitted" color={tones.green} />}
              />
              {selected.levels.map((l) => (
                <WorkflowStep
                  key={l.level}
                  circle={levelStyles[l.state].circle}
                  icon={
                    l.state === "waiting"
                      ? l.level + 1
                      : levelStyles[l.state].symbol
                  }
                  title={`L${l.level} · ${l.role}`}
                  subtitle={l.level === 1 ? "First check" : "Next check"}
                  approver={l.approver}
                  badge={
                    <Badge
                      text={levelStyles[l.state].label}
                      color={levelStyles[l.state].chip}
                    />
                  }
                  actionAt={l.actionAt}
                  remark={l.remark}
                />
              ))}
              <WorkflowStep
                circle={
                  selected.status === "Approved"
                    ? levelStyles.approved.circle
                    : levelStyles.waiting.circle
                }
                icon={
                  selected.status === "Approved"
                    ? "✓"
                    : selected.levels.length + 2
                }
                title="Ready to send"
                subtitle="Order can be sent to vendor"
                badge={
                  selected.status === "Approved" ? (
                    <Badge text="Ready" color={tones.green} />
                  ) : (
                    <Badge text="Not ready" color={tones.gray} />
                  )
                }
              />
            </div>
          </section>

          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
            <section className={sectionClass}>
              <h3 className={`mb-4 ${headingClass}`}>Approver Action</h3>
              {showMyAction ? (
                <fieldset
                  disabled={!canAct || loading}
                  className="min-w-0 space-y-4"
                >
                  <div>
                    <label
                      className={`mb-2 flex flex-wrap items-center gap-2 text-xs font-semibold ${mutedClass}`}
                    >
                      <Inbox size={14} /> Your decision{" "}
                      {myLevel && (
                        <span className="font-normal">
                          (L{myLevel.level} · {myLevel.role})
                        </span>
                      )}
                    </label>
                    {hasAlreadyActed && (
                      <div className="mb-3 rounded-lg border border-[#bbf7d0] bg-[#f0fdf4] p-3 text-sm text-[#166534] dark:border-[#1f5c36] dark:bg-[#10361f] dark:text-[#86efac]">
                        You have already processed this approval level.
                      </div>
                    )}
                  </div>
                  <div className="[&_textarea]:!w-full [&_textarea]:!bg-[#ffffff] [&_textarea]:!text-[#171c2c] dark:[&_textarea]:!border-[#354056] dark:[&_textarea]:!bg-[#0f1420] dark:[&_textarea]:!text-[#e5e9f0]">
                    <label
                      className={`mb-2 block text-xs font-semibold ${mutedClass}`}
                    >
                      Remarks
                    </label>
                    <ATextArea
                      name="remarks"
                      value={hasAlreadyActed ? myLevel?.remark || "" : remarks}
                      handleInputChange={(_n: string, v: any) => setRemarks(v)}
                      className={`h-24 w-full p-2 text-sm disabled:cursor-not-allowed disabled:opacity-60 ${fieldClass}`}
                      placeholder="Required for Approve, Hold and Reject"
                    />
                  </div>
                  <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap">
                    <button
                      type="button"
                      onClick={() => applyDecision("approve")}
                      disabled={!canAct || loading}
                      className={`${actionButton} border-[#15803d] bg-[#15803d] text-[#ffffff] hover:bg-[#166534]`}
                    >
                      <Check size={16} /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => applyDecision("sendback")}
                      disabled={!canAct || loading}
                      className={`${actionButton} border-[#eab308] bg-[#ffffff] text-[#a16207] hover:bg-[#fefce8] dark:bg-[#151b28] dark:text-[#fde047] dark:hover:bg-[#3a300c]`}
                    >
                      <Pause size={16} /> Hold
                    </button>
                    <button
                      type="button"
                      onClick={() => applyDecision("reject")}
                      disabled={!canAct || loading}
                      className={`${actionButton} border-[#fecaca] bg-[#ffffff] text-[#dc2626] hover:bg-[#fef2f2] dark:border-[#7f2a30] dark:bg-[#151b28] dark:text-[#fca5a5] dark:hover:bg-[#45191d]`}
                    >
                      <X size={16} /> Reject
                    </button>
                  </div>
                  {hasAlreadyActed && (
                    <div className={`mt-3 text-sm ${mutedClass}`}>
                      Your previous decision: <strong>{myLevel?.state}</strong>
                    </div>
                  )}
                </fieldset>
              ) : (
                <div className="flex items-center gap-2 rounded-lg border border-[#dbeafe] bg-[#eff6ff] p-4 text-sm text-[#1e3a8a] dark:border-[#2b4a75] dark:bg-[#172540] dark:text-[#bfdbfe]">
                  <Info size={18} className="shrink-0" /> {infoText} (You are
                  not the current approver)
                </div>
              )}
            </section>

            <section className={sectionClass}>
              <h3 className={`mb-4 ${headingClass}`}>Audit Trail</h3>
              {auditLoading ? (
                <p className={`text-sm ${mutedClass}`}>Loading history...</p>
              ) : auditTrail.length === 0 ? (
                <p className={`text-sm ${mutedClass}`}>No activity yet.</p>
              ) : (
                <ul className="space-y-4">
                  {auditTrail.map((a: any, i: number) => (
                    <li key={i} className="flex gap-3">
                      <span
                        className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${a.ACTION_STATUS === "Approved" ? "bg-[#22c55e]" : a.ACTION_STATUS === "Rejected" ? "bg-[#ef4444]" : a.ACTION_STATUS === "On Hold" ? "bg-[#eab308]" : a.ACTION_STATUS === "Created" ? "bg-[#f59e0b]" : "bg-[#9ca3af]"}`}
                      />
                      <div className="min-w-0 break-words text-sm">
                        <p className={headingClass}>
                          {a.ACTION_STATUS}{" "}
                          {a.APPROVAL_LEVEL > 0 && `(L${a.APPROVAL_LEVEL})`}
                        </p>
                        {a.REMARK && (
                          <p className={`mt-0.5 text-xs ${mutedClass}`}>
                            "{a.REMARK}"
                          </p>
                        )}
                        <p className={`mt-1 text-xs ${mutedClass}`}>
                          {a.ACTION_BY_NAME || a.ACTION_BY} ·{" "}
                          {a.ACTION_AT ? formatDate(a.ACTION_AT) : "-"}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={pageClass}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold leading-tight sm:text-[23px]">
            Purchase Order Approvals
          </h1>
          <p className={`mt-[6px] text-[13.5px] ${mutedClass}`}>
            Purchase orders waiting for your approval.
          </p>
        </div>
        <Button variant={"print"} onClick={() => history.back()}>
          Back
        </Button>
      </div>

      <div className="mb-[22px] grid grid-cols-2 gap-3 md:grid-cols-3 sm:gap-4 xl:grid-cols-5">
        {cards.map(({ tab, icon: Icon, color }) => (
          <button
            type="button"
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`${cardClass} flex min-h-[84px] items-center gap-3 px-3 py-3 text-left sm:min-h-[97px] sm:gap-[14px] sm:px-5 sm:py-4 ${activeTab === tab ? "!border-[#1f4e89] ring-[3px] ring-[#dbe7f6] dark:!border-[#60a5fa] dark:ring-[#1e3a5f]" : ""}`}
          >
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] ${color}`}
            >
              <Icon size={19} />
            </span>
            <span className="min-w-0">
              <span
                className={`block text-[12px] sm:text-[13px] ${mutedClass}`}
              >
                {tab}
              </span>
              <span className="mt-1 block text-[22px] font-bold leading-none sm:text-[26px]">
                {tabCount(tab)}
              </span>
            </span>
          </button>
        ))}
      </div>

      <div className={`${cardClass} overflow-hidden`}>
        <div
          className={`flex gap-1 overflow-x-auto overflow-y-hidden border-b px-2 sm:px-3 ${borderClass}`}
        >
          {tabs.map((tab) => (
            <button
              type="button"
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-[14px] text-[13.5px] font-semibold ${activeTab === tab ? "border-[#1f4e89] text-[#1f4e89] dark:border-[#60a5fa] dark:text-[#93c5fd]" : "border-[#00000000] text-[#5b6478] hover:text-[#171c2c] dark:text-[#9aa4b8] dark:hover:text-[#e5e9f0]"}`}
            >
              {tab}
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${activeTab === tab ? "bg-[#1f4e89] text-[#ffffff] dark:bg-[#2f6fbd]" : tones.gray}`}
              >
                {tabCount(tab)}
              </span>
            </button>
          ))}
        </div>

        <div
          className={`flex flex-wrap items-center gap-3 border-b px-3 py-[14px] sm:px-6 ${borderClass}`}
        >
          <div className="relative w-full lg:w-[340px]">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9ca3af]"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search PO number, vendor, item, person..."
              className={`h-10 w-full pl-10 pr-3 text-[13.5px] ${fieldClass}`}
            />
          </div>
          <div className={segmentWrap}>
            <CalendarDays size={17} className={`mx-2 shrink-0 ${mutedClass}`} />
            {datePresets.map((preset) => (
              <button
                type="button"
                key={preset}
                onClick={() => setDatePreset(preset)}
                className={segmentButton(datePreset === preset)}
              >
                {preset}
              </button>
            ))}
          </div>
          {datePreset === "Custom" && (
            <div className="grid w-full grid-cols-[auto_1fr] items-center gap-2 text-sm sm:flex">
              <span>From</span>
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className={`min-w-0 p-2 ${fieldClass}`}
              />
              <span>To</span>
              <input
                type="date"
                value={customTo}
                min={customFrom || undefined}
                onChange={(e) => setCustomTo(e.target.value)}
                className={`min-w-0 p-2 ${fieldClass}`}
              />
            </div>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center px-4 py-14 text-center">
            <Package
              size={40}
              className="mb-3 text-[#d1d5db] dark:text-[#4b5568]"
            />
            <p className="text-[15px] font-bold">
              {loading ? "Loading..." : "Nothing is waiting for you 🎉"}
            </p>
            <p className={`mt-2 text-sm ${mutedClass}`}>
              {loading
                ? "Fetching purchase orders..."
                : "You have no pending purchase order approvals right now."}
            </p>
          </div>
        ) : (
          <>
            <div className="md:hidden">
              {filtered.slice(0, mobileCount).map((r) => {
                const days = daysSince(r.pendingSince);
                return (
                  <div
                    key={recordKey(r)}
                    className={`space-y-3 border-b p-4 ${borderClass}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="break-all font-bold text-[#1f4e89] dark:text-[#93c5fd]">
                          {r.number}
                        </p>
                        <p className={`text-xs ${mutedClass}`}>
                          {formatDate(r.date)}
                        </p>
                      </div>
                      <Badge text={r.status} color={statusColors[r.status]} />
                    </div>
                    <div className="break-words text-[13px]">
                      <p className="font-semibold">{r.vendor}</p>
                      <p>{detailsText(r)}</p>
                      <p className={mutedClass}>
                        {r.raisedBy} · {r.department}
                      </p>
                      {!!r.amount && (
                        <p className="font-bold">
                          ₹ {r.amount.toLocaleString("en-IN")}
                        </p>
                      )}
                    </div>
                    <LevelChips levels={r.levels} />
                    <div
                      className={`flex items-center gap-2 text-xs ${mutedClass}`}
                    >
                      Waiting {days} {days === 1 ? "day" : "days"}
                      {days >= DELAY_AFTER_DAYS && (
                        <Badge text="Delayed" color={tones.red} />
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => openRecord(r)}
                      className={`${secondaryButton} w-full`}
                    >
                      {isMine(r) ? "Review" : "View"}
                    </button>
                  </div>
                );
              })}
              {filtered.length > mobileCount && (
                <div className="p-4">
                  <button
                    type="button"
                    onClick={() => setMobileCount((n) => n + MOBILE_PAGE_SIZE)}
                    className={`${secondaryButton} w-full`}
                  >
                    Show more ({filtered.length - mobileCount})
                  </button>
                </div>
              )}
            </div>

            <div className="md:block overflow-x-auto w-full">
              <div className={dataTableClass} style={{ minWidth: "1000px" }}>
                <DataTable
                  columns={columns}
                  data={filtered}
                  showTopSearch={false}
                  showExcelExport={false}
                  resetFilters={true}
                  showColumnFilters={false}
                  showPageSizeInFooter={true}
                  initialPageSize={10}
                  onRowDoubleClick={openRecord}
                />
              </div>
              <div
                className={`flex items-center gap-2 border-t px-5 py-4 text-sm ${borderClass} ${mutedClass}`}
              >
                <Info size={16} /> Double-click a row (or press Review / View)
                to open it.
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default PurchaseOrderApprovalsPage;
