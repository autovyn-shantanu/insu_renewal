"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import Swal from "sweetalert2";

import Ainput from "@/components/atoms/Input";
import SelectSearch from "@/components/atoms/Select";
import ATextArea from "@/components/atoms/textArea";
import DataTable from "@/components/Templates/reactTable";
import { useCurrentUser } from "@/app/hooks/use-current-user";

import {
  Plus,
  Trash2,
  Search,
  CalendarDays,
  FileSpreadsheet,
  Printer,
  Check,
  ClipboardList,
  RefreshCw,
  Package,
  ArrowLeft,
} from "lucide-react";

// ======================================================
// TYPES
// ======================================================

interface Option {
  value: string;
  label: string;
}

interface ProductOption {
  value: string;
  label: string;
  uom?: string | null;
  hsn?: string | null;
  gst?: number | null;
  lead?: number | null;
}

interface StockItem {
  UTD: number;
  Name: string;
  Category_Name: string;
  Subcategory_Name: string;
  UOM1Name: string | null;
  Location: string;
  Qty: number;
  Unit_Rate: number | null;
}

interface ConsumptionRow {
  id: string;
  itemCode: string;
  itemName: string;
  category: string;
  subCategory: string;
  available: number | null; // null = stock pata nahi (backend save par check karta hai)
  uom: string;
  quantity: string;
  note: string;
}

interface ConsumptionEntry {
  TRAN_ID: number;
  DATE: string;
  LOCATION: string;
  DEPARTMENT: string;
  BRANCH_NAME?: string;
  DEPARTMENT_NAME?: string;
  ITEMS?: {
    ITEM_NAME: string;
    QUANTITY: number;
    UOM?: string;
  }[];
  EMP_NAME: string;
  ITEMS_USED?: string;
}

// ======================================================
// CONSTANTS
// ======================================================

type ActiveTab = "item" | "bom";

// backend: exports.saveConsumption
// body: { Date, Location, Department, Items: [{ Asset_Product, Quantity, UOM, Purpose }] }
// header: compcode, name (Created_By)
const SAVE_CONSUMPTION_API = "/Purchase/saveConsumption";
// backend: exports.getConsumptionView
const VIEW_CONSUMPTION_API = "/Purchase/getConsumptionView";

// backend: exports.getAssetProductOptions -> Data: [{ value, label, uom, hsn, gst, lead }]
const PRODUCT_OPTIONS_API = "/Purchase/getAssetProductOptions";
const BLUE = "#1E4E8C";

const today = () => {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};

const makeRow = (): ConsumptionRow => ({
  id: `${Date.now()}-${Math.random()}`,
  itemCode: "",
  itemName: "",
  category: "",
  subCategory: "",
  available: null,
  uom: "",
  quantity: "",
  note: "",
});

const formatDate = (value: string) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB");
};

const getErrorMessage = (error: any) =>
  error?.response?.data?.Message ||
  error?.response?.data?.message ||
  error?.message ||
  "Something went wrong";

const normalizeOptions = (
  data: any[],
  valueKeys: string[],
  labelKeys: string[],
): Option[] => {
  if (!Array.isArray(data)) return [];
  return data
    .map((item) => {
      let value: any = "";
      let label: any = "";
      for (const key of valueKeys) {
        if (item?.[key] !== undefined && item?.[key] !== null) {
          value = item[key];
          break;
        }
      }
      for (const key of labelKeys) {
        if (item?.[key] !== undefined && item?.[key] !== null) {
          label = item[key];
          break;
        }
      }
      if (value === "") return null;
      return { value: String(value), label: String(label || value) };
    })
    .filter(Boolean) as Option[];
};

const getResponseData = (response: any) => {
  return response?.Data || response?.data?.Data || response?.data || [];
};

// ======================================================
// PRINT HELPER (clean print — sirf table, koi button/header nahi)
// ======================================================

