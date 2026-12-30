"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import Swal, { SweetAlertIcon } from "sweetalert2";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  FileSpreadsheet,
  Plus,
  Printer,
  Search,
  Store,
  Truck,
  X,
  Box,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCurrentUser } from "@/app/hooks/use-current-user";
import DataTable from "@/components/Templates/reactTable";

// ============================================================
// TYPES
// ============================================================

type AnyRecord = Record<string, any>;

type GRNItem = {
  id: string;
  poId: string;
  poNo: string;
  poDate: string;
  vendor: string;
  vendorCode: string;
  itemName: string;
  itemCode: string;
  unit: string;
  ordered: number;
  receivedEarlier: number;
  pending: number;
  expectedDate: string;
  receivedNow: number;
  returned: number;
  reason: string;
  selected: boolean;
  raw: AnyRecord;
};

type GRNHistory = {
  grnNo: string;
  receivedOn: string;
  poNo: string;
  vendor: string;
  invoice: string;
  items: string;
  received: number;
  returned: number;
  accepted: number;
  by: string;
};

type GRNForm = {
  vendor: string;
  vendorCode: string;
  grnNo: string;
  receivedOn: string;
  invoiceNo: string;
  invoiceDate: string;
};

// ============================================================
// THEME CLASSES (sirf hex color codes)
// ============================================================

