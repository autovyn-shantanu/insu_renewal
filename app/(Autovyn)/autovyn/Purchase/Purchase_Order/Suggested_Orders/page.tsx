"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import * as XLSX from "xlsx";
import axios from "axios";
import Swal from "sweetalert2";
import { useRouter } from "next/navigation";
import {
  Search,
  FileSpreadsheet,
  Printer,
  ChevronDown,
  FileText,
  CheckSquare,
  Square,
  ArrowLeft,
  Eye,
} from "lucide-react";
import SelectSearch from "@/components/atoms/Select";
import DataTable from "@/components/Templates/reactTable";
import { useCurrentUser } from "@/app/hooks/use-current-user";
import PoPreview from "./PoPreview";

// ======================================================
// TYPES
// ======================================================

type OrderStatus =
  | "Covered by open PO"
  | "In Approval"
  | "Deliver Soon"
  | "Below minimum"
  | "Healthy"
  | "Order soon"
  | "Above maximum";

interface OrderItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  inStock: string;
  minMax: string;
  dailyUse: string;
  lasts: string;
  onOrder: string;
  status: OrderStatus;
  why: string;
  suggestedQty: string;
  vendorName: string;
  vendorPrice: string;
  orderBy: string;
  isSelected: boolean;
  vendorId?: number | null;
  vendorCode?: string;
  rawQty?: number;
  unitPrice?: number;
  uom?: string;
  categoryId?: number | null;
  subCategoryId?: number | null;
  hsnCode?: string;
  gstPerct?: number;
  expectedDate?: string;
  poTranId?: number | null;
}

interface BranchOption {
  value: string;
  label: string;
}

// ======================================================
// HELPERS
// ======================================================

const escapeHtml = (v: unknown) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const STATUS_PRINT_COLOR: Record<OrderStatus, string> = {
  "Covered by open PO": "#0369a1",
  "In Approval": "#92400e",
  "Deliver Soon": "#0369a1",
  "Below minimum": "#b91c1c",
  Healthy: "#15803d",
  "Order soon": "#92400e",
  "Above maximum": "#6b21a8",
};

// ======================================================
// STATUS BADGE
// ======================================================

