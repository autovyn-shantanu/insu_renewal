"use client";

import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import {
  Plus,
  Search,
  Trash2,
  CalendarDays,
  Upload,
  ArrowLeft,
  Info,
  X,
  Check,
  Eye,
  Printer,
  FileSpreadsheet,
} from "lucide-react";

import { useCurrentUser } from "@/app/hooks/use-current-user";
import DataTable from "@/components/Templates/reactTable";
import Ainput from "@/components/atoms/Input";
import SelectSearch from "@/components/atoms/Select";
import ATextArea from "@/components/atoms/textArea";
import MediumTitle from "@/components/atoms/MediumTitle";

import {
  FormDataProvider,
  useFormData,
  initialPOMst,
  initialPODtl,
  type PO_MST,
  type PO_DTL,
  TRANSACTION_TYPES,
} from "../../Content/FromDataContext";

// ==================================================
// UI-ONLY list row type (not the DB shape)
// ==================================================
type RequestItem = {
  id: number;
  category: string;
  subCategory: string;
  item: string;
  itemName?: string;
  description: string;
  quantity: number | string;
  unitPrice?: number | string;
  hsn?: string;
  uom?: string;
  itemType?: string;
  itemId?: number | string;
  availableQty?: number | string;
};

type PurchaseRequest = {
  id: number;
  prNo: string;
  date: string;
  requestedBy: string;
  department: string;
  items: RequestItem[];
  deliverTo: string;
  deliveryDepartment: string;
  branch: string;
  // DB ids (edit/save ke liye) - name sirf dikhane ke liye hai
  departmentId?: number | null;
  branchId?: number | null;
  deliveryBranchId?: number | null;
  deliveryBranch?: string;
  requestType: string;
  employeeCode?: string;
  status: string;
  waitingWith: string;
  remark: string;
  attachments: File[];
  tranId?: number | string;
  documentPaths: string[];
  levels?: ApprovalLevel[];
};

type ApprovalLevel = {
  level: number;
  approver: string;
  status: string;
  date: string;
  remark: string;
};

// ==================================================
// CONSTANTS
// ==================================================

