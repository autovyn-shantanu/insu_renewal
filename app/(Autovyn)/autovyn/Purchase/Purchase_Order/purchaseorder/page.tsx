"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  FileSpreadsheet,
  Plus,
  Printer,
  Search,
} from "lucide-react";

import { useCurrentUser } from "@/app/hooks/use-current-user";
import DataTable from "@/components/Templates/reactTable";
import HashloaderComponent from "@/components/Templates/hashloader";
import {
  FormDataProvider,
  useFormData,
  initialPOMst,
  initialPODtl,
} from "../../Content/FromDataContext";
import PurchaseOrderForm, { printTable, toDocList } from "./PurchaseOrderForm";

// DOC_STATUS codes. Baaki codes backend ke hisaab se add karein.
const STATUS_BY_CODE: Record<number, string> = {
  0: "Draft",
  1: "Pending Approval",
  2: "Approved",
  3: "Rejected",
  4: "On Hold",
  6: "Closed",
  7: "Partially Received",
};

const tabs = [
  ["All", "All"],
  ["Draft", "Draft"],
  ["Pending Approval", "Waiting approval"],
  ["On Hold", "On hold"],
  ["Approved", "Approved – not sent"],
  ["Sent to Vendor", "Sent to vendor"],
  ["Partially Received", "Partly received"],
  ["Closed", "Closed"],
  ["Rejected", "Rejected"],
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

const statusColors: Record<string, string> = {
  Draft: "bg-gray-100 text-gray-700",
  "Pending Approval": "bg-amber-100 text-amber-800",
  "On Hold": "bg-purple-100 text-purple-800",
  Approved: "bg-green-100 text-green-800",
  "Sent to Vendor": "bg-teal-100 text-teal-800",
  "Partially Received": "bg-amber-100 text-amber-800",
  Closed: "bg-green-100 text-green-800",
  Rejected: "bg-red-100 text-red-800",
};

const exportHeaders = [
  "PO No.",
  "PO Date",
  "Vendor",
  "Items",
  "Created From",
  "Deliver To",
  "Value",
  "Status",
  "Received",
  "Waiting With",
];

const tableCss = `
.po-table { width:100%; min-width:0; }
.po-table table { width:100% !important; min-width:1100px; border-collapse:collapse !important; border:0 !important; }
.po-table thead tr, .po-table thead th { background:#f1f4f9 !important; }
.po-table th { color:#3d4659 !important; font-size:11.5px !important; font-weight:600 !important; text-transform:uppercase; text-align:left !important; padding:12px 14px !important; border:0 !important; border-bottom:1px solid #e3e8ef !important; white-space:nowrap; }
.po-table td { color:#171c2c !important; background:#ffffff !important; font-size:13px !important; text-align:left !important; padding:14px !important; border:0 !important; border-bottom:1px solid #eef1f6 !important; vertical-align:middle; }
.po-table tbody tr { cursor:pointer; }
.po-table th:nth-child(7), .po-table td:nth-child(7) { text-align:right !important; }
.dark .po-table table, .dark .po-table tbody { background:#111827 !important; }
.dark .po-table thead tr, .dark .po-table thead th { background:#1f2937 !important; color:#e5e7eb !important; border-bottom-color:#374151 !important; }
.dark .po-table td { color:#e5e7eb !important; background:#111827 !important; border-bottom-color:#374151 !important; }
.dark .po-table tbody tr:hover td { background:#1f2937 !important; }
.dark .po-table input, .dark .po-table select { color:#f9fafb !important; background:#1f2937 !important; border:1px solid #4b5563 !important; }
.dark .po-table button { color:#e5e7eb; }
.dark .po-table button:hover { background:#374151 !important; }
.dark .po-table svg { color:#d1d5db; }
.po-table input, .po-table select { max-width:100%; }
@media (max-width: 640px) {
  .po-table table { min-width:1100px !important; }
  .po-table th, .po-table td { padding:10px 12px !important; }
}
`;

const toISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;

const showDate = (date: string) =>
  date ? new Date(`${date}T00:00:00`).toLocaleDateString("en-GB") : "";

const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-[8px] border border-[#cfd6e2] bg-white px-3 py-2.5 text-[13px] font-semibold text-[#171c2c] transition hover:bg-gray-50 dark:border-[#4b5563] dark:bg-[#1f2937] dark:text-white dark:hover:bg-[#374151]";

// getPurchaseOrderView: list me sirf master aata hai, items TRAN_ID se aate hain
const fetchPurchaseOrders = async (headers: Record<string, any>) => {
  const get = async (params: object) =>
    (
      await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Purchase/getPurchaseOrderView`,
        { compcode: headers.compcode },
        { headers, params }, // backend req.query padhta hai
      )
    ).data;

  const first = await get({ PAGE: 1, LIMIT: 100 });
  const masters: any[] = [...(first?.Data || [])];
  const totalPages = Number(first?.Pagination?.TOTAL_PAGES || 1);

  for (let p = 2; p <= totalPages; p++) {
    const next = await get({ PAGE: p, LIMIT: 100 });
    masters.push(...(next?.Data || []));
  }

  return { orders: masters, failed: 0 };
};

const PurchaseOrdersInner = () => {
  const router = useRouter();
  const user = useCurrentUser();
  const { setFormData } = useFormData();

  const [orders, setOrders] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [page, setPage] = useState<"list" | "form">("list");
  const [readOnly, setReadOnly] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem("po_return_draft")) {
        setPage("form");
      }
    } catch { }
  }, []);

  const [activeTab, setActiveTab] = useState("All");
  const [search, setSearch] = useState("");
  const [datePreset, setDatePreset] = useState("All dates");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  // --------------------------------------------------
  // LOAD
  // --------------------------------------------------
  const load = useCallback(async () => {
    if (!user?.Comp_Code) return;
    setLoading(true);

    const headers = { compcode: user?.Comp_Code, name: user?.name };
    const post = (path: string, body: object) =>
      axios.post(`${process.env.NEXT_PUBLIC_URL}${path}`, body, { headers });

    let orderRows: any[] = [];
    try {
      const { orders: rows, failed } = await fetchPurchaseOrders(headers);
      orderRows = rows;
      setOrders(rows);
      if (failed) {
        Swal.fire(
          "Warning",
          `Items of ${failed} purchase order(s) could not be loaded`,
          "warning",
        );
      }
    } catch (error: any) {
      console.error("Purchase order list error:", error);
      Swal.fire(
        "Error",
        error?.response?.data?.Message || "Unable to load purchase orders",
        "error",
      );
    }

    try {
      const res = await post("/Purchase/getPurchaseRequestView", {
        compcode: user?.Comp_Code,
        view_on_po_page: 1,
      });
      const rows: any[] = res.data?.Data || res.data?.Result || [];

      // har PR line ki kitni quantity order ho chuki (rejected PO chhod kar)
      const ordered: Record<string, number> = {};
      orderRows
        .filter((r) => Number(r.DOC_STATUS) !== 3)
        .forEach((r) =>
          (r.PO_DTL || []).forEach((d: any) => {
            ordered[d.REF_DTL_ID] =
              (ordered[d.REF_DTL_ID] || 0) + Number(d.ORDER_QTY || 0);
          }),
        );

      const qtyOf = (d: any) => Number(d.APPROVED_QTY || d.REQUEST_QTY || 0);

      setRequests(
        rows
          .filter(
            (r) =>
              Number(r.TRAN_TYPE ?? 1) === 1 &&
              Number(r.DOC_STATUS) === 2,
          )
          .map((r) => ({
            ...r,
            PO_DTL: (r.PO_DTL || []).map((d: any) => ({
              ...d,
              REMAINING_QTY: Math.max(0, qtyOf(d) - (ordered[d.UTD] || 0)),
            })),
          }))
          // poori order ho chuki requests hata do
          .filter(
            (r) =>
              !r.PO_DTL.every((d: any) => qtyOf(d) > 0 && !d.REMAINING_QTY),
          ),
      );
    } catch (error) {
      console.error("Purchase request list error:", error);
    } finally {
      setLoading(false);
    }

    try {
      const res = await post("/Tvicm/findMasters", {
        multi_loc: 1,
        DMSMode: true,
      });
      const find = (obj: any): any[] => {
        if (!obj || typeof obj !== "object") return [];
        for (const [key, value] of Object.entries(obj)) {
          if (/^branch/i.test(key) && Array.isArray(value)) {
            return value.flat(Infinity);
          }
          const nested = find(value);
          if (nested.length) return nested;
        }
        return [];
      };
      setBranches(
        find(res.data)
          .filter((b) => b?.value !== undefined && b?.value !== null)
          .map((b) => ({ value: String(b.value), label: b.label, raw: b })),
      );
    } catch (error) {
      console.error("Branch list error:", error);
    }

    try {
      const res = await post("/Purchase/AssetRequestPoNumber", {
        EmpCode: user?.EMPCODE,
        Module_Code: "Purchase Order",
        Tran_Type: 2,
      });
      setDepartments(res.data?.Department || []);
    } catch (error) {
      console.error("Department list error:", error);
    }
  }, [user?.Comp_Code, user?.EMPCODE, user?.name]);

  useEffect(() => {
    load();
  }, [load]);

  // --------------------------------------------------
  // ROWS
  // --------------------------------------------------
  const list = orders.map((r) => {
    const items: any[] = r.PO_DTL || [];
    const itemCount = Number(r.ITEM_COUNT ?? items.length) || 0;
    const first =
      r.FIRST_ITEM_NAME ||
      items[0]?.ITEM_NAME ||
      items[0]?.ITEM_DESC ||
      items[0]?.OTHER_ITEM ||
      "—";
    const status = STATUS_BY_CODE[Number(r.DOC_STATUS)] || "Pending Approval";

    return {
      raw: r,
      poNo: r.DOC_NO || "",
      date: String(r.DOC_DATE || "").slice(0, 10),
      vendor: r.VENDOR_NAME || "—",
      items: itemCount > 1 ? `${first} +${itemCount - 1} more` : first,
      createdFrom: r.REF_TRAN_ID || Number(r.SOURCE_TYPE) === 1
        ? "Purchase Request"
        : Number(r.SOURCE_TYPE) === 2
          ? "Rate Contract"
          : Number(r.SOURCE_TYPE) === 3
            ? "Reorder List"
            : Number(r.SOURCE_TYPE) === 5
              ? "Suggested Order"
              : r.SOURCE_TYPE !== null && r.SOURCE_TYPE !== undefined
                ? "Manual"
                : "—",
      deliverTo:
        r.DELIVERY_BRANCH_NAME ||
        branches.find((b) => b.value === String(r.DELIVERY_BRANCH_ID))?.label ||
        "—",
      value: Number(r.NET_AMOUNT || 0),
      status,
      received: Number(r.TOTAL_RECEIVED_QTY)
        ? Math.round(
          (Number(r.TOTAL_RECEIVED_QTY) * 100) /
          (Number(r.TOTAL_RECEIVED_QTY) + Number(r.TOTAL_PENDING_QTY || 0)),
        )
        : 0,
      waitingWith:
        status === "Pending Approval" || status === "On Hold"
          ? r.NEXT_LEVEL_APPR_CODE || "—"
          : "—",
    };
  });

  const filtered = (() => {
    const start = new Date();
    if (datePreset === "Last 2 days") start.setDate(start.getDate() - 1);
    if (datePreset === "Last 7 days") start.setDate(start.getDate() - 6);
    if (datePreset === "Last 1 month") start.setMonth(start.getMonth() - 1);
    if (datePreset === "Last 3 months") start.setMonth(start.getMonth() - 3);
    const text = search.trim().toLowerCase();

    return list.filter((o) => {
      if (activeTab !== "All" && o.status !== activeTab) return false;
      if (
        text &&
        !`${o.poNo} ${o.vendor} ${o.items}`.toLowerCase().includes(text)
      ) {
        return false;
      }
      if (datePreset === "Custom") {
        return (
          (!customFrom || o.date >= customFrom) &&
          (!customTo || o.date <= customTo)
        );
      }
      if (datePreset !== "All dates") {
        return o.date >= toISO(start) && o.date <= toISO(new Date());
      }
      return true;
    });
  })();

  const exportRows = () =>
    filtered.map((o) => [
      o.poNo,
      showDate(o.date),
      o.vendor,
      o.items,
      o.createdFrom,
      o.deliverTo,
      o.value,
      o.status,
      `${o.received}%`,
      o.waitingWith,
    ]);

  const exportExcel = () => {
    const cell = (v: any) => {
      let text = String(v ?? "");
      if (/^[=+\-@]/.test(text)) text = `'${text}`; // formula injection se bachav
      return `"${text.replace(/"/g, '""')}"`;
    };
    const csv = [exportHeaders, ...exportRows()]
      .map((r) => r.map(cell).join(","))
      .join("\r\n");
    const url = URL.createObjectURL(
      new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `purchase-orders-${toISO(new Date())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // --------------------------------------------------
  // OPEN
  // --------------------------------------------------
  const openNew = () => {
    const today = new Date();
    const deliverBy = new Date();
    deliverBy.setDate(today.getDate() + 5);

    setFormData({
      PO_MST: {
        ...initialPOMst(),
        DOC_NO: "",
        DOC_DATE: toISO(today),
        DELIVERY_BRANCH_ID: Number(user?.branch) || null,
        BRANCH_ID: Number(user?.branch) || null,
        CREATED_BY: user?.name || null,
      },
      PO_DTL: [
        {
          ...initialPODtl(1, user?.name || null),
          EXPECTED_DATE: toISO(deliverBy),
          GST_PERCT: 18,
        },
      ],
    });
    setReadOnly(false);
    setPage("form");
  };

  // backend mein edit API nahi hai, isliye saved order sirf dekhne ke liye
  const openOrder = async (order: any, forceEditable = false) => {
    let master = order.raw || {};
    let PO_DTL = master.PO_DTL || [];

    if (!PO_DTL?.length && master?.TRAN_ID) {
      setLoading(true);
      try {
        const res = await axios.post(
          `${process.env.NEXT_PUBLIC_URL}/Purchase/getPurchaseOrderView`,
          { compcode: user?.Comp_Code },
          {
            headers: { compcode: user?.Comp_Code, name: user?.name },
            params: { TRAN_ID: master.TRAN_ID },
          },
        );
        master = { ...master, ...(res.data?.Data?.PO_MST || {}) };
        PO_DTL = res.data?.Data?.PO_DTL || [];
      } catch (error) {
        console.error("Open PO detail error:", error);
        Swal.fire("Error", "Items of this order could not be loaded", "error");
        return;
      } finally {
        setLoading(false);
      }
    }

    if (!PO_DTL?.length) {
      Swal.fire("Error", "Items of this order could not be loaded", "error");
      return;
    }
    // DOCUMENT_PATH double-encoded aata hai, isliye safe parse
    const documents = toDocList(master.DOCUMENT_PATH);

    setFormData({
      PO_MST: {
        ...initialPOMst(),
        ...master,
        DOC_DATE: order.date || String(master.DOC_DATE || "").slice(0, 10),
        DOCUMENT_PATH: documents,
      },
      PO_DTL: (PO_DTL || []).map((d: any) => {
        const gross = Number(d.ORDER_QTY || 0) * Number(d.RATE || 0);
        return {
          ...d,
          ITEM_DESC: d.ITEM_DESC || d.OTHER_ITEM || d.ITEM_NAME,
          EXPECTED_DATE: String(d.EXPECTED_DATE || "").slice(0, 10),
          DISC_PERCENT:
            Number(d.DISCOUNT_AMOUNT || 0) > 0 || Number(d.DISCOUNT || 0) <= 100
              ? Number(d.DISCOUNT || 0)
              : gross
                ? +((Number(d.DISCOUNT || 0) * 100) / gross).toFixed(2)
                : 0,
        };
      }),
    });
    const isDraftOrder =
      Number(master?.DOC_STATUS ?? order?.raw?.DOC_STATUS ?? -1) === 0 ||
      order?.status === "Draft";
    setReadOnly(forceEditable ? false : !isDraftOrder);
    setPage("form");
  };

  const didAutoOpenRef = useRef(false);

  useEffect(() => {
    if (didAutoOpenRef.current || !orders.length) return;
    const tranIdParam =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("TRAN_ID")
        : null;
    if (!tranIdParam) return;
    const target = orders.find(
      (o: any) =>
        String(
          o.raw?.PO_MST?.TRAN_ID ??
          o.raw?.TRAN_ID ??
          o.TRAN_ID ??
          o.id ??
          o.tranId ??
          "",
        ) === String(tranIdParam),
    );
    if (target) {
      didAutoOpenRef.current = true;
      openOrder(target.raw ? target : { raw: target }, true);
    }
  }, [orders]);

  const columns = [
    {
      Header: "PO NO.",
      accessor: "poNo",
      Cell: ({ value }: any) => (
        <b className="whitespace-nowrap text-[#1f4e89]">{value}</b>
      ),
    },
    {
      Header: "PO DATE",
      accessor: "date",
      Cell: ({ value }: any) => <span>{showDate(value)}</span>,
    },
    { Header: "VENDOR", accessor: "vendor" },
    { Header: "ITEMS", accessor: "items" },
    { Header: "CREATED FROM", accessor: "createdFrom" },
    { Header: "DELIVER TO", accessor: "deliverTo" },
    {
      Header: "VALUE",
      accessor: "value",
      Cell: ({ value }: any) => (
        <span className="whitespace-nowrap">
          ₹ {value.toLocaleString("en-IN")}
        </span>
      ),
    },
    {
      Header: "STATUS",
      accessor: "status",
      Cell: ({ value }: any) => (
        <span
          className={`whitespace-nowrap rounded-full px-[10px] py-[3px] text-[11.5px] font-semibold ${statusColors[value]}`}
        >
          ● {value}
        </span>
      ),
    },
    {
      Header: "RECEIVED",
      accessor: "received",
      Cell: ({ value }: any) => (
        <div className="w-[80px]">
          <div className="h-1.5 rounded-full bg-[#eef1f6]">
            <div
              className="h-1.5 rounded-full bg-green-600"
              style={{ width: `${Math.min(100, value)}%` }}
            />
          </div>
          <span className="text-[12px] text-[#5b6478]">{value}%</span>
        </div>
      ),
    },
    { Header: "WAITING WITH", accessor: "waitingWith" },
  ];

  if (page === "form") {
    return (
      <PurchaseOrderForm
        requests={requests}
        branches={branches}
        departments={departments}
        readOnly={readOnly}
        onBack={() => {
          const sp =
            typeof window !== "undefined"
              ? new URLSearchParams(window.location.search)
              : null;
          if (sp?.get("from") === "suggested_preview" && sp.get("TRAN_ID")) {
            router.push(
              `/autovyn/Purchase/Purchase_Order/Suggested_Orders?preview_tran_id=${sp.get("TRAN_ID")}`,
            );
            return;
          }
          setPage("list");
        }}
        onSaved={() => {
          const sp =
            typeof window !== "undefined"
              ? new URLSearchParams(window.location.search)
              : null;
          if (sp?.get("from") === "suggested_preview" && sp.get("TRAN_ID")) {
            router.push(
              `/autovyn/Purchase/Purchase_Order/Suggested_Orders?preview_tran_id=${sp.get("TRAN_ID")}`,
            );
            return;
          }
          setPage("list");
          load();
        }}
      />
    );
  }

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#f4f6fa] p-3 font-[Inter,system-ui,sans-serif] text-[#171c2c] transition-colors dark:bg-[#0b1120] dark:text-[#f9fafb] sm:p-4 lg:p-[22px]">
      <div className="mb-4 flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div className="flex min-w-0 items-start gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-bold text-[#171c2c] dark:text-white sm:text-[23px]">
              Purchase Orders
            </h1>
            <p className="mt-1 text-[13px] text-[#5b6478] dark:text-gray-400 sm:text-[13.5px]">
              Every order in one place – see what is approved, on hold, pending,
              rejected or received.
            </p>
          </div>
        </div>
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">
          <button
            type="button"
            onClick={() => window.history.back()}
            className={`${buttonClass} mt-0.5 shrink-0 px-3 py-2.5 h-[40px]`}
            aria-label="Go back"
            title="Back"
          >
            <ArrowLeft size={17} />
            <span>Back</span>
          </button>
          <button type="button" className={buttonClass} onClick={exportExcel}>
            <FileSpreadsheet size={16} /> Export Excel
          </button>
          <button
            type="button"
            className={buttonClass}
            onClick={() =>
              printTable(
                user?.Comp_Name || "",
                "Purchase Orders",
                exportHeaders,
                exportRows(),
              )
            }
          >
            <Printer size={16} /> Print
          </button>
          {user?.role1?.includes("26.2.1") && (
            <button
              type="button"
              onClick={openNew}
              className="col-span-2 inline-flex items-center justify-center gap-2 rounded-[8px] bg-[#1f4e89] px-4 py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#193f70] sm:col-span-1 sm:px-[18px] sm:text-[13.5px]"
            >
              <Plus size={16} /> New Purchase Order
            </button>
          )}
        </div>
      </div>

      <div className="w-full min-w-0 overflow-hidden rounded-[14px] border border-[#e3e8ef] bg-white shadow-sm dark:border-[#374151] dark:bg-[#111827]">
        <div className="flex w-full gap-1 overflow-x-auto overflow-y-hidden border-b border-[#e3e8ef] px-2 scrollbar-thin dark:border-[#374151] sm:px-3">
          {tabs.map(([value, label]) => (
            <button
              type="button"
              key={value}
              onClick={() => setActiveTab(value)}
              className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-xs font-semibold transition-colors sm:py-[14px] sm:text-[13.5px] ${activeTab === value
                  ? "border-[#1f4e89] text-[#1f4e89] dark:border-blue-400 dark:text-blue-300"
                  : "border-transparent text-[#5b6478] hover:text-[#1f4e89] dark:text-gray-400 dark:hover:text-white"
                }`}
            >
              {label}
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${activeTab === value
                    ? "bg-[#1f4e89] text-white"
                    : "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-200"
                  }`}
              >
                {value === "All"
                  ? list.length
                  : list.filter((o) => o.status === value).length}
              </span>
            </button>
          ))}
        </div>

        <div className="flex min-w-0 flex-col items-stretch gap-3 border-b border-[#e3e8ef] px-3 py-3 dark:border-[#374151] sm:px-4 lg:flex-row lg:flex-wrap lg:items-center lg:px-6 lg:py-[14px]">
          <div className="relative w-full lg:w-[300px] xl:w-[340px]">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search PO no., vendor, item..."
              className="h-10 w-full rounded-lg border border-gray-300 bg-white pl-10 pr-3 text-[13px] text-gray-900 outline-none placeholder:text-gray-400 focus:border-[#1f4e89] dark:border-gray-600 dark:bg-[#1f2937] dark:text-white dark:placeholder:text-gray-400 sm:text-[13.5px]"
            />
          </div>
          <div className="flex w-full min-w-0 items-center gap-1 overflow-x-auto rounded-lg bg-[#eef2f7] p-1 dark:bg-[#1f2937] lg:w-auto">
            <CalendarDays
              size={17}
              className="mx-2 shrink-0 text-gray-500 dark:text-gray-300"
            />
            {datePresets.map((preset) => (
              <button
                type="button"
                key={preset}
                onClick={() => setDatePreset(preset)}
                className={`shrink-0 whitespace-nowrap rounded-[8px] px-3 py-2 text-[11px] font-semibold transition-colors sm:text-[12px] ${datePreset === preset
                    ? "bg-white text-[#1f4e89] shadow-sm dark:bg-[#374151] dark:text-white"
                    : "text-gray-600 hover:bg-white/70 dark:text-gray-300 dark:hover:bg-[#374151]"
                  }`}
              >
                {preset}
              </button>
            ))}
          </div>
          {datePreset === "Custom" && (
            <div className="flex w-full flex-wrap items-center gap-2 text-sm text-gray-700 dark:text-gray-200">
              From
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="min-w-0 rounded-lg border border-gray-300 bg-white p-2 text-gray-900 dark:border-gray-600 dark:bg-[#1f2937] dark:text-white"
              />
              To
              <input
                type="date"
                value={customTo}
                min={customFrom || undefined}
                onChange={(e) => setCustomTo(e.target.value)}
                className="min-w-0 rounded-lg border border-gray-300 bg-white p-2 text-gray-900 dark:border-gray-600 dark:bg-[#1f2937] dark:text-white"
              />
            </div>
          )}
        </div>

        <div className="po-table w-full max-w-full overflow-x-auto overscroll-x-contain">
          <style>{tableCss}</style>
          <DataTable
            columns={columns}
            data={filtered}
            filterPosition="FilterData"
            numericFilterColumns={[]}
            height="auto"
            onRowDoubleClick={openOrder}
          />
        </div>
        {!filtered.length && (
          <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-400">
            {loading ? "Loading..." : "No purchase orders found."}
          </p>
        )}
        <HashloaderComponent isLoading={loading} />
      </div>
    </div>
  );
};

const PurchaseOrders = () => (
  <FormDataProvider>
    <PurchaseOrdersInner />
  </FormDataProvider>
);

export default PurchaseOrders;
