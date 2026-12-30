"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Clock,
  Inbox,
  Info,
  Package,
  Pause,
  Search,
  X,
} from "lucide-react";

import { useCurrentUser } from "@/app/hooks/use-current-user";
import ATextArea from "@/components/atoms/textArea";
import DataTable from "@/components/Templates/reactTable";
import FileViewer from "@/components/atoms/Fileviewer";

// ==================================================
// TYPES
// ==================================================
type DocType = "PR" | "PO" | "VENDOR";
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

type Item = {
  category: string;
  itemName: string; // Naya field
  description: string; // Naya field
  quantity: number;
};
type Audit = { action: string; by: string; at: string; remark?: string };

type ApprovalRecord = {
  id: number;
  type: DocType;
  number: string;
  date: string;
  vendor?: string;
  amount?: number;
  raisedBy: string;
  department: string;
  deliverTo: string;
  requestType: string;
  items: Item[];
  status: Status;
  pendingSince: string;
  levels: Level[];
  audit: Audit[];
  documents: string[];
};

// ==================================================
// CONSTANTS & THEME
// ==================================================
const REQUEST_TYPE_MAP: Record<string, string> = {
  "1": "Employee Wise",
  "2": "Branch Wise",
  "3": "Common",
};

const AUDIT_TRAIL_API = "/Purchase/getPurchaseRequestAuditTrail";
const LIST_APIS: Record<DocType, string> = {
  PR: "/Purchase/getPurchaseRequestView",
  PO: "",
  VENDOR: "",
};
const DEPARTMENT_API = "/Purchase/AssetRequestPoNumber";
const ACTION_API = "/Purchase/updatePurchaseRequestApproval";

const STATUS_BY_CODE: Record<number, Status> = {
  1: "Pending",
  2: "Approved",
  3: "Rejected",
  4: "On Hold",
};

const DELAY_AFTER_DAYS = 2;
const FILE_FETCH_URL = "https://erp.autovyn.com/backend/fetch?filePath=";
const MOBILE_PAGE_SIZE = 10;

const tabs = [
  "Waiting for me",
  "Pending",
  "On Hold",
  "Sent Back",
  "Approved",
  "Rejected",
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

const typeFilters: { label: string; value: "All" | DocType }[] = [
  { label: "All types", value: "All" },
  { label: "Purchase Requests", value: "PR" },
  { label: "Purchase Orders", value: "PO" },
  { label: "Vendors", value: "VENDOR" },
];

const tones = {
  gray: "bg-[#f3f4f6] text-[#4b5563] dark:bg-[#273043] dark:text-[#c3cad9]",
  blue: "bg-[#eff6ff] text-[#1f4e89] dark:bg-[#1e2d47] dark:text-[#93c5fd]",
  green: "bg-[#dcfce7] text-[#166534] dark:bg-[#10361f] dark:text-[#86efac]",
  amber: "bg-[#fef3c7] text-[#92400e] dark:bg-[#43300d] dark:text-[#fcd34d]",
  purple: "bg-[#f3e8ff] text-[#7e22ce] dark:bg-[#33194d] dark:text-[#d8b4fe]",
  orange: "bg-[#ffedd5] text-[#c2410c] dark:bg-[#43220d] dark:text-[#fdba74]",
  red: "bg-[#fee2e2] text-[#991b1b] dark:bg-[#45191d] dark:text-[#fca5a5]",
};

const cards = [
  { tab: "Waiting for me", icon: Inbox, color: tones.blue },
  { tab: "Pending", icon: Clock, color: tones.amber },
  { tab: "On Hold", icon: Pause, color: tones.purple },
  { tab: "Approved", icon: Check, color: tones.green },
  { tab: "Rejected", icon: X, color: tones.red },
];

const statusColors: Record<Status, string> = {
  Pending: tones.amber,
  "On Hold": tones.purple,
  "Sent Back": tones.orange,
  Approved: tones.green,
  Rejected: tones.red,
};

const typeColors: Record<DocType, string> = {
  PR: tones.purple,
  PO: tones.blue,
  VENDOR: tones.orange,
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

const formatDate = (dateStr?: string) => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-GB"); // 25/12/2026
};

const formatDateTime = (dateStr?: string) => {
  if (!dateStr) return "";
  const clean = String(dateStr).replace(/Z$/i, "");
  const d = new Date(clean);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }); // 25/12/2026, 11:51 am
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
  const firstItem = r.items[0];
  const first =
    (firstItem?.description && firstItem.description !== "—" ? firstItem.description : "") ||
    (firstItem?.itemName && firstItem.itemName !== "—" ? firstItem.itemName : "") ||
    "—";
  return r.items.length > 1 ? `${first} +${r.items.length - 1} more` : first;
};