const RETURN_REASONS = [
  "Damaged",
  "Wrong item",
  "Quality issue",
  "Expired",
  "Excess quantity",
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

const pageClass =
  "min-h-screen w-full min-w-0 bg-[#f4f6fa] p-3 font-[Inter,system-ui,sans-serif] text-[#202638] dark:bg-[#0b0f19] dark:text-[#e5e9f0] sm:p-4 md:p-[22px]";

const titleClass =
  "text-[19px] font-bold text-[#171c2c] dark:text-[#f3f5f9] sm:text-[23px]";

const headingClass =
  "text-[15px] font-bold text-[#202638] dark:text-[#f3f5f9] sm:text-[17px]";

const mutedClass = "text-[#697386] dark:text-[#9aa4b8]";

const borderClass = "border-[#e2e7ef] dark:border-[#2a3347]";

const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-[#cfd6e2] bg-[#ffffff] px-4 py-2.5 text-[13px] font-semibold text-[#202638] transition hover:bg-[#f9fafb] disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#354056] dark:bg-[#1b2333] dark:text-[#e5e9f0] dark:hover:bg-[#242e42]";

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-[#1f4e89] px-4 py-2.5 text-[13px] font-semibold text-[#ffffff] transition hover:bg-[#193f70] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#2f6fbd] dark:hover:bg-[#3b7fd0]";

const panelClass =
  "min-w-0 overflow-hidden rounded-[15px] border border-[#e1e6ee] bg-[#ffffff] shadow-sm dark:border-[#2a3347] dark:bg-[#151b28]";

const stepHeaderClass =
  "flex flex-wrap items-center justify-between gap-3 border-b border-[#e2e7ef] bg-[#f7f9fc] px-4 py-4 dark:border-[#2a3347] dark:bg-[#1a2232] sm:px-6";

const stepNumberClass =
  "flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg bg-[#1f4e89] text-sm font-bold text-[#ffffff] dark:bg-[#2f6fbd]";

const fieldColors =
  "border border-[#cfd6e2] bg-[#ffffff] text-[#202638] outline-none transition placeholder:text-[#9ca3af] focus:border-[#1f4e89] focus:ring-2 focus:ring-[#dbeafe] disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#354056] dark:bg-[#0f1420] dark:text-[#e5e9f0] dark:placeholder:text-[#6b7589] dark:focus:border-[#60a5fa] dark:focus:ring-[#1e3a5f] dark:[color-scheme:dark]";

const inputClass = `h-[42px] w-full min-w-0 rounded-lg px-3 text-[13.5px] ${fieldColors}`;

const cellInputClass = `h-[39px] w-full min-w-0 rounded-[9px] px-2.5 text-[13px] xl:min-w-[82px] ${fieldColors}`;

const checkboxClass =
  "h-[18px] w-[18px] shrink-0 accent-[#1f4e89] dark:accent-[#60a5fa]";

const labelClass =
  "mb-2 block text-[13px] font-semibold text-[#424b5d] dark:text-[#c3cad9]";

const thClass =
  "whitespace-nowrap border-b border-[#e2e7ef] bg-[#f0f3f8] px-3 py-[13px] text-left text-[11.5px] font-semibold uppercase text-[#3d4659] dark:border-[#2a3347] dark:bg-[#1e2739] dark:text-[#c3cad9]";

const entryTd =
  "block min-w-0 text-[13px] xl:table-cell xl:border-b xl:border-[#edf0f5] xl:px-3 xl:py-[13px] xl:align-middle xl:dark:border-[#232c3f]";

const vendorTd =
  "block min-w-0 text-[13px] md:table-cell md:px-4 md:py-4 md:align-middle";

const dataTableClass = [
  "w-full min-w-0 overflow-x-auto",
  "[&_table]:!w-full [&_table]:!min-w-[900px] [&_table]:!border-collapse [&_table]:!border-0",
  "[&_th]:!whitespace-nowrap [&_th]:!border-0 [&_th]:!border-b [&_th]:!border-solid [&_th]:!border-[#e2e7ef] [&_th]:!bg-[#f0f3f8] [&_th]:!px-[14px] [&_th]:!py-[13px] [&_th]:!text-left [&_th]:!text-[11.5px] [&_th]:!font-semibold [&_th]:!uppercase [&_th]:!text-[#3d4659]",
  "[&_td]:!border-0 [&_td]:!border-b [&_td]:!border-solid [&_td]:!border-[#edf0f5] [&_td]:!p-[14px] [&_td]:!text-left [&_td]:!align-middle [&_td]:!text-[13px] [&_td]:!text-[#202638]",
  "dark:[&_div]:!border-[#2a3347] dark:[&_div]:!bg-[#151b28] dark:[&_div]:!text-[#e5e9f0]",
  "dark:[&_table]:!bg-[#151b28] dark:[&_tr]:!bg-[#151b28]",
  "dark:[&_th]:!border-[#2a3347] dark:[&_th]:!bg-[#1e2739] dark:[&_th]:!text-[#c3cad9]",
  "dark:[&_td]:!border-[#232c3f] dark:[&_td]:!bg-[#151b28] dark:[&_td]:!text-[#e5e9f0]",
  "dark:[&_select]:!border-[#354056] dark:[&_select]:!bg-[#0f1420] dark:[&_select]:!text-[#e5e9f0]",
  "dark:[&_input]:!border-[#354056] dark:[&_input]:!bg-[#0f1420] dark:[&_input]:!text-[#e5e9f0]",
  "dark:[&_button]:!border-[#354056] dark:[&_button]:!bg-[#1b2333] dark:[&_button]:!text-[#e5e9f0]",
].join(" ");

const tones = {
  gray: "bg-[#f3f4f6] text-[#4b5563] dark:bg-[#273043] dark:text-[#c3cad9]",
  red: "bg-[#fee2e2] text-[#991b1b] dark:bg-[#45191d] dark:text-[#fca5a5]",
  amber: "bg-[#fef3c7] text-[#92400e] dark:bg-[#43300d] dark:text-[#fcd34d]",
  cyan: "bg-[#cffafe] text-[#155e75] dark:bg-[#0c3743] dark:text-[#67e8f9]",
  green: "bg-[#dcfce7] text-[#166534] dark:bg-[#10361f] dark:text-[#86efac]",
};

const alertTheme = () => {
  const dark =
    typeof document !== "undefined" &&
    document.documentElement.classList.contains("dark");

  return {
    background: dark ? "#151b28" : "#ffffff",
    color: dark ? "#e5e9f0" : "#202638",
    confirmButtonColor: dark ? "#2f6fbd" : "#1f4e89",
    cancelButtonColor: dark ? "#4b5568" : "#6b7280",
  };
};

const showAlert = (title: string, text: string, icon: SweetAlertIcon) =>
  Swal.fire({ title, text, icon, ...alertTheme() });

// ============================================================
// HELPERS
// ============================================================

const toISO = (value: Date) =>
  `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;

const todayISO = () => toISO(new Date());

const showDate = (value: any) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString("en-GB");
};

const numberValue = (value: any) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const escapeHtml = (value: any) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const firstValue = (obj: AnyRecord, keys: string[], fallback: any = "") => {
  for (const key of keys) {
    if (obj?.[key] !== undefined && obj?.[key] !== null && obj?.[key] !== "") {
      return obj[key];
    }
  }
  return fallback;
};

const getDetails = (po: AnyRecord): AnyRecord[] => {
  const keys = [
    "PO_DTL",
    "PO_Dtls",
    "PO_DETAILS",
    "DETAILS",
    "details",
    "items",
  ];
  for (const key of keys) {
    if (Array.isArray(po?.[key])) return po[key];
  }
  return [];
};

const getStatus = (po: AnyRecord) => {
  const status = Number(po?.DOC_STATUS);
  if (status === 0) return "Draft";
  if (status === 1) return "Pending Approval";
  if (status === 2)
    return Number(po?.TOTAL_RECEIVED_QTY) > 0
      ? "Partially Received"
      : "Approved";
  if (status === 3) return "Rejected";
  if (status === 4) return "On Hold";
  return String(po?.STATUS || "—");
};

const getVendorName = (po: AnyRecord) =>
  firstValue(
    po,
    ["VENDOR_NAME", "SUPP_NAME", "PARTY_NAME", "Vendor_Name", "vendorName"],
    "Unknown Vendor",
  );

const getVendorCode = (po: AnyRecord) =>
  String(
    firstValue(
      po,
      ["VENDOR_CODE", "SUPP_CODE", "PARTY_CODE", "Vendor_Code", "vendorCode"],
      "",
    ),
  );

const getPONumber = (po: AnyRecord) =>
  String(firstValue(po, ["DOC_NO", "PO_NO", "PO_NUMBER", "DOCNO"], "—"));

const getPOId = (po: AnyRecord) =>
  String(
    firstValue(
      po,
      ["TRAN_ID", "UTD", "DOC_ID", "PO_UTD", "LINK_UTD"],
      getPONumber(po),
    ),
  );

const getItemName = (item: AnyRecord) =>
  String(
    firstValue(
      item,
      ["ITEM_NAME", "ITEM_DESC", "OTHER_ITEM", "PRODUCT_NAME", "DESCRIPTION"],
      "Unnamed Item",
    ),
  );

const getItemCode = (item: AnyRecord) =>
  String(
    firstValue(item, ["ITEM_CODE", "ITEM_ID", "PRODUCT_CODE", "ITEM_CD"], ""),
  );

const getUnit = (item: AnyRecord) =>
  String(firstValue(item, ["UNIT", "UOM", "UNIT_NAME"], ""));

const deliveryStatus = (date: string) => {
  if (!date) return { text: "Date not set", tone: "gray" as const };
  const diff = Math.ceil(
    (new Date(`${date}T00:00:00`).getTime() -
      new Date(`${todayISO()}T00:00:00`).getTime()) /
      86400000,
  );
  if (diff < 0)
    return { text: `${Math.abs(diff)} days late`, tone: "red" as const };
  if (diff === 0) return { text: "Due today", tone: "amber" as const };
  if (diff === 1) return { text: "Due in 1 day", tone: "cyan" as const };
  return { text: `Due in ${diff} days`, tone: "green" as const };
};

const filterDate = (date: string, preset: string, from: string, to: string) => {
  if (!date) return preset === "All dates";
  if (preset === "Custom")
    return (!from || date >= from) && (!to || date <= to);
  if (preset === "All dates") return true;
  const start = new Date();
  if (preset === "Last 2 days") start.setDate(start.getDate() - 1);
  if (preset === "Last 7 days") start.setDate(start.getDate() - 6);
  if (preset === "Last 1 month") start.setMonth(start.getMonth() - 1);
  if (preset === "Last 3 months") start.setMonth(start.getMonth() - 3);
  return date >= toISO(start) && date <= todayISO();
};

// ============================================================
// SMALL COMPONENTS
// ============================================================

const Badge = ({ text, tone }: { text: string; tone: keyof typeof tones }) => (
  <span
    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[11.5px] font-semibold ${tones[tone]}`}
  >
    <span>●</span>
    {text}
  </span>
);

const CellLabel = ({ text, hideAt }: { text: string; hideAt: "md" | "xl" }) => (
  <span
    className={`mb-1 block text-[10.5px] font-semibold uppercase ${mutedClass} ${hideAt === "md" ? "md:hidden" : "xl:hidden"}`}
  >
    {text}
  </span>
);

const SearchBox = ({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) => (
  <div className="relative w-full sm:max-w-[425px]">
    <Search
      size={17}
      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9ca3af]"
    />
    <input
      className={`${inputClass} pl-10`}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  </div>
);

const DateFilter = ({
  value,
  onChange,
  from,
  to,
  setFrom,
  setTo,
}: {
  value: string;
  onChange: (v: string) => void;
  from: string;
  to: string;
  setFrom: (v: string) => void;
  setTo: (v: string) => void;
}) => (
  <>
    <div className="flex w-full max-w-full items-center gap-1 overflow-x-auto rounded-lg bg-[#eef2f7] p-1 dark:bg-[#0f1420] lg:w-auto">
      <CalendarDays
        size={17}
        className="mx-2 shrink-0 text-[#6b7280] dark:text-[#9aa4b8]"
      />
      {datePresets.map((preset) => (
        <button
          type="button"
          key={preset}
          onClick={() => onChange(preset)}
          className={`shrink-0 whitespace-nowrap rounded-[8px] px-[11px] py-[8px] text-[12px] font-semibold ${value === preset ? "bg-[#ffffff] text-[#1f4e89] shadow-sm dark:bg-[#26324a] dark:text-[#93c5fd]" : "text-[#4b5563] hover:bg-[#ffffff99] dark:text-[#9aa4b8] dark:hover:bg-[#1b2333]"}`}
        >
          {preset}
        </button>
      ))}
    </div>
    {value === "Custom" && (
      <div className="grid w-full grid-cols-[auto_1fr] items-center gap-2 text-[12px] sm:flex sm:w-auto">
        <span>From</span>
        <input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className={`h-9 min-w-0 rounded-lg px-2 ${fieldColors}`}
        />
        <span>To</span>
        <input
          type="date"
          min={from || undefined}
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className={`h-9 min-w-0 rounded-lg px-2 ${fieldColors}`}
        />
      </div>
    )}
  </>
);

// ============================================================
// MAIN COMPONENT
// ============================================================

const fetchPurchaseOrders = async (headers: Record<string, any>) => {
  const get = async (params: object) =>
    (
      await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Purchase/getPurchaseOrderView`,
        { compcode: headers.compcode },
        { headers, params },
      )
    ).data;
  const first = await get({ PAGE: 1, LIMIT: 100 });
  const masters: any[] = [...(first?.Data || [])];
  const totalPages = Number(first?.Pagination?.TOTAL_PAGES || 1);
  for (let p = 2; p <= totalPages; p++) {
    const next = await get({ PAGE: p, LIMIT: 100 });
    masters.push(...(next?.Data || []));
  }
  const orders: any[] = [];
  let failed = 0;
  for (let i = 0; i < masters.length; i += 5) {
    const batch = await Promise.all(
      masters.slice(i, i + 5).map(async (m) => {
        try {
          const res = await get({ TRAN_ID: m.TRAN_ID });
          return {
            ...m,
            ...res?.Data?.PO_MST,
            PO_DTL: res?.Data?.PO_DTL || [],
          };
        } catch (error) {
          failed += 1;
          return { ...m, PO_DTL: [] };
        }
      }),
    );
    orders.push(...batch);
  }
  return { orders, failed };
};

const GRN_STATUS_CODES = [2];

const GRNPage = () => {
  const user = useCurrentUser();
  const router = useRouter();
  const [orders, setOrders] = useState<AnyRecord[]>([]);
  const [history, setHistory] = useState<GRNHistory[]>([]);
  const [loading, setLoading] = useState(false);
  const [waitingApproval, setWaitingApproval] = useState(0);

  const [view, setView] = useState<"list" | "entry">("list");
  const [showVendorModal, setShowVendorModal] = useState(false);

  const [selectedVendor, setSelectedVendor] = useState<AnyRecord | null>(null);

  const [items, setItems] = useState<GRNItem[]>([]);
  const [form, setForm] = useState<GRNForm>({
    vendor: "",
    vendorCode: "",
    grnNo: "",
    receivedOn: todayISO(),
    invoiceNo: "",
    invoiceDate: todayISO(),
  });

  const [itemSearch, setItemSearch] = useState("");
  const [orderSearch, setOrderSearch] = useState("");
  const [historySearch, setHistorySearch] = useState("");

  const [orderDatePreset, setOrderDatePreset] = useState("All dates");
  const [historyDatePreset, setHistoryDatePreset] = useState("All dates");

  const [orderFrom, setOrderFrom] = useState("");
  const [orderTo, setOrderTo] = useState("");
  const [historyFrom, setHistoryFrom] = useState("");
  const [historyTo, setHistoryTo] = useState("");

  const [checks, setChecks] = useState({
    quantity: false,
    quality: false,
    invoice: false,
    returned: false,
  });

  // ==========================================================
  // API CALLS
  // ==========================================================

  const loadOrders = useCallback(async () => {
    if (!user?.Comp_Code) return;
    setLoading(true);
    try {
      const { orders: rows, failed } = await fetchPurchaseOrders({
        compcode: user.Comp_Code,
        name: user.name,
      });
      setOrders(
        rows.filter((r) => GRN_STATUS_CODES.includes(Number(r.DOC_STATUS))),
      );
      setWaitingApproval(rows.filter((r) => Number(r.DOC_STATUS) === 1).length);
      if (failed)
        showAlert(
          "Warning",
          `Items of ${failed} purchase order(s) could not be loaded.`,
          "warning",
        );
    } catch (error: any) {
      showAlert(
        "Error",
        error?.response?.data?.Message ||
          "Unable to load pending purchase orders.",
        "error",
      );
    } finally {
      setLoading(false);
    }
  }, [user?.Comp_Code, user?.name]);

  const loadGRNHistory = useCallback(async () => {
    if (!user?.Comp_Code) return;
    try {
      // 1. Yahan hum koi specific ID nahi bhej rahe, par backend ko ID chahiye.
      // Agar backend me change nahi kar sakte, toh hum kisi ek known PO ya GRN ki ID bhejenge.
      // Par behtar hoga backend list allow kare.

      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Purchase/getGRNHistory`,
        { REF_TRAN_ID: null, GRN_TRAN_ID: null }, // Backend error dega agar dono null hain
        { headers: { compcode: user.Comp_Code, name: user.name } },
      );

      if (response.data?.Status === false) {
        throw new Error(response.data?.Message || "Failed to load GRN History");
      }

      const rows = response.data?.Data || [];
      const mappedHistory: GRNHistory[] = [];

      rows.forEach((grn: any) => {
        if (grn.ITEMS && grn.ITEMS.length > 0) {
          grn.ITEMS.forEach((item: any) => {
            mappedHistory.push({
              grnNo: grn.GRN_NO || "",
              receivedOn: grn.GRN_DATE || "",
              poNo: grn.PO_NO || "",
              vendor: grn.CREATED_BY || "", // Backend se vendor name nahi aa raha
              invoice: grn.INVOICE_NO || "",
              items: item.ITEM_NAME || "",
              received: Number(item.RECEIVED_QTY) || 0,
              returned: Number(item.RETURN_QTY) || 0,
              accepted: Number(item.ACCEPTED_QTY) || 0,
              by: grn.CREATED_BY || "",
            });
          });
        }
      });
      setHistory(mappedHistory);
    } catch (error: any) {
      console.error("History load error:", error);
      // Yahan error show nahi karenge taaki UI block na ho
    }
  }, [user?.Comp_Code, user?.name]);

  useEffect(() => {
    loadOrders();
    loadGRNHistory();
  }, [loadOrders, loadGRNHistory]);

  const fetchGRNNumber = useCallback(async (): Promise<string> => {
    const empCode =
      user?.EMPCODE || user?.EmpCode || user?.Emp_Code || user?.EMP_CODE;
    if (!user?.Comp_Code || !empCode) return "";
    try {
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Purchase/AssetRequestPoNumber`,
        { EmpCode: empCode, TRAN_TYPE: 3 },
        { headers: { compcode: user.Comp_Code, name: user.name } },
      );
      return String(res.data?.PrNumber || "");
    } catch (error) {
      console.error("GRN number error:", error);
      return "";
    }
  }, [user]);

  // ==========================================================
  // NORMALIZE PO ITEMS
  // ==========================================================

  const allPOItems = useMemo(() => {
    const result: GRNItem[] = [];
    orders.forEach((po, poIndex) => {
      getDetails(po).forEach((item, itemIndex) => {
        const ordered = numberValue(
          firstValue(
            item,
            ["ORDER_QTY", "QTY", "PO_QTY", "QUANTITY", "ORD_QTY"],
            0,
          ),
        );
        const received = numberValue(
          firstValue(
            item,
            ["RECEIVED_QTY", "RCVD_QTY", "TOTAL_RECEIVED", "RECEIVED"],
            0,
          ),
        );
        const returnedEarlier = numberValue(
          firstValue(item, ["RETURN_QTY", "TOTAL_RETURNED", "RETURNED_QTY"], 0),
        );
        const pending = Math.max(0, ordered - received + returnedEarlier);
        if (pending <= 0) return;

        result.push({
          id: `${getPOId(po)}-${itemIndex}-${poIndex}`,
          poId: getPOId(po),
          poNo: getPONumber(po),
          poDate: String(firstValue(po, ["DOC_DATE", "PO_DATE"], "")).slice(
            0,
            10,
          ),
          vendor: getVendorName(po),
          vendorCode: getVendorCode(po),
          itemName: getItemName(item),
          itemCode: getItemCode(item),
          unit: getUnit(item),
          ordered,
          receivedEarlier: received,
          pending,
          expectedDate: String(
            firstValue(
              item,
              ["DELIVERY_DATE", "EXPECTED_DATE", "EXPECTED_BY"],
              firstValue(po, ["DELIVERY_DATE", "EXPECTED_DATE"], ""),
            ),
          ).slice(0, 10),
          receivedNow: pending,
          returned: 0,
          reason: "",
          selected: false,
          raw: item,
        });
      });
    });
    return result;
  }, [orders]);

  // ==========================================================
  // VENDOR SUMMARY
  // ==========================================================

  const vendors = useMemo(() => {
    const map = new Map<string, AnyRecord>();
    allPOItems.forEach((item) => {
      const key = `${item.vendorCode}-${item.vendor}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          vendor: item.vendor,
          vendorCode: item.vendorCode,
          pos: new Set<string>(),
          items: 0,
          earliest: "",
          late: 0,
        });
      }
      const row = map.get(key)!;
      row.pos.add(item.poId);
      row.items += 1;
      if (
        item.expectedDate &&
        (!row.earliest || item.expectedDate < row.earliest)
      )
        row.earliest = item.expectedDate;
      if (item.expectedDate && item.expectedDate < todayISO()) row.late += 1;
    });
    return Array.from(map.values()).map((v) => ({
      ...v,
      poCount: v.pos.size,
      pendingItems: v.items,
    })) as AnyRecord[];
  }, [allPOItems]);

  // ==========================================================
  // FILTERS
  // ==========================================================

  const waitingOrders = useMemo(() => {
    const map = new Map<string, AnyRecord>();
    allPOItems.forEach((item) => {
      const key = item.poId;
      if (!map.has(key)) {
        const original = orders.find((po) => getPOId(po) === item.poId);
        map.set(key, {
          poNo: item.poNo,
          date: item.poDate,
          vendor: item.vendor,
          deliverTo: firstValue(
            original || {},
            ["DELIVERY_BRANCH_NAME", "DELIVERY_TO", "BRANCH_NAME"],
            "—",
          ),
          expected: item.expectedDate,
          items: [],
          status: getStatus(original || {}),
          raw: original,
        });
      }
      map.get(key)!.items.push(item);
    });

    const text = orderSearch.toLowerCase();
    return Array.from(map.values()).filter((o) => {
      const matches =
        !text ||
        `${o.poNo} ${o.vendor} ${o.items.map((i: GRNItem) => i.itemName).join(" ")}`
          .toLowerCase()
          .includes(text);
      return matches && filterDate(o.date, orderDatePreset, orderFrom, orderTo);
    });
  }, [allPOItems, orders, orderSearch, orderDatePreset, orderFrom, orderTo]);

  const filteredHistory = useMemo(() => {
    const search = historySearch.toLowerCase();
    return history.filter((row) => {
      const matches =
        !search ||
        `${row.grnNo} ${row.poNo} ${row.vendor} ${row.invoice} ${row.items}`
          .toLowerCase()
          .includes(search);
      return (
        matches &&
        filterDate(row.receivedOn, historyDatePreset, historyFrom, historyTo)
      );
    });
  }, [history, historySearch, historyDatePreset, historyFrom, historyTo]);

  // ==========================================================
  // OPEN GRN
  // ==========================================================

  const openNewGRN = () => {
    if (!vendors.length) {
      showAlert(
        "No pending deliveries",
        "There are no pending items available for receiving.",
        "info",
      );
      return;
    }
    setShowVendorModal(true);
  };

  const openVendor = async (vendor: AnyRecord) => {
    const vendorItems = allPOItems.filter(
      (item) =>
        item.vendor === vendor.vendor && item.vendorCode === vendor.vendorCode,
    );
    setSelectedVendor(vendor);
    setForm({
      vendor: vendor.vendor,
      vendorCode: vendor.vendorCode,
      grnNo: "",
      receivedOn: todayISO(),
      invoiceNo: "",
      invoiceDate: todayISO(),
    });
    setItems(vendorItems.map((item) => ({ ...item })));
    setChecks({
      quantity: false,
      quality: false,
      invoice: false,
      returned: false,
    });
    setItemSearch("");
    setShowVendorModal(false);
    setView("entry");

    const grnNo = await fetchGRNNumber();
    setForm((prev) => ({ ...prev, grnNo }));
  };

  const openReceivePO = (po: AnyRecord) => {
    const vendor = vendors.find((v) => v.vendor === po.vendor);
    if (vendor) openVendor(vendor);
  };

  const goBack = () => {
    setView("list");
    setSelectedVendor(null);
    setItems([]);
  };

  // ==========================================================
  // ITEM ACTIONS
  // ==========================================================

  const updateItem = (id: string, field: keyof GRNItem, value: any) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    );
  };

  const toggleAll = (selected: boolean) => {
    setItems((prev) => prev.map((item) => ({ ...item, selected })));
  };

  const visibleItems = items.filter((item) => {
    const text = itemSearch.toLowerCase();
    return (
      !text ||
      `${item.poNo} ${item.itemName} ${item.itemCode}`
        .toLowerCase()
        .includes(text)
    );
  });

  const selectedItems = items.filter((item) => item.selected);
  const selectedPOCount = new Set(selectedItems.map((item) => item.poId)).size;
  const stockInCount = selectedItems.reduce(
    (sum, item) => sum + Math.max(0, item.receivedNow - item.returned),
    0,
  );
  const totalReceived = selectedItems.reduce(
    (sum, item) => sum + item.receivedNow,
    0,
  );
  const totalReturned = selectedItems.reduce(
    (sum, item) => sum + item.returned,
    0,
  );

  // ==========================================================
  // GRN VALIDATION AND SAVE
  // ==========================================================

  const saveGRN = async () => {
    if (!form.grnNo)
      return showAlert(
        "Please wait",
        "GRN number abhi load ho raha hai. Thodi der baad try karein.",
        "warning",
      );
    if (!form.invoiceNo.trim())
      return showAlert(
        "Required",
        "Please enter vendor invoice / challan number.",
        "warning",
      );
    if (!selectedItems.length)
      return showAlert(
        "Required",
        "Please select at least one item.",
        "warning",
      );
    if (selectedPOCount > 1)
      return showAlert(
        "Multiple POs selected",
        "Aap ek GRN me alag-alag PO ke items select nahi kar sakte. Kripya ek PO ke items select karein ya alag-alag GRN banayein.",
        "warning",
      );

    for (const item of selectedItems) {
      if (item.receivedNow <= 0 && item.returned === 0)
        return showAlert(
          "Invalid quantity",
          `Enter a valid received quantity or return quantity for ${item.itemName}.`,
          "warning",
        );
      if (item.receivedNow > item.pending)
        return showAlert(
          "Invalid quantity",
          `Received quantity cannot exceed pending quantity for ${item.itemName}.`,
          "warning",
        );
      if (item.returned < 0 || item.returned > item.receivedNow)
        return showAlert(
          "Invalid return",
          `Return quantity is invalid for ${item.itemName}.`,
          "warning",
        );
      if (item.returned > 0 && !item.reason)
        return showAlert(
          "Required",
          `Select a return reason for ${item.itemName}.`,
          "warning",
        );
    }

    if (!Object.values(checks).every(Boolean))
      return showAlert(
        "Verification required",
        "Please complete all four stock-in checks before proceeding.",
        "warning",
      );

    const confirmed = await Swal.fire({
      title: "Confirm Stock In?",
      text: `${selectedItems.length} items will be received under ${form.grnNo}.`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Confirm",
      cancelButtonText: "Cancel",
      ...alertTheme(),
    });
    if (!confirmed.isConfirmed) return;

    setLoading(true);
    try {
      const payload = {
        DOC_NO: form.grnNo,
        DOC_DATE: form.receivedOn,
        REF_TRAN_ID: Number(selectedItems[0].poId),
        INVOICE_NO: form.invoiceNo,
        INVOICE_DATE: form.invoiceDate,
        LOC_CODE: user?.branch ? Number(user.branch) : null,
        CREATED_BY: user?.name || "",
        ITEMS: selectedItems.map((item) => ({
          REF_DTL_ID: Number(item.raw?.UTD || item.id.split("-")[1]),
          RECEIVED_QTY: Number(item.receivedNow),
          RETURN_QTY: Number(item.returned),
          SHORT_QTY: Math.max(0, item.pending - item.receivedNow),
          ACCEPTED_QTY: Math.max(0, item.receivedNow - item.returned),
          REMARK: item.reason || null,
        })),
      };

      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Purchase/saveGRN`,
        payload,
        { headers: { compcode: user?.Comp_Code, name: user?.name } },
      );

      if (response.data?.Status === false)
        throw new Error(response.data?.Message || "GRN save failed");

      showAlert(
        "Success",
        response.data?.Message || "GRN saved successfully",
        "success",
      );
      goBack();
      await loadOrders();
      await loadGRNHistory(); // Refresh History
    } catch (error: any) {
      showAlert(
        "Error",
        error?.response?.data?.Message ||
          error?.message ||
          "Unable to save GRN.",
        "error",
      );
    } finally {
      setLoading(false);
    }
  };

  // ==========================================================
  // EXPORT AND PRINT
  // ==========================================================

  const downloadCSV = (headers: string[], rows: any[][], filename: string) => {
    const escapeCell = (value: any) => {
      let text = String(value ?? "");
      if (/^[=+\-@]/.test(text)) text = `'${text}`;
      return `"${text.replace(/"/g, '""')}"`;
    };
    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCell).join(","))
      .join("\r\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportHistory = () => {
    downloadCSV(
      [
        "GRN No.",
        "Received On",
        "PO No.",
        "Vendor",
        "Invoice",
        "Item",
        "Received",
        "Returned",
        "Accepted",
        "By",
      ],
      filteredHistory.map((r) => [
        r.grnNo,
        showDate(r.receivedOn),
        r.poNo,
        r.vendor,
        r.invoice,
        r.items,
        r.received,
        r.returned,
        r.accepted,
        r.by,
      ]),
      `GRN-History-${todayISO()}.csv`,
    );
  };

  const printHistory = () => {
    const rows = filteredHistory
      .map(
        (r) =>
          `<tr>${[r.grnNo, showDate(r.receivedOn), r.poNo, r.vendor, r.invoice, r.items, r.received, r.returned, r.accepted, r.by].map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`,
      )
      .join("");
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(`
      <html>
        <head>
          <title>Goods Receipt Notes</title>
          <style>
            body { font-family:Arial,sans-serif; padding:25px; color:#202638; }
            h2 { margin-bottom:5px; }
            table { width:100%; border-collapse:collapse; margin-top:20px; }
            th,td { border:1px solid #dce2ea; padding:9px; text-align:left; font-size:11px; }
            th { background:#f0f3f8; }
          </style>
        </head>
        <body>
          <h2>${escapeHtml(user?.Comp_Name || "Company")}</h2>
          <h3>Goods Receipt Notes</h3>
          <p>Printed on ${showDate(todayISO())}</p>
          <table>
            <thead>
              <tr><th>GRN No.</th><th>Received On</th><th>PO No.</th><th>Vendor</th><th>Invoice</th><th>Items</th><th>Received</th><th>Returned</th><th>Accepted</th><th>By</th></tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </body>
      </html>
    `);
    win.document.close();
    win.focus();
    win.print();
  };

  // ==========================================================
  // ENTRY PAGE
  // ==========================================================

  if (view === "entry") {
    return (
      <div className={pageClass}>
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className={titleClass}>Goods Receipt Note (GRN)</h1>
            <p className={`mt-1 text-[13.5px] ${mutedClass}`}>
              Tick every item that arrived from <b>{form.vendor}</b> – items
              from different POs can go in one GRN.
            </p>
          </div>
          <button
            type="button"
            className={`${buttonClass} shrink-0`}
            onClick={goBack}
          >
            <ArrowLeft size={16} /> Back to GRN
          </button>
        </div>

        <section className={`${panelClass} mb-5`}>
          <div className={stepHeaderClass}>
            <div className="flex items-center gap-3">
              <span className={stepNumberClass}>1</span>
              <h2 className={headingClass}>Delivery details</h2>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 p-4 sm:p-5 md:grid-cols-2 xl:grid-cols-3">
            <div>
              <label className={labelClass}>
                Vendor <span className="text-[#dc2626]">*</span>
              </label>
              <select
                className={inputClass}
                value={selectedVendor?.key || ""}
                onChange={(e) => {
                  const v = vendors.find((x) => x.key === e.target.value);
                  if (v) openVendor(v);
                }}
              >
                {vendors.map((v) => (
                  <option key={v.key} value={v.key}>
                    {v.vendor} ({v.vendorCode || "Vendor"})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>GRN Number</label>
              <input
                className={`${inputClass} !bg-[#f3f5f8] dark:!bg-[#1e2739]`}
                value={form.grnNo}
                placeholder="Fetching GRN Number..."
                readOnly
              />
            </div>
            <div>
              <label className={labelClass}>
                Received on <span className="text-[#dc2626]">*</span>
              </label>
              <input
                type="date"
                className={inputClass}
                value={form.receivedOn}
                onChange={(e) =>
                  setForm({ ...form, receivedOn: e.target.value })
                }
              />
            </div>
            <div>
              <label className={labelClass}>
                Vendor Invoice / Challan No.{" "}
                <span className="text-[#dc2626]">*</span>
              </label>
              <input
                className={inputClass}
                placeholder="e.g. INV-2041"
                value={form.invoiceNo}
                onChange={(e) =>
                  setForm({ ...form, invoiceNo: e.target.value })
                }
              />
            </div>
            <div>
              <label className={labelClass}>Invoice Date</label>
              <input
                type="date"
                className={inputClass}
                value={form.invoiceDate}
                onChange={(e) =>
                  setForm({ ...form, invoiceDate: e.target.value })
                }
              />
            </div>
          </div>
        </section>

        <section className={`${panelClass} mb-5`}>
          <div className={stepHeaderClass}>
            <div className="flex items-center gap-3">
              <span className={stepNumberClass}>2</span>
              <h2 className={headingClass}>Select the items that arrived</h2>
            </div>
            <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
              <button
                type="button"
                className={buttonClass}
                onClick={() => toggleAll(true)}
              >
                <Check size={16} /> Select all
              </button>
              <button
                type="button"
                className={buttonClass}
                onClick={() => toggleAll(false)}
              >
                Clear
              </button>
            </div>
          </div>
          <div
            className={`flex flex-wrap items-center gap-3 border-b px-4 py-4 sm:px-6 ${borderClass}`}
          >
            <SearchBox
              value={itemSearch}
              onChange={setItemSearch}
              placeholder="Search PO or item..."
            />
            <span className={`text-[13px] ${mutedClass}`}>
              <b>{items.length}</b> pending items in{" "}
              <b>{new Set(items.map((i) => i.poId)).size}</b> POs
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="block w-full border-collapse xl:table xl:min-w-[1150px]">
              <thead className="hidden xl:table-header-group">
                <tr>
                  <th className={thClass}>
                    <input
                      type="checkbox"
                      className={checkboxClass}
                      checked={
                        items.length > 0 && items.every((item) => item.selected)
                      }
                      onChange={(e) => toggleAll(e.target.checked)}
                    />
                  </th>
                  {[
                    "PO No.",
                    "Item",
                    "Ordered",
                    "Received Earlier",
                    "Pending",
                    "Expected By",
                    "Received Now",
                    "Return",
                    "Reason",
                    "Accept",
                  ].map((heading) => (
                    <th key={heading} className={thClass}>
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="block xl:table-row-group">
                {visibleItems.map((item) => {
                  const delivery = deliveryStatus(item.expectedDate);
                  const accepted = item.receivedNow - item.returned;
                  return (
                    <tr
                      key={item.id}
                      className={`grid grid-cols-2 gap-3 border-b p-4 sm:grid-cols-4 xl:table-row xl:p-0 xl:hover:bg-[#fafbfd] xl:dark:hover:bg-[#1a2232] ${borderClass}`}
                    >
                      <td className={`${entryTd} col-span-2 sm:col-span-4`}>
                        <label className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            className={checkboxClass}
                            checked={item.selected}
                            onChange={(e) =>
                              updateItem(item.id, "selected", e.target.checked)
                            }
                          />
                          <span className="font-semibold xl:hidden">
                            Select item
                          </span>
                        </label>
                      </td>
                      <td className={entryTd}>
                        <CellLabel text="PO No." hideAt="xl" />
                        <div className="break-words font-bold text-[#1f4e89] dark:text-[#93c5fd] xl:whitespace-nowrap">
                          {item.poNo}
                        </div>
                        <div className={`mt-1 text-[11.5px] ${mutedClass}`}>
                          {showDate(item.poDate)}
                        </div>
                      </td>
                      <td className={`${entryTd} sm:col-span-3`}>
                        <CellLabel text="Item" hideAt="xl" />
                        <div className="break-words font-semibold text-[#424b5d] dark:text-[#e5e9f0] xl:max-w-[230px]">
                          {item.itemName}
                        </div>
                        <div className={`mt-1 text-[11.5px] ${mutedClass}`}>
                          {item.itemCode}
                          {item.unit ? ` · ${item.unit}` : ""}
                        </div>
                      </td>
                      <td className={`${entryTd} font-medium xl:text-center`}>
                        <CellLabel text="Ordered" hideAt="xl" />
                        {item.ordered}
                      </td>
                      <td className={`${entryTd} xl:text-center`}>
                        <CellLabel text="Received Earlier" hideAt="xl" />
                        {item.receivedEarlier}
                      </td>
                      <td className={`${entryTd} font-bold xl:text-center`}>
                        <CellLabel text="Pending" hideAt="xl" />
                        {item.pending}
                      </td>
                      <td className={entryTd}>
                        <CellLabel text="Expected By" hideAt="xl" />
                        <div className="whitespace-nowrap">
                          {showDate(item.expectedDate)}
                        </div>
                        {item.expectedDate && (
                          <div
                            className={`mt-1 text-[11px] font-semibold ${delivery.tone === "red" ? "text-[#b91c1c] dark:text-[#fca5a5]" : delivery.tone === "amber" ? "text-[#b45309] dark:text-[#fcd34d]" : mutedClass}`}
                          >
                            {delivery.text}
                          </div>
                        )}
                      </td>
                      <td className={entryTd}>
                        <CellLabel text="Received Now" hideAt="xl" />
                        <input
                          type="number"
                          min="0"
                          max={item.pending}
                          className={cellInputClass}
                          value={item.receivedNow}
                          onChange={(e) =>
                            updateItem(
                              item.id,
                              "receivedNow",
                              numberValue(e.target.value),
                            )
                          }
                        />
                      </td>
                      <td className={entryTd}>
                        <CellLabel text="Return" hideAt="xl" />
                        <input
                          type="number"
                          min="0"
                          max={item.receivedNow}
                          className={cellInputClass}
                          value={item.returned}
                          onChange={(e) =>
                            updateItem(
                              item.id,
                              "returned",
                              numberValue(e.target.value),
                            )
                          }
                        />
                      </td>
                      <td className={entryTd}>
                        <CellLabel text="Reason" hideAt="xl" />
                        <select
                          className={cellInputClass}
                          value={item.reason}
                          onChange={(e) =>
                            updateItem(item.id, "reason", e.target.value)
                          }
                          disabled={item.returned <= 0}
                        >
                          <option value="">Select Reason</option>
                          {RETURN_REASONS.map((reason) => (
                            <option key={reason} value={reason}>
                              {reason}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className={entryTd}>
                        <CellLabel text="Accept" hideAt="xl" />
                        <span className="whitespace-nowrap font-bold text-[#166534] dark:text-[#86efac]">
                          {accepted >= 0 ? accepted : "—"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {!visibleItems.length && (
                  <tr className="block xl:table-row">
                    <td
                      colSpan={11}
                      className={`block py-10 text-center text-sm xl:table-cell ${mutedClass}`}
                    >
                      No pending items found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className={`${panelClass} mb-5`}>
          <div className={stepHeaderClass}>
            <div className="flex items-center gap-3">
              <span className={stepNumberClass}>3</span>
              <h2 className={headingClass}>Check before stock in</h2>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 p-4 sm:p-5 md:grid-cols-2">
            {(
              [
                [
                  "quantity",
                  "Quantity counted and matches what is entered above",
                ],
                ["quality", "Quality checked – no damage or expiry issue"],
                [
                  "invoice",
                  "Items match the vendor invoice / delivery challan",
                ],
                [
                  "returned",
                  "Returned items kept aside with a note for the vendor",
                ],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#e0e5ed] p-4 text-[13.5px] text-[#30394b] transition hover:bg-[#f9fafb] dark:border-[#2a3347] dark:text-[#d5dbe7] dark:hover:bg-[#1a2232]"
              >
                <input
                  type="checkbox"
                  className={checkboxClass}
                  checked={checks[key]}
                  onChange={(e) =>
                    setChecks((prev) => ({ ...prev, [key]: e.target.checked }))
                  }
                />
                {label}
              </label>
            ))}
          </div>
        </section>

        <div className="sticky bottom-2 z-20 flex flex-col justify-between gap-3 rounded-[15px] border border-[#e0e5ed] bg-[#ffffff] p-3 shadow-lg dark:border-[#354056] dark:bg-[#1a2232] sm:p-4 md:flex-row md:items-center md:px-6">
          <div>
            <div className="text-[13px] sm:text-[14px]">
              <b>{selectedItems.length}</b> items selected from{" "}
              <b>{selectedPOCount}</b> POs · <b>{stockInCount}</b> to stock in
            </div>
            <div className={`mt-1 text-[12.5px] ${mutedClass}`}>
              Received: {totalReceived} · Returned: {totalReturned} · Accepted:{" "}
              {stockInCount}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 md:flex">
            <button type="button" className={buttonClass} onClick={goBack}>
              Cancel
            </button>
            <button
              type="button"
              className={primaryButton}
              disabled={!selectedItems.length}
              onClick={saveGRN}
            >
              <Box size={19} /> Stock In
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ==========================================================
  // LIST PAGE
  // ==========================================================

  return (
    <div className={pageClass}>
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className={titleClass}>Goods Receipt Note (GRN)</h1>
          <p className={`mt-1 text-[13.5px] ${mutedClass}`}>
            When a delivery arrives: choose the vendor, tick every item that
            came (even from different POs), check and stock in.
          </p>
        </div>

        {/* Right side actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => window.history.back()}
            className="flex items-center justify-center gap-2 rounded-lg border border-[#D1D5DB] bg-[#FFFFFF] px-3 py-2.5 text-sm font-semibold text-[#374151] shadow-sm hover:bg-[#F3F4F6] dark:border-[#374151] dark:bg-[#1F2937] dark:text-[#E5E7EB] dark:hover:bg-[#374151]"
          >
            <ArrowLeft size={17} /> Back
          </button>

          <button
            type="button"
            onClick={openNewGRN}
            className={`${primaryButton} shrink-0 px-5 py-3`}
          >
            <Plus size={18} /> Create GRN
          </button>
        </div>
      </div>

      <section className={`${panelClass} mb-5`}>
        <div className={`border-b px-4 py-4 sm:px-6 sm:py-5 ${borderClass}`}>
          <div className="flex items-center gap-3">
            <Store size={20} className="shrink-0" />
            <h2 className={headingClass}>Waiting for delivery – by vendor</h2>
          </div>
          <p className={`mt-1 text-[13px] ${mutedClass}`}>
            Receive many items from the same vendor in one GRN.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="block w-full border-collapse md:table">
            <thead className="hidden md:table-header-group">
              <tr>
                {[
                  "Vendor",
                  "Open POs",
                  "Pending Items",
                  "Earliest Expected",
                  "Delivery",
                  "",
                ].map((heading, i) => (
                  <th key={i} className={`${thClass} !px-4`}>
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="block md:table-row-group">
              {vendors.map((vendor) => {
                const status = deliveryStatus(vendor.earliest);
                return (
                  <tr
                    key={vendor.key}
                    className="grid grid-cols-2 gap-3 border-b border-[#edf0f5] p-4 dark:border-[#232c3f] md:table-row md:p-0 md:hover:bg-[#fafbfd] md:dark:hover:bg-[#1a2232]"
                  >
                    <td className={`${vendorTd} col-span-2`}>
                      <div className="break-words text-[14px] font-bold">
                        {vendor.vendor}
                      </div>
                      <div className={`mt-1 text-[12px] ${mutedClass}`}>
                        {vendor.vendorCode}
                      </div>
                    </td>
                    <td className={`${vendorTd} md:text-center`}>
                      <CellLabel text="Open POs" hideAt="md" />
                      {vendor.poCount}
                    </td>
                    <td className={`${vendorTd} md:text-center`}>
                      <CellLabel text="Pending Items" hideAt="md" />
                      {vendor.pendingItems}
                    </td>
                    <td className={vendorTd}>
                      <CellLabel text="Earliest Expected" hideAt="md" />
                      {showDate(vendor.earliest)}
                    </td>
                    <td className={vendorTd}>
                      <CellLabel text="Delivery" hideAt="md" />
                      {vendor.late > 0 ? (
                        <Badge text={`${vendor.late} items late`} tone="red" />
                      ) : (
                        <Badge
                          text={
                            status.text === "Due today"
                              ? "Due today"
                              : "On time"
                          }
                          tone="green"
                        />
                      )}
                    </td>
                    <td className={`${vendorTd} col-span-2 md:text-right`}>
                      <button
                        type="button"
                        onClick={() => openVendor(vendor)}
                        className={`${primaryButton} w-full whitespace-nowrap md:w-auto`}
                      >
                        <Truck size={17} /> Receive items
                      </button>
                    </td>
                  </tr>
                );
              })}
              {!vendors.length && (
                <tr className="block md:table-row">
                  <td
                    colSpan={6}
                    className={`block py-8 text-center text-sm md:table-cell ${mutedClass}`}
                  >
                    {loading
                      ? "Loading pending deliveries..."
                      : waitingApproval
                        ? `No approved orders to receive. ${waitingApproval} purchase order(s) are waiting for approval.`
                        : "No pending deliveries found."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className={`${panelClass} mb-5`}>
        <div className={`border-b px-4 py-4 sm:px-6 sm:py-5 ${borderClass}`}>
          <h2 className={headingClass}>Orders waiting for delivery</h2>
          <p className={`mt-1 text-[13px] ${mutedClass}`}>
            {waitingOrders.length} open orders · {orderDatePreset}
          </p>
        </div>
        <div
          className={`flex flex-wrap items-center gap-3 border-b px-4 py-4 sm:px-6 ${borderClass}`}
        >
          <SearchBox
            value={orderSearch}
            onChange={setOrderSearch}
            placeholder="Search PO, vendor, item..."
          />
          <DateFilter
            value={orderDatePreset}
            onChange={setOrderDatePreset}
            from={orderFrom}
            to={orderTo}
            setFrom={setOrderFrom}
            setTo={setOrderTo}
          />
        </div>
        <div className={dataTableClass}>
          <DataTable
            height="auto"
            columns={[
              {
                Header: "PO NO.",
                accessor: "poNo",
                Cell: ({ value }: any) => (
                  <span className="font-bold text-[#1f4e89] underline dark:text-[#93c5fd]">
                    {value}
                  </span>
                ),
              },
              {
                Header: "PO DATE",
                accessor: "date",
                Cell: ({ value }: any) => showDate(value),
              },
              { Header: "VENDOR", accessor: "vendor" },
              { Header: "DELIVER TO", accessor: "deliverTo" },
              {
                Header: "PENDING ITEMS",
                accessor: "itemsText",
                Cell: ({ row }: any) => (
                  <div className="min-w-[180px] space-y-1">
                    {row.original.items.map((item: GRNItem) => (
                      <div key={item.id}>
                        {item.itemName}{" "}
                        <span className={mutedClass}>
                          ({item.pending} {item.unit})
                        </span>
                      </div>
                    ))}
                  </div>
                ),
              },
              {
                Header: "EXPECTED BY",
                accessor: "expected",
                Cell: ({ value }: any) => showDate(value),
              },
              {
                Header: "DELIVERY",
                accessor: "delivery",
                Cell: ({ row }: any) => {
                  const status = deliveryStatus(row.original.expected);
                  return <Badge text={status.text} tone={status.tone} />;
                },
              },
              {
                Header: "STATUS",
                accessor: "status",
                Cell: ({ value }: any) => (
                  <Badge
                    text={value}
                    tone={
                      value === "Partially Received"
                        ? "amber"
                        : value === "Sent to Vendor"
                          ? "cyan"
                          : "green"
                    }
                  />
                ),
              },
              {
                Header: "ACTION",
                accessor: "action",
                Cell: ({ row }: any) => (
                  <button
                    type="button"
                    onClick={() => openReceivePO(row.original)}
                    className={buttonClass}
                  >
                    Receive
                  </button>
                ),
              },
            ]}
            data={waitingOrders.map((o) => ({
              ...o,
              itemsText: o.items.map((i: GRNItem) => i.itemName).join(", "),
              delivery: "",
              action: "",
            }))}
            filterPosition="FilterData"
            numericFilterColumns={[]}
          />
        </div>
        {!waitingOrders.length && (
          <p className={`py-6 text-center text-sm ${mutedClass}`}>
            {loading ? "Loading..." : "No orders waiting for delivery."}
          </p>
        )}
      </section>

      <section className={panelClass}>
        <div
          className={`flex flex-col gap-3 border-b px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-5 ${borderClass}`}
        >
          <div>
            <h2 className={headingClass}>GRN history</h2>
            <p className={`mt-1 text-[13px] ${mutedClass}`}>
              {historyDatePreset}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <button
              type="button"
              className={buttonClass}
              onClick={exportHistory}
            >
              <FileSpreadsheet size={17} /> Export Excel
            </button>
            <button
              type="button"
              className={buttonClass}
              onClick={printHistory}
            >
              <Printer size={17} /> Print
            </button>
          </div>
        </div>
        <div
          className={`flex flex-wrap items-center gap-3 border-b px-4 py-4 sm:px-6 ${borderClass}`}
        >
          <SearchBox
            value={historySearch}
            onChange={setHistorySearch}
            placeholder="Search GRN, PO, vendor, invoice..."
          />
          <DateFilter
            value={historyDatePreset}
            onChange={setHistoryDatePreset}
            from={historyFrom}
            to={historyTo}
            setFrom={setHistoryFrom}
            setTo={setHistoryTo}
          />
        </div>
        <div className={dataTableClass}>
          <DataTable
            height="auto"
            columns={[
              {
                Header: "GRN NO.",
                accessor: "grnNo",
                Cell: ({ value }: any) => (
                  <b className="whitespace-nowrap">{value}</b>
                ),
              },
              {
                Header: "RECEIVED ON",
                accessor: "receivedOn",
                Cell: ({ value }: any) => showDate(value),
              },
              {
                Header: "PO NO.",
                accessor: "poNo",
                Cell: ({ value }: any) => (
                  <span className="font-semibold text-[#1f4e89] underline dark:text-[#93c5fd]">
                    {value}
                  </span>
                ),
              },
              { Header: "VENDOR", accessor: "vendor" },
              { Header: "INVOICE / CHALLAN", accessor: "invoice" },
              { Header: "ITEMS", accessor: "items" },
              { Header: "RECEIVED", accessor: "received" },
              { Header: "RETURNED", accessor: "returned" },
              {
                Header: "ACCEPTED",
                accessor: "accepted",
                Cell: ({ value }: any) => (
                  <b className="text-[#166534] dark:text-[#86efac]">{value}</b>
                ),
              },
              { Header: "BY", accessor: "by" },
            ]}
            data={filteredHistory}
            filterPosition="FilterData"
            numericFilterColumns={[]}
          />
        </div>
        {!filteredHistory.length && (
          <p className={`py-7 text-center text-sm ${mutedClass}`}>
            No GRN history found.
          </p>
        )}
      </section>

      {showVendorModal && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-[#1018288c] backdrop-blur-[2px] dark:bg-[#000000b3] sm:items-center sm:p-3"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowVendorModal(false);
          }}
        >
          <div className="flex max-h-[90dvh] w-full max-w-[700px] flex-col overflow-hidden rounded-t-[18px] bg-[#ffffff] shadow-2xl dark:bg-[#151b28] sm:rounded-[18px]">
            <div
              className={`flex items-center justify-between gap-3 border-b px-4 py-4 sm:px-6 sm:py-5 ${borderClass}`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowVendorModal(false)}
                  className={`${buttonClass} !hidden !px-3 !py-2 sm:!inline-flex`}
                >
                  <ArrowLeft size={17} /> Back
                </button>
                <h2 className={headingClass}>Create GRN – choose vendor</h2>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setShowVendorModal(false)}
                className={`${buttonClass} h-10 w-10 shrink-0 !p-0`}
              >
                <X size={20} />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-6">
              <p className={`mb-4 text-[13.5px] leading-6 ${mutedClass}`}>
                Pick the vendor whose delivery has arrived. You can then tick
                items from all their open orders.
              </p>
              <div
                className={`overflow-hidden rounded-[17px] border shadow-sm ${borderClass}`}
              >
                {vendors.map((vendor, index) => (
                  <button
                    type="button"
                    key={vendor.key}
                    onClick={() => openVendor(vendor)}
                    className={`flex w-full items-center justify-between gap-3 px-3 py-3 text-left transition hover:bg-[#f5f8fc] dark:hover:bg-[#1e2739] sm:px-5 sm:py-4 ${index > 0 ? `border-t ${borderClass}` : ""}`}
                  >
                    <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                      <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-[#edf3fa] text-[#1f4e89] dark:bg-[#1e2d47] dark:text-[#93c5fd] sm:h-[50px] sm:w-[50px]">
                        <Store size={22} />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-[15px] font-bold">
                          {vendor.vendor}
                        </div>
                        <div className={`mt-1 text-[13px] ${mutedClass}`}>
                          {vendor.poCount} open POs · {vendor.pendingItems}{" "}
                          pending items
                        </div>
                      </div>
                    </div>
                    {vendor.late > 0 && (
                      <Badge text={`${vendor.late} late`} tone="red" />
                    )}
                  </button>
                ))}
                {!vendors.length && (
                  <div className={`p-8 text-center text-sm ${mutedClass}`}>
                    No vendors with pending deliveries.
                  </div>
                )}
              </div>
            </div>
            <div
              className={`flex justify-end border-t bg-[#fbfcfe] px-4 py-4 dark:bg-[#1a2232] sm:px-6 ${borderClass}`}
            >
              <button
                type="button"
                className={`${buttonClass} w-full sm:w-auto`}
                onClick={() => setShowVendorModal(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GRNPage;
