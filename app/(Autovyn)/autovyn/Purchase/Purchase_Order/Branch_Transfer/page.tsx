"use client";

import React, { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import { useCurrentUser } from "@/app/hooks/use-current-user";

import {
  Plus,
  Trash2,
  Search,
  CalendarDays,
  FileSpreadsheet,
  Printer,
  ArrowRightLeft,
  ArrowLeft,
} from "lucide-react";

import Ainput from "@/components/atoms/Input";
import SelectSearch from "@/components/atoms/Select";
import DataTable from "@/components/Templates/reactTable";
import Swal from "sweetalert2";
// ======================================================
// TYPES
// ======================================================

type Option = {
  value: string;
  label: string;
};

type ProductOption = {
  value: string;
  label: string;
  uom?: string | null;
  available?: number | null;
  category?: string | null;
  subcategory?: string | null;
  Product_Code?: number | string;
};

type TransferItem = {
  id: number;
  item: string;
  subCategory: string;
  category: string;
  transferBranch: string;
  available: number;
  issueQty: string;
};

// ======================================================
// REUSABLE UI
// ======================================================

function SectionCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`mb-6 overflow-visible rounded-xl bg-white shadow-sm dark:border-neutral-800 dark:bg-[#0d0d0d] ${className}`}
    >
      {children}
    </section>
  );
}

