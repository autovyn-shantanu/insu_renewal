"use client";

import React, { useEffect, useRef, useState } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import {
  ArrowLeft,
  Check,
  ClipboardList,
  Eye,
  FileText,
  Info,
  PencilLine,
  Plus,
  Repeat,
  Trash2,
  Upload,
} from "lucide-react";

import { useCurrentUser } from "@/app/hooks/use-current-user";
import Ainput from "@/components/atoms/Input";
import SelectSearch from "@/components/atoms/Select";
import ATextArea from "@/components/atoms/textArea";
import HashloaderComponent from "@/components/Templates/hashloader";
import {
  useFormData,
  initialPOMst,
  initialPODtl,
} from "../../Content/FromDataContext";
import PurchaseOrderPreview, { printHtml } from "./PurchaseOrderPreview";
import {
  RequestDialog,
  VendorDialog,
  RateListDialog,
  VendorDetailsDialog,
  dueItems,
  type Contract,
  type ContractItem,
} from "./PurchaseOrderDialogs";
import { useRouter } from "next/navigation";


// ==================================================
// CONFIG
// ==================================================
export const PO_TRAN_TYPE = 2;

const VENDOR_API = "/Purchase/getVendorListByCat";
const RATE_CONTRACT_API = "/Purchase/getVendorRateContract";
const REORDER_API = "/Purchase/getVendorReorderList";
const SAVE_API = "/Purchase/savePurchaseOrder";
const UPDATE_API = "/Purchase/updatePurchaseOrder";
const ITEM_VIEW_API = "/Purchase/ViewProductforPurchaseByCat";
const PAYMENT_TERMS = [
  "Advance",
  "Net 15 days",
  "Net 30 days",
  "Net 45 days",
].map((v) => ({ value: v, label: v }));

const GST_RATES = [0, 5, 12, 18, 28, 40];

const STANDARD_TERMS = `1. Prices are firm and include packing. Freight as mentioned in this order.
2. Deliver on or before the date given against each item. Late delivery may lead to cancellation of the pending quantity.
3. Goods must match the approved sample / specification. Rejected goods will be returned at the vendor's cost.
4. Mention our PO number on the invoice, delivery challan and every package.
5. Payment as per the payment terms, after receipt and acceptance of goods and a valid GST invoice.
6. Quantity accepted at our stores will be final.
7. MSME vendors will be paid within 45 days as per the MSMED Act.
8. Any dispute is subject to Mumbai jurisdiction.`;

const REQUEST_TYPES: Record<string, number> = {
  Request: 1,
  Contract: 2,
  Reorder: 3,
  Regular: 4,
};

type Option = { value: string; label: string; raw?: any };

// ==================================================
// HELPERS
// ==================================================
const money = (n: number) =>
  `₹ ${n.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const pick = (v: any) => String(v?.value ?? v ?? "");

// PR line mein ab kitni quantity order karna baaki hai
const remainingQty = (d: any) =>
  Number(d.REMAINING_QTY ?? (d.APPROVED_QTY || d.REQUEST_QTY || 0));

export const toDocList = (value: any): string[] => {
  let v = value;
  for (let i = 0; i < 3 && typeof v === "string"; i++) {
    const text = v.trim();
    if (!text) return [];
    try {
      v = JSON.parse(text);
    } catch {
      return [text];
    }
  }
  return Array.isArray(v)
    ? v.filter((p) => typeof p === "string" && p.trim() !== "")
    : [];
};

const docUrl = (path: string) =>
  /^https?:\/\//i.test(path)
    ? path
    : `https://erp.autovyn.com/backend/fetch?filePath=${encodeURIComponent(path)}`;

const LOCK = "pointer-events-none opacity-60";

const lineAmounts = (d: any) => {
  const gross = (Number(d.ORDER_QTY) || 0) * (Number(d.RATE) || 0);
  const discount = (gross * (Number(d.DISC_PERCENT) || 0)) / 100;
  const taxable = gross - discount;
  const gst = (taxable * (Number(d.GST_PERCT) || 0)) / 100;
  return { gross, discount, taxable, gst, total: taxable + gst };
};

const inWords = (num: number): string => {
  const ones = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];
  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];
  const below100 = (n: number) =>
    n < 20 ? ones[n] : `${tens[Math.floor(n / 10)]} ${ones[n % 10]}`.trim();
  const words = (n: number): string => {
    const parts: string[] = [];
    if (n >= 10000000) {
      parts.push(`${words(Math.floor(n / 10000000))} Crore`);
      n %= 10000000;
    }
    if (n >= 100000) {
      parts.push(`${below100(Math.floor(n / 100000))} Lakh`);
      n %= 100000;
    }
    if (n >= 1000) {
      parts.push(`${below100(Math.floor(n / 1000))} Thousand`);
      n %= 1000;
    }
    if (n >= 100) {
      parts.push(`${ones[Math.floor(n / 100)]} Hundred`);
      n %= 100;
    }
    if (n) parts.push(below100(n));
    return parts.join(" ");
  };
  const rupees = Math.floor(num);
  const paise = Math.round((num - rupees) * 100);
  const text = rupees ? words(rupees) : "Zero";
  return paise ? `${text} and ${words(paise)} Paise` : text;
};

const escapeHtml = (value: any) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const printTable = (
  company: string,
  title: string,
  headers: string[],
  rows: any[][],
  footer = "",
) => {
  const row = (cells: any[], tag: string) =>
    `<tr>${cells.map((c) => `<${tag}>${escapeHtml(c)}</${tag}>`).join("")}</tr>`;

  printHtml(
    `<title>${escapeHtml(title)}</title>
    <style>
      @page { size: A4 portrait; margin: 6mm; }
      body { font-family: Inter, Arial, sans-serif; font-size: 9.5px; color:#171c2c; margin: 4mm; }
      header { display:flex; justify-content:space-between; border-bottom:2px solid #1f4e89; padding-bottom:6px; margin-bottom:10px; }
      h1 { font-size:15px; color:#1f4e89; margin:0; }
      table { width:100%; border-collapse:collapse; }
      th, td { border:1px solid #d6dce6; padding:5px 4px; text-align:left; vertical-align:middle; }
      th { text-transform:uppercase; font-size:8.5px; }
      tr { page-break-inside:avoid; }
      footer { margin-top:12px; white-space:pre-line; }
    </style>`,
    `<header><h1>${escapeHtml(company)}</h1>
      <span>${escapeHtml(title)} · Printed on ${new Date().toLocaleString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true })}</span></header>
    <table><thead>${row(headers, "th")}</thead>
      <tbody>${rows.map((r) => row(r, "td")).join("")}</tbody></table>
    <footer>${escapeHtml(footer)}</footer>`,
  );
};

// ==================================================
// SMALL COMPONENTS
// ==================================================
const cardClass =
  "rounded-[14px] border border-[#e3e8ef] bg-white shadow-sm dark:border-[#262626] dark:bg-[#0d0d0d]";

const buttonClass =
  "flex items-center justify-center gap-2 rounded-[8px] border border-[#cfd6e2] bg-white px-[15px] py-[9px] text-[13.5px] font-semibold text-[#171c2c] hover:bg-gray-50 disabled:opacity-40 dark:border-[#404040] dark:bg-[#141414] dark:!text-white dark:hover:bg-[#262626]";

const primaryClass =
  "flex items-center justify-center gap-2 rounded-[8px] bg-[#1f4e89] px-[18px] py-[9px] text-[13.5px] font-semibold text-white hover:bg-[#193f70] disabled:opacity-50 dark:bg-[#2563eb] dark:hover:bg-[#3b82f6]";

const cellClass =
  "h-9 rounded-[8px] border border-[#cfd6e2] bg-white px-2 text-[13px] outline-none focus:border-[#1f4e89] dark:border-[#404040] dark:bg-black dark:text-white dark:focus:border-[#3b82f6]";