const StatusBadge = ({ status }: { status: OrderStatus }) => {
  const styles: Record<OrderStatus, string> = {
    "Covered by open PO":
      "bg-[#E0F2FE] text-[#0369A1] dark:bg-[#0C2D48] dark:text-[#7DD3FC]",
    "In Approval":
      "bg-[#FEF3C7] text-[#92400E] dark:bg-[#43300D] dark:text-[#FCD34D]",
    "Deliver Soon":
      "bg-[#E0F2FE] text-[#0369A1] dark:bg-[#0C2D48] dark:text-[#7DD3FC]",
    "Below minimum":
      "bg-[#FEE2E2] text-[#B91C1C] dark:bg-[#45191D] dark:text-[#FCA5A5]",
    Healthy:
      "bg-[#DCFCE7] text-[#15803D] dark:bg-[#10361F] dark:text-[#86EFAC]",
    "Order soon":
      "bg-[#FEF3C7] text-[#92400E] dark:bg-[#43300D] dark:text-[#FCD34D]",
    "Above maximum":
      "bg-[#F3E8FF] text-[#6B21A8] dark:bg-[#3B1D5A] dark:text-[#D8B4FE]",
  };

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status]}`}
    >
      <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
};

// ======================================================
// MAIN COMPONENT
// ======================================================

export default function SuggestedOrders() {
  const router = useRouter();
  const user = useCurrentUser();
  const [previewTranId, setPreviewTranId] = useState<string | null>(null);
  const [previewViewOnly, setPreviewViewOnly] = useState(false);

  const [data, setData] = useState<OrderItem[]>([]);
  const [branchOptions, setBranchOptions] = useState<BranchOption[]>([]);
  const [branchLoading, setBranchLoading] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState("");
  const [activeFilter, setActiveFilter] = useState("All items");
  const [searchTerm, setSearchTerm] = useState("");
  const [creatingDrafts, setCreatingDrafts] = useState(false);

  // ======================================================
  // LOAD BRANCHES  (/Purchase/AssetRequestPoNumber)
  // ======================================================

  const loadBranches = useCallback(async () => {
    if (!user?.Comp_Code) return;

    try {
      setBranchLoading(true);

      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Purchase/AssetRequestPoNumber`,
        { EmpCode: user?.EMPCODE },
        {
          headers: {
            compcode: user.Comp_Code,
            name: user.name || "",
          },
        },
      );

      const result =
        response.data?.Data ?? response.data?.data ?? response.data;

      const branches = Array.isArray(result?.Branches) ? result.Branches : [];

      setBranchOptions(
        branches
          .filter((b: any) => b?.value != null)
          .map((b: any) => ({
            value: String(b.value),
            label: String(b.label ?? b.value),
          })),
      );
    } catch (error: any) {
      console.error("Branch API Error:", error.response?.data || error);
      setBranchOptions([]);
    } finally {
      setBranchLoading(false);
    }
  }, [user?.Comp_Code, user?.EMPCODE, user?.name]);

  useEffect(() => {
    loadBranches();
  }, [loadBranches]);

  // ======================================================
  // LOAD SUGGESTED ORDERS (/Purchase/getSuggestedOrders)
  // ======================================================
  const loadSuggestedOrders = useCallback(async () => {
    if (!user?.Comp_Code) return;
    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Purchase/getSuggestedOrders`,
        {
          LOC_CODE: selectedBranch || undefined,
        },
        {
          headers: {
            compcode: user.Comp_Code,
            name: user.name || "",
          },
        },
      );

      const rows = Array.isArray(response.data?.Result)
        ? response.data.Result
        : [];

      setData(
        rows.map((r: any) => {
          const uom = r.UOM ? ` ${r.UOM}` : "";
          const suggestedQtyNum = Number(r.SUGGESTED_QTY || 0);
          const netRate = Number(r.NET_RATE || 0);
          return {
            id: String(r.UTD),
            name: String(r.ITEM_NAME || "—"),
            sku: String(r.ITEM_CODE || `UTD-${r.UTD}`),
            category: String(r.UOM || "Item"),
            inStock: `${Number(r.IN_STOCK || 0)}${uom}`,
            minMax: `${Number(r.MIN_QTY || 0)} / ${Number(r.MAX_QTY || 0)}`,
            dailyUse: Number(r.DAILY_USE || 0) > 0 ? `${r.DAILY_USE}${uom}` : "—",
            lasts:
              r.LASTS_DAYS !== null && r.LASTS_DAYS !== undefined
                ? `${r.LASTS_DAYS} days`
                : "—",
            onOrder: Number(r.ON_ORDER || 0) > 0 ? `${r.ON_ORDER}${uom}` : "—",
            status: r.STATUS || "Healthy",
            why: r.WHY || "—",
            suggestedQty: suggestedQtyNum > 0 ? `${suggestedQtyNum}${uom}` : "—",
            vendorName: r.BEST_VENDOR || "",
            vendorPrice: netRate > 0 ? `₹${netRate} / ${r.UOM || "Unit"}` : "",
            orderBy: r.ORDER_BY || "—",
            isSelected: false,
            vendorId: r.VENDOR_ID || null,
            vendorCode: r.VENDOR_CODE || "",
            rawQty: suggestedQtyNum,
            unitPrice: netRate,
            uom: r.UOM || "",
            categoryId: r.CATEGORY_ID || null,
            subCategoryId: r.SUB_CATEGORY_ID || null,
            hsnCode: r.HSN_CODE || "",
            gstPerct: Number(r.GST_PERCT || 0),
            expectedDate: r.EXPECTED_DATE || "",
            poTranId: r.PO_TRAN_ID ? Number(r.PO_TRAN_ID) : null,
          };
        }),
      );
    } catch (error: any) {
      console.error("Suggested Orders API Error:", error.response?.data || error);
      setData([]);
    }
  }, [user?.Comp_Code, user?.name, selectedBranch]);

  useEffect(() => {
    loadSuggestedOrders();
  }, [loadSuggestedOrders]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const pTranId = new URLSearchParams(window.location.search).get(
      "preview_tran_id",
    );
    if (pTranId) {
      setPreviewTranId(pTranId);
    }
  }, []);

  const handleCreateDraftPOs = async () => {
    const selectedItems = data.filter(
      (item) => item.isSelected && Number(item.rawQty || 0) > 0,
    );
    if (selectedItems.length === 0) {
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "warning",
        title: "Please select at least one item with suggested quantity > 0.",
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
      });
      return;
    }

    // Group selected items by vendor
    const groupedByVendor: Record<string, OrderItem[]> = {};
    for (const item of selectedItems) {
      const key = String(item.vendorId || item.vendorName || "NO_VENDOR");
      if (!groupedByVendor[key]) groupedByVendor[key] = [];
      groupedByVendor[key].push(item);
    }

    setCreatingDrafts(true);
    try {
      const today = new Date().toISOString().split("T")[0];
      const createdTranIds: any[] = [];

      for (const items of Object.values(groupedByVendor)) {
        const first = items[0];
        const poDtl = items.map((it, idx) => {
          const qty = Number(it.rawQty || 0);
          const rate = Number(it.unitPrice || 0);
          const amount = qty * rate;
          const gstPerct = Number(it.gstPerct || 0);
          const gstAmount = Number(((amount * gstPerct) / 100).toFixed(2));
          return {
            SR_NO: idx + 1,
            ITEM_ID: Number(it.id),
            ITEM_CODE: it.sku || String(it.id),
            ITEM_NAME: it.name,
            ITEM_DESC: it.name,
            HSN_CODE: it.hsnCode || null,
            EXPECTED_DATE: it.expectedDate || null,
            CATEGORY_ID: it.categoryId || null,
            CATEGORY_NAME: it.category || "General",
            SUB_CATEGORY_ID: it.subCategoryId || null,
            UOM: it.uom || "",
            ORDER_QTY: qty,
            PENDING_QTY: qty,
            RATE: rate,
            DISCOUNT: 0,
            DISCOUNT_AMOUNT: 0,
            TAXABLE_AMOUNT: amount,
            GST_PERCT: gstPerct,
            GST_AMOUNT: gstAmount,
            TOTAL_AMOUNT: Number((amount + gstAmount).toFixed(2)),
          };
        });

        const totalAmt = poDtl.reduce((s, d) => s + Number(d.TOTAL_AMOUNT || 0), 0);

        const res = await axios.post(
          `${process.env.NEXT_PUBLIC_URL}/Purchase/savePurchaseOrder`,
          {
            isDraft: true,
            PO_MST: {
              TRAN_TYPE: 2,
              SOURCE_TYPE: 5,
              DOC_STATUS: 0,
              DOC_DATE: today,
              EXPECTED_DELIVERY_DATE:
                items
                  .map((it) => it.expectedDate)
                  .filter(Boolean)
                  .sort()
                  .pop() || null,
              VENDOR_ID: first.vendorId || null,
              VENDOR_NAME: first.vendorName || "",
              VENDOR_CODE: first.vendorCode || "",
              LOC_CODE: selectedBranch || user?.branch,
              BRANCH_ID: selectedBranch || user?.branch,
              DELIVERY_BRANCH_ID: selectedBranch || user?.branch,
              DEPARTMENT_ID: user?.Department || "1",
              TOTAL_AMOUNT: totalAmt,
              REQUESTED_BY: user?.EMPCODE || user?.name || user?.id || "",
              CREATED_BY: user?.id || user?.EMPCODE,
            },
            PO_DTL: poDtl,
          },
          {
            headers: {
              compcode: user?.Comp_Code,
              name: user?.name || "",
            },
          },
        );

        const tranId = res.data?.TRAN_ID || res.data?.Result?.TRAN_ID;
        if (tranId) createdTranIds.push(tranId);
      }

      if (createdTranIds.length === 1) {
        setPreviewTranId(String(createdTranIds[0]));
      } else {
        Swal.fire({
          toast: true,
          position: "top-end",
          icon: "success",
          title: `${Object.keys(groupedByVendor).length} Draft PO(s) created successfully.`,
          showConfirmButton: false,
          timer: 3000,
          timerProgressBar: true,
        });
        loadSuggestedOrders();
      }
    } catch (error: any) {
      console.error("Create Draft PO Error:", error.response?.data || error);
      Swal.fire({
        toast: true,
        position: "top-end",
        icon: "error",
        title: error.response?.data?.Message || "Error creating draft POs",
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
      });
    } finally {
      setCreatingDrafts(false);
    }
  };

  // ======================================================
  // DYNAMIC FILTER COUNTS
  // ======================================================

  const filters = useMemo(
    () => [
      {
        label: "Needs action",
        count: data.filter((item) =>
          ["Below minimum", "Order soon", "Above maximum"].includes(
            item.status,
          ),
        ).length,
      },
      {
        label: "Below minimum",
        count: data.filter((item) => item.status === "Below minimum").length,
      },
      {
        label: "Order soon",
        count: data.filter((item) => item.status === "Order soon").length,
      },
      {
        label: "Above maximum",
        count: data.filter((item) => item.status === "Above maximum").length,
      },
      {
        label: "All items",
        count: data.length,
      },
    ],
    [data],
  );

  // ======================================================
  // SEARCH + FILTER
  // ======================================================

  const filteredData = useMemo(() => {
    return data.filter((item) => {
      const search = searchTerm.toLowerCase().trim();

      const matchesSearch =
        !search ||
        item.name.toLowerCase().includes(search) ||
        item.sku.toLowerCase().includes(search) ||
        item.category.toLowerCase().includes(search) ||
        item.vendorName.toLowerCase().includes(search);

      const matchesFilter =
        activeFilter === "All items" ||
        (activeFilter === "Needs action" &&
          ["Below minimum", "Order soon", "Above maximum"].includes(
            item.status,
          )) ||
        item.status === activeFilter;

      return matchesSearch && matchesFilter;
    });
  }, [data, searchTerm, activeFilter]);

  // ======================================================
  // SELECTION
  // ======================================================

  const toggleSelection = useCallback((id: string) => {
    setData((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, isSelected: !item.isSelected }
          : { ...item, isSelected: false },
      ),
    );
  }, []);

  const selectedCount = data.filter((item) => item.isSelected).length;

  const allSelected =
    filteredData.length > 0 && filteredData.every((item) => item.isSelected);

  const toggleAllSelection = () => {
    const filteredIds = new Set(filteredData.map((item) => item.id));

    setData((prev) =>
      prev.map((item) =>
        filteredIds.has(item.id) ? { ...item, isSelected: !allSelected } : item,
      ),
    );
  };

  // ======================================================
  // PRINT  (hidden iframe: usi tab me print dialog)
  // ======================================================

  const printSuggestedOrders = () => {
    if (!filteredData.length) return;

    const rows = filteredData
      .map((row) => {
        const lasts =
          row.lasts && row.lasts !== "—"
            ? `${escapeHtml(row.lasts.split(" ")[0])}<div class="muted">${escapeHtml(
                row.lasts.split(" ").slice(1).join(" "),
              )}</div>`
            : "—";

        return `<tr>
          <td>
            <b>${escapeHtml(row.name)}</b>
            <div class="muted">${escapeHtml(row.sku)} · ${escapeHtml(row.category)}</div>
          </td>
          <td><b>${escapeHtml(row.inStock)}</b></td>
          <td>${escapeHtml(row.minMax)}</td>
          <td>${escapeHtml(row.dailyUse)}</td>
          <td>${lasts}</td>
          <td>${escapeHtml(row.onOrder)}</td>
          <td style="color:${STATUS_PRINT_COLOR[row.status] || "#111"};font-weight:700">${escapeHtml(row.status)}</td>
          <td>${escapeHtml(row.why)}</td>
          <td class="qty">${escapeHtml(row.suggestedQty)}</td>
          <td>
            ${escapeHtml(row.vendorName || "—")}
            <div class="muted">${escapeHtml(row.vendorPrice)}</div>
          </td>
          <td>${escapeHtml(row.orderBy || "—")}</td>
        </tr>`;
      })
      .join("");

    const html = `
      <html>
        <head>
          <title>Suggested Orders</title>
          <style>
            @page { size: A4 landscape; margin: 10mm; }
            body { font-family: Inter, Arial, sans-serif; font-size: 10.5px; color:#171c2c; margin:0; }
            header { display:flex; justify-content:space-between; align-items:flex-end; border-bottom:2px solid #1f4e89; padding-bottom:6px; margin-bottom:12px; }
            h1 { font-size:16px; color:#1f4e89; margin:0; }
            table { width:100%; border-collapse:collapse; }
            th, td { border:1px solid #d6dce6; padding:6px 7px; text-align:left; vertical-align:middle; }
            th { background:#f0f3f8; text-transform:uppercase; font-size:9px; }
            tr { page-break-inside:avoid; }
            .muted { color:#697386; font-size:9.5px; margin-top:2px; }
            .qty { font-weight:700; font-size:12px; text-align:right; }
          </style>
        </head>
        <body>
          <header>
            <h1>${escapeHtml(user?.Comp_Name || "Company")}</h1>
            <span>Suggested Orders · Printed on ${escapeHtml(new Date().toLocaleDateString("en-GB"))}</span>
          </header>
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>In stock</th>
                <th>Min / Max</th>
                <th>Daily use</th>
                <th>Lasts</th>
                <th>On order</th>
                <th>Status</th>
                <th>Why</th>
                <th>Suggested qty</th>
                <th>Best vendor</th>
                <th>Order by</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </body>
      </html>
    `;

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
    document.title = "Suggested Orders";
    frameWindow.onafterprint = () => {
      document.title = prevTitle;
      iframe.remove();
    };

    setTimeout(() => {
      frameWindow.focus();
      frameWindow.print();
    }, 300);
  };

  // ======================================================
  // TABLE COLUMNS (DataTable)
  // ======================================================

  const exportExcel = () => {
    const rows = filteredData.map((r: any) => ({
      ITEM: `${r.name}${r.sku ? ` (${r.sku})` : ""}`,
      "IN STOCK": r.inStock,
      "MIN / MAX": r.minMax,
      "DAILY USE": r.dailyUse,
      LASTS: r.lasts,
      "ON ORDER": r.onOrder,
      STATUS: r.statusLabel || r.status || "",
      WHY: r.why,
      "SUGGESTED QTY": r.suggestedQty,
      "BEST VENDOR": r.vendorName || "—",
      "ORDER BY": r.orderBy,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Suggested Orders");
    XLSX.writeFile(wb, "Suggested_Orders.xlsx");
  };

  const canCreatePO = !!user?.role1?.includes("26.2.3");

  const columns = useMemo(
    () => [
      ...(canCreatePO
        ? [
            {
              Header: "SELECT",
              accessor: "isSelected",
              Cell: ({ row }: any) => (
                <button
                  type="button"
                  onClick={() => toggleSelection(row.original.id)}
                  className={`transition ${
                    row.original.isSelected
                      ? "text-[#1e4e8c] dark:text-[#60A5FA]"
                      : "text-slate-300 hover:text-slate-500 dark:text-[#525252] dark:hover:text-[#A3A3A3]"
                  }`}
                >
                  {row.original.isSelected ? (
                    <CheckSquare size={18} className="fill-[#1e4e8c]/10" />
                  ) : (
                    <Square size={18} />
                  )}
                </button>
              ),
            },
          ]
        : []),
      {
        Header: "ITEM",
        accessor: "name",
        Cell: ({ row }: any) => (
          <div className="min-w-[160px]">
            <div className="font-bold text-slate-800 dark:text-white">
              {row.original.name}
            </div>
            <div className="mt-0.5 text-xs text-slate-500 dark:text-[#A3A3A3]">
              {row.original.sku} · {row.original.category}
            </div>
          </div>
        ),
      },
      {
        Header: "IN STOCK",
        accessor: "inStock",
        Cell: ({ value }: any) => (
          <span className="whitespace-nowrap font-semibold text-slate-700 dark:text-[#D4D4D4]">
            {value}
          </span>
        ),
      },
      { Header: "MIN / MAX", accessor: "minMax" },
      { Header: "DAILY USE", accessor: "dailyUse" },
      {
        Header: "LASTS",
        accessor: "lasts",
        Cell: ({ value }: any) =>
          value && value !== "—" ? (
            <div className="whitespace-nowrap text-slate-600 dark:text-[#A3A3A3]">
              {String(value).split(" ")[0]}
              <br />
              <span className="text-xs">
                {String(value).split(" ").slice(1).join(" ")}
              </span>
            </div>
          ) : (
            "—"
          ),
      },
      { Header: "ON ORDER", accessor: "onOrder" },
      {
        Header: "STATUS",
        accessor: "status",
        Cell: ({ value }: any) => <StatusBadge status={value} />,
      },
      {
        Header: "WHY",
        accessor: "why",
        Cell: ({ value }: any) => (
          <div className="min-w-[220px] max-w-[320px] whitespace-normal text-sm leading-relaxed text-slate-600 dark:text-[#A3A3A3]">
            {value}
          </div>
        ),
      },
      {
        Header: "SUGGESTED QTY",
        accessor: "suggestedQty",
        Cell: ({ value }: any) => (
          <span className="whitespace-nowrap font-bold text-slate-800 dark:text-white">
            {value}
          </span>
        ),
      },
      {
        Header: "BEST VENDOR",
        accessor: "vendorName",
        Cell: ({ row }: any) => (
          <div className="min-w-[120px]">
            <div className="text-sm font-medium text-slate-800 dark:text-white">
              {row.original.vendorName || "—"}
            </div>
            <div className="text-xs text-slate-500 dark:text-[#A3A3A3]">
              {row.original.vendorPrice}
            </div>
          </div>
        ),
      },
      {
        Header: "ORDER BY",
        accessor: "orderBy",
        Cell: ({ value }: any) =>
          value === "Today" ? (
            <span className="inline-flex items-center rounded-full bg-[#FEE2E2] px-2.5 py-1 text-xs font-semibold text-[#B91C1C] dark:bg-[#45191D] dark:text-[#FCA5A5]">
              {value}
            </span>
          ) : (
            <span className="text-slate-400 dark:text-[#A3A3A3]">
              {value || "—"}
            </span>
          ),
      },
      {
        Header: "ACTION",
        accessor: "poTranId",
        disableSortBy: true,
        Cell: ({ row }: any) => {
          const poId = row.original.poTranId;
          const canView =
            poId &&
            ["In Approval", "Deliver Soon", "Healthy"].includes(
              row.original.status,
            );
          if (!canView) {
            return <span className="text-slate-400 dark:text-[#A3A3A3]">—</span>;
          }
          return (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPreviewViewOnly(true);
                setPreviewTranId(String(poId));
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#bfdbfe] bg-[#eff6ff] px-2.5 py-1.5 text-xs font-semibold text-[#1d4ed8] transition hover:bg-[#dbeafe] dark:border-[#1e3a8a] dark:bg-[#172554]/50 dark:text-[#60a5fa] dark:hover:bg-[#1e3a8a]/60"
            >
              <Eye size={14} />
              View
            </button>
          );
        },
      },
    ],
    [toggleSelection, canCreatePO],
  );

  // ======================================================
  // MAIN UI
  // ======================================================

  if (previewTranId) {
    return (
      <PoPreview
        tranId={previewTranId}
        viewOnly={previewViewOnly}
        onBack={() => {
          setPreviewViewOnly(false);
          setPreviewTranId(null);
          if (
            typeof window !== "undefined" &&
            window.location.search.includes("preview_tran_id")
          ) {
            router.replace("/autovyn/Purchase/Purchase_Order/Suggested_Orders");
          }
          loadSuggestedOrders();
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f6fa] p-4 font-sans text-slate-800 transition-colors dark:bg-black dark:text-[#E5E5E5] sm:p-6">
      {/* HEADER */}
      <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-start">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Suggested Orders
          </h1>

          <p className="mt-1 text-sm text-slate-500 dark:text-[#A3A3A3]">
            The system thinks like a store-keeper: daily use × delivery time vs.
            min & max stock – and tells you what to buy and how much.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => window.history.back()}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 dark:border-[#404040] dark:bg-[#171717] dark:text-[#E5E5E5] dark:hover:bg-[#262626]"
            style={{ borderColor: "#e2e8f0" }}
          >
            <ArrowLeft size={16} />
            Back
          </button>

          <button
            type="button"
            onClick={exportExcel}
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#404040] dark:bg-[#171717] dark:text-[#E5E5E5] dark:hover:bg-[#262626]"
            style={{ borderColor: "#e2e8f0" }}
          >
            <FileSpreadsheet size={16} />
            Export Excel
          </button>

          <button
            type="button"
            onClick={printSuggestedOrders}
         
            className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-[#404040] dark:bg-[#171717] dark:text-[#E5E5E5] dark:hover:bg-[#262626]"
            style={{ borderColor: "#e2e8f0" }}
          >
            <Printer size={16} />
            Print
          </button>
        </div>
      </div>

      {/* FILTER SECTION */}
      <div className="mb-6 rounded-xl bg-white p-4 shadow-sm dark:border-[#262626] dark:bg-[#0d0d0d]">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center">
          {/* BRANCH */}
          <div className="relative z-40 w-full max-w-xs">
            <SelectSearch
              title="Branch"
              name="branch"
              options={branchOptions}
              selectedValue={selectedBranch}
              value={selectedBranch}
              handleInputChange={(_name: string, value: any) =>
                setSelectedBranch(String(value?.value ?? value ?? ""))
              }
              placeholder={
                branchLoading
                  ? "Loading branches..."
                  : branchOptions.length
                    ? "Select Branch"
                    : "No branches found"
              }
            />
          </div>

          {/* FILTER TABS */}
          <div className="flex flex-1 flex-col gap-2">
            <label className="text-xs font-medium text-slate-500 dark:text-[#A3A3A3]">
              Show
            </label>

            <div className="flex flex-wrap gap-2">
              {filters.map((filter) => (
                <button
                  type="button"
                  key={filter.label}
                  onClick={() => setActiveFilter(filter.label)}
                  style={
                    activeFilter === filter.label
                      ? undefined
                      : { borderColor: "#e2e8f0" }
                  }
                  className={`flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition ${
                    activeFilter === filter.label
                      ? "border-[#1e4e8c] bg-[#1e4e8c] text-white dark:border-[#2563EB] dark:bg-[#2563EB]"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-[#404040] dark:bg-[#000000] dark:text-[#D4D4D4] dark:hover:bg-[#171717]"
                  }`}
                >
                  {filter.label}

                  <span
                    className={`rounded-full px-1.5 text-xs ${
                      activeFilter === filter.label
                        ? "bg-white/20"
                        : "bg-slate-100 dark:bg-[#262626]"
                    }`}
                  >
                    {filter.count}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* MAIN TABLE CARD */}
      <div className="overflow-hidden rounded-xl bg-white shadow-sm dark:border-[#262626] dark:bg-[#0d0d0d]">
        {/* SEARCH + SELECT ALL */}
        <div
          style={{ borderColor: "#e2e8f0" }}
          className="flex flex-col gap-3 border-b border-slate-200 p-4 dark:border-[#262626] sm:flex-row sm:items-center"
        >
          <div className="relative w-full max-w-md">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search item or vendor..."
              style={{ borderColor: "#e2e8f0" }}
              className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-800 focus:border-[#1e4e8c] focus:outline-none dark:border-[#404040] dark:bg-[#000000] dark:text-white dark:focus:border-[#3B82F6]"
            />
          </div>
        </div>

        {/* TABLE */}
        <div className="w-full min-w-0 overflow-x-auto p-2 sm:p-3 dark:text-[#E5E5E5]">
          <div className="min-w-[1200px]">
            <DataTable
              columns={columns}
              data={filteredData}
              filterPosition="FilterData"
              numericFilterColumns={[]}
              height="auto"
            />
          </div>

     
        </div>
      </div>

      {/* FOOTER ACTION BAR */}
      {selectedCount > 0 && (
        <div className="sticky bottom-4 mt-6 flex flex-col items-center justify-between gap-4 rounded-xl border-0 bg-white p-4 shadow-lg dark:bg-[#0d0d0d] sm:flex-row">
          <div>
            <p className="font-semibold text-slate-800 dark:text-white">
              {selectedCount} items selected
            </p>

            <p className="mt-0.5 text-xs text-slate-500 dark:text-[#A3A3A3]">
              One draft PO can be created per vendor.
            </p>
          </div>

          <button
            type="button"
            onClick={handleCreateDraftPOs}
            disabled={creatingDrafts}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#1e4e8c] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#153866] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] sm:w-auto"
          >
            <FileText size={18} />
            {creatingDrafts ? "Creating..." : "Create draft POs for selected"}
          </button>
        </div>
      )}
    </div>
  );
}