const isOpen = (r: ApprovalRecord) =>
  r.status === "Pending" || r.status === "On Hold";

const activeLevel = (r: ApprovalRecord) =>
  r.levels.find((l) => l.state === "current" || l.state === "hold");

const recordKey = (r: ApprovalRecord) => `${r.type}-${r.id}`;

const parseDocuments = (value: any): string[] => {
  let list: any = value;
  if (typeof value === "string") {
    try {
      list = JSON.parse(value);
    } catch {
      list = value;
    }
  }
  return (Array.isArray(list) ? list : [list])
    .map((path) => String(path || "").trim())
    .filter(Boolean);
};

const fileUrl = (path: string) =>
  `${FILE_FETCH_URL}${encodeURIComponent(path)}`;

const mapRow = (
  row: any,
  type: DocType,
  departments: any[],
): ApprovalRecord => {
  const status: Status = STATUS_BY_CODE[Number(row.DOC_STATUS)] || "Pending";
  const date = apiDate(row.DOC_DATE);
  const raisedBy = String(
    row.REQUESTED_BY_NAME || row.CREATED_BY || row.REQUESTED_BY || "—",
  );
  const department =
    row.DEPARTMENT_NAME ||
    departments.find((d) => String(d.value) === String(row.DEPARTMENT_ID))
      ?.label ||
    String(row.DEPARTMENT_ID || "—");

  const currentLevel = Number(row.CURRENT_APPR_LEVEL || 1);
  const totalLevels = Math.min(
    3,
    Math.max(0, Number(row.TOTAL_APPR_LEVELS || 0)),
  );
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

  const audit: Audit[] = Array.isArray(row.AUDIT_TRAIL)
    ? row.AUDIT_TRAIL.map((a: any) => ({
        action: a.ACTION || "",
        by: a.ACTION_BY || "—",
        at: a.ACTION_AT || "",
        remark: a.REMARK || "",
      }))
    : [];

  return {
    id: Number(row.TRAN_ID),
    type,
    number: row.DOC_NO || "",
    date,
    vendor: row.VENDOR_NAME || "",
    amount: type === "PR" ? 0 : Number(row.NET_AMOUNT || row.TOTAL_AMOUNT || 0),
    raisedBy,
    department,
    deliverTo:
      row.DELIVERY_BRANCH_NAME ||
      (row.DELIVERY_BRANCH_ID ? `BRANCH - ${row.DELIVERY_BRANCH_ID}` : "—"),
    requestType:
      REQUEST_TYPE_MAP[String(row.REQUEST_TYPE)] ||
      row.REQUEST_TYPE_NAME ||
      String(row.REQUEST_TYPE ?? "—"),

    // ==== YAHAN ITEMS UPDATE HUA HAI ====
       items: Array.isArray(row.PO_DTL)
      ? row.PO_DTL.map((d: any) => {
          // Agar ITEM_NAME null hai (matlab "Other" item hai), toh ITEM dikhane ke liye "—" bhejein
          // kyunki uski detail ITEM_DESC (description) mein hi hai.
          const isOther = d.IS_OTHER_ITEM === true || !d.ITEM_NAME;

          return {
            category: String(d.CATEGORY_NAME || d.CATEGORY_ID || "—"),
            
            // Item Name
            itemName: isOther ? "—" : String(d.ITEM_NAME || d.ITEM_CODE || "—"),
            
            // Description (Other item ho ya normal, hamesha ITEM_DESC dikhayenge)
            description: String(d.ITEM_DESC || d.OTHER_ITEM || "—"),
            
            quantity: Number(d.REQUEST_QTY || 0),
          };
        })
      : [],
    // ===================================

    status,
    pendingSince: apiDate(row.APPR_PENDING_SINCE || row.PENDING_SINCE) || date,
    levels,
    audit,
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
    {actionAt && <p className={`mt-2 text-sm ${mutedClass}`}>{formatDateTime(actionAt)}</p>}
    {remark && <p className={`mt-2 text-sm ${mutedClass}`}>“{remark}”</p>}
  </div>
);

const DocumentTile = ({ path, index }: { path: string; index: number }) => {
  const [failed, setFailed] = useState(false);
  const url = fileUrl(path);
  const extension = path.split(".").pop()?.toLowerCase() || "";
  const isImage = ["png", "jpg", "jpeg", "gif"].includes(extension);
  const canPreview = isImage || extension === "pdf";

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
            className="h-full w-full object-cover"
          />
        ) : (
          <span className={`px-2 text-center text-xs ${mutedClass}`}>
            {failed ? "Preview not available" : extension.toUpperCase()}
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1 px-3 py-2 text-xs dark:[&_a]:!text-[#93c5fd] dark:[&_button]:!text-[#93c5fd]">
        <span className={mutedClass}>Document {index + 1} ·</span>
        {canPreview ? (
          <FileViewer fileLink={url} celldata="" />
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
const ApprovalsPage = () => {
  const user = useCurrentUser();

  const [records, setRecords] = useState<ApprovalRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("Waiting for me");
  const [typeFilter, setTypeFilter] = useState<"All" | DocType>("All");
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

  // --------------------------------------------------
  // LOAD DATA
  // --------------------------------------------------
  const loadRecords = useCallback(async () => {
    if (!user?.Comp_Code) return;
    setLoading(true);

    const headers = { compcode: user?.Comp_Code, name: user?.name };
    const post = (path: string, body: object) =>
      axios.post(`${process.env.NEXT_PUBLIC_URL}${path}`, body, { headers });

    try {
      let departments: any[] = [];
      try {
        const res = await post(DEPARTMENT_API, { EmpCode: user?.EMPCODE });
        departments = res.data?.Department || [];
      } catch (error) {
        console.error("Department list error:", error);
      }

      const lists = await Promise.all(
        (Object.keys(LIST_APIS) as DocType[])
          .filter((type) => LIST_APIS[type])
          .map(async (type) => {
            const res = await post(LIST_APIS[type], {
              compcode: user?.Comp_Code,
            });
            const rows = res.data?.Data || res.data?.Result || [];
            return rows
              .filter((row: any) => Number(row.DOC_STATUS) !== 0)
              .map((row: any) => mapRow(row, type, departments));
          }),
      );

      setRecords(lists.flat());
    } catch (error) {
      console.error("Approval list error:", error);
      showAlert("Unable to load approvals", "error");
    } finally {
      setLoading(false);
    }
  }, [user?.Comp_Code, user?.EMPCODE, user?.name]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  useEffect(() => {
    setMobileCount(MOBILE_PAGE_SIZE);
  }, [activeTab, typeFilter, search, datePreset, customFrom, customTo]);

  // --------------------------------------------------
  // FILTERS
  // --------------------------------------------------
  const myEmpCode = String(
    user?.EMPCODE || user?.Emp_Code || user?.emp_code || "",
  )
    .trim()
    .toLowerCase();

  const isMine = (r: ApprovalRecord) => {
    if (!isOpen(r)) return false;
    const approverCode = String(activeLevel(r)?.approverCode || "")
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
    const today = toISODate(new Date());
    const start = new Date();

    if (datePreset === "Last 2 days") start.setDate(start.getDate() - 1);
    if (datePreset === "Last 7 days") start.setDate(start.getDate() - 6);
    if (datePreset === "Last 1 month") start.setMonth(start.getMonth() - 1);
    if (datePreset === "Last 3 months") start.setMonth(start.getMonth() - 3);
    const from = toISODate(start);

    return records.filter((r) => {
      if (!matchesTab(r, activeTab)) return false;
      if (typeFilter !== "All" && r.type !== typeFilter) return false;

      if (value) {
        const text = [
          r.number,
          r.vendor,
          r.raisedBy,
          r.department,
          ...r.items.map((i) => i.name),
        ]
          .join(" ")
          .toLowerCase();
        if (!text.includes(value)) return false;
      }

      if (datePreset === "Custom") {
        return (
          (!customFrom || r.date >= customFrom) &&
          (!customTo || r.date <= customTo)
        );
      }
      if (datePreset !== "All dates") {
        return r.date >= from && r.date <= today;
      }
      return true;
    });
  }, [
    records,
    activeTab,
    typeFilter,
    search,
    datePreset,
    customFrom,
    customTo,
    myEmpCode,
  ]);

  // --------------------------------------------------
  // OPEN / ACTIONS
  // --------------------------------------------------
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
      if (res.data?.Status) {
        setAuditTrail(res.data.Data || []);
      }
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

    if (!remarks.trim()) {
      return showAlert("Please enter remarks", "warning");
    }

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
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}${ACTION_API}`,
        {
          tran_id: selected.id,
          empcode: String(empCode),
          action: actionMap[action],
          remark: remarks.trim(),
        },
        { headers: { compcode: user?.Comp_Code, name: user?.name } },
      );

      if (response.data?.Status === false) {
        throw new Error(response.data?.Message || "Action failed");
      }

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
        error?.response?.data?.Message || error?.message || "Error",
        "error",
      );
    } finally {
      setLoading(false);
    }
  };

  // --------------------------------------------------
  // TABLE COLUMNS
  // --------------------------------------------------
  const columns = [
    {
      Header: "TYPE",
      accessor: "type",
      Cell: ({ value }: any) => (
        <span
          className={`rounded-lg px-3 py-1.5 text-xs font-bold ${typeColors[value as DocType]}`}
        >
          {value === "VENDOR" ? "VEN" : value}
        </span>
      ),
    },
    {
      Header: "NUMBER",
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
      Header: "DETAILS",
      accessor: "items",
      Cell: ({ row }: any) => (
        <div>
          <span className="block">{detailsText(row.original)}</span>
          {row.original.vendor && (
            <span className={`block text-xs ${mutedClass}`}>
              {row.original.vendor}
            </span>
          )}
        </div>
      ),
    },
    {
      Header: "AMOUNT",
      accessor: "amount",
      Cell: ({ value }: any) => (
        <div className="whitespace-nowrap text-right">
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
        if (!isOpen(row.original)) return <span>—</span>;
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

  // ==================================================
  // DETAIL VIEW
  // ==================================================
  if (selected) {
    const current = activeLevel(selected);

    // Logged-in employee ka approval level find karein
    const myLevel = selected.levels.find(
      (level) =>
        String(level.approverCode || "")
          .trim()
          .toLowerCase() === myEmpCode,
    );

    // User ne kya action liya hai?
    const isApproved = myLevel?.state === "approved";
    const isRejected = myLevel?.state === "rejected";
    const isHold = myLevel?.state === "hold";

    // Agar teeno me se koi bhi action ho chuka hai
    const hasActed = isApproved || isRejected;

    // Agar document open hai aur user current approver hai
    const canAct = isMine(selected) && !loading;

    // Current approver ya previously action lene wala approver
    const showMyAction = Boolean(myLevel) && (canAct || hasActed);

    const infoText =
      selected.status === "Rejected"
        ? "This was rejected."
        : selected.status === "Approved"
          ? "This was approved."
          : selected.status === "Sent Back"
            ? "This was sent back for correction."
            : selected.status === "On Hold"
              ? "This is currently on hold."
              : `Waiting for ${current?.approver || "approver"}.`;

    return (
      <div className={pageClass}>
        <div className="mx-auto w-full max-w-[1600px] space-y-4">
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
              <ArrowLeft size={16} />
              Back
            </button>
          </div>

          {/* SUMMARY */}
          <section className={sectionClass}>
            <h3 className={`mb-4 ${headingClass}`}>Summary</h3>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              <Field label="Requested by" value={selected.raisedBy} />
              <Field label="Department" value={selected.department} />
              <Field label="Deliver to" value={selected.deliverTo} />
              <Field label="Request type" value={selected.requestType} />
              {selected.vendor && (
                <Field label="Vendor" value={selected.vendor} />
              )}
              {!!selected.amount && (
                <Field
                  label="Amount"
                  value={`₹ ${selected.amount.toLocaleString("en-IN")}`}
                />
              )}
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-[13px] sm:text-sm">
                <thead className="bg-[#eef2f7] text-xs uppercase text-[#4b5563] dark:bg-[#1e2739] dark:text-[#c3cad9]">
                  <tr>
                    <th className="px-2 py-3 sm:px-4">Category</th>
                    <th className="px-2 py-3 sm:px-4">Item</th>
                    <th className="px-2 py-3 sm:px-4">Description</th>{" "}
                    {/* Naya Column */}
                    <th className="px-2 py-3 text-right sm:px-4">Quantity</th>
                  </tr>
                </thead>
                <tbody>
                  {selected.items.map((item, i) => (
                    <tr key={i} className={`border-b ${borderClass}`}>
                      <td className="break-words px-2 py-3 sm:px-4">
                        {item.category}
                      </td>
                      <td className="break-words px-2 py-3 font-bold sm:px-4">
                        {item.itemName} {/* Item name */}
                      </td>
                      <td className="break-words px-2 py-3 text-gray-600 dark:text-gray-400 sm:px-4">
                        {item.description} {/* Description */}
                      </td>
                      <td className="px-2 py-3 text-right sm:px-4">
                        {item.quantity}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* UPLOADED DOCUMENTS */}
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

          {/* APPROVAL WORKFLOW */}
          <section className={sectionClass}>
            <h3 className={headingClass}>Approval Workflow</h3>
            <p className={`mb-4 text-sm ${mutedClass}`}>
              Each level must approve before it moves ahead.
            </p>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <WorkflowStep
                circle="bg-[#15803d] text-[#ffffff]"
                icon="✓"
                title="Raised by"
                subtitle={
                  selected.type === "PR"
                    ? "Purchase Request created"
                    : selected.type === "PO"
                      ? "Purchase Order created"
                      : "Vendor created"
                }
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
                title={
                  selected.type === "PR"
                    ? "Ready to order"
                    : selected.type === "PO"
                      ? "Ready to send"
                      : "Ready to use"
                }
                subtitle={
                  selected.type === "PR"
                    ? "Purchase order can be created"
                    : selected.type === "PO"
                      ? "Order can be sent to vendor"
                      : "Vendor can be used in orders"
                }
                badge={
                  selected.status === "Approved" ? (
                    <Badge text="Ready" color={tones.green} />
                  ) : (
                    <Badge text="Not started" color={tones.gray} />
                  )
                }
              />
            </div>
          </section>

          {/* ACTION + AUDIT TRAIL */}
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
            {/* APPROVER ACTION */}
            <section className={sectionClass}>
              <h3 className={`mb-4 ${headingClass}`}>Approver Action</h3>

              {showMyAction ? (
                <fieldset className="min-w-0 space-y-4">
                  <div>
                    <label
                      className={`mb-2 flex flex-wrap items-center gap-2 text-xs font-semibold ${mutedClass}`}
                    >
                      <Inbox size={14} />
                      Your decision
                      {myLevel && (
                        <span className="font-normal">
                          (L{myLevel.level} · {myLevel.role})
                        </span>
                      )}
                    </label>
                  </div>

                  <div className="[&_textarea]:!w-full [&_textarea]:!bg-[#ffffff] [&_textarea]:!text-[#171c2c] dark:[&_textarea]:!border-[#354056] dark:[&_textarea]:!bg-[#0f1420] dark:[&_textarea]:!text-[#e5e9f0]">
                    <label
                      className={`mb-2 block text-xs font-semibold ${mutedClass}`}
                    >
                      Remarks
                    </label>

                    <ATextArea
                      name="remarks"
                      value={hasActed ? myLevel?.remark || "" : remarks}
                      handleInputChange={(_n: string, v: any) => setRemarks(v)}
                      className={`h-24 w-full p-2 text-sm ${fieldClass}`}
                      placeholder="Required for Approve, Hold and Reject"
                      disabled={hasActed || loading}
                    />
                  </div>

                  <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap">
                    {/* Approve Button */}
                    <button
                      type="button"
                      onClick={() => applyDecision("approve")}
                      disabled={!canAct || isApproved || isRejected || loading}
                      className={`${actionButton} border-[#15803d] bg-[#15803d] text-[#ffffff] hover:bg-[#166534]`}
                    >
                      <Check size={16} />
                      Approve
                    </button>

                    {/* Hold Button - Sirf Hold hone par disable */}
                    <button
                      type="button"
                      onClick={() => applyDecision("sendback")}
                      disabled={
                        !canAct || isHold || isApproved || isRejected || loading
                      }
                      className={`${actionButton} border-[#eab308] bg-[#ffffff] text-[#a16207] hover:bg-[#fefce8] dark:bg-[#151b28] dark:text-[#fde047] dark:hover:bg-[#3a300c]`}
                    >
                      <Pause size={16} />
                      Hold
                    </button>

                    {/* Reject Button */}
                    <button
                      type="button"
                      onClick={() => applyDecision("reject")}
                      disabled={!canAct || isApproved || isRejected || loading}
                      className={`${actionButton} border-[#fecaca] bg-[#ffffff] text-[#dc2626] hover:bg-[#fef2f2] dark:border-[#7f2a30] dark:bg-[#151b28] dark:text-[#fca5a5] dark:hover:bg-[#45191d]`}
                    >
                      <X size={16} />
                      Reject
                    </button>
                  </div>

                  {hasActed && (
                    <div className={`mt-3 text-sm ${mutedClass}`}>
                      Your previous decision: <strong>{myLevel?.state}</strong>
                    </div>
                  )}
                </fieldset>
              ) : (
                <div className="flex items-center gap-2 rounded-lg border border-[#dbeafe] bg-[#eff6ff] p-4 text-sm text-[#1e3a8a] dark:border-[#2b4a75] dark:bg-[#172540] dark:text-[#bfdbfe]">
                  <Info size={18} className="shrink-0" />
                  {infoText} (You are not the current approver)
                </div>
              )}
            </section>

            {/* AUDIT TRAIL */}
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
                        className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                          a.ACTION_STATUS === "Approved"
                            ? "bg-[#22c55e]"
                            : a.ACTION_STATUS === "Rejected"
                              ? "bg-[#ef4444]"
                              : a.ACTION_STATUS === "On Hold"
                                ? "bg-[#eab308]"
                                : "bg-[#9ca3af]"
                        }`}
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
                          {a.ACTION_BY} ·{" "}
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
  // ==================================================
  // LIST VIEW
  // ==================================================
  return (
    <div className={pageClass}>
          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[20px] font-bold leading-tight sm:text-[23px]">
            Approvals
          </h1>
          <p className={`mt-[6px] text-[13.5px] ${mutedClass}`}>
            Every request, order and vendor approval in the company – with each
            approver&apos;s status.
          </p>
        </div>
        
        <button
          type="button"
          onClick={() => window.history.back()}
          className={secondaryButton}
        >
          <ArrowLeft size={16} />
          Back
        </button>
      </div>

      {/* SUMMARY CARDS */}
      <div className="mb-[22px] grid grid-cols-2 gap-3 md:grid-cols-3 sm:gap-4 xl:grid-cols-5">
        {cards.map(({ tab, icon: Icon, color }) => (
          <button
            type="button"
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`${cardClass} flex min-h-[84px] items-center gap-3 px-3 py-3 text-left sm:min-h-[97px] sm:gap-[14px] sm:px-5 sm:py-4 ${
              activeTab === tab
                ? "!border-[#1f4e89] ring-[3px] ring-[#dbe7f6] dark:!border-[#60a5fa] dark:ring-[#1e3a5f]"
                : ""
            }`}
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
        {/* TABS */}
        <div
          className={`flex gap-1 overflow-x-auto overflow-y-hidden border-b px-2 sm:px-3 ${borderClass}`}
        >
          {tabs.map((tab) => (
            <button
              type="button"
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-[14px] text-[13.5px] font-semibold ${
                activeTab === tab
                  ? "border-[#1f4e89] text-[#1f4e89] dark:border-[#60a5fa] dark:text-[#93c5fd]"
                  : "border-[#00000000] text-[#5b6478] hover:text-[#171c2c] dark:text-[#9aa4b8] dark:hover:text-[#e5e9f0]"
              }`}
            >
              {tab}
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  activeTab === tab
                    ? "bg-[#1f4e89] text-[#ffffff] dark:bg-[#2f6fbd]"
                    : tones.gray
                }`}
              >
                {tabCount(tab)}
              </span>
            </button>
          ))}
        </div>

        {/* FILTERS */}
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
              placeholder="Search number, vendor, item, person..."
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

          <div className={segmentWrap}>
            {typeFilters.map((t) => (
              <button
                type="button"
                key={t.value}
                onClick={() => setTypeFilter(t.value)}
                className={segmentButton(typeFilter === t.value)}
              >
                {t.label}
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

        {/* TABLE / EMPTY STATE */}
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center px-4 py-14 text-center">
            <Package
              size={40}
              className="mb-3 text-[#d1d5db] dark:text-[#4b5568]"
            />
            <p className="text-[15px] font-bold">
              {loading
                ? "Loading..."
                : activeTab === "Waiting for me"
                  ? "Nothing is waiting for you 🎉"
                  : "No records found"}
            </p>
            <p className={`mt-2 text-sm ${mutedClass}`}>
              {activeTab === "Waiting for me"
                ? "Tip: switch user at the top right to see their approvals."
                : "Try another tab or filter."}
            </p>
          </div>
        ) : (
          <>
            {/* MOBILE: CARD LIST */}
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
                          {r.type === "VENDOR" ? "VEN" : r.type} ·{" "}
                          {formatDate(r.date)}
                        </p>
                      </div>
                      <Badge text={r.status} color={statusColors[r.status]} />
                    </div>

                    <div className="break-words text-[13px]">
                      <p className="font-semibold">{detailsText(r)}</p>
                      {r.vendor && <p>{r.vendor}</p>}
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

                    {isOpen(r) && (
                      <div
                        className={`flex items-center gap-2 text-xs ${mutedClass}`}
                      >
                        Waiting {days} {days === 1 ? "day" : "days"}
                        {days >= DELAY_AFTER_DAYS && (
                          <Badge text="Delayed" color={tones.red} />
                        )}
                      </div>
                    )}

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

            {/* TABLET / DESKTOP: TABLE */}
            <div className="hidden md:block">
              <div className={dataTableClass}>
                <DataTable
                  columns={columns}
                  data={filtered}
                  showTopSearch={
                    false
                  } /* <-- YAHAN FIX HAI: false kiya taaki custom search upar kaam kare */
                  filterPosition="FilterData"
                  numericFilterColumns={[]}
                  initialPageSize={10}
                  onRowDoubleClick={openRecord}
                />
              </div>
              <div
                className={`flex items-center gap-2 border-t px-5 py-4 text-sm ${borderClass} ${mutedClass}`}
              >
                <Info size={16} />
                Double-click a row (or press Review / View) to open it.
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ApprovalsPage;