const Section = ({
  step,
  title,
  right,
  locked = false,
  children,
}: {
  step: number;
  title: string;
  right?: React.ReactNode;
  locked?: boolean;
  children: React.ReactNode;
}) => (
  <section className={cardClass}>
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-[14px] border-b border-[#e3e8ef] bg-[#f8f9fc] px-6 py-4 dark:border-[#262626] dark:bg-[#141414]">
      <h3 className="flex items-center gap-3 text-[15px] font-bold text-[#171c2c] dark:text-white">
        <span className="flex h-6 w-6 items-center justify-center rounded-[6px] bg-[#1f4e89] text-[12px] text-white dark:bg-[#2563eb]">
          {step}
        </span>
        {title}
      </h3>
      {right && <div className={locked ? LOCK : ""}>{right}</div>}
    </div>
    <div className={locked ? LOCK : ""}>{children}</div>
  </section>
);

// ==================================================
// ITEM PICKER DIALOG
// ==================================================
const ItemPickerDialog = ({
  items,
  contractRates,
  onPick,
  onClose,
}: {
  items: any[];
  contractRates: Map<string, any>;
  onPick: (item: any) => void;
  onClose: () => void;
}) => {
  const [search, setSearch] = useState("");
  const [showAll, setShowAll] = useState(true);
  const [selectedItem, setSelectedItem] = useState<any>(null);

  const rows = items.filter((it) => {
    if (!showAll && !contractRates.has(String(it.UTD))) return false;
    const q = search.trim().toLowerCase();
    return !q || `${it.Name || ""} ${it.Model || ""}`.toLowerCase().includes(q);
  });

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-[1100px] flex-col rounded-[16px] bg-white shadow-xl dark:bg-[#0d0d0d] dark:text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#e3e8ef] px-6 py-4 dark:border-[#262626]">
          <div className="flex items-center gap-3">
            <button type="button" className={buttonClass} onClick={onClose}>
              <ArrowLeft size={15} /> Back
            </button>
            <h2 className="text-[18px] font-bold">Select Item</h2>
          </div>
          <button type="button" className={buttonClass} onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 px-6 pt-5">
          <input
            autoFocus
            className={`${cellClass} h-11 min-w-[220px] flex-1 border-2 border-[#1f4e89]`}
            placeholder="Search by name or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <label className={`${buttonClass} cursor-pointer`}>
            <input
              type="checkbox"
              checked={showAll}
              onChange={(e) => setShowAll(e.target.checked)}
            />
            Show all items
          </label>
        </div>

        <div className="mx-6 my-4 min-h-0 flex-1 overflow-auto rounded-[10px] border border-[#e3e8ef] dark:border-[#262626]">
          <table className="w-full text-left text-[13.5px]">
            <thead className="sticky top-0 bg-[#f1f4f9] text-[12px] uppercase text-[#3d4659] dark:bg-[#141414] dark:text-[#a3a3a3]">
              <tr>
                <th className="w-10 px-4 py-3">Select</th>
                {["Code", "Item", "Subcategory", "Type", "UOM"].map((h) => (
                  <th key={h} className="px-4 py-3">
                    {h}
                  </th>
                ))}
                <th className="px-4 py-3 text-right">Contract rate</th>
                <th className="px-4 py-3 text-right">Last price</th>
                <th className="px-4 py-3 text-right">Stock</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td
                    colSpan={9}
                    className="px-4 py-8 text-center text-[#5b6478]"
                  >
                    No items found
                  </td>
                </tr>
              )}
              {rows.map((it) => {
                const contract = contractRates.get(String(it.UTD));
                const stock = Number(it.Qty) || 0;
                const isSelected =
                  selectedItem && String(selectedItem.UTD) === String(it.UTD);
                return (
                  <tr
                    key={it.UTD}
                    className={`cursor-pointer border-b border-[#e3e8ef] dark:border-[#262626] ${
                      isSelected
                        ? "bg-[#eff6ff] dark:bg-[#1e293b]"
                        : "hover:bg-[#f4f6fa] dark:hover:bg-[#141414]"
                    }`}
                    onClick={() => setSelectedItem(isSelected ? null : it)}
                  >
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={!!isSelected}
                        onChange={() => setSelectedItem(isSelected ? null : it)}
                        onClick={(e) => e.stopPropagation()}
                        className="h-4 w-4 cursor-pointer accent-[#1f4e89]"
                      />
                    </td>
                    <td className="px-4 py-3">{it.Model || "—"}</td>
                    <td className="px-4 py-3 font-bold">{it.Name}</td>
                    <td className="px-4 py-3">{it.Subcategory_Name || "—"}</td>
                    <td className="px-4 py-3">{it.ITEM_TYPE_NAME || "—"}</td>
                    <td className="px-4 py-3">{it.UOM1Name || "—"}</td>
                    <td className="px-4 py-3 text-right font-bold text-[#047857]">
                      {contract ? money(Number(contract.rate) || 0) : "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {money(Number(it.Unit_Rate) || 0)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span
                        className={`rounded-[6px] px-2 py-1 text-[12.5px] font-semibold ${
                          stock > 0
                            ? "bg-[#dcfce7] text-[#166534]"
                            : "bg-[#fee2e2] text-[#b91c1c]"
                        }`}
                      >
                        {stock} {it.UOM1Name || ""}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end gap-2 border-t border-[#e3e8ef] px-6 py-4 dark:border-[#262626]">
          <button type="button" className={buttonClass} onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            disabled={!selectedItem}
            onClick={() => selectedItem && onPick(selectedItem)}
            className="inline-flex items-center gap-2 rounded-[8px] bg-[#1f4e89] px-5 py-2 text-[13.5px] font-semibold text-white transition hover:bg-[#183d6b] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

// ==================================================
// FORM
// ==================================================
const PurchaseOrderForm = ({
  requests,
  branches,
  departments,
  orders = [],
  readOnly,
  onBack,
  onSaved,
}: {
  requests: any[];
  branches: Option[];
  departments: Option[];
  orders?: any[]; // vendor detail ke "Total orders" ke liye
  readOnly: boolean;
  onBack: () => void;
  onSaved: () => void;
}) => {
  const user = useCurrentUser();
  const router = useRouter();
  const { formData, setFormData } = useFormData();
  const master: any = formData.PO_MST;
  const details: any[] = formData.PO_DTL;
  const isEdit = !!master.TRAN_ID;

  const [source, setSource] = useState(
    () =>
      Object.keys(REQUEST_TYPES).find(
        (key) => REQUEST_TYPES[key] === Number(master.REQUEST_TYPE),
      ) || "Regular",
  );
  const [categories, setCategories] = useState<Option[]>([]);
  const [category, setCategory] = useState(
    String((formData.PO_DTL[0] as any)?.CATEGORY_ID || ""),
  );
  const [subCategories, setSubCategories] = useState<Option[]>([]);
  const [uoms, setUoms] = useState<any[]>([]);
  const [vendors, setVendors] = useState<Option[]>([]);
  const [loadingVendors, setLoadingVendors] = useState(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("po_return_draft");
      if (!raw) return;
      sessionStorage.removeItem("po_return_draft");
      const saved = JSON.parse(raw);
      if (saved?.category) setCategory(saved.category);
      if (saved?.master) setMaster((prev: any) => ({ ...prev, ...saved.master }));
      if (Array.isArray(saved?.details)) setDetails(saved.details);
    } catch {}
  }, []);
  const [stateOptions, setStateOptions] = useState<Option[]>([]);
  const [cityOptions, setCityOptions] = useState<Option[]>([]);

   useEffect(() => {
    let alive = true;
    axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Tvicm/findMasters`,
        { multi_loc: 1, DMSMode: true },
        { headers: { compcode: user?.Comp_Code } }
      )
      .then((res) => {
        if (!alive) return;
const d = res?.data?.data || res?.data?.Result || res?.data || {};           const pickArr = (rx: RegExp): Option[] => {
          for (const [k, v] of Object.entries(d)) {
            if (rx.test(k) && Array.isArray(v)) {
              return v
                .flat(Infinity)
                .filter((x: any) => x?.value != null && x?.label)
                .map((x: any) => ({ value: String(x.label), label: String(x.label) }));
            }
          }
          return [];
        };
        setStateOptions(pickArr(/state/i));
        setCityOptions(pickArr(/city/i));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user?.Comp_Code]);
  const [manualVendor, setManualVendor] = useState(
    !!master.VENDOR_NAME && !master.VENDOR_ID,
  );
  const [termsType, setTermsType] = useState(
    master.TERMS_TEXT ? "own" : "standard",
  );
  const [busy, setBusy] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [reorderItems, setReorderItems] = useState<any[]>([]);
  const [vendorRateItems, setVendorRateItems] = useState<any[]>([]);
  const [dialog, setDialog] = useState<{
    type: "request" | "vendor" | "list" | "details";
    mode?: "rate" | "reorder";
    contract?: Contract;
  } | null>(null);
  const [picker, setPicker] = useState<{
    index: number;
    categoryId: string;
    items: any[];
  } | null>(null);

  const headers = { compcode: user?.Comp_Code, name: user?.name };
  const post = (path: string, body: any, extra: object = {}) =>
    axios.post(`${process.env.NEXT_PUBLIC_URL}${path}`, body, {
      headers: { ...headers, ...extra },
    });

  const alertToast = (
    title: string,
    icon: "warning" | "error" | "success" | "info",
  ) => {
    const dark =
      typeof document !== "undefined" &&
      document.documentElement.classList.contains("dark");
    Swal.fire({
      toast: true,
      position: "top-end",
      icon,
      title,
      showConfirmButton: false,
      timer: 3000,
      background: dark ? "#000000" : "#ffffff",
      color: dark ? "#e5e7eb" : "#171c2c",
    });
  };

  const setMaster = (name: string, value: any) =>
    setFormData((prev: any) => ({
      ...prev,
      PO_MST: { ...prev.PO_MST, [name]: value },
    }));

  const patchRow = (index: number, patch: object) =>
    setFormData((prev: any) => ({
      ...prev,
      PO_DTL: prev.PO_DTL.map((d: any, i: number) =>
        i === index ? { ...d, ...patch } : d,
      ),
    }));

  const addRow = (after: number) =>
    setFormData((prev: any) => {
      const rows = [...prev.PO_DTL];
      rows.splice(after + 1, 0, {
        ...initialPODtl(rows.length + 1, user?.name || null),
        EXPECTED_DATE: rows[after]?.EXPECTED_DATE || null,
        GST_PERCT: 18,
      });
      return { ...prev, PO_DTL: rows };
    });

  const removeRow = (index: number) =>
    setFormData((prev: any) => {
      const rows = prev.PO_DTL.filter((_: any, i: number) => i !== index);
      return {
        ...prev,
        PO_DTL: rows.length ? rows : [initialPODtl(1, user?.name || null)],
      };
    });

  const branch = branches.find(
    (b) => b.value === String(master.DELIVERY_BRANCH_ID),
  )?.raw;

  const delivery = {
    contact: String(master.DELIVERY_CONTACT ?? branch?.contact ?? ""),
    city: String(master.DELIVERY_CITY ?? branch?.city ?? ""),
    state: String(master.DELIVERY_STATE ?? branch?.state ?? ""),
    address: String(master.DELIVERY_ADDRESS ?? branch?.address ?? ""),
  };

  const deliveryFromBranch = (id: any) => {
    const raw = branches.find((b) => b.value === String(id))?.raw;
    return {
      DELIVERY_BRANCH_ID: Number(id) || null,
      DELIVERY_CONTACT: raw?.contact || "",
      DELIVERY_CITY: raw?.city || "",
      DELIVERY_STATE: raw?.state || "",
      DELIVERY_ADDRESS: raw?.address || "",
    };
  };

  // --------------------------------------------------
  // VENDOR LIST
  // --------------------------------------------------
  const vendorRequest = useRef(0);

  const loadVendors = async (catId: string = category) => {
    const requestNo = ++vendorRequest.current; // ignore older, slower responses
    if (!user?.Comp_Code || !catId) {
      setVendors([]);
      return;
    }

    setLoadingVendors(true);
    try {
      const res = await post(VENDOR_API, {
        compcode: user.Comp_Code,
        Export_Type: 1,
        CATEGORY_ID: Number(catId),
      });
      if (requestNo !== vendorRequest.current) return;

      if (res.data?.Status === false) {
        setVendors([]);
        alertToast(res.data?.Message || "Unable to load vendors", "error");
        return;
      }

      const vendorList = Array.isArray(res.data?.Result)
        ? res.data.Result
        : Array.isArray(res.data?.Data)
          ? res.data.Data
          : [];

      const mapped: Option[] = vendorList
        .filter((v: any) => {
          const status = String(v.status || "").toUpperCase();
          return !status || status === "ACTIVE";
        })
        .map((v: any) => ({
          value: String(v.id ?? ""),
          label: v.vendor_code
            ? `${v.vendor_name} (${v.vendor_code})`
            : String(v.vendor_name || ""),
          raw: {
            ...v,
            address: [v.address1, v.address2].filter(Boolean).join(", "),
            categoryName: v.vendor_category || "",
          },
        }))
        .filter((v: Option) => v.value && v.label);

      setVendors(mapped);
    } catch (error: any) {
      if (requestNo !== vendorRequest.current) return;
      console.error("Vendor list error:", error);
      setVendors([]);
      alertToast(
        error?.response?.data?.Message || "Unable to load vendors",
        "error",
      );
    } finally {
      if (requestNo === vendorRequest.current) setLoadingVendors(false);
    }
  };

  useEffect(() => {
    loadVendors(category);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.Comp_Code, category]);

  useEffect(() => {
    if (!user?.Comp_Code) return;
    const load = async () => {
      try {
        const res = await post("/Purchase/PurchaseEntryAsset", {});
        setCategories(Array.isArray(res.data) ? res.data : []);
      } catch (error) {
        console.error("Asset category error:", error);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.Comp_Code]);

  // --------------------------------------------------
  // PO NUMBER
  // --------------------------------------------------
  useEffect(() => {
    if (!user?.Comp_Code || readOnly || isEdit) return;
    const empCode =
      user?.EMPCODE || user?.EmpCode || user?.Emp_Code || user?.EMP_CODE;
    if (!empCode) return;

    const fetchPONumber = async () => {
      try {
        const res = await post("/Purchase/AssetRequestPoNumber", {
          EmpCode: empCode,
          TRAN_TYPE: 2,
        });
        const data = res.data;
        const poNumber =
          data?.PrNumber ??
          data?.PO_NO ??
          data?.DOC_NO ??
          data?.Result?.PrNumber ??
          data?.Result?.PO_NO ??
          data?.Result?.DOC_NO ??
          data?.Data?.PrNumber ??
          data?.Data?.PO_NO ??
          data?.Data?.DOC_NO;

        if (poNumber) {
          setFormData((prev: any) => ({
            ...prev,
            PO_MST: { ...prev.PO_MST, DOC_NO: String(poNumber) },
          }));
        }
      } catch (error: any) {
        console.error("PO Number Fetch Error:", error?.response?.data || error);
      }
    };
    fetchPONumber();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.Comp_Code, user?.EMPCODE, readOnly, isEdit]);

  // --------------------------------------------------
  // SUB CATEGORIES + UOM
  // --------------------------------------------------
  useEffect(() => {
    setSubCategories([]);
    setUoms([]);
    if (!category) return;

    post("/Purchase/paymentmode", {
      branch: user?.branch,
      asset: category,
      Location1: user?.branch,
    })
      .then((res) => {
        setSubCategories(
          (res.data?.AssetSubcategory || []).map((s: any) => ({
            value: String(s.value),
            label: String(s.label || ""),
          })),
        );
        setUoms(res.data?.UOM || []);
      })
      .catch((error) => console.error("Subcategory error:", error));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  // --------------------------------------------------
  // RATE / REORDER LINES KA SUB CATEGORY NAAM
  // API sirf SUB_CATEGORY_ID deti hai, isliye naam aur category yahan se
  // --------------------------------------------------
  const subCategoryMap = useRef<Promise<
    Map<string, { label: string; categoryId: string }>
  > | null>(null);

  const loadSubCategoryMap = () => {
    subCategoryMap.current ??= (async () => {
      const map = new Map<string, { label: string; categoryId: string }>();
      await Promise.all(
        categories.map(async (c) => {
          const res = await post("/Purchase/paymentmode", {
            branch: user?.branch,
            asset: c.value,
            Location1: user?.branch,
          });
          (res.data?.AssetSubcategory || []).forEach((sub: any) =>
            map.set(String(sub.value), {
              label: String(sub.label || ""),
              categoryId: String(c.value),
            }),
          );
        }),
      );
      return map;
    })();
    return subCategoryMap.current;
  };

  const needsName = (d: any) =>
    d.CONTRACT_VENDOR_ID && d.SUB_CATEGORY_ID && !d.SUB_CATEGORY_NAME;

  useEffect(() => {
    if (!categories.length || !details.some(needsName)) return;

    loadSubCategoryMap()
      .then((map) => {
        const first = details.find(needsName);
        const firstCategory = map.get(
          String(first?.SUB_CATEGORY_ID),
        )?.categoryId;
        if (firstCategory) setCategory(firstCategory);

        setFormData((prev: any) => ({
          ...prev,
          PO_DTL: prev.PO_DTL.map((d: any) => {
            const found = needsName(d) && map.get(String(d.SUB_CATEGORY_ID));
            if (!found) return d;
            return {
              ...d,
              SUB_CATEGORY_NAME: found.label,
              CATEGORY_ID: Number(found.categoryId),
              CATEGORY_NAME:
                categories.find((c) => String(c.value) === found.categoryId)
                  ?.label || null,
            };
          }),
        }));
      })
      .catch((error) => {
        subCategoryMap.current = null;
        console.error("Subcategory name error:", error);
      });
  }, [details, categories]);

  // --------------------------------------------------
  // LOAD VENDOR RATE + REORDER
  // --------------------------------------------------
  const loadVendorDetails = async (vendorId: string, catId: string) => {
    if (!vendorId || !user?.Comp_Code) {
      setContracts([]);
      setReorderItems([]);
      setVendorRateItems([]);
      return;
    }

    try {
      const [rateRes, reorderRes] = await Promise.all([
        post(RATE_CONTRACT_API, {
          vendor_id: Number(vendorId),
          LOC_CODE: Number(user?.branch) || null,
        }),
        post(REORDER_API, {
          vendor_id: Number(vendorId),
          category_id: catId ? Number(catId) : null,
        }),
      ]);

      const rateRows = Array.isArray(rateRes.data?.Result)
        ? rateRes.data.Result
        : [];
      const reorderRows = Array.isArray(reorderRes.data?.Result)
        ? reorderRes.data.Result
        : [];

      setVendorRateItems(rateRows);
      setReorderItems(reorderRows);

      const v = vendors.find((x) => x.value === String(vendorId))?.raw || {};

      if (rateRows.length || reorderRows.length) {
        const contract: Contract = {
          VENDOR_ID: v.id || Number(vendorId),
          VENDOR_NAME: v.vendor_name || "",
          VENDOR_CODE: v.vendor_code || "",
          CONTACT_NAME: v.contact_person || "",
          MOBILE: v.mobile || "",
          EMAIL: v.email || "",
          ADDRESS: v.address || v.address1 || "",
          GSTIN: v.gstin || "",
          RC_FROM: v.rc_from || "",
          RC_TO: v.rc_to || "",
          RC_TYPE: v.rc_type || "",
          CONTRACT_NO: `RC-${String(v.id || vendorId).padStart(4, "0")}`,
          ITEMS: rateRows.map((r: any) => {
            const subId = r.SUB_CATEGORY_ID || r.sub_category_id || null;
            const subName =
              subCategories.find((s) => String(s.value) === String(subId))
                ?.label || "";

            return {
              ITEM_ID: Number(r.item_code) || null,
              ITEM_CODE: String(r.item_code || ""),
              ITEM_NAME: String(
                r.ITEM_NAME || r.item_name || r.item_code || "",
              ),
              ITEM_DESCRIPTION: String(r.ITEM_DESCRIPTION || ""),
              CATEGORY_ID: r.CATEGORY_ID || r.category_id || null,
              SUB_CATEGORY_ID: subId,
              SUB_CATEGORY_NAME: subName,
              RATE: Number(r.rate) || 0,
              GST_PERCENT: Number(r.gst) || 0,
              MOQ: Number(r.moq) || 1,
              LEAD_DAYS: Number(r.lead_days) || 1,
              DISC_PERCENT: Number(r.disc) || 0,
              UOM: r.uom || "",
              HSN_CODE: r.hsn || r.Asset_Nature || r.HSN || "",
              STOCK: Number(r.AVAILABLE_STOCK) || 0,
            };
          }),
        };
        setContracts([contract]);
      } else {
        setContracts([]);
      }
    } catch (err) {
      console.error("Vendor details error:", err);
      setContracts([]);
      setReorderItems([]);
      setVendorRateItems([]);
    }
  };

  // Category change hone par current vendor ka reorder refresh
  useEffect(() => {
    if (master.VENDOR_ID) {
      loadVendorDetails(String(master.VENDOR_ID), category);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  // --------------------------------------------------
  // SELECT ITEM (Manual) - popup picker
  // --------------------------------------------------
  const selectItem = async (index: number) => {
    const row = details[index];
    const categoryId = row.CATEGORY_ID || category;
    if (!categoryId || !row.SUB_CATEGORY_ID) {
      alertToast("Select asset category and subcategory first", "warning");
      return;
    }
    try {
      const res = await post(ITEM_VIEW_API, {
        Category: Number(categoryId),
        Subcategory: Number(row.SUB_CATEGORY_ID),
      });
      const items: any[] = res.data?.result || [];
      if (!items.length) {
        alertToast("No items found", "info");
        return;
      }
      setPicker({ index, categoryId: String(categoryId), items });
    } catch (error) {
      console.error("Items error:", error);
      alertToast("Unable to load items", "error");
    }
  };

  const pickItem = (it: any) => {
    if (!picker) return;
    // vendor ke rate contract mein is item ka rate ho to wahi lagao
    const contract = vendorRateItems.find(
      (r: any) => String(r.item_code) === String(it.UTD),
    );
    patchRow(picker.index, {
      CATEGORY_ID: Number(picker.categoryId) || null,
      CATEGORY_NAME: it.Category_Name || null,
      SUB_CATEGORY_NAME: it.Subcategory_Name || null,
      ITEM_ID: Number(it.UTD) || null,
      ITEM_CODE: it.Model ? String(it.Model) : null,
      HSN_CODE: it.Asset_Nature || it.HSN || it.hsn || "",
      ITEM_NAME: it.Name || "",
      ITEM_DESC: [it.Name, it.Model].filter(Boolean).join(" - "),
      UOM: it.UOM1Name || null,
      ITEM_TYPE: it.ITEM_TYPE_NAME || null,
      RATE: Number(contract?.rate ?? it.Unit_Rate) || 0,
      DISC_PERCENT: Number(contract?.disc) || 0,
      ...(contract ? { GST_PERCT: Number(contract.gst) || 0 } : {}),
      AVAILABLE_STOCK: Number(it.Qty) || 0,
    });
    setPicker(null);
  };

  // ✅ API se View_on_po_page=1 ke according filtered requests aa rahi hain
  // isliye client-side filter hata diya — jo aaya wahi use karo
  const readyRequests = requests;
  const isFilled = (d: any) => d.REF_DTL_ID || d.ITEM_CODE || d.ITEM_DESC;

  // --------------------------------------------------
  // ADD FROM PURCHASE REQUEST
  // --------------------------------------------------
  const addRequest = (request: any) => {
    const rawItems = request.PO_DTL || [];
    const open = rawItems.filter((d: any) => remainingQty(d) > 0);

    setDialog(null);

    if (!open.length) {
      Swal.fire(
        "No quantity left to order",
        "Quantity of this request is 0 or already ordered.",
        "warning",
      );
      return;
    }

    const prDocs = toDocList(request.DOCUMENT_PATH);

    setFormData((prev: any) => ({
      PO_MST: {
        ...prev.PO_MST,
        REF_TRAN_ID: Number(request.TRAN_ID),
        SOURCE_TYPE: 1,
        REQUEST_TYPE: REQUEST_TYPES.Request,
        DEPARTMENT_ID: Number(request.DEPARTMENT_ID) || null,
        BRANCH_ID: Number(request.BRANCH_ID) || null,
        ...deliveryFromBranch(request.DELIVERY_BRANCH_ID),
        DOCUMENT_PATH: [
          ...toDocList(prev.PO_MST.DOCUMENT_PATH).filter(
            (p) => !(prev.PO_MST.PR_DOCS || []).includes(p),
          ),
          ...prDocs,
        ],
        PR_DOCS: prDocs,
      },
      PO_DTL: open.map((d: any, i: number) => ({
        ...initialPODtl(i + 1, user?.name || null),
        REF_DTL_ID: Number(d.UTD),
        CATEGORY_ID: Number(d.CATEGORY_ID) || null,
        CATEGORY_NAME: d.CATEGORY_NAME || "",
        SUB_CATEGORY_ID: Number(d.SUB_CATEGORY_ID) || null,
        SUB_CATEGORY_NAME: d.SUB_CATEGORY_NAME || "",
        ITEM_ID: d.ITEM_ID || null,
        ITEM_CODE: d.ITEM_ID ? d.ITEM_CODE || "" : "",
        ITEM_NAME: d.ITEM_ID ? d.ITEM_NAME || "" : "",
        ITEM_DESC: d.ITEM_DESC || d.OTHER_ITEM || d.ITEM_NAME || "",
        HSN_CODE: d.HSN_CODE || "",
        UOM: d.UOM || "",
        ITEM_TYPE: d.ITEM_TYPE || "",
        REQUEST_QTY: Number(d.REQUEST_QTY) || 0,
        APPROVED_QTY: Number(d.APPROVED_QTY) || 0,
        ORDER_QTY: remainingQty(d),
        REMAINING_QTY: remainingQty(d),
        RATE: Number(d.RATE) || 0,
        AVAILABLE_STOCK: d.AVAILABLE_STOCK ?? null,
        GST_PERCT: Number(d.GST_PERCT) || 18,
        EXPECTED_DATE: prev.PO_DTL[0]?.EXPECTED_DATE || null,
      })),
    }));

    setSource("Request");
    if (open[0]?.CATEGORY_ID) setCategory(String(open[0].CATEGORY_ID));
    setTimeout(() => goToItems(), 200);
  };

  // --------------------------------------------------
  // ADD CONTRACT / REORDER ITEMS
  // --------------------------------------------------
  const addContractItems = (
    contract: Contract,
    mode: "rate" | "reorder",
    selected: (ContractItem & { QTY: number })[],
  ) => {
    const vendorId = String(contract.VENDOR_ID);
    setFormData((prev: any) => {
      const kept = prev.PO_DTL.filter(
        (d: any) =>
          isFilled(d) &&
          (!d.CONTRACT_VENDOR_ID || d.CONTRACT_VENDOR_ID === vendorId) &&
          !selected.some((i) => i.ITEM_CODE === d.ITEM_CODE),
      );

      return {
        PO_MST: {
          ...prev.PO_MST,
          VENDOR_ID: contract.VENDOR_ID,
          VENDOR_NAME: contract.VENDOR_NAME,
          VENDOR_CONTACT_NAME: contract.CONTACT_NAME || "",
          VENDOR_MOBILE: contract.MOBILE || "",
          VENDOR_EMAIL: contract.EMAIL || "",
          VENDOR_ADDRESS: contract.ADDRESS || "",
          CREATED_FROM: mode === "reorder" ? "Reorder plan" : "Rate contract",
        },
        PO_DTL: [
          ...kept,
          ...selected.map((i) => {
            const deliver = new Date();
            deliver.setDate(deliver.getDate() + (Number(i.LEAD_DAYS) || 5));
            return {
              ...initialPODtl(1, user?.name || null),
              CATEGORY_ID: i.CATEGORY_ID || null,
              CATEGORY_NAME:
                categories.find(
                  (c) => String(c.value) === String(i.CATEGORY_ID),
                )?.label || null,
              SUB_CATEGORY_ID: i.SUB_CATEGORY_ID || null,
              SUB_CATEGORY_NAME:
                (i as any).SUB_CATEGORY_NAME ||
                subCategories.find(
                  (s) => String(s.value) === String(i.SUB_CATEGORY_ID),
                )?.label ||
                "",
              ITEM_ID: i.ITEM_ID || null,
              ITEM_CODE: i.ITEM_CODE,
              ITEM_NAME: i.ITEM_NAME || i.ITEM_CODE,
              ITEM_DESC: (i as any).ITEM_DESCRIPTION || "",
              HSN_CODE: i.HSN_CODE || null,
              UOM: i.UOM || null,
              ORDER_QTY: i.QTY,
              RATE: Number(i.RATE) || 0,
              DISC_PERCENT: Number(i.DISC_PERCENT) || 0,
              GST_PERCT: Number(i.GST_PERCENT ?? 18),
              EXPECTED_DATE: deliver.toLocaleDateString("en-CA"),
              AVAILABLE_STOCK: (i as any).STOCK ?? null,
              CONTRACT_VENDOR_ID: vendorId,
              IS_REORDER: mode === "reorder",
              ITEM_DESC: i.ITEM_DESCRIPTION || "",
            };
          }),
        ],
      };
    });
    if (mode === "reorder") setSource("Reorder");
    setManualVendor(!vendors.some((v) => v.value === vendorId));
    setDialog(null);
  };

  const vendorContract = contracts.find(
    (c) => String(c.VENDOR_ID) === String(master.VENDOR_ID),
  );
  const dueCount = reorderItems.length;

  const goToItems = () => {
    const section = document.getElementById("po-items");
    section?.scrollIntoView({ behavior: "smooth", block: "start" });
    section
      ?.querySelector<HTMLInputElement>('input[placeholder="Item description"]')
      ?.focus({ preventScroll: true });
  };

  // --------------------------------------------------
  // SELECT VENDOR
  // --------------------------------------------------
  const selectVendor = (value: string) => {
    const v = vendors.find((o) => o.value === value)?.raw || {};
    const keep = (d: any) =>
      !d.CONTRACT_VENDOR_ID || d.CONTRACT_VENDOR_ID === value;
    setFormData((prev: any) => ({
      ...prev,
      PO_DTL: prev.PO_DTL.some(keep)
        ? prev.PO_DTL.filter(keep)
        : [initialPODtl(1, user?.name || null)],
      PO_MST: {
        ...prev.PO_MST,
        VENDOR_ID: value || null,
        VENDOR_NAME:
          v.vendor_name || v.VENDOR_NAME || v.Vendor_Name || v.name || "",
        VENDOR_CONTACT_NAME:
          v.contact_name ||
          v.contact_person ||
          v.CONTACT_NAME ||
          v.CONTACT_PERSON ||
          "",
        VENDOR_GSTIN:
          v.gstin || v.GSTIN || v.GST_No || v.GST_NO || v.gst_no || "",
        VENDOR_MOBILE:
          v.mobile ||
          v.MOBILE ||
          v.Mobile_No ||
          v.MOBILE_NO ||
          v.phone ||
          v.PHONE ||
          "",
        VENDOR_EMAIL: v.email || v.EMAIL || v.Email || "",
        VENDOR_ADDRESS:
          v.address ||
          v.ADDRESS ||
          v.Address ||
          v.vendor_address ||
          v.VENDOR_ADDRESS ||
          "",
      },
    }));
    setManualVendor(false);

    // Vendor select hote hi rate + reorder fetch
    loadVendorDetails(value, category);
  };

  // --------------------------------------------------
  // UPLOAD FILES
  // --------------------------------------------------
  const uploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []);
    e.target.value = "";
    setBusy(true);
    try {
      for (const file of selected) {
        const body = new FormData();
        body.append("name", user?.name || "");
        body.append("Image", file);
        const res = await post("/Purchase/uploadedImage", body, {
          token: user?.email,
        });
        const path =
          typeof res.data === "string"
            ? res.data.trim()
            : res.data?.path || res.data?.filePath || res.data?.FileName;

        if (!path || String(path).toLowerCase() === "no file uploaded")
          throw new Error(file.name);

        setFormData((prev: any) => ({
          ...prev,
          PO_MST: {
            ...prev.PO_MST,
            DOCUMENT_PATH: [...toDocList(prev.PO_MST.DOCUMENT_PATH), path],
          },
        }));
      }
    } catch (error) {
      console.error("Upload error:", error);
      alertToast("File upload failed", "error");
    } finally {
      setBusy(false);
    }
  };

  // --------------------------------------------------
  // TOTALS
  // --------------------------------------------------
  const lines = details.map(lineAmounts);
  const sum = (key: keyof ReturnType<typeof lineAmounts>) =>
    lines.reduce((total, l) => total + l[key], 0);

  const subTotal = sum("gross");
  const discount = sum("discount");
  const gst = sum("gst");
  const beforeRound = subTotal - discount + gst;
  const grandTotal = Math.round(beforeRound * 100) / 100;
  const roundOff = 0;
  const itemCount = details.filter((d) => d.ITEM_CODE || d.ITEM_DESC).length;

  const terms =
    termsType === "standard"
      ? STANDARD_TERMS
      : termsType === "vendor"
        ? vendors.find((v) => v.value === String(master.VENDOR_ID))?.raw
            ?.TERMS || ""
        : master.TERMS_TEXT || "";

  // --------------------------------------------------
  // SAVE
  // --------------------------------------------------
  const save = async () => {
    const rows = details.filter(isFilled);
    const overQty = rows.find(
      (d) =>
        d.REMAINING_QTY !== undefined &&
        Number(d.ORDER_QTY) > Number(d.REMAINING_QTY),
    );
    const isPR = rows.some((d) => d.REF_DTL_ID);

    const picked = String(master.VENDOR_ID || "").trim();
    const vendorRaw = vendors.find(
      (v) => v.value === picked || v.raw?.vendor_code === picked,
    )?.raw;
    const vendorId = Number(vendorRaw?.id ?? picked) || 0;

    const checks: [boolean, string][] = [
      [
        (isPR || source === "Request") && !Number(master.REF_TRAN_ID),
        "Select a Purchase Request (From Purchase Request)",
      ],
      [!master.DOC_DATE, "Select PO date"],
      [!master.DELIVERY_BRANCH_ID, "Select delivery branch"],
      [!master.DEPARTMENT_ID, "Select department"],
      [
        !vendorId || !master.VENDOR_NAME,
        !picked
          ? "Select vendor"
          : !vendorId
            ? `Vendor ID not found for ${picked}`
            : "Vendor name is empty",
      ],
      [!master.VENDOR_CONTACT_NAME, "Enter contact name"],
      [
        !/^\d{10}$/.test(master.VENDOR_MOBILE || ""),
        "Enter 10 digit mobile number",
      ],
      [
        !/^\S+@\S+\.\S+$/.test(master.VENDOR_EMAIL || ""),
        "Enter valid vendor email",
      ],
      [!rows.length, "Add at least one item"],
      [
        isPR && rows.some((d) => !d.REF_DTL_ID),
        "Purchase Request items and manual items cannot be in the same order",
      ],
      [
        !isPR &&
          rows.some((d) => !Number(d.ITEM_ID) || !(d.CATEGORY_ID || category)),
        "Choose every item using the Select Item button",
      ],
      [
        rows.some((d) => !(Number(d.ORDER_QTY) > 0)),
        "Quantity must be greater than zero",
      ],
      [
        !!overQty,
        `Only ${overQty?.REMAINING_QTY} quantity is left for ${overQty?.ITEM_DESC}`,
      ],
      // [
      //   rows.some((d) => !String(d.ITEM_CODE ?? "").trim()),
      //   "Item Code is mandatory for every item",
      // ],
    ];
    const failed = checks.find(([bad]) => bad);
    if (failed) {
      alertToast(failed[1], "warning");
      return;
    }

    if (isEdit && !UPDATE_API) {
      alertToast("Update API is not set", "warning");
      return;
    }

    const deliveryDates = rows
      .map((d) => d.EXPECTED_DATE)
      .filter(Boolean)
      .sort();

    const PO_MST = {
      REF_TRAN_ID: isPR ? Number(master.REF_TRAN_ID) : null,
      DOC_NO: master.DOC_NO,
      DOC_DATE: master.DOC_DATE,
      SOURCE_TYPE:
        isEdit && master.SOURCE_TYPE
          ? Number(master.SOURCE_TYPE)
          : isPR
            ? 1
            : 2,
      REQUEST_TYPE: isPR ? REQUEST_TYPES.Request : REQUEST_TYPES[source],
      DEPARTMENT_ID: master.DEPARTMENT_ID,
      BRANCH_ID: master.BRANCH_ID || master.DELIVERY_BRANCH_ID,
      DELIVERY_BRANCH_ID: master.DELIVERY_BRANCH_ID,
      DELIVERY_CONTACT: delivery.contact || null,
      DELIVERY_CITY: delivery.city || null,
      DELIVERY_STATE: delivery.state || null,
      DELIVERY_ADDRESS: delivery.address || null,
      REQUESTED_BY:
        String(user?.EMPCODE || user?.Emp_Code || user?.emp_code || "") || null,
      VENDOR_ID: vendorId,
      VENDOR_NAME: master.VENDOR_NAME,
      VENDOR_CONTACT_NAME: master.VENDOR_CONTACT_NAME || null,
      VENDOR_MOBILE: master.VENDOR_MOBILE,
      VENDOR_EMAIL: master.VENDOR_EMAIL,
      VENDOR_GSTIN: master.VENDOR_GSTIN || null,
      VENDOR_ADDRESS: master.VENDOR_ADDRESS || null,
      PAYMENT_TERMS: master.PAYMENT_TERMS || null,
      DELIVERY_TERMS: master.DELIVERY_TERMS || null,
      EXPECTED_DELIVERY_DATE: deliveryDates[deliveryDates.length - 1] || null,
      REMARK: master.REMARK || null,
      DOCUMENT_PATH: toDocList(master.DOCUMENT_PATH).length
        ? JSON.stringify(toDocList(master.DOCUMENT_PATH))
        : null,
      LOC_CODE: Number(user?.branch) || null,
      CREATED_BY: user?.name || null,
    };

    const PO_DTL = rows.map((d, i) => ({
      SR_NO: i + 1,
      REF_DTL_ID: Number(d.REF_DTL_ID) || null,
      CATEGORY_ID: Number(d.CATEGORY_ID || category) || null,
      CATEGORY_NAME:
        d.CATEGORY_NAME ||
        categories.find(
          (c) => String(c.value) === String(d.CATEGORY_ID || category),
        )?.label ||
        null,
      SUB_CATEGORY_ID: Number(d.SUB_CATEGORY_ID) || null,
      SUB_CATEGORY_NAME:
        d.SUB_CATEGORY_NAME ||
        subCategories.find((c) => c.value === String(d.SUB_CATEGORY_ID))
          ?.label ||
        null,
      ITEM_ID: Number(d.ITEM_ID) || null,
      ITEM_CODE: d.ITEM_CODE || null,
      ITEM_NAME: d.ITEM_NAME || d.ITEM_DESC || null,
      ITEM_DESC: d.ITEM_DESC || d.ITEM_NAME || null,
      ITEM_TYPE: d.ITEM_TYPE || null,
      HSN_CODE: d.HSN_CODE || null,
      ORDER_QTY: Number(d.ORDER_QTY),
      RATE: Number(d.RATE) || 0,
      DISCOUNT: Number(d.DISC_PERCENT) || 0,
      DISCOUNT_AMOUNT: +lineAmounts(d).discount.toFixed(2),
      GST_PERCT: Number(d.GST_PERCT) || 0,
      OTHER_ITEM: d.ITEM_ID ? null : d.ITEM_DESC,
      IS_OTHER_ITEM: !d.ITEM_ID,
      UOM: d.UOM || null,
      AVAILABLE_STOCK: Number(d.AVAILABLE_STOCK) || 0,
      MIN_STOCK: Number(d.MIN_STOCK) || 0,
      MAX_STOCK: Number(d.MAX_STOCK) || 0,
      EXPECTED_DATE: d.EXPECTED_DATE || null,
      REMARK: d.REMARK || null,
      RATE_CONTRACT_ID: d.RATE_CONTRACT_ID || null,
      LAST_PURCHASE_RATE: d.LAST_PURCHASE_RATE || null,
    }));

    setBusy(true);
    try {
      const fromSuggestedPreview =
        typeof window !== "undefined" &&
        new URLSearchParams(window.location.search).get("from") ===
          "suggested_preview";
      const submitForApproval = isEdit && !fromSuggestedPreview;
      const payload = {
        submitForApproval,
        PO_MST: isEdit
          ? {
              ...PO_MST,
              TRAN_ID: Number(master.TRAN_ID),
              CREATED_BY: master.CREATED_BY,
              LOC_CODE: master.LOC_CODE,
            }
          : PO_MST,
        PO_DTL,
      };
      const res = await post(isEdit ? UPDATE_API : SAVE_API, payload);

      if (!res.data?.Status)
        throw new Error(res.data?.Message || "Unable to save");

      await Swal.fire(
        isEdit
          ? submitForApproval
            ? "Purchase order sent for approval"
            : "Purchase order updated"
          : "Purchase order placed",
        isEdit
          ? submitForApproval
            ? `${master.DOC_NO} sent for approval`
            : String(master.DOC_NO)
          : `${res.data.DOC_NO} sent for approval`,
        "success",
      );
      onSaved();
    } catch (error: any) {
      console.error("PO save error:", error);
      Swal.fire(
        "Not saved",
        error?.response?.data?.Message || error?.message || "Unable to save",
        "error",
      );
    } finally {
      setBusy(false);
    }
  };

  // --------------------------------------------------
  // SMALL INPUT HELPERS
  // --------------------------------------------------
  const select = (
    title: string,
    name: string,
    options: Option[],
    value: any,
    onChange: (v: string) => void,
    required = false,
  ) => (
    <SelectSearch
      title={title}
      redlabel={required ? "*" : undefined}
      name={name}
      options={options}
      selectedValue={value ? String(value) : ""}
      value={value ? String(value) : ""}
      handleInputChange={(_n: string, v: any) => onChange(pick(v))}
      placeholder="Select"
    />
  );

  const input = (
    title: string,
    name: string,
    extra: Record<string, any> = {},
  ) => (
    <Ainput
      title={title}
      type="text"
      name={name}
      value={master[name] || ""}
      handleInputChange={(_n: string, v: any) => setMaster(name, v)}
      {...extra}
    />
  );

  // --------------------------------------------------
  // SOURCE CARDS
  // --------------------------------------------------
  // card badalne par form naya ho jata hai (PO no., date, branch rehte hain)
  const resetForm = () => {
    const deliver = new Date();
    deliver.setDate(deliver.getDate() + 5);

    setFormData((prev: any) => ({
      PO_MST: {
        ...initialPOMst(),
        DOC_NO: prev.PO_MST.DOC_NO,
        DOC_DATE: prev.PO_MST.DOC_DATE,
        BRANCH_ID: Number(user?.branch) || null,
        CREATED_BY: prev.PO_MST.CREATED_BY,
        ...deliveryFromBranch(user?.branch),
      },
      PO_DTL: [
        {
          ...initialPODtl(1, user?.name || null),
          EXPECTED_DATE: deliver.toLocaleDateString("en-CA"),
          GST_PERCT: 18,
        },
      ],
    }));

    setCategory("");
    setManualVendor(false);
    setTermsType("standard");
    setContracts([]);
    setReorderItems([]);
    setVendorRateItems([]);
    setDialog(null);
    setPicker(null);
  };

  const sources = [
    {
      key: "Request",
      rightKey: "26.2.5",
      icon: ClipboardList,
      title: "From Purchase Request",
      text: "Turn a purchase request into an order.",
      badge: readyRequests.length ? `${readyRequests.length} ready` : "",
      onClick: () => {
        setSource("Request");
        setDialog({ type: "request" });
        setMaster("SOURCE_TYPE", 1);
      },
    },
    {
      key: "Contract",
      rightKey: "26.2.6",
      icon: FileText,
      title: "From Rate Contract",
      text: "Order at rates agreed with the vendor.",
      onClick: () => {
        setSource("Contract");
        setMaster("SOURCE_TYPE", 2);
      },
    },
    {
      key: "Reorder",
      rightKey: "26.2.7",
      icon: Repeat,
      title: "From Reorder List",
      text: "Order items that are due for reorder.",
      badge: dueCount ? `${dueCount} due` : "",
      onClick: () => {
        setSource("Reorder");
        setMaster("SOURCE_TYPE", 2);
      },
    },
    {
      key: "Regular",
      rightKey: "26.2.8",
      icon: PencilLine,
      title: "Regular (Manual)",
      text: "Add any item yourself – one-time or local purchase.",
      onClick: () => {
        setSource("Regular");
        setMaster("SOURCE_TYPE", 2);
        goToItems();
      },
    },
  ].filter((s) => user?.role1?.includes(s.rightKey));

  const lock = readOnly ? LOCK : "";
  const vendorRaw: any =
    vendors.find((v) => v.value === String(master.VENDOR_ID))?.raw || {};

  const fromVendor = (saved: any, ...alt: any[]) =>
    String(saved || alt.find(Boolean) || "");
  const vendorInfo = {
    contact: fromVendor(
      master.VENDOR_CONTACT_NAME,
      vendorRaw.contact_person,
      vendorRaw.contact_name,
      vendorRaw.CONTACT_NAME,
    ),
    mobile: fromVendor(master.VENDOR_MOBILE, vendorRaw.mobile, vendorRaw.phone),
    email: fromVendor(master.VENDOR_EMAIL, vendorRaw.email),
    gstin: fromVendor(master.VENDOR_GSTIN, vendorRaw.gstin, vendorRaw.gst_no),
    address: fromVendor(master.VENDOR_ADDRESS, vendorRaw.address),
  };

  const savedDocs = toDocList(master.DOCUMENT_PATH);

  const vendorOrders = orders.filter(
    (o) =>
      String(o.VENDOR_ID) === String(master.VENDOR_ID) &&
      Number(o.DOC_STATUS) !== 3,
  );
  const lastOrder = vendorOrders
    .map((o) => String(o.DOC_DATE || "").slice(0, 10))
    .filter(Boolean)
    .sort()
    .pop();
  const gbDate = (d: any) =>
    d
      ? new Date(`${String(d).slice(0, 10)}T00:00:00`).toLocaleDateString(
          "en-GB",
        )
      : "";
  const firstOf = (...keys: string[]) =>
    keys.map((key) => vendorRaw[key]).find(Boolean) || "";
  const account = String(firstOf("account_no", "bank_account_no", "ac_no"));

  const vendorFields: [string, string][] = [
    ["Vendor code", firstOf("vendor_code")],
    ["Status", firstOf("status")],
    [
      "Type / Category",
      [firstOf("vendor_type"), firstOf("vendor_category")]
        .filter(Boolean)
        .join(" · "),
    ],
    ["Contact", vendorInfo.contact || firstOf("contact_person")],
    ["Mobile", vendorInfo.mobile || firstOf("mobile", "phone")],
    ["Email", vendorInfo.email || firstOf("email")],
    ["Address", vendorInfo.address || firstOf("address")],
    ["GSTIN", vendorInfo.gstin || firstOf("gstin", "gst_no")],
    ["PAN", firstOf("pan", "pan_no")],
    [
      "MSME",
      [firstOf("msme", "msme_type"), firstOf("udyam_no", "msme_no")]
        .filter(Boolean)
        .join(" · "),
    ],
    [
      "Bank",
      [
        firstOf("bank_name"),
        account && `****${account.slice(-4)}`,
        firstOf("ifsc", "ifsc_code"),
      ]
        .filter(Boolean)
        .join(" · "),
    ],
    ["Payment terms", firstOf("payment_terms")],
    [
      "Rate contract",
      vendorContract && vendorRateItems.length
        ? [
            vendorContract.CONTRACT_NO,
            firstOf("rc_to") && `till ${gbDate(firstOf("rc_to"))}`,
            `${vendorRateItems.length} items`,
          ]
            .filter(Boolean)
            .join(" · ")
        : "",
    ],
    [
      "Total orders",
      vendorOrders.length
        ? `${vendorOrders.length} · ${money(
            vendorOrders.reduce((n, o) => n + Number(o.NET_AMOUNT || 0), 0),
          )}`
        : "",
    ],
    ["Last order", gbDate(lastOrder)],
  ];

  // Reorder mode ke liye contract prepare (ITEMS = reorderItems)
  const contractForDialog =
    dialog?.mode === "reorder" && dialog.contract
      ? {
          ...dialog.contract,
          ITEMS: reorderItems.map((r: any) => {
            const subId = r.SUB_CATEGORY_ID || r.sub_category_id || null;
            const subName =
              subCategories.find((s) => String(s.value) === String(subId))
                ?.label || "";

            return {
              ITEM_ID: Number(r.item_code) || null,
              ITEM_CODE: String(r.item_code || ""),
              ITEM_NAME: String(
                r.ITEM_NAME || r.item_name || r.item_code || "",
              ),
              ITEM_DESCRIPTION: String(r.ITEM_DESCRIPTION || ""),
              CATEGORY_ID: r.CATEGORY_ID || r.category_id || null,
              SUB_CATEGORY_ID: subId,
              SUB_CATEGORY_NAME: subName,
              RATE: Number(r.rate) || 0,
              GST_PERCENT: Number(r.gst) || 0,
              MOQ: Number(r.moq) || 1,
              LEAD_DAYS: Number(r.lead_days) || 1,
              DISC_PERCENT: Number(r.disc) || 0,
              UOM: r.uom || "",
              HSN_CODE: r.hsn || r.Asset_Nature || r.HSN || "",
              // reorder API stock nahi deti, rate list wali stock lete hain
              STOCK: (() => {
                const stock =
                  r.AVAILABLE_STOCK ??
                  vendorRateItems.find(
                    (x: any) => String(x.item_code) === String(r.item_code),
                  )?.AVAILABLE_STOCK;
                return stock == null ? undefined : Number(stock);
              })(),
              // API sirf due items deti hai; popup ko qty > 0 chahiye
              SUGGESTED_QTY: Math.max(
                Number(r.reorder_qty ?? r.qty) || 0,
                Number(r.moq) || 1,
              ),
            };
          }),
        }
      : dialog?.contract;

  return (
    <div className="min-h-screen min-w-0 space-y-[18px] bg-[#f4f6fa] p-[14px] font-[Inter,system-ui,sans-serif] dark:bg-black dark:text-white md:p-[22px]">
      {picker && (
        <ItemPickerDialog
          items={picker.items}
          contractRates={
            new Map(
              vendorRateItems.map((r: any) => [String(r.item_code), r]),
            )
          }
          onPick={pickItem}
          onClose={() => setPicker(null)}
        />
      )}

      {showPreview && (
        <PurchaseOrderPreview
          user={user}
          master={master}
          items={details.map((d) => ({
            ...d,
            ITEM_DESC: d.ITEM_DESC || d.ITEM_NAME,
          }))}
          lines={lines}
          totals={{
            subTotal,
            discount,
            gst,
            roundOff,
            grandTotal,
            words: inWords(grandTotal),
          }}
          branch={{ ...branch, ...delivery }}
          branchName={
            branches.find((b) => b.value === String(master.DELIVERY_BRANCH_ID))
              ?.label || ""
          }
          departmentName={
            departments.find(
              (d) => String(d.value) === String(master.DEPARTMENT_ID),
            )?.label || ""
          }
          vendor={
            vendors.find((v) => v.value === String(master.VENDOR_ID))?.raw
          }
          terms={terms}
          onClose={() => setShowPreview(false)}
        />
      )}

      {dialog?.type === "request" && (
        <RequestDialog
          requests={readyRequests.map((r) => {
            const items: any[] = (r.PO_DTL || []).filter(
              (d: any) => remainingQty(d) > 0,
            );
            const first =
              items[0]?.ITEM_NAME ||
              items[0]?.ITEM_DESC ||
              items[0]?.OTHER_ITEM ||
              "—";
            return {
              raw: r,
              number: r.DOC_NO ? String(r.DOC_NO) : `PR/${r.TRAN_ID}`,
              item:
                items.length > 1 ? `${first} +${items.length - 1} more` : first,
              info: [
                r.REQUESTED_BY_NAME || r.CREATED_BY || "N/A",
                departments.find(
                  (d) => String(d.value) === String(r.DEPARTMENT_ID),
                )?.label || r.DEPARTMENT_NAME,
                branches.find((b) => b.value === String(r.DELIVERY_BRANCH_ID))
                  ?.label || r.BRANCH_NAME,
                r.DOC_DATE
                  ? new Date(
                      `${String(r.DOC_DATE).slice(0, 10)}T00:00:00`,
                    ).toLocaleDateString("en-GB")
                  : "",
              ]
                .filter(Boolean)
                .join(" · "),
            };
          })}
          onAdd={addRequest}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === "details" && (
        <VendorDetailsDialog
          name={String(master.VENDOR_NAME || "Vendor")}
          fields={vendorFields}
          onOpen={() => {
            try {
              sessionStorage.setItem(
                "po_return_draft",
                JSON.stringify({ master, details, category }),
              );
            } catch {}
            router.push(
              master.VENDOR_ID
                ? `/autovyn/Purchase/Masters/Vendor_Message?id=${master.VENDOR_ID}&from=po`
                : "/autovyn/Purchase/Masters/Vendor_Message?from=po",
            );
          }}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === "vendor" && (
        <VendorDialog
          mode={dialog.mode!}
          contracts={contracts}
          onPick={(contract) =>
            setDialog({ type: "list", mode: dialog.mode, contract })
          }
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.type === "list" && contractForDialog && (
        <RateListDialog
          mode={dialog.mode!}
          contract={contractForDialog}
          existingQty={details.reduce((acc: Record<string, number>, d: any) => {
            if (d.ITEM_ID) acc[String(d.ITEM_ID)] = Number(d.ORDER_QTY || 0);
            return acc;
          }, {})}
          onAdd={(items) =>
            addContractItems(dialog.contract!, dialog.mode!, items)
          }
          onClose={() => setDialog(null)}
        />
      )}

      {/* HEADER */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div>
          <h1 className="flex items-center gap-3 text-[23px] font-bold text-[#171c2c] dark:text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#eaf1fa] text-[#1f4e89] dark:bg-[#1e2d47] dark:text-[#60a5fa]">
              <FileText size={19} />
            </span>
            Purchase Order
          </h1>
          <p className="mt-1 text-[13.5px] text-[#5b6478] dark:text-[#a3a3a3]">
            Generate a purchase order by selecting vendor, items and pricing
            details.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <button
            type="button"
            className={buttonClass}
            onClick={() =>
              Swal.fire({
                title: "Help",
                text: "Choose how to create the order, fill vendor and item details, then press Place Purchase Order.",
                icon: "info",
                background: document.documentElement.classList.contains("dark")
                  ? "#000"
                  : "#fff",
                color: document.documentElement.classList.contains("dark")
                  ? "#fff"
                  : "#000",
              })
            }
          >
            <Info size={16} /> Help
          </button>
          <button
            type="button"
            className={primaryClass}
            onClick={() => setShowPreview(true)}
          >
            <Eye size={16} /> Print Preview
          </button>
          <button type="button" className={primaryClass} onClick={onBack}>
            <ArrowLeft size={16} /> Back
          </button>
          {!readOnly && (
            <button
              type="button"
              className={primaryClass}
              disabled={busy}
              onClick={save}
            >
              <Check size={16} />
              {isEdit ? "Update Purchase Order" : "Place Purchase Order"}
            </button>
          )}
        </div>
      </div>

      <div className="space-y-[18px]">
        {/* 1. SOURCE */}
        <Section
          step={1}
          locked={readOnly}
          title="How do you want to create this order?"
          right={
            <p className="text-[12.5px] text-[#5b6478] dark:text-[#a3a3a3]">
              A request order can contain only that request's items.
            </p>
          }
        >
          <div className="grid grid-cols-1 gap-3 p-4 sm:p-6 sm:grid-cols-2 xl:grid-cols-4">
            {sources.map(({ key, icon: Icon, title, text, badge, onClick }) => (
              <button
                type="button"
                key={key}
                onClick={() => {
                  if (key !== source) {
                    if (isEdit) return; // saved order ka type nahi badalta
                    resetForm();
                  }
                  onClick();
                }}
                className={`relative rounded-[12px] border p-4 text-left ${
                  source === key
                    ? "border-[#1f4e89] bg-[#eef3fb] ring-[3px] ring-[#dbe7f6] dark:border-[#2563eb] dark:bg-[#1e2d47] dark:ring-[#1e3a8a]"
                    : "border-[#e3e8ef] bg-white dark:border-[#262626] dark:bg-[#0d0d0d]"
                }`}
              >
                {badge && (
                  <span className="absolute right-3 top-3 rounded-full bg-[#fbbf24] px-2 py-0.5 text-[11px] font-bold text-black">
                    {badge}
                  </span>
                )}
                <span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#e3f2f2] text-[#1f4e89] dark:bg-[#172033] dark:text-[#60a5fa]">
                  <Icon size={18} />
                </span>
                <span className="mt-3 block text-[14px] font-bold dark:text-white">
                  {title}
                </span>
                <span className="mt-1 block text-[12.5px] text-[#5b6478] dark:text-[#a3a3a3]">
                  {text}
                </span>
              </button>
            ))}
          </div>
        </Section>

        {/* 2. ORDER DETAILS */}
        <Section step={2} title="Order Details" locked={readOnly}>
          <div className="grid grid-cols-1 gap-x-5 gap-y-4 p-4 sm:p-6 sm:grid-cols-2 xl:grid-cols-4">
            <Ainput
              title="PO Number"
              type="text"
              name="DOC_NO"
              value={String(master.DOC_NO || "")}
              handleInputChange={() => {}}
              disabled={true}
              placeholder="Fetching PO Number..."
            />
            {input("PO Date", "DOC_DATE", { type: "date", redlabel: "*" })}
            {select(
              "Delivery Branch",
              "DELIVERY_BRANCH_ID",
              branches,
              master.DELIVERY_BRANCH_ID,
              (v) =>
                setFormData((prev: any) => ({
                  ...prev,
                  PO_MST: { ...prev.PO_MST, ...deliveryFromBranch(v) },
                })),
              true,
            )}
            {select(
              "Department",
              "DEPARTMENT_ID",
              departments,
              master.DEPARTMENT_ID,
              (v) => setMaster("DEPARTMENT_ID", Number(v) || null),
              true,
            )}
            {input("Contact Number", "DELIVERY_CONTACT", {
              value: delivery.contact,
            })}
            {select(
              "City",
              "DELIVERY_CITY",
              delivery.city && !cityOptions.some((o) => String(o.value) === String(delivery.city))
                ? [{ value: String(delivery.city), label: String(delivery.city) }, ...cityOptions]
                : cityOptions,
              delivery.city,
              (v) => setMaster("DELIVERY_CITY", v),
            )}
            {select(
              "State",
              "DELIVERY_STATE",
              delivery.state && !stateOptions.some((o) => String(o.value) === String(delivery.state))
                ? [{ value: String(delivery.state), label: String(delivery.state) }, ...stateOptions]
                : stateOptions,
              delivery.state,
              (v) => setMaster("DELIVERY_STATE", v),
            )}
            {select(
              "Payment Terms",
              "PAYMENT_TERMS",
              PAYMENT_TERMS,
              master.PAYMENT_TERMS,
              (v) => setMaster("PAYMENT_TERMS", v),
            )}

            {master.PR_DOC_NO && (
              <Ainput
                title="Purchase Request"
                type="text"
                name="PR_DOC_NO"
                value={String(master.PR_DOC_NO)}
                handleInputChange={() => {}}
                disabled={true}
              />
            )}
            <div className="sm:col-span-2 xl:col-span-4">
              {input("Delivery Address", "DELIVERY_ADDRESS", {
                value: delivery.address,
              })}
            </div>
          </div>
        </Section>

        {/* 3. VENDOR */}
        <Section step={3} title="Vendor Details" locked={readOnly}>
          <div className="grid grid-cols-1 gap-x-5 gap-y-4 p-4 sm:p-6 sm:grid-cols-2 xl:grid-cols-4">
            <div>
              {select(
                "Asset Category",
                "category",
                categories,
                category,
                (v) => {
                  setCategory(v);
                  setMaster("VENDOR_ID", null);
                  setMaster("VENDOR_NAME", "");
                  setMaster("CONTACT_NAME", "");
                  setMaster("VENDOR_MOBILE", "");
                  setMaster("VENDOR_EMAIL", "");
                  setMaster("VENDOR_GSTIN", "");
                  setMaster("VENDOR_ADDRESS", "");
                },
              )}
              <p className="mt-1 text-[12px] text-gray-400 dark:text-[#737373]">
                Narrows the item lists
              </p>
            </div>
            <div className="flex min-w-0 items-start gap-2 sm:col-span-2">
              <div className="min-w-0 flex-1">
                {manualVendor ? (
                  <div className="grid grid-cols-3 gap-2">
                    {input("Vendor ID", "VENDOR_ID", {
                      type: "text",
                      redlabel: "*",
                    })}
                    <div className="col-span-2">
                      {input("Vendor Name", "VENDOR_NAME", { redlabel: "*" })}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-1">
                    <label className="text-[12.5px] font-semibold text-[#171c2c] dark:text-white">
                      Vendor Name
                    </label>
                    <select
                      className={cellClass}
                      value={String(master.VENDOR_ID || "")}
                      onChange={(e) => selectVendor(e.target.value)}
                    >
                      <option value="">
                        {category
                          ? "Select vendor"
                          : "Select asset category first"}
                      </option>

                      {master.VENDOR_ID &&
                        !vendors.some(
                          (v) => v.value === String(master.VENDOR_ID),
                        ) && (
                          <option value={String(master.VENDOR_ID)}>
                            {master.VENDOR_NAME}
                          </option>
                        )}

                      {vendors.map((v) => (
                        <option key={v.value} value={v.value}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <button
                type="button"
                title={
                  category ? "Reload vendors" : "Select asset category first"
                }
                className={`${buttonClass} mt-6`}
                disabled={!category || loadingVendors}
                onClick={() => {
                  setMaster("VENDOR_ID", null);
                  setMaster("VENDOR_NAME", "");
                  setMaster("CONTACT_NAME", "");
                  setMaster("VENDOR_MOBILE", "");
                  setMaster("VENDOR_EMAIL", "");
                  setMaster("VENDOR_GSTIN", "");
                  setMaster("VENDOR_ADDRESS", "");
                  loadVendors();
                }}
              >
                <Repeat size={16} className={loadingVendors ? "animate-spin" : ""} />
              </button>
              <button
                type="button"
                title="New vendor"
                className={`${buttonClass} mt-6`}
                onClick={() =>
                  router.push("/autovyn/Purchase/Masters/Vendor_Message")
                }
              >
                <Plus size={16} />
              </button>
            </div>
            <button
              type="button"
              className={`${buttonClass} self-start xl:mt-6`}
              disabled={!master.VENDOR_ID}
              onClick={() => setDialog({ type: "details" })}
            >
              Vendor Details
            </button>

            {input("Contact Name", "VENDOR_CONTACT_NAME", {
              redlabel: "*",
              value: vendorInfo.contact,
            })}
            {input("Vendor Mobile No", "VENDOR_MOBILE", {
              redlabel: "*",
              value: vendorInfo.mobile,
            })}
            <div className="sm:col-span-2">
              {input("Vendor Email", "VENDOR_EMAIL", {
                redlabel: "*",
                value: vendorInfo.email,
              })}
            </div>
            {input("Vendor GSTIN", "VENDOR_GSTIN", { value: vendorInfo.gstin })}
            <div className="sm:col-span-2">
              {input("Vendor Address", "VENDOR_ADDRESS", {
                value: vendorInfo.address,
              })}
            </div>
            <button
              type="button"
              className={`${buttonClass} self-start xl:mt-6`}
              disabled={
                !master.VENDOR_ID ||
                !(source === "Reorder" ? reorderItems : vendorRateItems).length
              }
              onClick={() =>
                setDialog({
                  type: "list",
                  mode: source === "Reorder" ? "reorder" : "rate",
                  contract: vendorContract,
                })
              }
            >
              <FileText size={16} />
              {source === "Reorder" ? "View Reorder List" : "View Rate List"}
            </button>
            <div className="sm:col-span-2">
              {input("Note for vendor", "REMARK", { placeholder: "Optional" })}
            </div>
          </div>
        </Section>

        {/* 4. ITEMS */}
        <div id="po-items" className="min-w-0 scroll-mt-20">
          <Section
            step={4}
            title="Item Details"
            right={
              <div className={`flex flex-wrap gap-2 ${lock}`}>
                {!details.some((d: any) => d.IS_REORDER) && (
                  <button
                    type="button"
                    className={buttonClass}
                    disabled={!vendorContract || !vendorRateItems.length}
                    onClick={() =>
                      setDialog({
                        type: "list",
                        mode: "rate",
                        contract: vendorContract,
                      })
                    }
                  >
                    <FileText size={15} /> Add from Rate List
                  </button>
                )}
                {!details.some((d: any) => d.CONTRACT_VENDOR_ID && !d.IS_REORDER) && (
                  <button
                    type="button"
                    className={buttonClass}
                    disabled={source === "Contract" || !reorderItems.length}
                    onClick={() =>
                      setDialog({
                        type: "list",
                        mode: "reorder",
                        contract: vendorContract,
                      })
                    }
                  >
                    <Repeat size={15} /> Add from Reorder List
                  </button>
                )}
                <button
                  type="button"
                  className={buttonClass}
                  onClick={() => setDialog({ type: "request" })}
                >
                  <ClipboardList size={15} /> From Purchase Request
                  {!!readyRequests.length && (
                    <span className="rounded-full bg-[#fbbf24] px-1.5 text-[11px] text-black">
                      {readyRequests.length}
                    </span>
                  )}
                </button>
              </div>
            }
          >
            <div className="overflow-x-auto overflow-y-hidden pb-3">
              <table className={`w-full text-left text-[13px] ${lock}`}>
                <thead className="bg-[#f1f4f9] text-[11.5px] uppercase text-[#3d4659] dark:bg-[#141414] dark:text-[#a3a3a3]">
                  <tr>
                    {[
                      "#",
                      "Subcategory",
                      "Item code / HSN",
                      "Item description & type",
                      "UOM",
                      "In stock",
                      "Quantity",
                      "Unit price (₹)",
                      "Disc %",
                      "GST %",
                      "Total price",
                      "Deliver by",
                      "",
                    ].map((h, i) => (
                      <th key={i} className="whitespace-nowrap px-3 py-3">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {details.map((d, i) => (
                    <tr
                      key={i}
                      className="align-top border-b border-[#e3e8ef] dark:border-[#262626] last:border-0"
                    >
                      <td className="px-3 py-4 text-[#171c2c] dark:text-white">
                        {i + 1}
                      </td>
                      <td className="px-3 py-3">
                        {d.REF_DTL_ID || d.CONTRACT_VENDOR_ID ? (
                          <span className="block w-[120px] pt-2 text-[#171c2c] dark:text-white">
                            {d.SUB_CATEGORY_NAME || "—"}
                            {d.CATEGORY_NAME && (
                              <small className="block text-[11.5px] text-[#5b6478] dark:text-[#a3a3a3]">
                                {d.CATEGORY_NAME}
                              </small>
                            )}
                          </span>
                        ) : (
                          <select
                            className={`${cellClass} w-[120px]`}
                            value={d.SUB_CATEGORY_ID || ""}
                            onChange={(e) =>
                              patchRow(i, {
                                CATEGORY_ID: Number(category) || null,
                                SUB_CATEGORY_ID: Number(e.target.value) || null,
                                ITEM_ID: null,
                                ITEM_CODE: null,
                                ITEM_NAME: null,
                              })
                            }
                          >
                            <option value="" className="dark:bg-black">
                              Select
                            </option>
                            {subCategories.map((s) => (
                              <option
                                key={s.value}
                                value={s.value}
                                className="dark:bg-black"
                              >
                                {s.label}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex gap-1">
                          <button
                            type="button"
                            className="h-9 whitespace-nowrap rounded-[8px] border border-[#1f4e89] px-3 text-[12.5px] font-semibold text-[#1f4e89] dark:border-[#3b82f6] dark:text-[#60a5fa]"
                            disabled={!!(d.CONTRACT_VENDOR_ID || (d.REF_DTL_ID && d.ITEM_ID))}
                            onClick={() => selectItem(i)}
                          >
                            {d.ITEM_NAME || d.ITEM_CODE || "Select Item"}
                          </button>
                          <input
                            className={`${cellClass} w-[100px]`}
                            placeholder="HSN/SAC"
                            disabled={!!d.IS_REORDER}
                            value={d.HSN_CODE || ""}
                            onChange={(e) =>
                              patchRow(i, { HSN_CODE: e.target.value })
                            }
                          />
                        </div>
                      </td>
                      <td className="space-y-1.5 px-3 py-3">
                        {d.CONTRACT_VENDOR_ID ? (
                          <input
                            className={`${cellClass} block w-[200px]`}
                            disabled
                            placeholder="Item description"
                            value={d.ITEM_DESC || ""}
                          />
                        ) : (
                          <>
                            <input
                              className={`${cellClass} block w-[200px]`}
                              placeholder="Item description"
                              value={d.ITEM_DESC || ""}
                              onChange={(e) =>
                                patchRow(i, { ITEM_DESC: e.target.value })
                              }
                            />
                          </>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <select
                          className={`${cellClass} w-[85px]`}
                          disabled={!!d.IS_REORDER}
                          value={d.UOM || ""}
                          onChange={(e) => patchRow(i, { UOM: e.target.value })}
                        >
                          <option value="" className="dark:bg-black">
                            UOM
                          </option>
                          {Array.from(
                            new Set(
                              [d.UOM, ...uoms.map((u) => u.label)].filter(
                                Boolean,
                              ),
                            ),
                          ).map((u: any) => (
                            <option key={u} value={u} className="dark:bg-black">
                              {u}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-[#171c2c] dark:text-white">
                        {(d.ITEM_ID || d.ITEM_CODE) && d.AVAILABLE_STOCK != null
                          ? `${Number(d.AVAILABLE_STOCK)} ${d.UOM || ""}`
                          : "—"}
                      </td>
                      {[
                        ["ORDER_QTY", "w-[80px]"],
                        ["RATE", "w-[105px]"],
                        ["DISC_PERCENT", "w-[75px]"],
                      ].map(([field, width]) => (
                        <td key={field} className="px-3 py-3">
                          <input
                            type="number"
                            min={0}
                            max={field === "DISC_PERCENT" ? 100 : undefined}
                            className={`${cellClass} ${width}`}
                            disabled={!!d.IS_REORDER}
                            value={d[field] ?? ""}
                            onChange={(e) => {
                              let value: any = e.target.value;
                              if (value !== "") {
                                value = Math.max(0, Number(value));
                                if (field === "DISC_PERCENT")
                                  value = Math.min(100, value);
                              }
                              patchRow(i, { [field]: value });
                            }}
                          />
                        </td>
                      ))}
                      <td className="px-3 py-3">
                        <select
                          className={`${cellClass} w-[75px]`}
                          disabled={!!d.IS_REORDER}
                          value={Number(d.GST_PERCT) || 0}
                          onChange={(e) =>
                            patchRow(i, { GST_PERCT: Number(e.target.value) })
                          }
                        >
                          {GST_RATES.map((r) => (
                            <option key={r} value={r} className="dark:bg-black">
                              {r}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="whitespace-nowrap px-3 py-4 text-right font-bold text-[#171c2c] dark:text-white">
                        {money(lines[i].total)}
                      </td>
                      <td className="px-3 py-3">
                        <input
                          type="date"
                          className={cellClass}
                          min={master.DOC_DATE || undefined}
                          value={d.EXPECTED_DATE || ""}
                          onChange={(e) =>
                            patchRow(i, { EXPECTED_DATE: e.target.value })
                          }
                        />
                      </td>
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          title="Add row"
                          className="mb-3 block text-[#1f4e89] dark:text-[#60a5fa]"
                          onClick={() => addRow(i)}
                        >
                          <Plus size={16} />
                        </button>
                        <button
                          type="button"
                          title="Remove item"
                          className="block text-[#b91c1c] dark:text-[#f87171]"
                          onClick={() => removeRow(i)}
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>
        </div>

        {/* 5. DOCUMENTS */}
        <Section step={5} title="Document Upload">
          <div className="flex flex-wrap items-center gap-3 p-4 sm:p-6">
            {savedDocs.map((path, i) => (
              <a
                key={path}
                href={docUrl(path)}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClass}
              >
                <Eye size={16} /> Document {i + 1}
              </a>
            ))}
            {readOnly ? (
              !savedDocs.length && (
                <span className="text-[13px] text-[#5b6478] dark:text-[#a3a3a3]">
                  No documents attached
                </span>
              )
            ) : (
              <>
                <label className={`${buttonClass} cursor-pointer`}>
                  <Upload size={16} />
                  {busy ? "Please wait..." : "Choose files"}
                  <input
                    type="file"
                    multiple
                    hidden
                    accept=".pdf,.xls,.xlsx,image/*"
                    onChange={uploadFiles}
                  />
                </label>
                <span className="text-[13px] text-[#5b6478] dark:text-[#a3a3a3]">
                  Quotation, comparison sheet, approval mail – PDF, Excel or
                  photo
                </span>
              </>
            )}
          </div>
        </Section>

        {/* 6. TERMS + TOTAL */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-5">
          <div className="min-w-0 lg:col-span-3">
            <Section
              step={6}
              locked={readOnly}
              title="Terms & Conditions"
              right={
                <div className="flex flex-wrap gap-1 rounded-[10px] bg-[#eef2f7] p-1 dark:bg-[#000000]">
                  {[
                    ["standard", "Standard"],
                    ["vendor", "Vendor terms"],
                    ["own", "Write my own"],
                  ].map(([key, label]) => {
                    const isActive = termsType === key;

                    return (
                      <button
                        type="button"
                        key={key}
                        onClick={() => setTermsType(key)}
                        className={`whitespace-nowrap rounded-[8px] px-3 py-2 text-[12.5px] font-semibold transition-all duration-200 ${
                          isActive
                            ? "bg-[#1f4e89] !text-white shadow-sm"
                            : "bg-transparent text-[#475569] hover:bg-[#e2e8f0] dark:text-[#d1d5db] dark:hover:bg-[#262626]"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              }
            >
              <div className="p-4 sm:p-6">
                <ATextArea
                  title=""
                  name="TERMS_TEXT"
                  value={terms}
                  disabled={termsType !== "own"}
                  handleInputChange={(_n: string, v: any) =>
                    setMaster("TERMS_TEXT", v)
                  }
                  className="h-48 w-full"
                  placeholder={
                    termsType === "vendor"
                      ? "No vendor terms"
                      : "Write your terms"
                  }
                />
              </div>
            </Section>
          </div>

          <section className={`${cardClass} lg:col-span-2`}>
            <h3 className="flex items-center gap-2 border-b border-[#e3e8ef] px-6 py-4 text-[15px] font-bold dark:border-[#262626] dark:text-white">
              <Check size={16} /> Order Total
            </h3>
            <div className="space-y-2.5 p-4 sm:p-6 text-[13.5px] text-[#171c2c] dark:text-white">
              {[
                ["Items", itemCount],
                ["Sub total", money(subTotal)],
                ["Discount", `– ${money(discount)}`],
                ["GST", money(gst)],
                ["Round off", roundOff.toFixed(2)],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between">
                  <span>{label}</span>
                  <b>{value}</b>
                </div>
              ))}
              <div className="flex justify-between border-t border-[#e3e8ef] pt-3 text-[17px] font-bold text-[#1f4e89] dark:border-[#262626] dark:text-[#60a5fa]">
                <span>Grand total</span>
                <span>{money(grandTotal)}</span>
              </div>
              <p className="text-[12px] italic text-[#5b6478] dark:text-[#a3a3a3]">
                Rupees {inWords(grandTotal)} only
              </p>
            </div>
          </section>
        </div>
      </div>

      {/* BOTTOM BAR */}
      <div
        className={`${cardClass} flex flex-col justify-between gap-3 px-6 py-4 md:flex-row md:items-center`}
      >
        <div>
          <p className="text-[13.5px] text-[#5b6478] dark:text-[#a3a3a3]">
            Grand total{" "}
            <b className="text-[16px] text-[#171c2c] dark:text-white">
              {money(grandTotal)}
            </b>
          </p>
          <p className="mt-1 text-[12.5px] text-[#5b6478] dark:text-[#a3a3a3]">
            Approval: as per approval matrix
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={buttonClass} onClick={onBack}>
            Cancel
          </button>
          {!readOnly && (
            <button
              type="button"
              className={primaryClass}
              disabled={busy}
              onClick={save}
            >
              <Check size={16} />
              {isEdit ? "Update Purchase Order" : "Place Purchase Order"}
            </button>
          )}
        </div>
      </div>
      <HashloaderComponent isLoading={busy} />
    </div>
  );
};

export default PurchaseOrderForm;