const escapeHtml = (value: any) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const printTable = (
  company: string,
  title: string,
  headers: string[],
  rows: any[][],
  footer = "",
) => {
  const row = (cells: any[], tag: string) =>
    `<tr>${cells
      .map((c) => `<${tag}>${escapeHtml(c)}</${tag}>`)
      .join("")}</tr>`;

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    @page { size: A4 portrait; margin: 10mm; }
    body { font-family: Inter, Arial, sans-serif; font-size: 10px; color:#171c2c; }
    header { display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #1E4E8C; padding-bottom:6px; margin-bottom:10px; }
    h1 { font-size:15px; color:#1E4E8C; margin:0; }
    header span { font-size:9px; color:#5b6478; }
    table { width:100%; border-collapse:collapse; }
    th, td { border:1px solid #d6dce6; padding:6px 5px; text-align:left; vertical-align:top; }
    th { text-transform:uppercase; font-size:8.5px; background:#f1f4f9; color:#3d4659; }
    tr { page-break-inside:avoid; }
    footer { margin-top:12px; white-space:pre-line; font-size:9px; color:#5b6478; }
  </style>
</head>
<body>
  <header>
    <h1>${escapeHtml(company)}</h1>
    <span>${escapeHtml(title)} · Printed on ${new Date().toLocaleDateString("en-GB")}</span>
  </header>
  <table>
    <thead>${row(headers, "th")}</thead>
    <tbody>${rows.map((r) => row(r, "td")).join("")}</tbody>
  </table>
  <footer>${escapeHtml(footer)}</footer>
</body>
</html>`;

  const win = window.open("", "_blank", "width=1000,height=700");
  if (!win) return;
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => {
    win.print();
    win.close();
  }, 300);
};

// ======================================================
// REUSABLE UI (WITH DARK MODE)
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
      className={`mb-6 overflow-visible rounded-[17px] border border-[#E0E4EB] bg-white shadow-[0_2px_7px_rgba(15,23,42,0.04)] dark:border-neutral-800 dark:bg-[#0d0d0d] ${className}`}
    >
      {children}
    </section>
  );
}

function SectionHeading({
  number,
  title,
  subtitle,
  right,
}: {
  number: number;
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between gap-3 border-b border-[#E9EDF2] px-5 py-5 dark:border-neutral-800 sm:flex-row sm:items-center">
      <div className="flex items-center gap-3">
        <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[9px] bg-[#1E4E8C] text-sm font-bold text-white dark:bg-blue-600">
          {number}
        </span>
        <div>
          <h2 className="text-[18px] font-bold text-[#1F2937] dark:text-white">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-0.5 text-sm text-[#64748B] dark:text-neutral-400">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {right}
    </div>
  );
}

function PrimaryButton({
  children,
  onClick,
  disabled,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex h-[45px] items-center justify-center gap-2 rounded-[10px] bg-[#1E4E8C] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#173C6C] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500 ${className}`}
    >
      {children}
    </button>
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
      className={`inline-flex h-[43px] items-center justify-center gap-2 rounded-[10px] border border-[#D1D5DB] bg-white px-4 text-sm font-semibold text-[#374151] transition hover:bg-[#F8FAFC] dark:border-[#404040] dark:bg-[#171717] dark:text-[#E5E5E5] dark:hover:bg-[#262626] ${className}`}
    >
      {children}
    </button>
  );
}

// ======================================================
// MAIN COMPONENT
// ======================================================

export default function ItemConsumption() {
  const user = useCurrentUser();

  const [activeTab, setActiveTab] = useState<ActiveTab>("item");

  const [entryDate, setEntryDate] = useState(today());
  const [branch, setBranch] = useState("");
  const [department, setDepartment] = useState("");

  const [branches, setBranches] = useState<Option[]>([]);
  const [departments, setDepartments] = useState<Option[]>([]);
  const [items, setItems] = useState<StockItem[]>([]); // branch ka stock (Qty)
  const [productOptions, setProductOptions] = useState<ProductOption[]>([]); // item dropdown
  const [recipes, setRecipes] = useState<Option[]>([]);

  const [recipe, setRecipe] = useState("");
  const [recipeQuantity, setRecipeQuantity] = useState("");

  const [rows, setRows] = useState<ConsumptionRow[]>([makeRow()]);

  const [entries, setEntries] = useState<ConsumptionEntry[]>([]);
  const [search, setSearch] = useState("");
  const [datePreset, setDatePreset] = useState("All dates");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [masterLoading, setMasterLoading] = useState(false);

  const [branchOptions, setBranchOptions] = useState<Option[]>([]);
  const [departmentOptions, setDepartmentOptions] = useState<Option[]>([]);

  // ====================================================
  // AXIOS CONFIGURATION
  // ====================================================
  const getHeaders = () => {
    let parsedUser: any = {};
    try {
      const localUser =
        typeof window !== "undefined" ? localStorage.getItem("user") : null;
      parsedUser = localUser ? JSON.parse(localUser) : {};
    } catch {
      parsedUser = {};
    }

    return {
      compcode: user?.Comp_Code || parsedUser?.Comp_Code || "",
      name: user?.name || parsedUser?.name || "",
    };
  };

  // ====================================================
  // LOAD ITEMS API
  // ====================================================
  const loadProducts = async (branchCode: string) => {
    try {
      setMasterLoading(true);

      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Purchase/ViewProductforPurchaseByCat`,
        {
          Location: branchCode,
        },
        { headers: getHeaders() },
      );

      const data: StockItem[] = response.data?.result || [];
      setItems(data);
    } catch (error) {
      console.error("Items load error:", error);
    } finally {
      setMasterLoading(false);
    }
  };

  // ====================================================
  // LOAD ITEM DROPDOWN (getAssetProductOptions)
  // ====================================================
  const loadProductOptions = useCallback(async () => {
    if (!user?.Comp_Code) return;
    try {
      setMasterLoading(true);
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}${PRODUCT_OPTIONS_API}`,
        {},
        { headers: getHeaders() },
      );

      if (response.data?.Status === false) {
        throw new Error(response.data?.Message || "Unable to load items");
      }

      const data = response.data?.Data || [];
      setProductOptions(
        Array.isArray(data)
          ? data.map((item: any) => ({
              value: String(item.value),
              label: String(item.label || item.value),
              uom: item.uom ?? null,
              hsn: item.hsn ?? null,
              gst: item.gst ?? null,
              lead: item.lead ?? null,
            }))
          : [],
      );
    } catch (error) {
      console.error("Item options error:", error);
      setProductOptions([]);
      Swal.fire("Error", getErrorMessage(error), "error");
    } finally {
      setMasterLoading(false);
    }
  }, [user?.Comp_Code]);

  useEffect(() => {
    loadProductOptions();
  }, [loadProductOptions]);

  // ====================================================
  // LOAD BRANCH/DEPT API
  // ====================================================
  const loadAssetRequestDetails = useCallback(async () => {
    if (!user?.Comp_Code) return;
    try {
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Purchase/AssetRequestPoNumber`,
        { EmpCode: user?.EMPCODE },
        { headers: getHeaders() },
      );

      const result = res.data?.Data || res.data?.data || res.data;

      if (result) {
        if (Array.isArray(result.Department)) {
          setDepartmentOptions(
            result.Department.map((item: any) => ({
              value: String(item.value || item.DEPARTMENT_ID || item.id),
              label: String(item.label || item.DEPARTMENT_NAME || item.name),
            })),
          );
        }

        if (Array.isArray(result.Branches)) {
          setBranchOptions(
            result.Branches.map((item: any) => ({
              value: String(item.value || item.BRANCH_ID || item.id),
              label: String(item.label || item.BRANCH_NAME || item.name),
            })),
          );
        } else if (Array.isArray(result.Branch)) {
          setBranchOptions(
            result.Branch.map((item: any) => ({
              value: String(item.value || item.BRANCH_ID || item.id),
              label: String(item.label || item.BRANCH_NAME || item.name),
            })),
          );
        }
      }
    } catch (error) {
      console.error("Asset Request Details Error:", error);
    }
  }, [user?.Comp_Code, user?.EMPCODE]);

  useEffect(() => {
    loadAssetRequestDetails();
  }, [loadAssetRequestDetails]);

  // Branch change hone par items reload karein
  useEffect(() => {
    if (branch) {
      loadProducts(branch);
    }
  }, [branch]);

  // ====================================================
  // COMMON INPUT HANDLER
  // ====================================================
  const handleInputChange = (name: string, value: any) => {
    const finalValue = value && typeof value === "object" ? value.value : value;

    if (name === "branch") setBranch(String(finalValue ?? ""));
    if (name === "department") setDepartment(String(finalValue ?? ""));
    if (name === "recipe") handleRecipeChange(String(finalValue ?? ""));
    if (name === "recipeQuantity")
      handleRecipeQuantity(String(finalValue ?? ""));
    if (name === "entryDate") setEntryDate(String(finalValue ?? ""));
    if (name === "search") setSearch(String(finalValue ?? ""));
    if (name === "customFrom") setCustomFrom(String(finalValue ?? ""));
    if (name === "customTo") setCustomTo(String(finalValue ?? ""));
  };

  // ====================================================
  // ROW MANAGEMENT (Item Select Logic)
  // ====================================================
  const addRow = () => setRows((prev) => [...prev, makeRow()]);
  const removeRow = (id: string) =>
    setRows((prev) =>
      prev.length === 1 ? [makeRow()] : prev.filter((row) => row.id !== id),
    );

  const updateRow = (
    id: string,
    field: keyof ConsumptionRow,
    value: string | number,
  ) => {
    setRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row)),
    );
  };

  // Jab dropdown se item select ho
  const handleItemChange = async (rowId: string, value: any) => {
    const itemCode =
      value && typeof value === "object"
        ? String(value.value ?? "")
        : String(value ?? "");

    const selectedItem = productOptions.find(
      (item) => String(item.value) === itemCode,
    );

    const stockItem = items.find((i) => String(i.UTD) === itemCode);

    setRows((prev) =>
      prev.map((row) =>
        row.id === rowId
          ? {
              ...row,
              itemCode,
              itemName: selectedItem?.label || "",
              uom: selectedItem?.uom?.trim() || "",
              available: null,
              category: stockItem?.Category_Name || "",
              subCategory: stockItem?.Subcategory_Name || "",
            }
          : row,
      ),
    );

    if (!itemCode || !user?.Comp_Code) return;

    try {
      const stockRes = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Purchase/getPurchaseStockView`,
        {
          ITEM_CODE: itemCode,
          LOC_CODE: user?.branch || null,
        },
        { headers: getHeaders() },
      );

      const stockRows = Array.isArray(stockRes.data?.Data)
        ? stockRes.data.Data
        : stockRes.data?.Data
          ? [stockRes.data.Data]
          : [];
      const matched = stockRows[0];
      if (matched) {
        setRows((prev) =>
          prev.map((row) =>
            row.id === rowId
              ? {
                  ...row,
                  available: Number(matched.AVAILABLE_STOCK ?? 0),
                  category: row.category || matched.CATEGORY_NAME || "",
                  subCategory: row.subCategory || matched.SUB_CATEGORY_NAME || "",
                }
              : row,
          ),
        );
      }
    } catch (err) {
      console.error("Stock fetch error:", err);
    }
  };

  // ====================================================
  // BOM RECIPE DETAILS
  // ====================================================

  const handleRecipeChange = async (value: string) => {
    setRecipe(value);
    if (!value) {
      setRecipeQuantity("");
      setRows([makeRow()]);
      return;
    }
  };

  const handleRecipeQuantity = (value: string) => {
    setRecipeQuantity(value);
  };

  // ====================================================
  // VALIDATION & SAVE
  // ====================================================
  const validateForm = () => {
    if (!entryDate) {
      Swal.fire("Required", "Please select entry date.", "warning");
      return false;
    }
    if (!branch) {
      Swal.fire("Required", "Please select branch.", "warning");
      return false;
    }
    if (!department) {
      Swal.fire("Required", "Please select department.", "warning");
      return false;
    }

    const validRows = rows.filter((row) => row.itemCode);
    if (!validRows.length) {
      Swal.fire("Required", "Please select at least one item.", "warning");
      return false;
    }

    for (const row of validRows) {
      if (!row.quantity || Number(row.quantity) <= 0) {
        Swal.fire(
          "Invalid quantity",
          "Please enter valid quantity.",
          "warning",
        );
        return false;
      }
      if (
        row.available !== null &&
        Number(row.quantity) > Number(row.available)
      ) {
        Swal.fire(
          "Insufficient stock",
          `${row.itemName}: Available stock is ${row.available}.`,
          "warning",
        );
        return false;
      }
    }
    // ek hi item kai rows me ho to backend quantity jod kar stock check karta hai
    const totals = new Map<
      string,
      { name: string; qty: number; stock: number }
    >();
    for (const row of validRows) {
      const cur = totals.get(row.itemCode) || {
        name: row.itemName,
        qty: 0,
        stock: row.available === null ? Infinity : Number(row.available),
      };
      cur.qty += Number(row.quantity);
      totals.set(row.itemCode, cur);
    }
    for (const total of totals.values()) {
      if (total.qty > total.stock) {
        Swal.fire(
          "Insufficient stock",
          `${total.name}: Available stock is ${total.stock}, requested quantity ${total.qty}.`,
          "warning",
        );
        return false;
      }
    }

    return true;
  };

  const saveConsumption = async () => {
    if (saving) return;
    if (!validateForm()) return;

    const headers = getHeaders();
    if (!headers.name) {
      Swal.fire(
        "Required",
        "User name missing. Please login again.",
        "warning",
      );
      return;
    }

    const validRows = rows.filter((row) => row.itemCode);

    const payload = {
      Date: entryDate,
      Location: branch,
      Department: department,
      Items: validRows.map((row) => ({
        Asset_Product: row.itemCode, // Asset_Product.UTD
        Quantity: Number(row.quantity),
        UOM: row.uom && row.uom !== "—" ? row.uom : null,
        Purpose: row.note.trim() || null,
      })),
    };

    try {
      setSaving(true);

      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}${SAVE_CONSUMPTION_API}`,
        payload,
        { headers },
      );

      if (response.data?.Status === false) {
        throw new Error(response.data?.Message || "Unable to save consumption");
      }

      loadEntries();

      await Swal.fire({
        icon: "success",
        title: "Consumption saved",
        text: "Item consumption saved successfully.",
        confirmButtonText: "OK",
      });

      // form reset + stock dobara laao (available qty kam ho chuki hai)
      setRows([makeRow()]);
      setEntryDate(today());
      await loadProducts(branch);
    } catch (error) {
      console.error("Save consumption error:", error);
      Swal.fire("Not saved", getErrorMessage(error), "error");
    } finally {
      setSaving(false);
    }
  };

  // ====================================================
  // HISTORY
  // ====================================================
  const loadEntries = useCallback(async () => {
    if (!user?.Comp_Code) return;
    try {
      setLoading(true);
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}${VIEW_CONSUMPTION_API}`,
        {},
        { headers: getHeaders() },
      );

      if (response.data?.Status === false) {
        throw new Error(response.data?.Message || "Unable to load entries");
      }

      const data: any[] = Array.isArray(response.data?.Data)
        ? response.data.Data
        : [];

      setEntries(
        data.map((e) => {
          const branchVal = e.Branch ?? e.LOCATION ?? e.Location ?? "";
          return {
            TRAN_ID: e.TRAN_ID ?? e.tran_id,
            DATE: e.Date || e.DATE || e.ConsumptionDate || "",
            LOCATION: String(branchVal),
            BRANCH_NAME:
              e.BRANCH_NAME ||
              branches.find((b) => String(b.value) === String(branchVal))?.label ||
              (branchVal ? String(branchVal) : "-"),
            DEPARTMENT: String(e.Department ?? e.DEPARTMENT ?? ""),
            ITEMS_USED: (e.ITEMS || e.Items || [])
              .map(
                (i: any) =>
                  `${i.ITEM_NAME || i.ItemName || i.ITEM_CODE || i.Asset_Product} × ${i.QUANTITY ?? i.Quantity ?? 0}${
                    i.UOM ? ` ${i.UOM}` : ""
                  }`,
              )
              .join(", "),
            EMP_NAME: e.By || e.CREATED_BY || e.Created_By || "",
          };
        }),
      );
    } catch (error) {
      console.error("Consumption entries error:", error);
      Swal.fire("Error", getErrorMessage(error), "error");
    } finally {
      setLoading(false);
    }
  }, [user?.Comp_Code, user?.name]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  const filteredEntries = (() => {
    const iso = (d: Date) =>
      [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, "0"),
        String(d.getDate()).padStart(2, "0"),
      ].join("-");

    const end = new Date();
    const start = new Date();
    if (datePreset === "Last 2 days") start.setDate(start.getDate() - 1);
    if (datePreset === "Last 7 days") start.setDate(start.getDate() - 6);
    if (datePreset === "Last 1 month") start.setMonth(start.getMonth() - 1);
    if (datePreset === "Last 3 months") start.setMonth(start.getMonth() - 3);

    const text = search.trim().toLowerCase();

    // API me branch / department ki id aati hai, naam dropdown se
    const nameOf = (options: Option[], id?: string) =>
      options.find((o) => o.value === id)?.label || id || "-";
    const named = entries.map((e) => ({
      ...e,
      BRANCH_NAME: nameOf(branchOptions, e.LOCATION),
      DEPARTMENT_NAME: nameOf(departmentOptions, e.DEPARTMENT),
    }));

    return named.filter((entry) => {
      const date = String(entry.DATE || "").slice(0, 10);

      if (
        text &&
        !`${entry.BRANCH_NAME} ${entry.DEPARTMENT_NAME} ${entry.ITEMS_USED} ${entry.EMP_NAME}`
          .toLowerCase()
          .includes(text)
      ) {
        return false;
      }

      if (datePreset === "Custom") {
        return (
          (!customFrom || date >= customFrom) && (!customTo || date <= customTo)
        );
      }

      if (datePreset !== "All dates") {
        return date >= iso(start) && date <= iso(end);
      }

      return true;
    });
  })();

  const datePresets = [
    "All dates",
    "Today",
    "Last 2 days",
    "Last 7 days",
    "Last 1 month",
    "Last 3 months",
    "Custom",
  ];

  const historyColumns = useMemo(
    () => [
      {
        Header: "Date",
        accessor: "DATE",
        Cell: ({ value }: any) => (
          <span className="whitespace-nowrap">{formatDate(value)}</span>
        ),
      },
      { Header: "Branch", accessor: "BRANCH_NAME" },
      { Header: "Department", accessor: "DEPARTMENT_NAME" },
      {
        Header: "Items Used",
        accessor: "ITEMS_USED",
        Cell: ({ value }: any) => (
          <div className="max-w-[400px] whitespace-normal text-sm text-[#475569] dark:text-neutral-300">
            {value || "-"}
          </div>
        ),
      },
      { Header: "By", accessor: "EMP_NAME" },
    ],
    [],
  );

  // Dropdown Options for Table
  const itemOptions = useMemo(
    () =>
      productOptions.map((item) => ({
        value: String(item.value),
        label: item.label,
        uom: item.uom || "",
      })),
    [productOptions],
  );

  // ====================================================
  // EXPORT EXCEL (CSV) — Entry No. nahi
  // ====================================================
  const exportExcel = () => {
    const headers = ["Date", "Branch", "Department", "Items Used", "By"];
    const cell = (v: any) => {
      let text = String(v ?? "");
      if (/^[=+\-@]/.test(text)) text = `'${text}`;
      return `"${text.replace(/"/g, '""')}"`;
    };
    const rowsCsv = filteredEntries.map((e) => [
      formatDate(e.DATE),
      e.BRANCH_NAME || "-",
      e.DEPARTMENT_NAME || "-",
      e.ITEMS_USED || "-",
      e.EMP_NAME || "-",
    ]);
    const csv = [headers, ...rowsCsv]
      .map((r) => r.map(cell).join(","))
      .join("\r\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `item-consumption-${today()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // ====================================================
  // PRINT HISTORY — sirf table, Entry No. ke bina
  // ====================================================
  const printHistory = () => {
    const headers = ["Date", "Branch", "Department", "Items Used", "By"];
    const rowsPrint = filteredEntries.map((e) => [
      formatDate(e.DATE),
      e.BRANCH_NAME || "-",
      e.DEPARTMENT_NAME || "-",
      e.ITEMS_USED || "-",
      e.EMP_NAME || "-",
    ]);

    printTable(
      user?.Comp_Name || "",
      "Item Consumption",
      headers,
      rowsPrint,
      `Total entries: ${filteredEntries.length} · ${datePreset}`,
    );
  };

  // ====================================================
  // UI
  // ====================================================
  return (
    <div className="min-h-screen p-3 font-sans sm:p-5 lg:p-6 bg-[#F4F6FA] dark:bg-black transition-colors">
      {/* PAGE HEADER */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#E8EFF8] dark:bg-[#1a2332]">
          <Package size={25} className="text-[#1E4E8C] dark:text-blue-400" />
        </div>

        <div>
          <h1 className="text-[25px] font-bold text-[#1F2937] dark:text-white">
            Item Consumption
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-neutral-400">
            Note what was used – tea, milk, stationery, anything. This keeps
            stock correct and powers suggested orders.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.history.back()}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-[#D1D5DB] bg-white px-5 text-sm font-semibold text-[#374151] transition hover:bg-gray-50 sm:ml-auto dark:border-[#404040] dark:bg-[#171717] dark:text-[#E5E5E5] dark:hover:bg-[#262626]"
        >
          <ArrowLeft size={17} />
          Back
        </button>
      </div>

      {/* SECTION 1: ENTRY DETAILS */}
      <SectionCard>
        <SectionHeading number={1} title="Entry details" />

        <div className="grid grid-cols-1 gap-5 p-5 md:grid-cols-2 xl:grid-cols-4">
          <Ainput
            title="Date"
            name="entryDate"
            type="date"
            value={entryDate}
            required={true}
            handleInputChange={handleInputChange}
          />

          <div className="relative w-full overflow-visible z-[100]">
            <SelectSearch
              title="Branch"
              redlabel="*"
              name="branch"
              options={branchOptions}
              selectedValue={branch}
              handleInputChange={handleInputChange}
              placeholder="Select Branch"
            />
          </div>

          <div className="relative w-full overflow-visible z-[90]">
            <SelectSearch
              title="Department"
              redlabel="*"
              name="department"
              options={departmentOptions}
              selectedValue={department}
              handleInputChange={handleInputChange}
              placeholder="Select Department"
            />
          </div>
        </div>

        {activeTab === "bom" && (
          <div className="grid grid-cols-1 gap-5 border-t border-[#E9EDF2] p-5 dark:border-neutral-800 md:grid-cols-2">
            <div className="relative w-full overflow-visible z-[80]">
              <SelectSearch
                title="Recipe "
                redlabel="*"
                options={recipes}
                name="recipe"
                selectedValue={recipe}
                handleInputChange={handleInputChange}
                placeholder="Select recipe"
              />
              <p className="mt-2 text-xs text-[#94A3B8] dark:text-neutral-500">
                Recipes are maintained in Vendors → Reordering & Recipes.
              </p>
            </div>
            <Ainput
              title="How many made? *"
              name="recipeQuantity"
              type="number"
              value={recipeQuantity}
              handleInputChange={handleInputChange}
              placeholder="e.g. 80"
            />
          </div>
        )}
      </SectionCard>

      {/* SECTION 2: ITEMS USED */}
      <SectionCard>
        <SectionHeading
          number={2}
          title="Items used"
          subtitle={
            activeTab === "item"
              ? "Pick the item and the quantity used."
              : "Quantities are calculated from the recipe – you can still adjust them."
          }
          right={
            <div className="flex items-center gap-2">
              <OutlineButton onClick={addRow}>
                <Plus size={17} /> Add item
              </OutlineButton>
            </div>
          }
        />

        <div className="w-full p-4">
          {/* Desktop Header */}
          <div className="hidden lg:grid grid-cols-[40px_minmax(0,2.5fr)_minmax(100px,0.8fr)_minmax(120px,1fr)_80px_minmax(180px,1.5fr)_40px] items-center gap-4 rounded-t-lg bg-[#F0F3F8] px-4 py-4 text-[12px] font-bold uppercase tracking-wide text-[#475569] dark:bg-[#141414] dark:text-neutral-400">
            <div>#</div>
            <div>Item</div>
            <div>Available</div>
            <div>Quantity Used</div>
            <div>UOM</div>
            <div>Purpose / Note</div>
            <div></div>
          </div>

          {/* Rows */}
          <div className="overflow-visible rounded-b-lg border border-[#EDF0F4] dark:border-neutral-800">
            {rows.map((row, index) => (
              <div
                key={row.id}
                className="grid grid-cols-1 gap-3 border-b border-[#EDF0F4] p-4 last:border-0 dark:border-neutral-800 lg:grid-cols-[40px_minmax(0,2.5fr)_minmax(100px,0.8fr)_minmax(120px,1fr)_80px_minmax(180px,1.5fr)_40px] lg:items-center lg:gap-4 lg:px-4 lg:py-3"
              >
                {/* Index */}
                <div className="hidden text-sm font-medium text-[#475569] dark:text-neutral-300 lg:block">
                  {index + 1}
                </div>

                <div className="text-xs font-semibold text-[#64748B] dark:text-neutral-400 lg:hidden">
                  Item {index + 1}
                </div>

                {/* Item Select */}
                <div className="w-full min-w-0">
                  <span className="mb-1 block text-xs font-medium text-[#64748B] dark:text-neutral-400 lg:hidden">
                    Item
                  </span>

                  <SelectSearch
                    title=""
                    options={itemOptions}
                    name={`item_${row.id}`}
                    selectedValue={row.itemCode}
                    handleInputChange={(_, value) =>
                      handleItemChange(row.id, value)
                    }
                    placeholder="Select item"
                  />
                </div>

                {/* Available */}
                <div className="flex min-h-[42px] items-center justify-between text-sm font-semibold text-[#374151] dark:text-neutral-200 lg:justify-start">
                  <span className="text-xs font-normal text-[#64748B] dark:text-neutral-400 lg:hidden">
                    Available:
                  </span>

                  {row.itemCode && row.available !== null ? (
                    <span className="inline-flex whitespace-nowrap rounded-md bg-red-100 px-2.5 py-1 text-xs font-semibold text-red-800 dark:bg-red-950/40 dark:text-red-300">
                      {Number(row.available).toLocaleString()}
                    </span>
                  ) : (
                    "—"
                  )}
                </div>

                {/* Quantity Used */}
                <div className="w-full min-w-0">
                  <span className="mb-1 block text-xs font-medium text-[#64748B] dark:text-neutral-400 lg:hidden">
                    Quantity Used
                  </span>

                  <Ainput
                    title=""
                    name={`quantity_${row.id}`}
                    type="number"
                    value={row.quantity}
                    handleInputChange={(_, value) =>
                      updateRow(row.id, "quantity", String(value ?? ""))
                    }
                    placeholder="0"
                  />
                </div>

                {/* UOM */}
                <div className="flex min-h-[42px] items-center justify-between text-sm text-[#475569] dark:text-neutral-300 lg:justify-start">
                  <span className="text-xs font-normal text-[#64748B] dark:text-neutral-400 lg:hidden">
                    UOM:
                  </span>
                  {row.uom || "—"}
                </div>

                {/* Purpose / Note */}
                <div className="w-full min-w-0">
                  <span className="mb-1 block text-xs font-medium text-[#64748B] dark:text-neutral-400 lg:hidden">
                    Purpose / Note
                  </span>

                  <Ainput
                    title=""
                    name={`note_${row.id}`}
                    value={row.note}
                    handleInputChange={(_, value) =>
                      updateRow(row.id, "note", String(value ?? ""))
                    }
                    placeholder="e.g. Pantry – morning tea"
                    className="w-full"
                  />
                </div>

                {/* Remove */}
                <div className="flex justify-end pt-2 lg:justify-center lg:pt-0">
                  <button
                    type="button"
                    onClick={() => removeRow(row.id)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#DC2626] transition hover:bg-[#FEF2F2] dark:hover:bg-red-950/40"
                    title="Remove item"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {productOptions.length === 0 && !masterLoading && (
          <div className="border-t border-[#EDF0F4] px-5 py-4 text-sm text-[#94A3B8] dark:border-neutral-800 dark:text-neutral-500">
            No items found.
          </div>
        )}

        {masterLoading && (
          <div className="border-t border-[#EDF0F4] px-5 py-4 text-sm text-[#94A3B8] dark:border-neutral-800 dark:text-neutral-500">
            Loading items...
          </div>
        )}
      </SectionCard>

      {/* SAVE BUTTON */}
      <div className="mb-8 flex justify-end">
        <PrimaryButton
          onClick={saveConsumption}
          disabled={saving}
          className="w-full sm:w-auto min-w-[220px]"
        >
          {saving ? (
            <>
              <RefreshCw size={17} className="animate-spin" /> Saving...
            </>
          ) : (
            <>
              <Check size={19} /> Save Consumption
            </>
          )}
        </PrimaryButton>
      </div>

      {/* SECTION 3: CONSUMPTION HISTORY */}
      <SectionCard>
        <div className="flex flex-col justify-between gap-3 border-b border-[#E9EDF2] px-5 py-5 dark:border-neutral-800 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <ClipboardList
                size={21}
                className="text-[#1E4E8C] dark:text-blue-400"
              />
              <h2 className="text-lg font-bold text-[#1F2937] dark:text-white">
                Consumption entries
              </h2>
            </div>
            <p className="mt-1 text-sm text-[#64748B] dark:text-neutral-400">
              {filteredEntries.length} entries · {datePreset}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <OutlineButton onClick={exportExcel}>
              <FileSpreadsheet size={17} /> Export Excel
            </OutlineButton>
            <OutlineButton onClick={printHistory}>
              <Printer size={17} /> Print
            </OutlineButton>
          </div>
        </div>

        {/* SEARCH AND DATE FILTER */}
        <div className="flex flex-col gap-3 border-b border-[#E9EDF2] p-5 dark:border-neutral-800">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
            <div className="relative w-full xl:max-w-[360px]">
              <Search
                size={18}
                className="absolute left-3 top-1/2 z-10 -translate-y-1/2 text-[#94A3B8] dark:text-neutral-500"
              />
              <Ainput
                title=""
                name="search"
                type="text"
                value={search}
                handleInputChange={handleInputChange}
                placeholder="Search entry, item, department..."
                className="pl-10"
              />
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-1 rounded-xl bg-[#EEF2F7] p-1 dark:bg-[#171717]">
              <CalendarDays
                size={17}
                className="mx-2 shrink-0 text-[#64748B] dark:text-[#A3A3A3]"
              />
              {datePresets.map((preset) => (
                <button
                  type="button"
                  key={preset}
                  onClick={() => setDatePreset(preset)}
                  className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${
                    datePreset === preset
                      ? "bg-white text-[#1E4E8C] shadow-sm dark:bg-[#2563EB] dark:text-[#FFFFFF]"
                      : "text-[#64748B] hover:text-[#1F2937] dark:text-[#A3A3A3] dark:hover:bg-[#262626] dark:hover:text-[#FFFFFF]"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* HISTORY DATATABLE */}
        <div className="p-4 overflow-x-auto dark:text-neutral-200">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 text-sm text-[#64748B] dark:text-neutral-400">
              <RefreshCw size={24} className="mb-3 animate-spin" />
              Loading consumption entries...
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <ClipboardList
                size={38}
                className="mb-3 text-[#CBD5E1] dark:text-neutral-700"
              />
              <p className="font-semibold text-[#475569] dark:text-neutral-300">
                No consumption entries found
              </p>
              <p className="mt-1 text-sm text-[#94A3B8] dark:text-neutral-500">
                Entries will appear here after saving.
              </p>
            </div>
          ) : (
            <DataTable
              columns={historyColumns}
              data={filteredEntries}
              height="450px"
              filterPosition="FilterData"
              numericFilterColumns={[]}
            />
          )}
        </div>

        <div className="border-t border-[#E9EDF2] px-5 py-3 dark:border-neutral-800">
          <p className="text-xs text-[#94A3B8] dark:text-neutral-500">
            Showing {filteredEntries.length} of {entries.length} entries
          </p>
        </div>
      </SectionCard>
    </div>
  );
}