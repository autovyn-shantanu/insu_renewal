"use client";

import React, { useCallback, useEffect, useState } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import {
  CalendarDays,
  FileSpreadsheet,
  Plus,
  Printer,
  Search,
} from "lucide-react";

import { useCurrentUser } from "@/app/hooks/use-current-user";
import DataTable from "@/components/Templates/reactTable";
import {
  FormDataProvider,
  useFormData,
  initialPOMst,
  initialPODtl,
} from "../../Content/FromDataContext";
import PurchaseOrderForm, {
  PO_TRAN_TYPE,
  printTable,
} from "./PurchaseOrderForm";

// DOC_STATUS codes. Baaki codes backend ke hisaab se add karein.
const STATUS_BY_CODE: Record<number, string> = {
  0: "Draft",
  1: "Pending Approval",
  2: "Approved",
  3: "Rejected",
  4: "On Hold",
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
.po-table table { width:100% !important; border-collapse:collapse !important; border:0 !important; }
.po-table thead tr, .po-table thead th { background:#f1f4f9 !important; }
.po-table th { color:#3d4659 !important; font-size:11.5px !important; font-weight:600 !important; text-transform:uppercase; text-align:left !important; padding:12px 14px !important; border:0 !important; border-bottom:1px solid #e3e8ef !important; white-space:nowrap; }
.po-table td { color:#171c2c; font-size:13px !important; text-align:left !important; padding:14px !important; border:0 !important; border-bottom:1px solid #eef1f6 !important; vertical-align:middle; }
.po-table tbody tr { cursor:pointer; }
.po-table th:nth-child(7), .po-table td:nth-child(7) { text-align:right !important; }
`;

const toISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;

const showDate = (date: string) =>
  date ? new Date(`${date}T00:00:00`).toLocaleDateString("en-GB") : "";

const buttonClass =
  "flex items-center gap-2 rounded-[8px] border border-[#cfd6e2] bg-white px-[15px] py-[9px] text-[13.5px] font-semibold text-[#171c2c] hover:bg-gray-50";

const PurchaseOrdersInner = () => {
  const user = useCurrentUser();
  const { setFormData } = useFormData();

  const [orders, setOrders] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [page, setPage] = useState<"list" | "form">("list");
  const [readOnly, setReadOnly] = useState(false);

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

    try {
      const res = await post("/Purchase/getPurchaseRequestView", {
        compcode: user?.Comp_Code,
      });
      const rows: any[] = res.data?.Data || res.data?.Result || [];

      const orderRows = rows.filter(
        (r) => Number(r.TRAN_TYPE) === PO_TRAN_TYPE,
      );
      setOrders(orderRows);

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

      setRequests(
        rows
          .filter(
            (r) => Number(r.TRAN_TYPE) === 1 && Number(r.DOC_STATUS) === 2,
          )
          .map((r) => ({
            ...r,
            PO_DTL: (r.PO_DTL || []).map((d: any) => ({
              ...d,
              REMAINING_QTY: Math.max(
                0,
                Number(d.APPROVED_QTY || 0) - (ordered[d.UTD] || 0),
              ),
            })),
          }))
          // poori order ho chuki requests hata do
          .filter(
            (r) =>
              !r.PO_DTL.every(
                (d: any) => Number(d.APPROVED_QTY) > 0 && !d.REMAINING_QTY,
              ),
          ),
      );
    } catch (error) {
      console.error("Purchase order list error:", error);
      Swal.fire("Error", "Unable to load purchase orders", "error");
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
    const first =
      items[0]?.ITEM_NAME || items[0]?.ITEM_DESC || items[0]?.OTHER_ITEM || "—";
    const status = STATUS_BY_CODE[Number(r.DOC_STATUS)] || "Pending Approval";

    return {
      raw: r,
      poNo: r.DOC_NO || "",
      date: String(r.DOC_DATE || "").slice(0, 10),
      vendor: r.VENDOR_NAME || "—",
      items: items.length > 1 ? `${first} +${items.length - 1} more` : first,
      createdFrom: r.REF_TRAN_ID ? "Purchase Request" : "—",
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
  const openOrder = (order: any) => {
    const { PO_DTL, ...master } = order.raw;
    let documents: string[] = [];
    try {
      documents = JSON.parse(master.DOCUMENT_PATH || "[]");
    } catch {
      documents = [];
    }

    setFormData({
      PO_MST: {
        ...initialPOMst(),
        ...master,
        DOC_DATE: order.date,
        DOCUMENT_PATH: documents,
      },
      PO_DTL: (PO_DTL || []).map((d: any) => {
        const gross = Number(d.ORDER_QTY || 0) * Number(d.RATE || 0);
        return {
          ...d,
          ITEM_DESC: d.ITEM_DESC || d.OTHER_ITEM || d.ITEM_NAME,
          EXPECTED_DATE: String(d.EXPECTED_DATE || "").slice(0, 10),
          DISC_PERCENT: gross
            ? +((Number(d.DISCOUNT || 0) * 100) / gross).toFixed(2)
            : 0,
        };
      }),
    });
    setReadOnly(true);
    setPage("form");
  };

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
        onBack={() => setPage("list")}
        onSaved={() => {
          setPage("list");
          load();
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f6fa] p-[14px] font-[Inter,system-ui,sans-serif] md:p-[22px]">
      <div className="mb-4 flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-[23px] font-bold text-[#171c2c]">
            Purchase Orders
          </h1>
          <p className="mt-1 text-[13.5px] text-[#5b6478]">
            Every order in one place – see what is approved, on hold, pending,
            rejected or received.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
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
          <button
            type="button"
            onClick={openNew}
            className="flex items-center gap-2 rounded-[8px] bg-[#1f4e89] px-[18px] py-[9px] text-[13.5px] font-semibold text-white hover:bg-[#193f70]"
          >
            <Plus size={16} /> New Purchase Order
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-[14px] border border-[#e3e8ef] bg-white">
        <div className="flex gap-1 overflow-x-auto overflow-y-hidden border-b border-[#e3e8ef] px-3">
          {tabs.map(([value, label]) => (
            <button
              type="button"
              key={value}
              onClick={() => setActiveTab(value)}
              className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-[14px] text-[13.5px] font-semibold ${
                activeTab === value
                  ? "border-[#1f4e89] text-[#1f4e89]"
                  : "border-transparent text-[#5b6478]"
              }`}
            >
              {label}
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  activeTab === value
                    ? "bg-[#1f4e89] text-white"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {value === "All"
                  ? list.length
                  : list.filter((o) => o.status === value).length}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 border-b border-[#e3e8ef] px-6 py-[14px]">
          <div className="relative w-full lg:w-[340px]">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search PO no., vendor, item..."
              className="h-10 w-full rounded-lg border border-gray-300 pl-10 pr-3 text-[13.5px] outline-none focus:border-[#1f4e89]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#eef2f7] p-1">
            <CalendarDays size={17} className="mx-2 text-gray-500" />
            {datePresets.map((preset) => (
              <button
                type="button"
                key={preset}
                onClick={() => setDatePreset(preset)}
                className={`rounded-[8px] px-[11px] py-[7px] text-[12px] font-semibold ${
                  datePreset === preset
                    ? "bg-white text-[#1f4e89] shadow-sm"
                    : "text-gray-600"
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
          {datePreset === "Custom" && (
            <div className="flex w-full flex-wrap items-center gap-2 text-sm">
              From
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="rounded-lg border p-2"
              />
              To
              <input
                type="date"
                value={customTo}
                min={customFrom || undefined}
                onChange={(e) => setCustomTo(e.target.value)}
                className="rounded-lg border p-2"
              />
            </div>
          )}
        </div>

        <div className="po-table overflow-x-auto">
          <style>{tableCss}</style>
          <DataTable
            columns={columns}
            data={filtered}
            showTopSearch={false}
            showExcelExport={false}
            resetFilters={true}
            showColumnFilters={false}
            showPageSizeInFooter={true}
            initialPageSize={10}
            onRowDoubleClick={openOrder}
          />
        </div>
        {!filtered.length && (
          <p className="py-6 text-center text-sm text-gray-500">
            {loading ? "Loading..." : "No purchase orders found."}
          </p>
        )}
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