const statusTabs = [
  { label: "All", value: "All" },
  { label: "Draft", value: "Draft" },
  { label: "Waiting approval", value: "Pending Approval" },
  { label: "On hold", value: "On Hold" },
  { label: "Approved", value: "Approved" },
  { label: "Ordered", value: "Ordered" },
  { label: "Rejected", value: "Rejected" },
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

const requestTypes = ["Employee Wise", "Branch Wise", "Common"];

const requestTypeCode: Record<string, string> = {
  "Employee Wise": "1",
  "Branch Wise": "2",
  Common: "3",
};

const requestTypeByCode: Record<number, string> = {
  1: "Employee Wise",
  2: "Branch Wise",
  3: "Common",
};

const SAVE_API_PATH = "/Purchase/savePRequest";

// ==================================================
// UI CLASS TOKENS (light + pure black dark)
// ==================================================
const PAGE_BG = " w-full min-h-screen bg-[#f4f6fa] dark:!bg-black";
const CARD =
  "w-full min-w-0 rounded-xl bg-white shadow-sm dark:border-[#262626] dark:bg-[#0d0d0d]";
const DIVIDER = "border-[#e5e7eb] dark:border-[#262626]";
const TH =
  "bg-[#eef2f7] text-[11px] font-semibold uppercase text-[#4b5563] dark:bg-[#141414] dark:text-[#a3a3a3] border-none";
const TEXT = "text-[#1f2937] dark:text-white";
const MUTED = "text-[#6b7280] dark:text-[#a3a3a3]";
const ACCENT = "text-[#24558c] dark:text-[#60a5fa]";
const FIELD =
  "w-full rounded-lg border border-[#d1d5db] bg-white px-2 py-2 text-xs text-[#1f2937] outline-none focus:border-[#24558c] disabled:cursor-not-allowed disabled:bg-[#f3f4f6] disabled:text-[#9ca3af] dark:border-[#404040] dark:bg-black dark:text-white dark:focus:border-[#3b82f6] dark:disabled:bg-[#171717] dark:disabled:text-[#737373]";
const BTN_OUTLINE =
  "rounded-lg border border-[#d1d5db] bg-white px-4 py-2 text-xs font-semibold text-[#374151] hover:bg-[#f9fafb] disabled:opacity-50 dark:border-[#404040] dark:bg-black dark:text-[#e5e5e5] dark:hover:bg-[#171717]";
const BTN_PRIMARY =
  "rounded-lg bg-[#24558c] font-semibold text-white hover:bg-[#194575] disabled:opacity-50 dark:bg-[#2563eb] dark:hover:bg-[#3b82f6]";
const MOBILE_LABEL =
  "mb-1 block text-[11px] font-semibold uppercase text-[#6b7280] dark:text-[#a3a3a3] md:hidden";
const ITEM_GRID =
  "md:grid-cols-[40px_1.1fr_1.1fr_1.1fr_1.4fr_90px_36px] md:gap-3";

// ==================================================
// HELPERS
// ==================================================

// SelectSearch kabhi { value, label } object deta hai, kabhi sirf value
const idValue = (v: any) => (v && typeof v === "object" ? v.value : v);

const toIntOrNull = (value: any): number | null => {
  if (value === null || value === undefined || String(value).trim() === "") {
    return null;
  }
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

const labelOf = (list: any[], value: any) =>
  list.find((o: any) => String(o.value) === String(value))?.label ?? null;

const getToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
    2,
    "0",
  )}-${String(d.getDate()).padStart(2, "0")}`;
};

const formatDate = (date: string) => {
  if (!date) return "";
  const d = new Date(date + "T00:00:00");
  return d.toLocaleDateString("en-GB");
};

// SweetAlert ko pure black dark theme dene ke liye
const swalTheme = () => {
  const dark =
    typeof document !== "undefined" &&
    document.documentElement.classList.contains("dark");
  return dark ? { background: "#000000", color: "#e5e7eb" } : {};
};

// backend: 2 = approved, 3 = rejected, 4 = on hold
const DOC_STATUS_LABEL: Record<number, string> = {
  0: "Draft",
  1: "Pending Approval",
  2: "Approved",
  3: "Rejected",
  4: "On Hold",
};

// APPR_1_*, APPR_2_*, APPR_3_* columns ko list banata hai
const getApprovalLevels = (row: any): ApprovalLevel[] =>
  Array.from(
    { length: Math.min(3, Number(row.TOTAL_APPR_LEVELS) || 0) },
    (_, i) => {
      const n = i + 1;
      const code = Number(row[`APPR_${n}_STATUS`]);
      const isCurrent =
        Number(row.DOC_STATUS) === 1 && Number(row.CURRENT_APPR_LEVEL) === n;

      return {
        level: n,
        approver: row[`APPR_${n}_CODE`] || "—",
        status:
          code === 2
            ? "Approved"
            : code === 3
              ? "Rejected"
              : code === 4
                ? "On Hold"
                : isCurrent
                  ? "Pending"
                  : "Waiting",
        date: row[`APPR_${n}_DATE`] || "",
        remark: row[`APPR_${n}_REMARK`] || "",
      };
    },
  );

// SQL GETDATE() local time hai, isliye timezone convert nahi karte
const formatDateTime = (value: string) =>
  value
    ? `${value.slice(0, 10).split("-").reverse().join("/")} ${value.slice(11, 16)}`
    : "—";

// ==================================================
// INNER COMPONENT (uses context)
// ==================================================

// DataTable ko apni theme (light + dark) dene ke liye
const tableCss = `
.pr-table table { width:100% !important; border-collapse:collapse !important; border:0 !important; }
.pr-table thead tr, .pr-table thead th { background:#f1f4f9 !important; }
.pr-table th { color:#3d4659 !important; font-size:11.5px !important; font-weight:600 !important; text-transform:uppercase; text-align:left !important; padding:12px 14px !important; border:0 !important; border-bottom:1px solid #e3e8ef !important; white-space:nowrap; }
.pr-table td { color:#171c2c; font-size:13px !important; text-align:left !important; padding:14px !important; border:0 !important; border-bottom:1px solid #eef1f6 !important; vertical-align:middle; }
.pr-table tbody tr { cursor:pointer; }
.pr-table tbody tr:hover td { background:#f8fafc; }
.dark .pr-table, .dark .pr-table table, .dark .pr-table tbody tr, .dark .pr-table td { background:#000 !important; }
.dark .pr-table thead tr, .dark .pr-table thead th { background:#0d0d0d !important; }
.dark .pr-table th { color:#a3a3a3 !important; border-bottom-color:#262626 !important; }
.dark .pr-table td { color:#e5e5e5 !important; border-bottom-color:#1f1f1f !important; }
.dark .pr-table tbody tr:hover td { background:#0d0d0d !important; }
`;

const PurchaseRequestsInner = () => {
  const user = useCurrentUser();

  const {
    formData,
    setFormData,
    updateMaster,
    updateDetail,
    addDetail,
    removeDetail,
    resetForm,
    loadFormData,
  } = useFormData();

  const [requests, setRequests] = useState<PurchaseRequest[]>([]);
  const [activeTab, setActiveTab] = useState("All");
  const [search, setSearch] = useState("");

  const [datePreset, setDatePreset] = useState("All dates");
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [branchOptions, setBranchOptions] = useState<any[]>([]);
  const [departmentOptions, setDepartmentOptions] =
    useState<any[]>();

  const [categoryOptions, setCategoryOptions] = useState<any[]>([]);
  const [subCategoryOptions, setSubCategoryOptions] = useState<
    Record<string, any[]>
  >({});
  const [uomOptions, setUomOptions] = useState<Record<string, any[]>>({});
  const [itemOptions, setItemOptions] = useState<Record<string, any[]>>({});

  const [employeeOptions, setEmployeeOptions] = useState<any[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const [uploadedFilePaths, setUploadedFilePaths] = useState<(string | null)[]>(
    [],
  );
  const [uploadingFiles, setUploadingFiles] = useState(false);

  const [page, setPage] = useState<"list" | "form" | "view">("list");
  const [selectedRequest, setSelectedRequest] =
    useState<PurchaseRequest | null>(null);

  const apiHeaders = {
    compcode: user?.Comp_Code,
    name: user?.name,
  };

  // --------------------------------------------------
  // ALERT
  // --------------------------------------------------
  const showAlert = (message: string, type: any = "success") => {
    Swal.fire({
      toast: true,
      position: "top-end",
      icon: type,
      title: message,
      showConfirmButton: false,
      timer: 3000,
      timerProgressBar: true,
      ...swalTheme(),
    });
  };

  // --------------------------------------------------
  // PR NUMBER
  // --------------------------------------------------
  const fetchPRNumber = async () => {
    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Purchase/AssetRequestPoNumber`,
        { EmpCode: user?.EMPCODE },
        { headers: apiHeaders },
      );

      const departments = response.data?.Department;

      if (Array.isArray(departments) && departments.length) {
        setDepartmentOptions(departments);
      }

      return {
        prNo: response.data?.PrNumber || "",
        empName: response.data?.EmpName || "",
        departments: Array.isArray(departments) ? departments : [],
      };
    } catch (error) {
      console.error("PR number error:", error);
      showAlert("Unable to generate PR number", "error");
      return { prNo: "", empName: "", departments: [] as any[] };
    }
  };

  // --------------------------------------------------
  // LIST VIEW API
  // --------------------------------------------------
  const getRequests = async (loadedDepartments?: any[]) => {
    if (!user?.Comp_Code) return;

    setLoading(true);

    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Purchase/getPurchaseRequestView`,
        { compcode: user?.Comp_Code },
        { headers: apiHeaders },
      );

      const apiData = response.data?.Data || response.data?.Result || [];

      // API se aaye actual department options use honge
      const departments =
        loadedDepartments?.length > 0 ? loadedDepartments : departmentOptions;

      const list: PurchaseRequest[] = apiData.map((row: any) => {
        let documentPaths: string[] = [];

        try {
          if (row.DOCUMENT_PATH) {
            const paths =
              typeof row.DOCUMENT_PATH === "string"
                ? JSON.parse(row.DOCUMENT_PATH)
                : row.DOCUMENT_PATH;

            documentPaths = Array.isArray(paths)
              ? paths.filter(
                  (path: any) => typeof path === "string" && path.trim() !== "",
                )
              : [];
          }
        } catch (error) {
          console.error("Error parsing DOCUMENT_PATH:", error);
        }

        const departmentName =
          row.DEPARTMENT_NAME || labelOf(departments, row.DEPARTMENT_ID) || "";

        const deliveryBranchName =
          row.DELIVERY_BRANCH_NAME ||
          labelOf(branchOptions, row.DELIVERY_BRANCH_ID) ||
          `BRANCH - ${row.DELIVERY_BRANCH_ID || ""}`;

        return {
          id: Number(row.TRAN_ID) || Math.random(),
          tranId: row.TRAN_ID,
          prNo: row.DOC_NO || "",
          date: row.DOC_DATE || "",
          requestedBy: String(row.REQUESTED_BY || ""),

          department: departmentName,

          items: (row.PO_DTL || []).map((d: any) => ({
            id: d.SR_NO || Math.random(),
            category: String(d.CATEGORY_ID || ""),
            subCategory: String(d.SUB_CATEGORY_ID || ""),
            item: d.ITEM_CODE || "",
            itemName: d.ITEM_NAME || d.CATEGORY_NAME || "",
            description: d.ITEM_DESC || d.OTHER_ITEM || "",
            quantity: d.REQUEST_QTY || 1,
            unitPrice: d.RATE || 0,
            hsn: d.HSN_CODE || "",
            uom: d.UOM || "",
            itemType: d.ITEM_TYPE || "",
            itemId: d.ITEM_ID || "",
            availableQty: d.AVAILABLE_STOCK || 0,
          })),

          deliverTo: deliveryBranchName,
          deliveryDepartment: departmentName,

          branch:
            row.BRANCH_NAME ||
            labelOf(branchOptions, row.BRANCH_ID) ||
            (String(row.BRANCH_ID) === String(row.DELIVERY_BRANCH_ID)
              ? deliveryBranchName
              : ""),

          deliveryBranch: deliveryBranchName,

          departmentId: toIntOrNull(row.DEPARTMENT_ID),
          branchId: toIntOrNull(row.BRANCH_ID),
          deliveryBranchId: toIntOrNull(row.DELIVERY_BRANCH_ID),

          requestType:
            requestTypeByCode[Number(row.REQUEST_TYPE)] || "Branch Wise",

          employeeCode: row.FOR_EMPLOYEE ? String(row.FOR_EMPLOYEE) : "",

          status:
            DOC_STATUS_LABEL[Number(row.DOC_STATUS)] || "Pending Approval",

          waitingWith: row.NEXT_LEVEL_APPR_CODE || "—",
          levels: getApprovalLevels(row),

          remark: row.REMARK || "",
          attachments: [],
          documentPaths,
        };
      });

      setRequests(list);
    } catch (error: any) {
      console.error("Purchase request list error:", error);
      showAlert("Unable to load purchase requests", "error");
    } finally {
      setLoading(false);
    }
  };

  const viewRequestAttachments = (request: PurchaseRequest) => {
    const paths = request.documentPaths || [];

    if (!paths.length) {
      showAlert("No attachments available for this request", "info");
      return;
    }

    const urls = paths.map((path) => {
      if (/^https?:\/\//i.test(path)) return path;

      return `https://erp.autovyn.com/backend/fetch?filePath=${encodeURIComponent(path)}`;
    });

    const imageExtensions = /\.(jpg|jpeg|png|gif|webp|bmp|svg)(\?.*)?$/i;

    const images = urls.filter((url) => imageExtensions.test(url));
    const otherFiles = urls.filter((url) => !imageExtensions.test(url));

    Swal.fire({
      title: `Attachments - ${request.prNo}`,
      width: "850px",
      showCloseButton: true,
      showConfirmButton: false,
      ...swalTheme(),
      html: `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;text-align:left;">
        ${images
          .map(
            (url, index) => `
              <a href="${url}" target="_blank" rel="noopener noreferrer">
                <img
                  src="${url}"
                  alt="Attachment ${index + 1}"
                  style="width:100%;height:180px;object-fit:contain;border:1px solid #ddd;border-radius:8px;padding:5px;background:#fff;"
                />
              </a>
            `,
          )
          .join("")}

        ${otherFiles
          .map(
            (url, index) => `
              <a href="${url}" target="_blank" rel="noopener noreferrer"
                style="display:block;padding:14px;border:1px solid #ddd;border-radius:8px;color:#5b9be0;word-break:break-all;">
                View Document ${index + 1}
              </a>
            `,
          )
          .join("")}
      </div>
    `,
    });
  };

  // --------------------------------------------------
  // BRANCH
  // --------------------------------------------------
  const getBranches = async () => {
    if (!user?.Comp_Code) return;
    try {
      setBranchOptions(
        user?.branch
          ? [{ value: String(user.branch), label: "Current Branch" }]
          : [],
      );
    } catch (error) {
      console.error("Branch loading error:", error);
    }
  };

  // --------------------------------------------------
  // ASSET CATEGORY
  // --------------------------------------------------
  const getAssetCategories = async () => {
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Purchase/PurchaseEntryAsset`,
        {},
        { headers: apiHeaders },
      );
      setCategoryOptions(Array.isArray(result.data) ? result.data : []);
    } catch (error) {
      console.error("Asset category error:", error);
      setCategoryOptions([]);
    }
  };

  useEffect(() => {
    if (!user?.Comp_Code) return;

    const initializePage = async () => {
      // Pehle department options load honge
      const { departments } = await fetchPRNumber();

      // Uske baad request list load hogi
      await Promise.all([
        getRequests(departments),
        getBranches(),
        getAssetCategories(),
      ]);
    };

    initializePage();
  }, [user?.Comp_Code]);

  // --------------------------------------------------
  // EMPLOYEE LIST
  // --------------------------------------------------
  const FIND_MASTER_URL = `${process.env.NEXT_PUBLIC_URL}/Tvicm/findMasters`;
  const FIND_MASTER_BODY = { multi_loc: 1, DMSMode: true };

  const getEmployeeList = async () => {
    if (!user?.Comp_Code) return;

    try {
      const response = await axios.post(FIND_MASTER_URL, FIND_MASTER_BODY, {
        headers: apiHeaders,
      });

      const findSaleExecutive = (obj: any): any[] => {
        if (!obj || typeof obj !== "object") return [];
        if (Array.isArray(obj)) {
          for (const item of obj) {
            const result = findSaleExecutive(item);
            if (result.length) return result;
          }
          return [];
        }
        for (const key of Object.keys(obj)) {
          if (key.toLowerCase() === "saleexcutivename") {
            const value = obj[key];
            return Array.isArray(value) ? value.flat(Infinity) : [];
          }
        }
        for (const key of Object.keys(obj)) {
          const result = findSaleExecutive(obj[key]);
          if (result.length) return result;
        }
        return [];
      };

      const employeeList = findSaleExecutive(response.data);

      const formattedOptions = employeeList
        .filter(
          (item: any) =>
            item?.value !== undefined &&
            item?.value !== null &&
            String(item.value).trim() !== "",
        )
        .map((item: any) => ({
          value: String(item.value).trim(),
          label: String(item.label || item.value).trim(),
        }));

      setEmployeeOptions(formattedOptions);

      const findListByKey = (obj: any, test: (k: string) => boolean): any[] => {
        if (!obj || typeof obj !== "object") return [];
        if (Array.isArray(obj)) {
          for (const item of obj) {
            const result = findListByKey(item, test);
            if (result.length) return result;
          }
          return [];
        }
        for (const key of Object.keys(obj)) {
          if (test(key) && Array.isArray(obj[key])) {
            return obj[key].flat(Infinity);
          }
        }
        for (const key of Object.keys(obj)) {
          const result = findListByKey(obj[key], test);
          if (result.length) return result;
        }
        return [];
      };

      const branchList = findListByKey(response.data, (k) => /^branch/i.test(k))
        .filter(
          (item: any) =>
            item?.value !== undefined &&
            item?.value !== null &&
            String(item.value).trim() !== "",
        )
        .map((item: any) => ({
          value: String(item.value).trim(),
          label: String(item.label || item.value).trim(),
        }));

      if (branchList.length) {
        setBranchOptions(branchList);
      }
    } catch (error) {
      console.error("Employee list error:", error);
      setEmployeeOptions([]);
    }
  };

  useEffect(() => {
    if (user?.Comp_Code) {
      getEmployeeList();
    }
  }, [user?.Comp_Code]);

  // --------------------------------------------------
  // EMPLOYEE DETAILS (informational)
  // --------------------------------------------------
  useEffect(() => {
    const code = formData.PO_MST.FOR_EMPLOYEE;

    if (!code || Number(formData.PO_MST.REQUEST_TYPE) !== 1) {
      return;
    }

    const fetchEmployee = async () => {
      try {
        await axios.post(
          `${process.env.NEXT_PUBLIC_URL}/Purchase/EmployeeData`,
          { EmpCode: code },
          { headers: { ...apiHeaders, token: user?.email } },
        );
      } catch (error) {
        console.error("Employee data error:", error);
      }
    };

    fetchEmployee();
  }, [formData.PO_MST.FOR_EMPLOYEE, formData.PO_MST.REQUEST_TYPE]);

  // --------------------------------------------------
  // SUB CATEGORY + UOM
  // --------------------------------------------------
  const loadSubCategories = async (category: string): Promise<any[]> => {
    if (!category) return [];
    if (subCategoryOptions[category]) return subCategoryOptions[category];

    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Purchase/paymentmode`,
        {
          branch: user?.branch,
          asset: category,
          Location1: user?.branch,
        },
        { headers: apiHeaders },
      );

      const responseData = result.data;

      const subs = Array.isArray(responseData?.AssetSubcategory)
        ? responseData.AssetSubcategory.map((item: any) => ({
            ...item,
            value: String(item.value),
            label: String(item.label || ""),
          }))
        : [];

      const uoms = Array.isArray(responseData?.UOM) ? responseData.UOM : [];

      const branches = Array.isArray(responseData?.branch)
        ? responseData.branch.map((item: any) => ({
            value: String(item.value),
            label: String(item.label || ""),
          }))
        : [];

      if (branches.length > 0) {
        setBranchOptions(branches);
      }

      setSubCategoryOptions((prev) => ({ ...prev, [category]: subs }));
      setUomOptions((prev) => ({ ...prev, [category]: uoms }));

      return subs;
    } catch (error) {
      console.error("Paymentmode API error:", error);
      setSubCategoryOptions((prev) => ({ ...prev, [category]: [] }));
      return [];
    }
  };

  // --------------------------------------------------
  // ITEMS
  // --------------------------------------------------
  const fetchItemsBySubCategory = async (subCategory: string) => {
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Purchase/FindItems`,
        { SubCategory: subCategory, Location: user?.branch },
        { headers: apiHeaders },
      );

      return (Array.isArray(result.data) ? result.data : []).map(
        (row: any) => ({ ...row, _subCategory: subCategory }),
      );
    } catch (error) {
      console.error("Items error:", error);
      return [];
    }
  };

  const loadItems = async (category: string, subCategory: string) => {
    if (!category) return;

    const key = `${category}|${subCategory || ""}`;
    if (itemOptions[key]) return;

    let rows: any[] = [];

    if (subCategory) {
      rows = await fetchItemsBySubCategory(subCategory);
    } else {
      const subs = await loadSubCategories(category);
      const results = await Promise.all(
        subs.map((s: any) => fetchItemsBySubCategory(s.value)),
      );
      rows = results.flat();
    }

    setItemOptions((prev) => ({
      ...prev,
      [key]: rows.map((row: any) => ({
        value: String(row.Product_Code ?? ""),
        label: row.Name || row.Item_Description || row.Product_Code,
        raw: row,
      })),
    }));
  };

  // --------------------------------------------------
  // REQUEST TYPE CHANGE
  // --------------------------------------------------
  const handleRequestTypeChange = (type: string) => {
    updateMaster("REQUEST_TYPE", toIntOrNull(requestTypeCode[type]));
    updateMaster("FOR_EMPLOYEE", null);
  };

  // --------------------------------------------------
  // OPEN NEW REQUEST
  // --------------------------------------------------
  const openNewRequest = async () => {
    setLoading(true);
    const { prNo, empName, departments } = await fetchPRNumber();
    setLoading(false);

    if (!prNo) return;

    const master = initialPOMst();
    master.DOC_NO = prNo;
    master.DOC_DATE = getToday();
    master.TRAN_TYPE = 1;
    master.REQUEST_TYPE = 2; // Branch Wise default
    master.REQUESTED_BY = user?.EMPCODE ? String(user.EMPCODE) : null;
    master.BRANCH_ID = toIntOrNull(user?.branch);
    master.DELIVERY_BRANCH_ID = toIntOrNull(user?.branch);
    master.LOC_CODE = toIntOrNull(user?.branch);
    master.CREATED_BY = user?.name || null;

    if (departments.length) {
      master.DEPARTMENT_ID = toIntOrNull(departments[0]?.value);
    }

    if (empName) {
      master.REQUESTED_BY = user?.EMPCODE ? String(user.EMPCODE) : null;
    }

    setFormData({
      PO_MST: master,
      PO_DTL: [initialPODtl(1, user?.name || null)],
    });
    setSelectedFiles([]);
    setUploadedFilePaths([]);
    setEditingId(null);
    setSelectedFiles([]);
    setPage("form");
  };

  // --------------------------------------------------
  // EDIT REQUEST
  // --------------------------------------------------
  const openEditRequest = (request: PurchaseRequest) => {
    setEditingId(request.id);
    setSelectedFiles(request.attachments || []);

    const master: PO_MST = {
      ...initialPOMst(),
      DOC_NO: request.prNo,
      DOC_DATE: request.date,
      REQUESTED_BY: request.requestedBy,
      DEPARTMENT_ID: request.departmentId ?? null,
      BRANCH_ID: request.branchId ?? null,
      DELIVERY_BRANCH_ID: request.deliveryBranchId ?? request.branchId ?? null,
      REQUEST_TYPE: toIntOrNull(requestTypeCode[request.requestType]),
      FOR_EMPLOYEE: request.employeeCode || null,
      REMARK: request.remark || null,
      TRAN_ID: request.tranId ? Number(request.tranId) : null,
    };

    const details: PO_DTL[] = request.items.map((it, i) => ({
      ...initialPODtl(i + 1, user?.name || null),
      CATEGORY_ID: toIntOrNull(it.category),
      SUB_CATEGORY_ID: toIntOrNull(it.subCategory),
      ITEM_ID: toIntOrNull(it.itemId),
      ITEM_CODE: it.item || null,
      ITEM_NAME: it.itemName || null,
      ITEM_DESC: it.description || null,
      REQUEST_QTY: Number(it.quantity) || 1,
      RATE: Number(it.unitPrice) || 0,
      ESTIMATED_RATE: Number(it.unitPrice) || 0,
      HSN_CODE: it.hsn || null,
      UOM: it.uom || null,
      ITEM_TYPE: it.itemType || null,
      AVAILABLE_STOCK: Number(it.availableQty) || 0,
    }));

    loadFormData({ PO_MST: master, PO_DTL: details });

    request.items.forEach((it) => {
      if (it.category) {
        loadSubCategories(it.category);
        loadItems(it.category, it.subCategory);
      }
    });

    setPage("form");
  };

  // --------------------------------------------------
  // HANDLERS
  // --------------------------------------------------
  const handleCategoryChange = async (index: number, category: string) => {
    updateDetail(index, "CATEGORY_ID", toIntOrNull(category));
    updateDetail(index, "CATEGORY_NAME", labelOf(categoryOptions, category));
    updateDetail(index, "SUB_CATEGORY_ID", null);
    updateDetail(index, "SUB_CATEGORY_NAME", null);
    updateDetail(index, "ITEM_ID", null);
    updateDetail(index, "ITEM_CODE", null);
    updateDetail(index, "ITEM_NAME", null);
    updateDetail(index, "ITEM_DESC", null);
    updateDetail(index, "ITEM_TYPE", null);
    updateDetail(index, "HSN_CODE", null);
    updateDetail(index, "UOM", null);
    updateDetail(index, "AVAILABLE_STOCK", 0);

    if (category) {
      await loadSubCategories(category);
      await loadItems(category, "");
    }
  };

  const handleSubCategoryChange = async (
    index: number,
    category: string,
    subCategory: string,
  ) => {
    updateDetail(index, "SUB_CATEGORY_ID", toIntOrNull(subCategory));
    updateDetail(
      index,
      "SUB_CATEGORY_NAME",
      labelOf(subCategoryOptions[category] || [], subCategory),
    );
    updateDetail(index, "ITEM_ID", null);
    updateDetail(index, "ITEM_CODE", null);
    updateDetail(index, "ITEM_NAME", null);
    updateDetail(index, "ITEM_DESC", null);
    updateDetail(index, "ITEM_TYPE", null);
    updateDetail(index, "HSN_CODE", null);
    updateDetail(index, "UOM", null);
    updateDetail(index, "AVAILABLE_STOCK", 0);

    await loadItems(category, subCategory);
  };

  const handleItemChange = (
    index: number,
    category: string,
    subCategory: string,
    value: string,
  ) => {
    const options = itemOptions[`${category}|${subCategory || ""}`] || [];
    const selected = options.find(
      (opt: any) => String(opt.value) === String(value),
    );
    const row = selected?.raw;

    if (!row) {
      updateDetail(index, "ITEM_CODE", null);
      updateDetail(index, "ITEM_ID", null);
      updateDetail(index, "ITEM_NAME", null);
      return;
    }

    const uomList = uomOptions[category] || [];
    const uomValue =
      uomList.find((u: any) => u.label === row?.UOMName)?.label ??
      row?.UOMName ??
      row?.UOM1 ??
      "";

    updateDetail(index, "ITEM_CODE", value);
    updateDetail(
      index,
      "ITEM_ID",
      toIntOrNull(
        row.Item_ID ?? row.ITEM_ID ?? row.Item_Id ?? row.item_id ?? row.id,
      ),
    );
    updateDetail(index, "ITEM_NAME", selected.label);
    updateDetail(index, "ITEM_DESC", row.Item_Description || "");
    updateDetail(index, "RATE", Number(row.Unit_Price) || 0);
    updateDetail(index, "ESTIMATED_RATE", Number(row.Unit_Price) || 0);
    updateDetail(index, "HSN_CODE", row.HSN || null);
    updateDetail(index, "UOM", String(uomValue || ""));
    updateDetail(index, "ITEM_TYPE", row.ITEM_TYPE || null);
    updateDetail(index, "AVAILABLE_STOCK", Number(row.Available_Quantity) || 0);

    if (!subCategory && row._subCategory) {
      updateDetail(index, "SUB_CATEGORY_ID", toIntOrNull(row._subCategory));
      updateDetail(
        index,
        "SUB_CATEGORY_NAME",
        labelOf(subCategoryOptions[category] || [], row._subCategory),
      );
    }

    updateDetail(index, "IS_OTHER_ITEM", false);
    updateDetail(index, "OTHER_ITEM", null);
  };

  // --------------------------------------------------
  // ATTACHMENTS
  // --------------------------------------------------
  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";

    if (!files.length) return;

    setSelectedFiles((prev) => [...prev, ...files]);
    setUploadedFilePaths((prev) => [...prev, ...files.map(() => null)]);

    setUploadingFiles(true);

    try {
      for (const file of files) {
        const filePath = await uploadFile(file);

        setUploadedFilePaths((prev) => {
          const next = [...prev];
          const index = next.findIndex((path) => path === null);

          if (index !== -1) {
            next[index] = filePath;
          }

          return next;
        });

        setFormData((prev) => ({
          ...prev,
          PO_MST: {
            ...prev.PO_MST,
            DOCUMENT_PATH: [...(prev.PO_MST.DOCUMENT_PATH || []), filePath],
          },
        }));

        showAlert(`${file.name} uploaded successfully`);
      }
    } catch (error: any) {
      console.error("Image upload error:", error);

      showAlert(
        error?.response?.data?.Message ||
          error?.message ||
          "Image upload failed",
        "error",
      );
    } finally {
      setUploadingFiles(false);
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
  };

 

  const uploadFile = async (file: File): Promise<string> => {
    const body = new FormData();
    body.append("name", user?.name || "");
    body.append("Image", file);

    const result = await axios.post(
      `${process.env.NEXT_PUBLIC_URL}/Purchase/uploadedImage`,
      body,
      { headers: { ...apiHeaders, token: user?.email } },
    );

    const filePath =
      typeof result.data === "string"
        ? result.data.trim()
        : result.data?.path ||
          result.data?.filePath ||
          result.data?.FileName ||
          result.data?.Image ||
          "";

    if (
      !filePath ||
      filePath.toLowerCase() === "no file uploaded" ||
      filePath.toLowerCase() === "null" ||
      filePath.toLowerCase() === "undefined"
    ) {
      throw new Error(`File upload failed: ${file.name}`);
    }

    return filePath;
  };

  // --------------------------------------------------
  // VALIDATION
  // --------------------------------------------------
  const validateForm = () => {
    const master = formData.PO_MST;
    const details = formData.PO_DTL;

    if (!master.DEPARTMENT_ID) {
      showAlert("Please select department", "warning");
      return false;
    }
    if (!master.BRANCH_ID) {
      showAlert("Please select branch", "warning");
      return false;
    }
    if (!master.DELIVERY_BRANCH_ID) {
      showAlert("Please select delivery branch", "warning");
      return false;
    }
    if (toIntOrNull(idValue(master.DEPARTMENT_ID)) === null) {
      showAlert(
        "Invalid department. Please select department again",
        "warning",
      );
      return false;
    }
    if (toIntOrNull(idValue(master.BRANCH_ID)) === null) {
      showAlert("Invalid branch. Please select branch again", "warning");
      return false;
    }
    if (toIntOrNull(idValue(master.DELIVERY_BRANCH_ID)) === null) {
      showAlert("Invalid delivery branch. Please select again", "warning");
      return false;
    }
    if (!master.REQUEST_TYPE) {
      showAlert("Please select request type", "warning");
      return false;
    }
    if (Number(master.REQUEST_TYPE) === 1 && !master.FOR_EMPLOYEE) {
      showAlert("Please select employee", "warning");
      return false;
    }
    if (!details.length) {
      showAlert("Please add at least one item", "warning");
      return false;
    }

    for (const item of details) {
      if (!item.CATEGORY_ID) {
        showAlert("Please select asset category", "warning");
        return false;
      }

      if (!item.SUB_CATEGORY_ID) {
    showAlert("Please select asset sub-category", "warning");
    return false;
  }

      if (!String(item.ITEM_DESC || "").trim()) {
    showAlert("Please enter item description", "warning");
    return false;
  }
      if (
        !Number.isFinite(Number(item.REQUEST_QTY)) ||
        Number(item.REQUEST_QTY) <= 0
      ) {
        showAlert("Quantity must be greater than zero", "warning");
        return false;
      }
    }

    return true;
  };

  // --------------------------------------------------
  // SAVE
  // --------------------------------------------------
  const saveRequest = async (submitForApproval: boolean) => {
    if (!validateForm()) return;

    setLoading(true);

    try {
      const subTotal = Number(
        formData.PO_DTL.reduce(
          (total, item) =>
            total + (Number(item.REQUEST_QTY) || 0) * (Number(item.RATE) || 0),
          0,
        ).toFixed(2),
      );

      const PO_DTL: PO_DTL[] = formData.PO_DTL.map((item, index) => {
        const qty = Number(item.REQUEST_QTY) || 0;
        const rate = Number(item.RATE) || 0;
        const amount = Number((qty * rate).toFixed(2));
        const isOther = !item.ITEM_CODE;

        return {
          ...item,
          UTD: item.UTD || null,
          TRAN_ID: formData.PO_MST.TRAN_ID,
          SR_NO: index + 1,

          ITEM_ID: isOther ? null : item.ITEM_ID,
          ITEM_CODE: isOther ? null : item.ITEM_CODE,
          ITEM_NAME: isOther ? null : item.ITEM_NAME,

          OTHER_ITEM: isOther ? item.OTHER_ITEM || item.ITEM_DESC : null,
          IS_OTHER_ITEM: isOther,

          REQUEST_QTY: qty,
          ESTIMATED_RATE: item.ESTIMATED_RATE ?? rate,
          RATE: rate,

          TAXABLE_AMOUNT: amount,
          TOTAL_AMOUNT: amount,

          GST_AMOUNT: Number(item.GST_AMOUNT) || 0,
          CREATED_BY: user?.name || null,
          Export_Type: 1,
        };
      });

      const PO_MST: PO_MST = {
        ...formData.PO_MST,

        // Department / Branch / Delivery Branch me hamesha ID jaati hai (name nahi)
        DEPARTMENT_ID: toIntOrNull(idValue(formData.PO_MST.DEPARTMENT_ID)),
        BRANCH_ID: toIntOrNull(idValue(formData.PO_MST.BRANCH_ID)),
        DELIVERY_BRANCH_ID: toIntOrNull(
          idValue(formData.PO_MST.DELIVERY_BRANCH_ID),
        ),

        // Purchase Request Transaction Type
        TRAN_TYPE: TRANSACTION_TYPES.PURCHASE_REQUEST,

        // Save Draft => 0, Submit for Approval => 1
        DOC_STATUS: submitForApproval ? 1 : 0,

        SUB_TOTAL: subTotal,
        DISCOUNT_AMOUNT: Number(formData.PO_MST.DISCOUNT_AMOUNT || 0),
        TAXABLE_AMOUNT: subTotal,
        GST_AMOUNT: 0,
        ROUND_OFF: 0,
        NET_AMOUNT: subTotal,

        DOCUMENT_PATH: formData.PO_MST.DOCUMENT_PATH || [],

        LOC_CODE: toIntOrNull(user?.branch),
        CREATED_BY: user?.name || null,

        ...(editingId
          ? {
              TRAN_ID: formData.PO_MST.TRAN_ID,
              MODIFIED_BY: user?.name || null,
              MODIFIED_AT: new Date().toISOString(),
            }
          : {}),
      };

      const saveResponse = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}${SAVE_API_PATH}`,
        { PO_MST, PO_DTL },
        { headers: apiHeaders },
      );

      if (
        saveResponse.data?.Status === false ||
        saveResponse.data?.status === false
      ) {
        throw new Error(
          saveResponse.data?.Message ||
            saveResponse.data?.message ||
            "Unable to save request",
        );
      }
      await getRequests(departmentOptions);

      const savedTranId =
        saveResponse.data?.TRAN_ID ??
        saveResponse.data?.Result?.TRAN_ID ??
        saveResponse.data?.tranId ??
        PO_MST.TRAN_ID;

      const branchLabel =
        branchOptions.find(
          (b) => String(b.value) === String(PO_MST.DELIVERY_BRANCH_ID),
        )?.label || String(PO_MST.DELIVERY_BRANCH_ID || "");

      const departmentLabel =
        departmentOptions.find(
          (d) => String(d.value) === String(PO_MST.DEPARTMENT_ID),
        )?.label || String(PO_MST.DEPARTMENT_ID || "");

      const payload: PurchaseRequest = {
        id: editingId || Date.now(),
        tranId: savedTranId,
        prNo: PO_MST.DOC_NO,
        date: PO_MST.DOC_DATE,
        requestedBy: PO_MST.REQUESTED_BY || "",
        department: departmentLabel,

        documentPaths: PO_MST.DOCUMENT_PATH || [],

        items: PO_DTL.map((item, index) => ({
          id: index + 1,
          category: String(item.CATEGORY_ID || ""),
          subCategory: String(item.SUB_CATEGORY_ID || ""),
          item: item.ITEM_CODE || "",
          itemName: item.ITEM_NAME || "",
          description: item.ITEM_DESC || "",
          quantity: item.REQUEST_QTY,
          unitPrice: item.RATE,
          hsn: item.HSN_CODE || "",
          uom: item.UOM || "",
          itemType: item.ITEM_TYPE || "",
          itemId: item.ITEM_ID || "",
          availableQty: item.AVAILABLE_STOCK,
        })),

        deliverTo: branchLabel,
        deliveryDepartment: departmentLabel,
        branch: String(PO_MST.BRANCH_ID || ""),
        deliveryBranch: String(PO_MST.DELIVERY_BRANCH_ID || ""),
        requestType:
          requestTypeByCode[Number(PO_MST.REQUEST_TYPE)] || "Branch Wise",
        employeeCode: PO_MST.FOR_EMPLOYEE || "",
        status: submitForApproval ? "Pending Approval" : "Draft",
        waitingWith: "—",
        remark: PO_MST.REMARK || "",
        attachments: selectedFiles,
      };

      await getRequests();

      if (submitForApproval) {
        Swal.fire({
          icon: "success",
          title: "Purchase Request",
          text: "Purchase Request Has Been Created Successfully.",
          confirmButtonText: "OK",
          ...swalTheme(),
        });
      } else {
        showAlert("Draft saved successfully");
      }

      resetForm();
      setSelectedFiles([]);
      setEditingId(null);
      setPage("list");
    } catch (error: any) {
      console.error("Save request error:", error);

      showAlert(
        error?.response?.data?.Message ||
          error?.response?.data?.message ||
          error?.message ||
          "Unable to save request",
        "error",
      );
    } finally {
      setLoading(false);
    }
  };

  // --------------------------------------------------
  // FILTERS / TABS / EXPORT / PRINT
  // --------------------------------------------------
  const filteredRequests = useMemo(() => {
    let data = [...requests];

    if (activeTab !== "All") {
      data = data.filter((item) => item.status === activeTab);
    }

    if (search.trim()) {
      const value = search.toLowerCase();
      data = data.filter((item) => {
        const itemNames = item.items
          .map((i) => i.itemName || i.item)
          .join(" ")
          .toLowerCase();

        return (
          item.prNo.toLowerCase().includes(value) ||
          item.requestedBy.toLowerCase().includes(value) ||
          item.department.toLowerCase().includes(value) ||
          itemNames.includes(value)
        );
      });
    }

    const today = new Date();
    const start = new Date(today);

    if (datePreset === "Today") {
      start.setHours(0, 0, 0, 0);
    } else if (datePreset === "Last 2 days") {
      start.setDate(today.getDate() - 1);
      start.setHours(0, 0, 0, 0);
    } else if (datePreset === "Last 7 days") {
      start.setDate(today.getDate() - 6);
      start.setHours(0, 0, 0, 0);
    } else if (datePreset === "Last 1 month") {
      start.setMonth(today.getMonth() - 1);
      start.setHours(0, 0, 0, 0);
    } else if (datePreset === "Last 3 months") {
      start.setMonth(today.getMonth() - 3);
      start.setHours(0, 0, 0, 0);
    }

    if (datePreset !== "All dates" && datePreset !== "Custom") {
      data = data.filter((item) => {
        const date = new Date(item.date + "T00:00:00");
        return date >= start && date <= today;
      });
    }

    if (datePreset === "Custom") {
      data = data.filter(
        (item) =>
          (!customFrom || item.date >= customFrom) &&
          (!customTo || item.date <= customTo),
      );
    }

    return data;
  }, [requests, activeTab, search, datePreset, customFrom, customTo]);

  const tabCount = (status: string) => {
    if (status === "All") return requests.length;
    return requests.filter((item) => item.status === status).length;
  };

  const openRequest = (request: PurchaseRequest) => {
    if (request.status === "Draft") {
      openEditRequest(request);
      return;
    }
    setSelectedRequest(request);
    setPage("view");
  };

  // Header buttons (screenshot ke hisaab se)
   const handlePrint = () => {
    const printWindow = window.open("", "_blank", "width=1000,height=800");
    if (!printWindow) {
      showAlert("Please allow popups to print", "warning");
      return;
    }

    // Table rows generate karein
    const rowsHtml = filteredRequests
      .map((r) => {
        // Items format
        const itemsText = r.items
          .map((i) => i.itemName || i.description || i.item)
          .filter(Boolean)
          .join(", ");

        // Status colors mapping (as per image)
        const statusLower = (r.status || "").toLowerCase();
        let statusClass = "status-pending";
        if (statusLower.includes("approved")) statusClass = "status-approved";
        else if (statusLower.includes("rejected")) statusClass = "status-rejected";
        else if (statusLower.includes("ordered")) statusClass = "status-ordered";
        else if (statusLower.includes("draft")) statusClass = "status-draft";

        // Waiting with format
        let waitingHtml = "—";
        if (r.waitingWith && r.waitingWith !== "—") {
          const pendingLevel = r.levels?.find((l) => l.status === "Pending");
          waitingHtml = `
            <div>${r.waitingWith}</div>
            ${pendingLevel ? `<div class="text-xs text-muted">L${pendingLevel.level} · ${pendingLevel.approver}</div>` : ""}
            <div class="text-xs" style="color: #dc2626; font-weight: 600;">Delayed</div>
          `;
        }

        return `
          <tr>
            <td style="color: #24558c; font-weight: bold; white-space: nowrap;">${r.prNo}</td>
            <td style="white-space: nowrap;">${formatDate(r.date)}</td>
            <td style="white-space: nowrap;">${r.requestedBy}</td>
            <td>${itemsText.length > 40 ? itemsText.substring(0, 40) + "..." : itemsText}</td>
            <td>
              <div>${deliveryLabel(r)}</div>
              <div class="text-xs text-muted">${deptLabel(r)}</div>
            </td>
            <td>${r.requestType}</td>
            <td>
              <span class="status-badge ${statusClass}">${r.status}</span>
            </td>
            <td>${waitingHtml}</td>
          </tr>
        `;
      })
      .join("");

    // HTML Content with exact CSS
    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Purchase Requests Print</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
            
            body { 
              font-family: 'Inter', Arial, sans-serif; 
              margin: 0; 
              padding: 20px; 
              color: #1f2937; 
              background: #fff;
            }
            .header { 
              display: flex; 
              justify-content: space-between; 
              align-items: center; 
              border-bottom: 2px solid #24558c; 
              padding-bottom: 10px; 
              margin-bottom: 20px; 
            }
            .header-left { display: flex; align-items: center; gap: 10px; }
            .logo { height: 30px; }
            .company-name { font-size: 16px; font-weight: bold; color: #24558c; }
            .header-right { font-size: 11px; color: #6b7280; text-align: right; }
            
            table { 
              width: 100%; 
              border-collapse: collapse; 
              font-size: 11.5px; 
            }
            th, td { 
              border-bottom: 1px solid #e5e7eb; 
              padding: 10px 8px; 
              text-align: left; 
              vertical-align: top; 
            }
            th { 
              background-color: #f8fafc; 
              font-weight: 700; 
              color: #374151; 
              text-transform: uppercase; 
              font-size: 10.5px; 
              border-top: 1px solid #e5e7eb;
              border-bottom: 1px solid #e5e7eb;
            }
            .text-xs { font-size: 10px; }
            .text-muted { color: #6b7280; }
            
            /* Status Badges */
            .status-badge { 
              display: inline-block; 
              padding: 3px 8px; 
              border-radius: 4px; 
              font-size: 10.5px; 
              font-weight: 600; 
            }
            .status-pending { background: #fef3c7; color: #92400e; }
            .status-approved { background: #dcfce7; color: #166534; }
            .status-rejected { background: #fee2e2; color: #991b1b; }
            .status-ordered { background: #d1fae5; color: #065f46; }
            .status-draft { background: #f3f4f6; color: #374151; }

            .footer { 
              margin-top: 20px; 
              text-align: center; 
              font-size: 10px; 
              color: #9ca3af; 
            }

            @media print {
              body { padding: 0; margin: 15px; }
              @page { margin: 1cm; size: landscape; }
            }
          </style>
        </head>
        <body>
          <div class="header">
           
            <div class="header-right">
              Purchase Requests - Printed on ${new Date().toLocaleDateString("en-GB")}
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>PR NO.</th>
                <th>DATE</th>
                <th>REQUESTED BY</th>
                <th>ITEMS</th>
                <th>DELIVER TO</th>
                <th>TYPE</th>
                <th>STATUS</th>
                <th>WAITING WITH</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>

          <div class="footer">
            Generated by System | Total Requests: ${filteredRequests.length}
          </div>

          <script>
            window.onload = function() {
              window.print();
            };
          </script>
        </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  const handleExportExcel = () => {
    const header = [
      "PR No",
      "Date",
      "Requested By",
      "Items",
      "Deliver To",
      "Department",
      "Type",
      "Employee",
      "Status",
      "Waiting With",
    ];
    const esc = (v: any) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = filteredRequests.map((r) => [
      r.prNo,
      formatDate(r.date),
      r.requestedBy,
      r.items
        .map((i) => i.itemName || i.description || i.item)
        .filter(Boolean)
        .join("; "),
      r.deliverTo,
      r.deliveryDepartment,
      r.requestType,
      r.requestType === "Employee Wise" ? r.employeeCode || "" : "",
      r.status,
      r.waitingWith,
    ]);
    const csv =
      "\uFEFF" + [header, ...rows].map((r) => r.map(esc).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `purchase-requests-${getToday()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // TABLE (screenshot jaisi plain table)
  const STATUS_COLORS: Record<string, string> = {
    "Pending Approval":
      "bg-[#fef3c7] text-[#92400e] dark:bg-[#3a2e0a] dark:text-[#fcd34d]",
    Draft: "bg-[#f3f4f6] text-[#374151] dark:bg-[#262626] dark:text-[#d4d4d4]",
    "On Hold":
      "bg-[#ffedd5] text-[#9a3412] dark:bg-[#3d2410] dark:text-[#fdba74]",
    Approved:
      "bg-[#dcfce7] text-[#166534] dark:bg-[#0f3321] dark:text-[#86efac]",
    Ordered:
      "bg-[#d1fae5] text-[#065f46] dark:bg-[#0b3329] dark:text-[#6ee7b7]",
    Rejected:
      "bg-[#fee2e2] text-[#991b1b] dark:bg-[#3d1418] dark:text-[#fca5a5]",
  };

  // ID se naam (options baad me load hon to bhi render par resolve hota hai)
  const deptLabel = (r: PurchaseRequest) =>
    labelOf(departmentOptions, r.departmentId) ||
    r.department ||
    String(r.departmentId ?? "—");
  const branchLabel = (r: PurchaseRequest) =>
    labelOf(branchOptions, r.branchId) || r.branch || String(r.branchId ?? "—");
  const deliveryLabel = (r: PurchaseRequest) =>
    labelOf(branchOptions, r.deliveryBranchId) || r.deliverTo || "—";

  // Table columns (DataTable component)
  const columns = [
    {
      Header: "PR NO.",
      accessor: "prNo",
      Cell: ({ value }: any) => (
        <b className={`whitespace-nowrap ${ACCENT}`}>{value}</b>
      ),
    },
    {
      Header: "DATE",
      accessor: "date",
      Cell: ({ value }: any) => (
        <span className="whitespace-nowrap">{formatDate(value)}</span>
      ),
    },
    { Header: "REQUESTED BY", accessor: "requestedBy" },
    {
      Header: "ITEMS",
      id: "itemsCol",
      accessor: (r: PurchaseRequest) =>
        r.items
          .map((i) => i.itemName || i.description || i.item)
          .filter(Boolean)
          .join(", "),
      Cell: ({ row }: any) => {
        const names = (row.original.items as any[])
          .map((i) => i.itemName || i.description || i.item)
          .filter(Boolean);
        return (
          <span title={names.join(", ")}>
            {names.length
              ? names.length > 1
                ? `${names[0]} +${names.length - 1} more`
                : names[0]
              : "—"}
          </span>
        );
      },
    },
    {
      Header: "DELIVER TO",
      accessor: "deliverTo",
      Cell: ({ row }: any) => (
        <div>
          <div>{deliveryLabel(row.original)}</div>
          <div className={`text-[13px] ${MUTED}`}>
            {deptLabel(row.original)}
          </div>
        </div>
      ),
    },
    {
      Header: "TYPE",
      accessor: "requestType",
      Cell: ({ row }: any) => (
        <div>
          <div>{row.original.requestType}</div>
          {row.original.requestType === "Employee Wise" &&
            row.original.employeeCode && (
              <div className={`text-[13px] ${MUTED}`}>
                {row.original.employeeCode}
              </div>
            )}
        </div>
      ),
    },
    {
      Header: "STATUS",
      accessor: "status",
      Cell: ({ value }: any) => (
        <span
          className={`inline-flex items-center whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${
            STATUS_COLORS[value] ||
            "bg-[#f3f4f6] text-[#374151] dark:bg-[#262626] dark:text-[#d4d4d4]"
          }`}
        >
          <span className="mr-1.5 text-[10px]">●</span>
          {value}
        </span>
      ),
    },
    {
      Header: "WAITING WITH",
      accessor: "waitingWith",
      Cell: ({ row }: any) => {
        const r = row.original as PurchaseRequest;
        const pending = r.levels?.find(
          (l: ApprovalLevel) => l.status === "Pending",
        );
        return r.waitingWith && r.waitingWith !== "—" ? (
          <div>
            <div>{r.waitingWith}</div>
            {r.status === "Pending Approval" && pending && (
              <div className={`text-[13px] ${MUTED}`}>L{pending.level}</div>
            )}
          </div>
        ) : (
          <span className={MUTED}>—</span>
        );
      },
    },
    {
      Header: "ACTION",
      id: "action",
      accessor: (r: PurchaseRequest) => r.id,
      disableSortBy: true,
      Cell: ({ row }: any) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            viewRequestAttachments(row.original);
          }}
          title="View Attachments"
          className="inline-flex items-center justify-center rounded-md border border-[#bfdbfe] bg-[#eff6ff] p-2 text-[#24558c] hover:bg-[#dbeafe] dark:border-[#1e3a8a] dark:bg-[#172554]/50 dark:text-[#60a5fa] dark:hover:bg-[#1e3a8a]/60"
        >
          <Eye size={17} />
        </button>
      ),
    },
  ];

  // ==================================================
  // VIEW PAGE (Timeline + Details)
  // ==================================================
  if (page === "view" && selectedRequest) {
    return (
      <div className={`${PAGE_BG} overflow-x-hidden p-3 md:p-5`}>
        <div className="w-full min-w-0">
          {/* HEADER */}
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className={`text-xl font-bold ${TEXT}`}>Request Details</h2>
              <p className={`mt-1 text-sm ${MUTED}`}>
                PR No:{" "}
                <span className={`font-semibold ${ACCENT}`}>
                  {selectedRequest.prNo}
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPage("list")}
              className={`flex items-center justify-center gap-2 self-start px-4 py-2 text-sm ${BTN_OUTLINE}`}
            >
              <ArrowLeft size={16} />
              Back to List
            </button>
          </div>

          {/* TIMELINE CARD */}
          <div className={`mb-4 p-4 md:p-6 ${CARD}`}>
            <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-start md:gap-0">
              {/* Step 1 */}
              <div className="relative z-10 flex items-center gap-3 md:flex-col md:gap-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#16a34a] text-white shadow-md dark:bg-[#15803d]">
                  <Check size={20} />
                </div>
                <div className="md:text-center">
                  <p className={`text-sm font-bold md:mt-2 ${TEXT}`}>
                    Request raised
                  </p>
                  <p className={`text-xs ${MUTED}`}>
                    {formatDate(selectedRequest.date)}
                  </p>
                </div>
              </div>

              {/* Line */}
              <div className="absolute left-0 top-5 -z-0 hidden h-[2px] w-full bg-[#e5e7eb] dark:bg-[#262626] md:block">
                <div
                  className="h-full bg-[#16a34a] dark:bg-[#15803d]"
                  style={{ width: "33%" }}
                ></div>
              </div>

              {/* Step 2 */}
              <div className="relative z-10 flex items-center gap-3 md:flex-col md:gap-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#24558c] text-white dark:bg-[#2563eb]">
                  2
                </div>
                <div className="md:text-center">
                  <p className={`text-sm font-bold md:mt-2 ${TEXT}`}>
                    Approval
                  </p>
                  <p className={`text-xs ${MUTED}`}>
                    {selectedRequest.status === "Pending Approval"
                      ? `Waiting · ${selectedRequest.waitingWith}`
                      : selectedRequest.status}
                  </p>
                </div>
              </div>

              {/* Step 3 */}
              <div className="relative z-10 flex items-center gap-3 md:flex-col md:gap-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e5e7eb] text-[#4b5563] dark:bg-[#262626] dark:text-[#a3a3a3]">
                  3
                </div>
                <div className="md:text-center">
                  <p className={`text-sm font-bold md:mt-2 ${MUTED}`}>
                    Order placed
                  </p>
                  <p className="text-xs text-[#9ca3af] dark:text-[#737373]">
                    Not yet
                  </p>
                </div>
              </div>

              {/* Step 4 */}
              <div className="relative z-10 flex items-center gap-3 md:flex-col md:gap-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e5e7eb] text-[#4b5563] dark:bg-[#262626] dark:text-[#a3a3a3]">
                  4
                </div>
                <div className="md:text-center">
                  <p className={`text-sm font-bold md:mt-2 ${MUTED}`}>
                    Delivered
                  </p>
                  <p className="text-xs text-[#9ca3af] dark:text-[#737373]">
                    Not yet
                  </p>
                </div>
              </div>
            </div>

            {/* Info Banner */}
            <div className="mt-8 flex items-start gap-3 rounded-lg border border-[#dbeafe] bg-[#eff6ff] p-4 text-sm text-[#1e40af] dark:border-[#1e3a8a] dark:bg-[#172554]/40 dark:text-[#93c5fd]">
              <Info
                size={20}
                className="mt-0.5 shrink-0 text-[#2563eb] dark:text-[#60a5fa]"
              />
              <p>
                {selectedRequest.status === "Pending Approval" ? (
                  <>
                    Your request is waiting for approval from{" "}
                    <b>{selectedRequest.waitingWith}</b>.
                  </>
                ) : (
                  <>
                    Request status: <b>{selectedRequest.status}</b>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* APPROVAL DETAILS CARD */}
          {!!selectedRequest.levels?.length && (
            <div className={`mb-4 overflow-x-auto ${CARD}`}>
              <h3 className={`border-b p-4 font-bold ${DIVIDER} ${TEXT}`}>
                Approval details
              </h3>
              <table className="w-full min-w-[560px] text-left text-sm border-none">
                <thead className={TH}>
                  <tr>
                    {["Level", "Approver", "Status", "Date", "Remark"].map(
                      (h) => (
                        <th key={h} className="px-4 py-3">
                          {h}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody className={TEXT}>
                  {selectedRequest.levels.map((l) => (
                    <tr
                      key={l.level}
                      className={`border-t ${DIVIDER} border-x-0`}
                    >
                      <td className="px-4 py-3 font-semibold">L{l.level}</td>
                      <td className="px-4 py-3">{l.approver}</td>
                      <td className="px-4 py-3">{l.status}</td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {formatDateTime(l.date)}
                      </td>
                      <td className="max-w-[320px] break-words px-4 py-3 [overflow-wrap:anywhere]">
                        {l.remark || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* DETAILS CARD */}
          <div className={`mb-4 p-4 md:p-6 ${CARD}`}>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 md:grid-cols-4">
              {[
                ["Department", deptLabel(selectedRequest)],
                ["Branch", branchLabel(selectedRequest)],
                ["Deliver to", deliveryLabel(selectedRequest)],
                ["Request type", selectedRequest.requestType],
              ].map(([label, val]) => (
                <div key={label}>
                  <p className={`text-xs font-semibold ${MUTED}`}>{label}</p>
                  <p className={`mt-1 text-sm font-bold ${TEXT}`}>{val}</p>
                </div>
              ))}
            </div>
          </div>

          {/* ITEMS REQUESTED CARD */}
          <div className={`mb-4 overflow-hidden ${CARD}`}>
            <div className={`border-b p-4 ${DIVIDER}`}>
              <h3 className={`font-bold ${TEXT}`}>Items requested</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-left border-none">
                <thead className={TH}>
                  <tr>
                    <th className="w-12 px-4 py-3">#</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3 text-right">Quantity</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedRequest.items.map((item, idx) => (
                    <tr key={idx} className={`border-t ${DIVIDER} border-x-0`}>
                      <td className={`px-4 py-4 text-sm font-medium ${TEXT}`}>
                        {idx + 1}
                      </td>
                      <td className="px-4 py-4 text-sm">
                        <span className={`font-semibold ${ACCENT}`}>
                          {labelOf(categoryOptions, item.category) ||
                            item.itemName ||
                            "—"}
                        </span>
                        <br />
                        <span className={`text-xs ${MUTED}`}>
                          {labelOf(
                            subCategoryOptions[item.category] || [],
                            item.subCategory,
                          ) || ""}
                        </span>
                      </td>
                      <td
                        className={`break-words px-4 py-4 text-sm font-bold [overflow-wrap:anywhere] ${TEXT}`}
                      >
                        {item.description || item.itemName || "—"}
                      </td>
                      <td
                        className={`px-4 py-4 text-right text-sm font-medium ${TEXT}`}
                      >
                        {item.quantity}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* REMARK CARD */}
          <div className={`min-w-0 overflow-hidden p-4 md:p-6 ${CARD}`}>
            <p className={`mb-2 text-xs font-semibold ${MUTED}`}>Remark</p>
            <p
              className={`whitespace-pre-wrap break-words text-sm [overflow-wrap:anywhere] ${TEXT}`}
            >
              {selectedRequest.remark || "No remark provided."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ==================================================
  // FORM PAGE
  // ==================================================
  if (page === "form" && formData) {
    return (
      <div className={`${PAGE_BG} w-full p-3 md:p-5`}>
        <div className="mx-auto w-full max-w-[1400px]">
          {/* HEADER */}
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className={`text-xl font-bold ${TEXT}`}>
                {editingId ? "Edit Purchase Request" : "New Purchase Request"}
              </h2>
              <p className={`mt-1 text-sm ${MUTED}`}>
                Fill what you need – number, date and your name are added
                automatically.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setPage("list")}
              className={`flex shrink-0 items-center gap-2 px-4 py-2 text-sm ${BTN_OUTLINE}`}
            >
              <ArrowLeft size={16} />
              Back
            </button>
          </div>

          {/* SECTION 1 — REQUEST DETAILS */}
          <section
            className={`relative z-30 mb-4 w-full min-w-0 overflow-visible ${CARD}`}
          >
            <div className={`border-b p-4 ${DIVIDER}`}>
              <div className={`flex items-center gap-2 font-bold ${TEXT}`}>
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#24558c] text-xs text-white dark:bg-[#2563eb]">
                  1
                </span>
                Request details
              </div>
              <p className={`ml-8 text-xs ${MUTED}`}>
                Who needs it and where should it be delivered?
              </p>
            </div>

            <div className="relative grid w-full min-w-0 grid-cols-1 gap-4 overflow-visible p-4 sm:grid-cols-2 lg:grid-cols-4">
              {/* PR NUMBER */}
              <div>
                <Ainput
                  title="PR Number"
                  type="text"
                  name="DOC_NO"
                  value={formData.PO_MST.DOC_NO}
                  disabled={true}
                />
              </div>

              {/* DATE */}
              <div>
                <Ainput
                  title="PR Date"
                  type="date"
                  name="DOC_DATE"
                  value={formData.PO_MST.DOC_DATE}
                  handleInputChange={updateMaster}
                />
              </div>

              {/* REQUESTED BY */}
              <div>
                <Ainput
                  title="Requested by"
                  type="text"
                  name="REQUESTED_BY"
                  value={formData.PO_MST.REQUESTED_BY || ""}
                  disabled={true}
                />
              </div>

              {/* DEPARTMENT */}
              <div className="relative z-80 overflow-visible">
                <SelectSearch
                  title="Department"
                  redlabel="*"
                  options={departmentOptions}
                  name="DEPARTMENT_ID"
                  handleInputChange={(_n: string, v: any) =>
                    updateMaster("DEPARTMENT_ID", toIntOrNull(idValue(v)))
                  }
                  selectedValue={formData.PO_MST.DEPARTMENT_ID}
                  placeholder="Select Department"
                />
              </div>

              {/* BRANCH */}
              <div className="relative z-80 overflow-visible">
                <SelectSearch
                  title="Branch Name"
                  redlabel="*"
                  name="BRANCH_ID"
                  options={branchOptions}
                  selectedValue={formData.PO_MST.BRANCH_ID}
                  handleInputChange={(_n: string, v: any) =>
                    updateMaster("BRANCH_ID", toIntOrNull(idValue(v)))
                  }
                  value={formData.PO_MST.BRANCH_ID}
                  placeholder="Select Branch"
                />
              </div>

              {/* DELIVERY BRANCH */}
              <div className="relative z-80 overflow-visible">
                <SelectSearch
                  title="Delivery Branch"
                  redlabel="*"
                  name="DELIVERY_BRANCH_ID"
                  options={branchOptions}
                  selectedValue={formData.PO_MST.DELIVERY_BRANCH_ID}
                  handleInputChange={(_n: string, v: any) =>
                    updateMaster("DELIVERY_BRANCH_ID", toIntOrNull(idValue(v)))
                  }
                  value={formData.PO_MST.DELIVERY_BRANCH_ID}
                  placeholder="Select Delivery Branch"
                />
              </div>

              {/* REQUEST TYPE */}
              <div className="sm:col-span-2">
                <label className="mb-2 block text-xs font-semibold text-[#374151] dark:text-[#d4d4d4]">
                  Request Type{" "}
                  <span className="text-[#dc2626] dark:text-[#f87171]">*</span>
                </label>

                <div className="flex flex-wrap gap-1 rounded-lg bg-[#eef2f7] p-1 dark:!bg-[#171717]">
                  {requestTypes.map((type) => {
                    const isActive =
                      Number(formData.PO_MST.REQUEST_TYPE) ===
                      Number(requestTypeCode[type]);

                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => handleRequestTypeChange(type)}
                        className={`flex-1 rounded-md px-3 py-2 text-xs font-semibold transition sm:flex-none ${
                          isActive
                            ? "bg-white text-[#24558c] shadow-sm dark:!bg-[#404040] dark:!text-white"
                            : "text-[#4b5563] hover:bg-white/60 dark:!text-[#d4d4d4] dark:hover:!bg-[#262626]"
                        }`}
                      >
                        {type}
                      </button>
                    );
                  })}
                </div>

                <p className="mt-2 text-[11px] text-[#9ca3af] dark:text-[#737373]">
                  {Number(formData.PO_MST.REQUEST_TYPE) === 2
                    ? "For the whole branch – e.g. pantry or office supplies."
                    : Number(formData.PO_MST.REQUEST_TYPE) === 1
                      ? "For a particular employee."
                      : "For common use across the organization."}
                </p>
              </div>

              {/* EMPLOYEE */}
              {Number(formData.PO_MST.REQUEST_TYPE) === 1 && (
                <div
                  className="relative z-[110] overflow-visible sm:col-span-2"
                  onMouseDownCapture={(e) => {
                    const trigger = (e.target as HTMLElement).closest(
                      '[tabindex="0"]',
                    );
                    if (trigger) {
                      e.currentTarget.scrollIntoView({
                        behavior: "instant",
                        block: "center",
                      });
                    }
                  }}
                >
                  <SelectSearch
                    title="For Which Employee?"
                    redlabel="*"
                    options={employeeOptions}
                    name="FOR_EMPLOYEE"
                    handleInputChange={updateMaster}
                    selectedValue={formData.PO_MST.FOR_EMPLOYEE}
                    placeholder="Employee name / code"
                  />
                  <p className="mt-1 text-[11px] text-[#9ca3af] dark:text-[#737373]">
                    Select the employee for whom this request is being raised.
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* SECTION 2 — ITEMS */}
          <section
            className={`relative z-20 mb-4 w-full overflow-visible ${CARD}`}
          >
            {/* HEADER */}
            <div
              className={`flex flex-col justify-between gap-3 border-b p-4 sm:flex-row sm:items-center ${DIVIDER}`}
            >
              <div>
                <div className={`flex items-center gap-2 font-bold ${TEXT}`}>
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#24558c] text-xs text-white dark:bg-[#2563eb]">
                    2
                  </span>
                  What do you need?
                </div>
                <p className={`ml-8 text-xs ${MUTED}`}>
                  Pick Asset Category → Sub-category → Item. Not in the list?
                  Leave item as “Other” and describe it.
                </p>
              </div>

              <button
                type="button"
                onClick={addDetail}
                className={`flex items-center justify-center gap-2 px-4 py-2 text-sm ${BTN_OUTLINE}`}
              >
                <Plus size={16} />
                Add another item
              </button>
            </div>

            {/* SCROLLABLE ITEMS AREA */}
            <div className="max-h-[420px] overflow-y-auto overflow-x-auto">
              {/* HEADER ROW */}
              <div
                className={`sticky top-0 z-20 hidden px-3 py-3 md:grid ${ITEM_GRID} ${TH}`}
              >
                <div>#</div>
                <div>Asset Category</div>
                <div>Asset Sub-category <span className="text-[#dc2626]">*</span></div>
                <div>Item</div>
                <div>Item Description <span className="text-[#dc2626]">*</span></div>
                <div>Quantity</div>
                <div></div>
              </div>

              {/* ROWS */}
              {formData.PO_DTL.map((item, index) => (
                <div
                  key={index}
                  className={`grid grid-cols-1 gap-3 border-t p-3 md:items-center ${DIVIDER} ${ITEM_GRID}`}
                >
                  <div
                    className={`text-sm font-semibold md:font-normal ${TEXT}`}
                  >
                    <span className="md:hidden">Item </span>
                    {index + 1}
                  </div>

                  {/* CATEGORY */}
                  <div>
                    <label className={MOBILE_LABEL}>Asset Category</label>
                    <select
                      value={item.CATEGORY_ID ?? ""}
                      onChange={(e) =>
                        handleCategoryChange(index, e.target.value)
                      }
                      className={FIELD}
                    >
                      <option value="">Select category</option>
                      {categoryOptions.map((cat: any) => (
                        <option key={cat.value} value={cat.value}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* SUB CATEGORY */}
                  <div>
                    <label className={MOBILE_LABEL}>Asset Sub-category</label>
                    <select
                      value={item.SUB_CATEGORY_ID ?? ""}
                      disabled={!item.CATEGORY_ID}
                      onChange={(e) =>
                        handleSubCategoryChange(
                          index,
                          String(item.CATEGORY_ID),
                          e.target.value,
                        )
                      }
                      className={FIELD}
                    >
                      <option value="">All</option>
                      {(subCategoryOptions[String(item.CATEGORY_ID)] || []).map(
                        (option: any) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ),
                      )}
                    </select>
                  </div>

                  {/* ITEM */}
                  <div>
                    <label className={MOBILE_LABEL}>Item</label>
                    <select
                      value={item.ITEM_CODE ?? ""}
                      disabled={!item.CATEGORY_ID}
                      onChange={(e) =>
                        handleItemChange(
                          index,
                          String(item.CATEGORY_ID),
                          String(item.SUB_CATEGORY_ID ?? ""),
                          e.target.value,
                        )
                      }
                      className={FIELD}
                    >
                      <option value="">Other / not in list</option>
                      {(
                        itemOptions[
                          `${item.CATEGORY_ID}|${item.SUB_CATEGORY_ID || ""}`
                        ] || []
                      ).map((option: any) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* DESCRIPTION */}
                  <div>
                    <label className={MOBILE_LABEL}>Item Description <span className="text-[#dc2626] dark:text-[#f87171]">*</span> </label>
                    <input
                      value={item.ITEM_DESC ?? ""}
                      onChange={(e) =>
                        updateDetail(index, "ITEM_DESC", e.target.value)
                      }
                      placeholder="Describe the item"
                      className={FIELD}
                    />
                  </div>

                  {/* QUANTITY */}
                  <div>
                    <label className={MOBILE_LABEL}>Quantity</label>
                    <input
                      type="number"
                      min="1"
                      value={item.REQUEST_QTY}
                      onChange={(e) => {
                        const raw = e.target.value;
                        updateDetail(
                          index,
                          "REQUEST_QTY",
                          raw === "" ? "" : Math.max(1, Number(raw)),
                        );
                      }}
                      onBlur={(e) => {
                        if (
                          e.target.value === "" ||
                          Number(e.target.value) < 1
                        ) {
                          updateDetail(index, "REQUEST_QTY", 1);
                        }
                      }}
                      className={FIELD}
                    />
                  </div>

                  {/* REMOVE */}
                  <div className="flex justify-end md:justify-center">
                    <button
                      type="button"
                      disabled={formData.PO_DTL.length === 1}
                      onClick={() => removeDetail(index)}
                      className="flex items-center gap-1 text-xs font-semibold text-[#dc2626] disabled:cursor-not-allowed disabled:opacity-30 dark:text-[#f87171]"
                      title="Remove item"
                    >
                      <Trash2 size={16} />
                      <span className="md:hidden">Remove</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* SECTION 3 — REMARK + ATTACHMENTS */}
          <div className="mb-4 grid w-full min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
            <section className={`p-4 ${CARD}`}>
             <ATextArea
  title="Remark"
  name="REMARK"
  value={formData.PO_MST.REMARK || ""}
  handleInputChange={(name: string, value: string) => {
    // 1000 characters se zyada allow na karein
    updateMaster(name, value.slice(0, 1000));
  }}
  className="h-28 w-full"
  placeholder="Why is it needed? Brand, size, colour or urgency? (Max 1000 characters)"
  maxLength={1000}
/>
            </section>

            <section className={`p-4 ${CARD}`}>
              <label className="mb-2 block text-xs font-semibold text-[#374151] dark:text-[#d4d4d4]">
                Attach documents / photos
              </label>

              <label className="flex min-h-[108px] cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-[#9ca3af] bg-[#f7f9fc] p-4 text-center hover:bg-[#eff6ff] dark:border-[#404040] dark:bg-black dark:hover:bg-[#171717]">
                <Upload
                  size={20}
                  className="mb-2 text-[#4b5563] dark:text-[#a3a3a3]"
                />
                <span className={`text-xs font-bold ${ACCENT}`}>
                  Click to attach files
                </span>
                <span className={`mt-1 text-xs ${MUTED}`}>
                  Photo, PDF, Excel – quotation, sample photo etc.
                </span>
                <input
                  type="file"
                  accept="image/*,.pdf,.xls,.xlsx,.doc,.docx"
                  className="hidden"
                  onChange={handleFiles}
                />
              </label>

              {selectedFiles.length > 0 && (
                <div className="mt-3 space-y-2">
                  {selectedFiles.map((file, index) => (
                    <div
                      key={`${file.name}-${index}`}
                      className="flex items-center justify-between rounded-md bg-[#f9fafb] p-2 text-xs text-[#374151] dark:bg-[#171717] dark:text-[#e5e5e5]"
                    >
                      <span className="truncate">{file.name}</span>
                      <button
                        type="button"
                        onClick={() => removeFile(index)}
                        className="ml-2 shrink-0 text-[#dc2626] dark:text-[#f87171]"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* FOOTER ACTIONS */}
          <section
            className={` bottom-0 z-10 flex flex-col justify-between gap-3 p-4 shadow-lg md:flex-row md:items-center ${CARD}`}
          >
            <div>
              <p className={`text-sm font-semibold ${TEXT}`}>
                {formData.PO_DTL.reduce(
                  (sum, item) => sum + Number(item.REQUEST_QTY || 0),
                  0,
                )}{" "}
                item(s) in this request
              </p>
              <p
                className={`mt-1 flex flex-wrap items-center gap-2 text-xs ${MUTED}`}
              >
                Will go for approval to:
                <span className="rounded-full border border-[#d1d5db] px-2 py-1 text-[#374151] dark:border-[#404040] dark:text-[#e5e5e5]">
                  <b className="font-semibold">L1</b> · Purchase Head
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPage("list")}
                className={BTN_OUTLINE}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => saveRequest(false)}
                className={BTN_OUTLINE}
              >
                Save Draft
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => saveRequest(true)}
                className={`flex items-center gap-2 px-4 py-2 text-xs ${BTN_PRIMARY}`}
              >
                <Check size={15} />
                {loading ? "Please wait..." : "Submit for Approval"}
              </button>
            </div>
          </section>
        </div>
      </div>
    );
  }

  // ==================================================
  // LIST PAGE
  // ==================================================
  return (
    <div className={`${PAGE_BG} p-2 md:p-4`}>
      <div className="mb-5 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <MediumTitle text="PURCHASE REQUESTS" />
          <p className={`mt-1 text-sm ${MUTED}`}>
            Ask for anything your team needs. Every request goes for approval
            automatically.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => window.history.back()}
            className={`flex items-center gap-2 px-4 py-3 text-sm ${BTN_OUTLINE}`}
          >
            <ArrowLeft size={18} />
            Back
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className={`flex items-center gap-2 px-4 py-3 text-sm ${BTN_OUTLINE}`}
          >
            <FileSpreadsheet size={18} />
            Export Excel
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className={`flex items-center gap-2 px-4 py-3 text-sm ${BTN_OUTLINE}`}
          >
            <Printer size={18} />
            Print
          </button>
          {user?.role1?.includes("26.1.1") && (
            <button
              type="button"
              onClick={openNewRequest}
              className={`flex items-center gap-2 px-5 py-3 text-sm ${BTN_PRIMARY}`}
            >
              <Plus size={19} />
              New Request
            </button>
          )}
        </div>
      </div>

      <div className={`overflow-hidden ${CARD}`}>
        {/* TABS */}
        <div
          className={`flex gap-1 overflow-x-auto border-b px-3 pt-3 ${DIVIDER}`}
        >
          {statusTabs.map((tab) => (
            <button
              type="button"
              key={tab.value}
              onClick={() => setActiveTab(tab.value)}
              className={`flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
                activeTab === tab.value
                  ? "border-[#24558c] text-[#24558c] dark:border-[#3b82f6] dark:text-[#60a5fa]"
                  : "border-transparent text-[#6b7280] hover:text-[#1f2937] dark:text-[#a3a3a3] dark:hover:text-white"
              }`}
            >
              {tab.label}
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  activeTab === tab.value
                    ? "bg-[#24558c] text-white dark:bg-[#2563eb]"
                    : "bg-[#f3f4f6] text-[#4b5563] dark:bg-[#262626] dark:text-[#d4d4d4]"
                }`}
              >
                {tabCount(tab.value)}
              </span>
            </button>
          ))}
        </div>

        {/* SEARCH + DATE PRESETS */}
        <div
          className={`flex flex-col gap-3 b-4 p-4 xl:flex-row xl:items-center ${DIVIDER}`}
        >
          <div className="relative w-full xl:max-w-[425px]">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9ca3af] dark:text-[#737373]"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search PR no., person, item, department..."
              className="w-full rounded-lg border border-[#d1d5db] bg-white py-3 pl-10 pr-3 text-sm text-[#1f2937] outline-none focus:border-[#24558c] dark:border-[#404040] dark:bg-black dark:text-white dark:placeholder:text-[#737373] dark:focus:border-[#3b82f6]"
            />
          </div>

          {/* DATE PRESETS CONTAINER FIXED */}
          <div className="flex items-center gap-1 bg-[#eef2f7] dark:bg-[#171717] p-1 rounded-lg overflow-x-auto w-full xl:w-auto">
            <CalendarDays
              size={17}
              className="mx-2 shrink-0 text-[#6b7280] dark:text-[#a3a3a3]"
            />
            {datePresets.map((preset) => (
              <button
                key={preset}
                onClick={() => setDatePreset(preset)}
                className={`shrink-0 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                  datePreset === preset
                    ? "bg-white text-[#24558c] shadow-sm dark:bg-[#262626] dark:text-white"
                    : "text-[#4b5563] hover:bg-white/60 dark:text-[#a3a3a3] dark:hover:bg-[#262626]/60 dark:hover:text-[#e5e5e5]"
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* CUSTOM DATE */}
        {datePreset === "Custom" && (
          <div
            className={`flex flex-wrap items-end gap-3  bg-[#f9fafb] p-3 dark:bg-[#171717]/60 ${DIVIDER}`}
          >
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151] dark:text-[#d4d4d4]">
                From Date
              </label>
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="rounded-lg border border-[#d1d5db] bg-white p-2 text-sm text-[#1f2937] dark:border-[#404040] dark:bg-black dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151] dark:text-[#d4d4d4]">
                To Date
              </label>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                min={customFrom || undefined}
                className="rounded-lg border border-[#d1d5db] bg-white p-2 text-sm text-[#1f2937] dark:border-[#404040] dark:bg-black dark:text-white"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setCustomFrom("");
                setCustomTo("");
              }}
              className={BTN_OUTLINE}
            >
              Clear
            </button>
          </div>
        )}

        {/* TABLE */}
        <div className="pr-table overflow-x-auto pb-3">
          <style>{`${tableCss}\n.pr-table thead { position: static !important; }\n.pr-table thead:first-of-type th { padding: 8px 12px !important; }\n.pr-table thead:nth-of-type(2) th { padding: 10px 14px !important; }`}</style>
          <DataTable
            columns={columns}
            data={filteredRequests}
            filterPosition="FilterData"
            numericFilterColumns={[]}
            initialPageSize={10}
            onRowDoubleClick={openRequest}
          />

          {!loading && filteredRequests.length === 0 && (
            <div className={`py-5 text-center text-sm ${MUTED}`}>
              No purchase requests found.
            </div>
          )}
        </div>

        <div
          className={`flex items-center gap-2 border-t px-5 py-4 text-sm ${DIVIDER} ${MUTED}`}
        >
          <Info size={16} />
          Double-click a request to open it.
        </div>
      </div>

      {loading && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/20 dark:bg-black/70">
          <div className="rounded-lg bg-white px-6 py-4 text-sm font-semibold text-[#1f2937] shadow-lg dark:bg-[#171717] dark:text-white">
            Please wait...
          </div>
        </div>
      )}
    </div>
  );
};

// ==================================================
// WRAPPER (provides context)
// ==================================================
const PurchaseRequests = () => (
  <FormDataProvider tranType={TRANSACTION_TYPES.PURCHASE_REQUEST}>
    <PurchaseRequestsInner />
  </FormDataProvider>
);

export default PurchaseRequests;