function OutlineButton({
  children,
  onClick,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-neutral-700 dark:bg-black dark:text-neutral-200 dark:hover:bg-neutral-900 ${className}`}
    >
      {children}
    </button>
  );
}

// ======================================================
// MAIN COMPONENT
// ======================================================

export default function BranchTransfer() {
  const router = useRouter();
  const user = useCurrentUser();

  const API_BASE_URL = process.env.NEXT_PUBLIC_URL || "";

  const [datePreset, setDatePreset] = useState("All dates");

  const [branchOptions, setBranchOptions] = useState<Option[]>([]);
  const [productOptions, setProductOptions] = useState<ProductOption[]>([]);

  const [requestId, setRequestId] = useState("");
  const [empName, setEmpName] = useState("");

  const [fromBranch, setFromBranch] = useState("");

  const [requestDate, setRequestDate] = useState(
    new Date().toISOString().split("T")[0],
  );

  const [transferDate, setTransferDate] = useState(
    new Date().toISOString().split("T")[0],
  );

  const [loading, setLoading] = useState(false);
  const [productLoading, setProductLoading] = useState(false);

  const [items, setItems] = useState<TransferItem[]>([
    {
      id: 1,
      item: "",
      subCategory: "",
      category: "",
      transferBranch: "",
      available: 0,
      issueQty: "",
    },
  ]);

  const [historyData, setHistoryData] = useState<any[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historySearch, setHistorySearch] = useState("");
  const [historyFromDate, setHistoryFromDate] = useState("");
  const [historyToDate, setHistoryToDate] = useState("");

  // ======================================================
  // HEADERS
  // ======================================================

  const getHeaders = () => ({
    compcode: user?.Comp_Code || "",
    name: user?.name || "",
    "Content-Type": "application/json",
  });

  // ======================================================
  // LOAD BRANCHES
  // ======================================================

  const loadAssetRequestDetails = useCallback(async () => {
    if (!user?.Comp_Code) return;

    try {
      setLoading(true);

      const response = await axios.post(
        `${API_BASE_URL}/Purchase/AssetRequestPoNumber`,
        { TRAN_TYPE: 4, EmpCode: user?.EMPCODE },
        {
          headers: getHeaders(),
        },
      );

      console.log("AssetRequestPoNumber Response:", response.data);

      const result =
        response.data?.Data ?? response.data?.data ?? response.data;

      setRequestId(String(result?.PrNumber ?? ""));
      setEmpName(String(result?.EmpName ?? "").trim());

      const branches = Array.isArray(result?.Branches) ? result.Branches : [];

      const mappedBranches: Option[] = branches
        .filter((item: any) => item?.value != null)
        .map((item: any) => ({
          value: String(item.value),
          label: String(item.label ?? item.value),
        }));

      setBranchOptions(mappedBranches);

      // Page open hone par first branch automatically select
      if (mappedBranches.length > 0) {
        setFromBranch((prev) => prev || mappedBranches[0].value);
      }

      console.log("Mapped Branch Options:", mappedBranches);
    } catch (error: any) {
      console.error(
        "AssetRequestPoNumber API Error:",
        error.response?.data || error,
      );
    } finally {
      setLoading(false);
    }
  }, [API_BASE_URL, user?.Comp_Code, user?.name]);

  useEffect(() => {
    loadAssetRequestDetails();
  }, [loadAssetRequestDetails]);

  // ======================================================
  // LOAD PRODUCTS + LOCATION-WISE STOCK
  // ======================================================

  const loadProductOptions = useCallback(async () => {
    if (!user?.Comp_Code || !fromBranch) {
      setProductOptions([]);
      return;
    }

    try {
      setProductLoading(true);
      setProductOptions([]);

      const response = await axios.post(
        `${API_BASE_URL}/Purchase/ViewProductForTransfer`,
        {
          Location: fromBranch,
        },
        {
          headers: getHeaders(),
        },
      );

      console.log("ViewProductForTransfer Response:", response.data);

      const rows: any[] = response.data?.Data || response.data?.Result || [];

      const mappedProducts: ProductOption[] = rows.map((r: any) => ({
        value: String(r.Product_Code ?? r.value ?? ""),
        label: String(r.label ?? r.Name ?? ""),

        uom: r.UOM1 ?? null,

        available: Number(r.Available_Quantity ?? 0),

        category: r.Category_Name ?? "",

        subcategory: r.Subcategory_Name ?? "",

        Product_Code: r.Product_Code,
      }));

      setProductOptions(mappedProducts);
    } catch (error: any) {
      console.error(
        "ViewProductForTransfer API Error:",
        error.response?.data || error,
      );

      setProductOptions([]);
    } finally {
      setProductLoading(false);
    }
  }, [API_BASE_URL, fromBranch, user?.Comp_Code, user?.name]);

  useEffect(() => {
    loadProductOptions();
  }, [loadProductOptions]);

  // ======================================================
  // VIEW BRANCH TRANSFER HISTORY
  // ======================================================

  const loadTransferHistory = useCallback(async () => {
    if (!user?.Comp_Code) return;

    try {
      setHistoryLoading(true);

      const response = await axios.post(
        `${API_BASE_URL}/Purchase/ViewBranchTransfer`,
        {
          search: historySearch || undefined,
          from_date: historyFromDate || undefined,
          to_date: historyToDate || undefined,
        },
        {
          headers: getHeaders(),
        },
      );

      console.log("ViewBranchTransfer Response:", response.data);

      const rows: any[] = response.data?.Data || [];

      const formattedRows = rows.flatMap((master: any) => {
        const details = master.PO_DTL || [];

        return details.map((detail: any) => ({
          reqId: master.DOC_NO || `${master.TRAN_ID}`,
          tranId: master.TRAN_ID,

          transferDate: master.DOC_DATE
            ? new Date(master.DOC_DATE).toLocaleDateString("en-IN")
            : "-",

          from: branchOptions.find(
            (b) => b.value === String(master.BRANCH_ID),
          )?.label || master.BRANCH_ID || "-",

          to: branchOptions.find(
            (b) => b.value === String(detail.TRANSFER_BRANCH_ID),
          )?.label || detail.TRANSFER_BRANCH_ID || "-",

          item: detail.ITEM_NAME || "-",

          qty: Number(detail.ORDER_QTY || 0),

          by: master.CREATED_BY || master.REQUESTED_BY || "-",

          status: master.DOC_STATUS,
        }));
      });

      setHistoryData(formattedRows);
    } catch (error: any) {
      console.error(
        "ViewBranchTransfer Error:",
        error.response?.data || error,
      );

      setHistoryData([]);
    } finally {
      setHistoryLoading(false);
    }
  }, [
    API_BASE_URL,
    user?.Comp_Code,
    user?.name,
    historySearch,
    historyFromDate,
    historyToDate,
    branchOptions,
  ]);

  useEffect(() => {
    if (user?.Comp_Code && branchOptions.length > 0) {
      loadTransferHistory();
    }
  }, [user?.Comp_Code, branchOptions.length, loadTransferHistory]);

  // ======================================================
  // ADD / DELETE ROW
  // ======================================================

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: Date.now() + Math.floor(Math.random() * 1000),
        item: "",
        subCategory: "",
        category: "",
        transferBranch: "",
        available: 0,
        issueQty: "",
      },
    ]);
  };

  const removeItem = (id: number) => {
    setItems((prev) => {
      if (prev.length === 1) {
        return [
          {
            id: Date.now(),
            item: "",
            subCategory: "",
            category: "",
            transferBranch: "",
            available: 0,
            issueQty: "",
          },
        ];
      }

      return prev.filter((item) => item.id !== id);
    });
  };

  // ======================================================
  // UPDATE ITEM
  // ======================================================

  const updateItem = (
    id: number,
    field: keyof TransferItem,
    value: string | number,
  ) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    );
  };

  // ======================================================
  // PRODUCT SELECTION
  // ======================================================
  const handleProductChange = (id: number, value: any) => {
    const selectedValue =
      typeof value === "object" && value !== null
        ? String(value.value ?? "")
        : String(value ?? "");

    const selectedProduct = productOptions.find(
      (product) => String(product.value) === selectedValue,
    );

    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
            ...item,

            item: selectedValue,

            category: selectedProduct?.category || "",

            subCategory: selectedProduct?.subcategory || "",

            available: Number(selectedProduct?.available || 0),

            issueQty: "",
          }
          : item,
      ),
    );
  };
  // ======================================================
  // ISSUE ITEMS VALIDATION
  // ======================================================



  const handleIssueItems = async () => {
    // =====================================
    // VALIDATION
    // =====================================

    if (!fromBranch) {
      await Swal.fire({
        icon: "warning",
        title: "From Branch Required",
        text: "Please select From Branch.",
        confirmButtonColor: "#1e4e8c",
      });
      return;
    }

    if (!items.length || items.some((item) => !item.item)) {
      await Swal.fire({
        icon: "warning",
        title: "Item Required",
        text: "Please select an item in every row.",
        confirmButtonColor: "#1e4e8c",
      });
      return;
    }

    for (const item of items) {
      if (!item.transferBranch) {
        await Swal.fire({
          icon: "warning",
          title: "Transfer Branch Required",
          text: "Please select Transfer Branch for every item.",
          confirmButtonColor: "#1e4e8c",
        });
        return;
      }

      if (item.transferBranch === fromBranch) {
        await Swal.fire({
          icon: "warning",
          title: "Invalid Branch",
          text: "From Branch and Transfer Branch cannot be same.",
          confirmButtonColor: "#1e4e8c",
        });
        return;
      }

      const qty = Number(item.issueQty);

      if (!Number.isFinite(qty) || qty <= 0) {
        await Swal.fire({
          icon: "warning",
          title: "Invalid Quantity",
          text: "Please enter a valid Issue Quantity.",
          confirmButtonColor: "#1e4e8c",
        });
        return;
      }

      if (qty > item.available) {
        await Swal.fire({
          icon: "warning",
          title: "Insufficient Stock",
          text: `Available stock is ${item.available}.`,
          confirmButtonColor: "#1e4e8c",
        });
        return;
      }
    }

    // =====================================
    // CONFIRMATION
    // =====================================

    const confirmResult = await Swal.fire({
      title: "Confirm Branch Transfer?",
      text: "Are you sure you want to issue these items?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes, Issue Items",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#16a34a",
      cancelButtonColor: "#64748b",
    });

    if (!confirmResult.isConfirmed) return;

    try {
      setLoading(true);

      const payload = {
        TRAN_TYPE: 4,
        DOC_DATE: transferDate,

        BRANCH_ID: Number(fromBranch),
        FromBranch: Number(fromBranch),

        REQUESTED_BY: user?.EMPCODE || user?.name,
        CREATED_BY: user?.EMPCODE || user?.name,
        LOC_CODE: Number(user?.branch),

        PO_DTL: items.map((item, index) => ({
          SR_NO: index + 1,

          ITEM_ID: Number(item.item),

          ITEM_NAME:
            productOptions.find((p) => p.value === item.item)?.label || "",

          CATEGORY_NAME: item.category,
          SUB_CATEGORY_NAME: item.subCategory,

          ORDER_QTY: Number(item.issueQty),
          AVAILABLE_STOCK: Number(item.available),

          TRANSFER_BRANCH_ID: Number(item.transferBranch),

          UOM:
            productOptions.find((p) => p.value === item.item)?.uom || "",
        })),
      };

      console.log("Branch Transfer Save Payload:", payload);

      const response = await axios.post(
        `${API_BASE_URL}/Purchase/SaveBranchTransfer`,
        payload,
        {
          headers: getHeaders(),
        }
      );

      if (response.data?.Status) {
        await Swal.fire({
          icon: "success",
          title: "Transfer Successful!",
          text: response.data?.Message || "Branch Transfer Saved Successfully.",
          confirmButtonText: "OK",
          confirmButtonColor: "#16a34a",
        });

        setItems([
          {
            id: Date.now(),
            item: "",
            subCategory: "",
            category: "",
            transferBranch: "",
            available: 0,
            issueQty: "",
          },
        ]);

        await loadTransferHistory();

      } else {
        await Swal.fire({
          icon: "error",
          title: "Unable to Save",
          text: response.data?.Message || "Unable to save transfer.",
          confirmButtonColor: "#dc2626",
        });
      }

    } catch (error: any) {
      console.error(
        "Branch Transfer Save Error:",
        error.response?.data || error
      );

      await Swal.fire({
        icon: "error",
        title: "Save Failed",
        text:
          error.response?.data?.Message ||
          "Error while saving Branch Transfer.",
        confirmButtonColor: "#dc2626",
      });

    } finally {
      setLoading(false);
    }
  };



  // ======================================================
  // TABLE COLUMNS
  // ======================================================

  const columns = [
    {
      Header: "REQUEST ID",
      accessor: "reqId",
      Cell: ({ value }: any) => (
        <span className="font-bold text-slate-800 dark:text-white">
          {value}
        </span>
      ),
    },
    { Header: "TRANSFER DATE", accessor: "transferDate" },
    { Header: "FROM", accessor: "from" },
    { Header: "TO", accessor: "to" },
    { Header: "ITEM", accessor: "item" },
    {
      Header: "QTY",
      accessor: "qty",
      Cell: ({ value }: any) => (
        <span className="font-semibold">{value}</span>
      ),
    },
    { Header: "BY", accessor: "by" },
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
  const handleDatePreset = (preset: string) => {
    setDatePreset(preset);

    const today = new Date();
    const formatDate = (date: Date) => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");

      return `${year}-${month}-${day}`;
    };

    const to = formatDate(today);
    const from = new Date(today);

    switch (preset) {
      case "Today":
        setHistoryFromDate(to);
        setHistoryToDate(to);
        break;

      case "Last 2 days":
        from.setDate(today.getDate() - 1);
        setHistoryFromDate(formatDate(from));
        setHistoryToDate(to);
        break;

      case "Last 7 days":
        from.setDate(today.getDate() - 6);
        setHistoryFromDate(formatDate(from));
        setHistoryToDate(to);
        break;

      case "Last 1 month":
        from.setMonth(today.getMonth() - 1);
        setHistoryFromDate(formatDate(from));
        setHistoryToDate(to);
        break;

      case "Last 3 months":
        from.setMonth(today.getMonth() - 3);
        setHistoryFromDate(formatDate(from));
        setHistoryToDate(to);
        break;

      case "All dates":
        setHistoryFromDate("");
        setHistoryToDate("");
        break;

      case "Custom":
        setHistoryFromDate("");
        setHistoryToDate("");
        break;
    }
  };
  // ======================================================
  // UI
  // ======================================================

  return (
    <div className="min-h-screen bg-[#f8f9fb] p-4 font-sans text-slate-800 transition-colors dark:bg-black dark:text-white sm:p-6">
      {/* PAGE HEADER */}
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Branch Transfer
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-neutral-400">
            Send stock from one branch to another. Stock moves out of one branch
            and into the other automatically.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.history.back()}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-neutral-700 dark:bg-[#171717] dark:text-white dark:hover:bg-[#262626]"
          title="Go Back"
        >
          <ArrowLeft size={18} />
          Back
        </button>
      </div>

      {/* SECTION 1: TRANSFER DETAILS */}
      <SectionCard>
        <div className="grid grid-cols-1 gap-5 p-5 md:grid-cols-2 lg:grid-cols-4">
          <Ainput
            title="Request Id"
            name="requestId"
            type="text"
            value={requestId}   // <-- ye prop missing hai
            handleInputChange={() => { }}
            readOnly
          />

          <Ainput
            title="Request Date"
            name="requestDate"
            type="date"
            value={requestDate}
            handleInputChange={(_, value) =>
              setRequestDate(String(value ?? ""))
            }
          />

          <Ainput
            title="Transfer Date"
            name="transferDate"
            type="date"
            required={true}
            value={transferDate}
            handleInputChange={(_, value) =>
              setTransferDate(String(value ?? ""))
            }
          />

          <div className="w-full">
            <SelectSearch
              title="From Branch"
              redlabel="*"
              name="fromBranch"
              options={branchOptions}
              selectedValue={fromBranch}
              handleInputChange={(_, value) => {
                setFromBranch(String(value ?? ""));

                setItems((prev) =>
                  prev.map((item) => ({
                    ...item,
                    item: "",
                    category: "",
                    subCategory: "",
                    available: 0,
                    issueQty: "",
                  })),
                );
              }}
              placeholder={
                loading
                  ? "Loading branches..."
                  : branchOptions.length
                    ? "Select Branch"
                    : "No branches found"
              }
            />
          </div>
        </div>
      </SectionCard>

      {/* SECTION 2: ITEM DETAILS */}
      <SectionCard>
        <div className="flex items-center justify-between border-b border-slate-200 p-5 dark:border-neutral-800">
          <div>
            <h2 className="text-lg font-bold text-slate-800 dark:text-white">
              Item Details
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-neutral-400">
              Select items and enter the transfer quantity.
            </p>
          </div>

          <OutlineButton onClick={addItem}>
            <Plus size={16} />
            Add Item
          </OutlineButton>
        </div>

        {/* DESKTOP HEADER */}
        <div className="hidden lg:grid grid-cols-[2fr_1fr_1fr_1.5fr_1fr_1fr_40px] gap-4 bg-slate-50 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:bg-neutral-900 dark:text-neutral-400">
          <div>Description</div>
          <div>Sub-Category</div>
          <div>Category</div>
          <div>Transfer Branch</div>
          <div>Available</div>
          <div>Issue Qty</div>
          <div></div>
        </div>

        {/* DYNAMIC ITEM ROWS */}
        {items.map((row, index) => (
          <div
            key={row.id}
            className="grid grid-cols-1 gap-4 border-b border-slate-100 p-5 lg:grid-cols-[2fr_1fr_1fr_1.5fr_1fr_1fr_40px] lg:items-center lg:gap-4 lg:py-3 dark:border-neutral-800"
          >
            {/* DESCRIPTION */}
            <div className="w-full">
              <span className="mb-1 block text-xs font-medium text-slate-500 lg:hidden">
                Description
              </span>

              <SelectSearch
                title=""
                name={`item_${row.id}`}
                options={productOptions.map((item) => ({
                  value: item.value,
                  label: item.label,
                }))}
                selectedValue={row.item}
                handleInputChange={(_, value) =>
                  handleProductChange(row.id, value)
                }
                placeholder={
                  !fromBranch
                    ? "Select From Branch first"
                    : productLoading
                      ? "Loading items..."
                      : "Select item"
                }
              />
            </div>

            {/* SUB CATEGORY */}
            <div>
              <span className="mb-1 block text-xs font-medium text-slate-500 lg:hidden">
                Sub-Category
              </span>

              <input
                type="text"
                value={row.subCategory}
                readOnly
                placeholder="Auto"
                className="w-full rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-sm text-slate-500 outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400"
              />
            </div>

            {/* CATEGORY */}
            <div>
              <span className="mb-1 block text-xs font-medium text-slate-500 lg:hidden">
                Category
              </span>

              <input
                type="text"
                value={row.category}
                readOnly
                placeholder="Auto"
                className="w-full rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-sm text-slate-500 outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400"
              />
            </div>

            {/* TRANSFER BRANCH */}
            <div className="w-full">
              <span className="mb-1 block text-xs font-medium text-slate-500 lg:hidden">
                Transfer Branch
              </span>

              <SelectSearch
                title=""
                name={`transferBranch_${row.id}`}
                options={branchOptions.filter(
                  (branch) => branch.value !== fromBranch,
                )}
                selectedValue={row.transferBranch}
                handleInputChange={(_, value) =>
                  updateItem(row.id, "transferBranch", String(value ?? ""))
                }
                placeholder={loading ? "Loading branches..." : "Select Branch"}
              />
            </div>

            {/* AVAILABLE STOCK */}
            <div className="flex items-center justify-between lg:block">
              <span className="text-xs font-medium text-slate-500 lg:hidden">
                Available
              </span>

              <span className="text-sm font-semibold text-slate-700 dark:text-white">
                {row.item ? row.available : "—"}
              </span>
            </div>

            {/* ISSUE QTY */}
            <div>
              <span className="mb-1 block text-xs font-medium text-slate-500 lg:hidden">
                Issue Qty
              </span>

              <input
                type="number"
                min="0"
                max={row.available}
                value={row.issueQty}
                onChange={(e) => updateItem(row.id, "issueQty", e.target.value)}
                placeholder="Enter Qty"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-[#1e4e8c] focus:outline-none focus:ring-1 focus:ring-[#1e4e8c] dark:border-neutral-700 dark:bg-black dark:text-white"
              />
            </div>

            {/* DELETE */}
            <div className="flex justify-end lg:justify-center">
              <button
                type="button"
                onClick={() => removeItem(row.id)}
                className="text-red-500 transition hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                title="Delete Item"
              >
                <Trash2 size={18} />
              </button>
            </div>
          </div>
        ))}

        {productLoading && (
          <div className="px-5 py-3 text-xs text-slate-500">
            Loading products and available stock...
          </div>
        )}

        {!productLoading && fromBranch && productOptions.length === 0 && (
          <div className="px-5 py-3 text-sm text-amber-600">
            No products found for selected branch.
          </div>
        )}
      </SectionCard>

      {/* ISSUE ITEMS BUTTON */}
      <div className="mb-8 flex justify-end">
        <button
          type="button"
          onClick={handleIssueItems}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg bg-[#16a34a] px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          <ArrowRightLeft size={18} />
          {loading ? "Saving..." : "Issue Items"}
        </button>
      </div>

      {/* SECTION 3: TRANSFER HISTORY */}
      <SectionCard>
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-5 dark:border-neutral-800 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-800 dark:text-white">
              Transfer History
            </h2>
            <p className="text-sm text-slate-500 dark:text-neutral-400">
              {datePreset}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <OutlineButton>
              <FileSpreadsheet size={16} />
              Export Excel
            </OutlineButton>

            <OutlineButton>
              <Printer size={16} />
              Print
            </OutlineButton>
          </div>
        </div>

        {/* SEARCH & DATE FILTERS */}
        <div className="flex flex-col gap-3 border-b border-slate-200 p-5 dark:border-neutral-800 md:flex-row md:items-center">
          <div className="relative w-full md:w-[400px]">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-neutral-500"
            />

            <input
              type="text"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Search request id, item, branch..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-10 pr-3 text-sm text-slate-800 focus:border-[#1e4e8c] focus:outline-none dark:border-neutral-700 dark:bg-black dark:text-white"
            />
          </div>

          <div className="flex w-full items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1 dark:bg-[#171717] md:w-auto">
            <CalendarDays
              size={16}
              className="mx-2 shrink-0 text-slate-500 dark:text-[#A3A3A3]"
            />

            {datePresets.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => handleDatePreset(preset)}
                className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${datePreset === preset
                    ? "bg-white text-[#1e4e8c] shadow-sm dark:bg-[#2563EB] dark:text-[#FFFFFF]"
                    : "text-slate-500 hover:text-slate-700 dark:text-[#A3A3A3] dark:hover:bg-[#262626] dark:hover:text-[#FFFFFF]"
                  }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* DATA TABLE */}
        <div className="overflow-x-auto p-4 dark:text-neutral-200">
          <DataTable
            columns={columns}
            data={historyData}
            filterPosition="FilterData"
            numericFilterColumns={[]}
          />
        </div>
      </SectionCard>
    </div>
  );
}
