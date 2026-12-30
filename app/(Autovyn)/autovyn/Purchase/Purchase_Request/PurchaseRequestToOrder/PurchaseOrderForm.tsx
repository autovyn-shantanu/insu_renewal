"use client";

import React, { useEffect, useState } from "react";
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
import {
  useFormData,
  initialPODtl,
} from "../../Content/FromDataContext";
import PurchaseOrderPreview, { printHtml } from "./PurchaseOrderPreview";
import {
  RequestDialog,
  VendorDialog,
  RateListDialog,
  dueItems,
  type Contract,
  type ContractItem,
} from "./PurchaseOrderDialogs";

// ==================================================
// CONFIG - backend ke hisaab se bharein
// ==================================================
export const PO_TRAN_TYPE = 2; // backend: 1 = request, 2 = order
const VENDOR_API = ""; // TODO: vendor list API
// TODO: rate contract + reorder API. Response: { Data: Contract[] }
// (Contract ke fields PurchaseOrderDialogs.tsx mein hain)
const RATE_CONTRACT_API = "";
const SAVE_API = "/Purchase/savePurchaseOrder"; // route file se confirm karein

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

const lineAmounts = (d: any) => {
  const gross = (Number(d.ORDER_QTY) || 0) * (Number(d.RATE) || 0);
  const discount = (gross * (Number(d.DISC_PERCENT) || 0)) / 100;
  const taxable = gross - discount;
  const gst = (taxable * (Number(d.GST_PERCT) || 0)) / 100;
  return { gross, discount, taxable, gst, total: taxable + gst };
};

const inWords = (num: number): string => {
  const ones = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight",
    "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen",
    "Sixteen", "Seventeen", "Eighteen", "Nineteen",
  ];
  const tens = [
    "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy",
    "Eighty", "Ninety",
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

// List aur form dono ka print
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
      @page { size: A4 portrait; margin: 10mm; }
      body { font-family: Inter, Arial, sans-serif; font-size: 9.5px; color:#171c2c; }
      header { display:flex; justify-content:space-between; border-bottom:2px solid #1f4e89; padding-bottom:6px; margin-bottom:10px; }
      h1 { font-size:15px; color:#1f4e89; margin:0; }
      table { width:100%; border-collapse:collapse; }
      th, td { border:1px solid #d6dce6; padding:5px 4px; text-align:left; vertical-align:middle; }
      th { text-transform:uppercase; font-size:8.5px; }
      tr { page-break-inside:avoid; }
      footer { margin-top:12px; white-space:pre-line; }
    </style>`,
    `<header><h1>${escapeHtml(company)}</h1>
      <span>${escapeHtml(title)} · Printed on ${new Date().toLocaleDateString("en-GB")}</span></header>
    <table><thead>${row(headers, "th")}</thead>
      <tbody>${rows.map((r) => row(r, "td")).join("")}</tbody></table>
    <footer>${escapeHtml(footer)}</footer>`,
  );
};

// ==================================================
// SMALL COMPONENTS
// ==================================================
const cardClass =
  "rounded-[14px] border border-[#e3e8ef] bg-white shadow-[0_1px_3px_rgba(16,24,40,0.06)]";

const buttonClass =
  "flex items-center justify-center gap-2 rounded-[8px] border border-[#cfd6e2] bg-white px-[15px] py-[9px] text-[13.5px] font-semibold text-[#171c2c] hover:bg-gray-50 disabled:opacity-40";

const primaryClass =
  "flex items-center justify-center gap-2 rounded-[8px] bg-[#1f4e89] px-[18px] py-[9px] text-[13.5px] font-semibold text-white hover:bg-[#193f70] disabled:opacity-50";

const cellClass =
  "h-9 rounded-[8px] border border-[#cfd6e2] bg-white px-2 text-[13px] outline-none focus:border-[#1f4e89]";

const Section = ({
  step,
  title,
  right,
  children,
}: {
  step: number;
  title: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}) => (
  <section className={cardClass}>
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-t-[14px] border-b border-[#e3e8ef] bg-[#f8f9fc] px-6 py-4">
      <h3 className="flex items-center gap-3 text-[15px] font-bold text-[#171c2c]">
        <span className="flex h-6 w-6 items-center justify-center rounded-[6px] bg-[#1f4e89] text-[12px] text-white">
          {step}
        </span>
        {title}
      </h3>
      {right}
    </div>
    {children}
  </section>
);

// ==================================================
// FORM
// ==================================================
const PurchaseOrderForm = ({
  requests,
  branches,
  departments,
  readOnly,
  onBack,
  onSaved,
}: {
  requests: any[]; // approved purchase requests (API rows)
  branches: Option[];
  departments: Option[];
  readOnly: boolean;
  onBack: () => void;
  onSaved: () => void;
}) => {
  const user = useCurrentUser();
  const { formData, setFormData } = useFormData();
  const master: any = formData.PO_MST;
  const details: any[] = formData.PO_DTL;

  const [source, setSource] = useState("Regular");
  const [categories, setCategories] = useState<Option[]>([]);
  const [category, setCategory] = useState(
    String((formData.PO_DTL[0] as any)?.CATEGORY_ID || ""),
  );
  const [subCategories, setSubCategories] = useState<Option[]>([]);
  const [uoms, setUoms] = useState<any[]>([]);
  const [vendors, setVendors] = useState<Option[]>([]);
  const [manualVendor, setManualVendor] = useState(
    !!master.VENDOR_NAME && !master.VENDOR_ID,
  );
  const [termsType, setTermsType] = useState(
    master.TERMS_TEXT ? "own" : "standard",
  );
  const [files, setFiles] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [dialog, setDialog] = useState<{
    type: "request" | "vendor" | "list";
    mode?: "rate" | "reorder";
    contract?: Contract;
  } | null>(null);

  const headers = { compcode: user?.Comp_Code, name: user?.name };
  const post = (path: string, body: any, extra: object = {}) =>
    axios.post(`${process.env.NEXT_PUBLIC_URL}${path}`, body, {
      headers: { ...headers, ...extra },
    });

  const alertToast = (title: string, icon: "warning" | "error" | "success" | "info") => {
    Swal.fire({
      toast: true,
      position: "top-end",
      icon,
      title,
      showConfirmButton: false,
      timer: 3000,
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

  // aakhri row delete karne par khali row rahegi
  const removeRow = (index: number) =>
    setFormData((prev: any) => {
      const rows = prev.PO_DTL.filter((_: any, i: number) => i !== index);
      return {
        ...prev,
        PO_DTL: rows.length
          ? rows
          : [initialPODtl(1, user?.name || null)],
      };
    });

  // --------------------------------------------------
  // MASTERS
  // --------------------------------------------------
  const loadVendors = async () => {
    if (!VENDOR_API) return;
    try {
      const res = await post(VENDOR_API, { compcode: user?.Comp_Code });
      setVendors(
        (res.data?.Data || []).map((v: any) => ({
          value: String(v.VENDOR_ID),
          label: v.VENDOR_NAME,
          raw: v,
        })),
      );
    } catch (error) {
      console.error("Vendor list error:", error);
      alertToast("Unable to load vendors", "error");
    }
  };

  useEffect(() => {
    if (!user?.Comp_Code) return;

    const load = async () => {
      try {
        const res = await post("/Purchase/PurchaseEntryAsset", {});
        setCategories(Array.isArray(res.data) ? res.data : []);
      } catch (error) {
        console.error("Asset category error:", error);
      }

      loadVendors();

      if (RATE_CONTRACT_API) {
        try {
          const res = await post(RATE_CONTRACT_API, {
            compcode: user?.Comp_Code,
          });
          setContracts(res.data?.Data || []);
        } catch (error) {
          console.error("Rate contract error:", error);
          alertToast("Unable to load rate contracts", "error");
        }
      }

    };

    load();
  }, [user?.Comp_Code]);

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
  }, [category]);

  const selectItem = async (index: number) => {
    const row = details[index];
    if (!row.SUB_CATEGORY_ID) {
      alertToast("Select asset category and subcategory first", "warning");
      return;
    }

    try {
      const res = await post("/Purchase/FindItems", {
        SubCategory: String(row.SUB_CATEGORY_ID),
        Location: user?.branch,
      });
      const items: any[] = Array.isArray(res.data) ? res.data : [];
      if (!items.length) {
        alertToast("No items found", "info");
        return;
      }

      const options: Record<string, string> = {};
      items.forEach((it, i) => {
        options[i] = it.Name || it.Item_Description || it.Product_Code;
      });

      const result = await Swal.fire({
        title: "Select Item",
        input: "select",
        inputOptions: options,
        showCancelButton: true,
      });
      if (!result.isConfirmed) return;

      const it = items[Number(result.value)];
      patchRow(index, {
        ITEM_ID: Number(it.Item_ID ?? it.ITEM_ID ?? it.id) || null,
        ITEM_CODE: String(it.Product_Code ?? ""),
        ITEM_NAME: options[Number(result.value)],
        ITEM_DESC: it.Item_Description || options[Number(result.value)],
        HSN_CODE: it.HSN || null,
        UOM: it.UOMName || it.UOM1 || null,
        ITEM_TYPE: it.ITEM_TYPE || null,
        RATE: Number(it.Unit_Price) || 0,
      });
    } catch (error) {
      console.error("Items error:", error);
      alertToast("Unable to load items", "error");
    }
  };

  // backend: ek PO = ek hi Purchase Request (REF_TRAN_ID)
  const pendingRequests = requests.filter(
    (r) => Number(r.TRAN_ID) !== Number(master.REF_TRAN_ID),
  );

  const isFilled = (d: any) => d.REF_DTL_ID || d.ITEM_CODE || d.ITEM_DESC;

  const addRequest = (request: any) => {
    const open = (request.PO_DTL || []).filter(
      (d: any) => Number(d.REMAINING_QTY) > 0,
    );
    setDialog(null);
    if (!open.length) {
      Swal.fire(
        "No quantity left to order",
        "Approved quantity of this request is 0 or already ordered.",
        "warning",
      );
      return;
    }

    setFormData((prev: any) => ({
      PO_MST: {
        ...prev.PO_MST,
        REF_TRAN_ID: Number(request.TRAN_ID),
        REQUEST_TYPE: request.REQUEST_TYPE,
        DEPARTMENT_ID: Number(request.DEPARTMENT_ID) || null,
        BRANCH_ID: Number(request.BRANCH_ID) || null,
        DELIVERY_BRANCH_ID: Number(request.DELIVERY_BRANCH_ID) || null,
      },
      PO_DTL: open.map((d: any, i: number) => ({
        ...initialPODtl(i + 1, user?.name || null),
        REF_DTL_ID: Number(d.UTD),
        CATEGORY_ID: d.CATEGORY_ID,
        CATEGORY_NAME: d.CATEGORY_NAME,
        SUB_CATEGORY_ID: d.SUB_CATEGORY_ID,
        SUB_CATEGORY_NAME: d.SUB_CATEGORY_NAME,
        ITEM_ID: d.ITEM_ID,
        ITEM_CODE: d.ITEM_CODE,
        ITEM_NAME: d.ITEM_NAME,
        ITEM_DESC: d.ITEM_DESC || d.OTHER_ITEM || d.ITEM_NAME,
        HSN_CODE: d.HSN_CODE,
        UOM: d.UOM,
        ITEM_TYPE: d.ITEM_TYPE,
        REQUEST_QTY: Number(d.REQUEST_QTY) || 0,
        APPROVED_QTY: Number(d.APPROVED_QTY) || 0,
        ORDER_QTY: Number(d.REMAINING_QTY),
        REMAINING_QTY: Number(d.REMAINING_QTY),
        RATE: Number(d.RATE) || 0,
        GST_PERCT: Number(d.GST_PERCT) || 18,
        EXPECTED_DATE: prev.PO_DTL[0]?.EXPECTED_DATE || null,
      })),
    }));
    if (open[0]?.CATEGORY_ID) setCategory(String(open[0].CATEGORY_ID));
  };

  const addContractItems = (
    contract: Contract,
    mode: "rate" | "reorder",
    selected: (ContractItem & { QTY: number })[],
  ) => {
    const vendorId = String(contract.VENDOR_ID);

    setFormData((prev: any) => {
      // doosre vendor ke contract rate wale items hata do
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
              SUB_CATEGORY_ID: i.SUB_CATEGORY_ID || null,
              ITEM_ID: i.ITEM_ID || null,
              ITEM_CODE: i.ITEM_CODE,
              ITEM_NAME: i.ITEM_NAME,
              ITEM_DESC: i.ITEM_NAME,
              HSN_CODE: i.HSN_CODE || null,
              UOM: i.UOM || null,
              ORDER_QTY: i.QTY,
              RATE: Number(i.RATE) || 0,
              DISC_PERCENT: Number(i.DISC_PERCENT) || 0,
              GST_PERCT: Number(i.GST_PERCENT ?? 18),
              EXPECTED_DATE: deliver.toLocaleDateString("en-CA"),
              CONTRACT_VENDOR_ID: vendorId,
            };
          }),
        ],
      };
    });
    setManualVendor(!vendors.some((v) => v.value === vendorId));
    setDialog(null);
  };

  const vendorContract = contracts.find(
    (c) => String(c.VENDOR_ID) === String(master.VENDOR_ID),
  );
  const dueCount = contracts.reduce((n, c) => n + dueItems(c).length, 0);

  const goToItems = () => {
    const section = document.getElementById("po-items");
    section?.scrollIntoView({ behavior: "smooth", block: "start" });
    section
      ?.querySelector<HTMLInputElement>('input[placeholder="Item description"]')
      ?.focus({ preventScroll: true });
  };

  const selectVendor = (value: string) => {
    const v = vendors.find((o) => o.value === value)?.raw || {};
    setFormData((prev: any) => ({
      ...prev,
      PO_MST: {
        ...prev.PO_MST,
        VENDOR_ID: value || null,
        VENDOR_NAME: v.VENDOR_NAME || "",
        VENDOR_CONTACT_NAME: v.CONTACT_NAME || "",
        VENDOR_GSTIN: v.GSTIN || "",
        VENDOR_MOBILE: v.MOBILE || "",
        VENDOR_EMAIL: v.EMAIL || "",
        VENDOR_ADDRESS: v.ADDRESS || "",
      },
    }));
  };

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

        if (!path || String(path).toLowerCase() === "no file uploaded") {
          throw new Error(file.name);
        }

        setFormData((prev: any) => ({
          ...prev,
          PO_MST: {
            ...prev.PO_MST,
            DOCUMENT_PATH: [
              ...(Array.isArray(prev.PO_MST.DOCUMENT_PATH)
                ? prev.PO_MST.DOCUMENT_PATH
                : []),
              path,
            ],
          },
        }));
        setFiles((prev) => [...prev, file.name]);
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
  // backend NET_AMOUNT bina round off ke save karta hai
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

    const checks: [boolean, string][] = [
      [!master.REF_TRAN_ID, "Select a Purchase Request (From Purchase Request)"],
      [!master.DOC_DATE, "Select PO date"],
      [!master.DELIVERY_BRANCH_ID, "Select delivery branch"],
      [!master.DEPARTMENT_ID, "Select department"],
      [!Number(master.VENDOR_ID) || !master.VENDOR_NAME, "Select vendor"],
      [!master.VENDOR_CONTACT_NAME, "Enter contact name"],
      [!/^\d{10}$/.test(master.VENDOR_MOBILE || ""), "Enter 10 digit mobile number"],
      [!/^\S+@\S+\.\S+$/.test(master.VENDOR_EMAIL || ""), "Enter valid vendor email"],
      [!rows.length, "Add at least one item"],
      [
        rows.some((d) => !d.REF_DTL_ID),
        "Only items from the selected Purchase Request can be ordered",
      ],
      [rows.some((d) => !(Number(d.ORDER_QTY) > 0)), "Quantity must be greater than zero"],
      [!!overQty, `Only ${overQty?.REMAINING_QTY} quantity is left for ${overQty?.ITEM_DESC}`],
    ];
    const failed = checks.find(([bad]) => bad);
    if (failed) {
      alertToast(failed[1], "warning");
      return;
    }

    const deliveryDates = rows.map((d) => d.EXPECTED_DATE).filter(Boolean).sort();

    // sirf wahi fields jo savePurchaseOrder padhta hai
    const PO_MST = {
      REF_TRAN_ID: Number(master.REF_TRAN_ID),
      DOC_DATE: master.DOC_DATE,
      REQUEST_TYPE: master.REQUEST_TYPE,
      DEPARTMENT_ID: master.DEPARTMENT_ID,
      BRANCH_ID: master.BRANCH_ID,
      DELIVERY_BRANCH_ID: master.DELIVERY_BRANCH_ID,
      REQUESTED_BY: null, // backend PR wale employee ko lega
      VENDOR_ID: Number(master.VENDOR_ID),
      VENDOR_NAME: master.VENDOR_NAME,
      VENDOR_MOBILE: master.VENDOR_MOBILE,
      VENDOR_EMAIL: master.VENDOR_EMAIL,
      VENDOR_GSTIN: master.VENDOR_GSTIN || null,
      VENDOR_ADDRESS: master.VENDOR_ADDRESS || null,
      PAYMENT_TERMS: master.PAYMENT_TERMS || null,
      DELIVERY_TERMS: master.DELIVERY_TERMS || null,
      EXPECTED_DELIVERY_DATE: deliveryDates[deliveryDates.length - 1] || null,
      REMARK: master.REMARK || null,
      DOCUMENT_PATH: master.DOCUMENT_PATH?.length
        ? JSON.stringify(master.DOCUMENT_PATH)
        : null,
      LOC_CODE: Number(user?.branch) || null,
      CREATED_BY: user?.name || null,
    };

    const PO_DTL = rows.map((d, i) => ({
      SR_NO: i + 1,
      REF_DTL_ID: Number(d.REF_DTL_ID),
      ORDER_QTY: Number(d.ORDER_QTY),
      RATE: Number(d.RATE) || 0,
      // backend DISCOUNT ko rupees mein leta hai, percent nahi
      DISCOUNT: +lineAmounts(d).discount.toFixed(2),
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
      const res = await post(SAVE_API, { PO_MST, PO_DTL });
      if (!res.data?.Status) {
        throw new Error(res.data?.Message || "Unable to save");
      }
      await Swal.fire(
        "Purchase order placed",
        `${res.data.DOC_NO} sent for approval`,
        "success",
      );
      onSaved();
    } catch (error: any) {
      console.error("PO save error:", error);
      Swal.fire(
        "Not saved",
        escapeHtml(
          error?.response?.data?.Message || error?.message || "Unable to save",
        ),
        "error",
      );
    } finally {
      setBusy(false);
    }
  };

  const branch = branches.find(
    (b) => b.value === String(master.DELIVERY_BRANCH_ID),
  )?.raw;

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

  const sources = [
    {
      key: "Request",
      icon: ClipboardList,
      title: "From Purchase Request",
      text: "Turn an approved purchase request into an order.",
      badge: pendingRequests.length ? `${pendingRequests.length} ready` : "",
      onClick: () => {
        setSource("Request");
        setDialog({ type: "request" });
      },
    },
    {
      key: "Contract",
      icon: FileText,
      title: "From Rate Contract",
      text: "Pick a vendor – agreed rates open. Just tick items & enter quantities.",
      onClick: () => {
        setSource("Contract");
        setDialog(
          vendorContract
            ? { type: "list", mode: "rate", contract: vendorContract }
            : { type: "vendor", mode: "rate" },
        );
      },
    },
    {
      key: "Reorder",
      icon: Repeat,
      title: "From Reorder List",
      text: "Items marked for reorder in Vendor Master – tick and add, same as rate list.",
      badge: dueCount ? `${dueCount} due` : "",
      onClick: () => {
        setSource("Reorder");
        setDialog({ type: "vendor", mode: "reorder" });
      },
    },
    {
      key: "Regular",
      icon: PencilLine,
      title: "Regular (Manual)",
      text: "Add any item yourself – one-time or local purchase.",
      onClick: () => {
        setSource("Regular");
        goToItems();
      },
    },
  ];

  const lock = readOnly ? "pointer-events-none" : "";

  return (
    <div className="min-h-screen space-y-[18px] bg-[#f4f6fa] p-[14px] font-[Inter,system-ui,sans-serif] md:p-[22px]">
      {showPreview && (
        <PurchaseOrderPreview
          user={user}
          master={master}
          items={details}
          lines={lines}
          totals={{
            subTotal,
            discount,
            gst,
            roundOff,
            grandTotal,
            words: inWords(grandTotal),
          }}
          branch={branch}
          branchName={
            branches.find((b) => b.value === String(master.DELIVERY_BRANCH_ID))
              ?.label || ""
          }
          departmentName={
            departments.find(
              (d) => String(d.value) === String(master.DEPARTMENT_ID),
            )?.label || ""
          }
          vendor={vendors.find((v) => v.value === String(master.VENDOR_ID))?.raw}
          terms={terms}
          onClose={() => setShowPreview(false)}
        />
      )}

      {dialog?.type === "request" && (
        <RequestDialog
          requests={pendingRequests.map((r) => {
            const items: any[] = r.PO_DTL || [];
            const first =
              items[0]?.ITEM_NAME || items[0]?.ITEM_DESC || items[0]?.OTHER_ITEM || "—";
            return {
              raw: r,
              number: String(r.DOC_NO),
              item: items.length > 1 ? `${first} +${items.length - 1} more` : first,
              info: [
                r.REQUESTED_BY_NAME || r.CREATED_BY,
                departments.find((d) => String(d.value) === String(r.DEPARTMENT_ID))?.label,
                branches.find((b) => b.value === String(r.DELIVERY_BRANCH_ID))?.label,
                r.DOC_DATE &&
                  new Date(`${String(r.DOC_DATE).slice(0, 10)}T00:00:00`).toLocaleDateString("en-GB"),
              ]
                .filter(Boolean)
                .join(" · "),
            };
          })}
          onAdd={addRequest}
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
      {dialog?.type === "list" && dialog.contract && (
        <RateListDialog
          mode={dialog.mode!}
          contract={dialog.contract}
          onAdd={(items) =>
            addContractItems(dialog.contract!, dialog.mode!, items)
          }
          onClose={() => setDialog(null)}
        />
      )}

      {/* HEADER */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div>
          <h1 className="flex items-center gap-3 text-[23px] font-bold text-[#171c2c]">
            <span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#eaf1fa] text-[#1f4e89]">
              <FileText size={19} />
            </span>
            Purchase Order
          </h1>
          <p className="mt-1 text-[13.5px] text-[#5b6478]">
            Generate a purchase order by selecting vendor, items and pricing
            details.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={buttonClass}
            onClick={() =>
              Swal.fire(
                "Help",
                "Choose how to create the order, fill vendor and item details, then press Place Purchase Order.",
                "info",
              )
            }
          >
            <Info size={16} /> Help
          </button>
          <button type="button" className={buttonClass} onClick={() => setShowPreview(true)}>
            <Eye size={16} /> Print Preview
          </button>
          <button type="button" className={buttonClass} onClick={onBack}>
            <ArrowLeft size={16} /> Back
          </button>
          {!readOnly && (
            <button
              type="button"
              className={primaryClass}
              disabled={busy}
              onClick={save}
            >
              <Check size={16} /> Place Purchase Order
            </button>
          )}
        </div>
      </div>

      <div className={`space-y-[18px] ${lock}`}>
        {/* 1. SOURCE */}
        <Section
          step={1}
          title="How do you want to create this order?"
          right={
            <p className="text-[12.5px] text-[#5b6478]">
              You can mix – e.g. load a request, then add a manual item.
            </p>
          }
        >
          <div className="grid grid-cols-1 gap-3 p-6 md:grid-cols-2 lg:grid-cols-4">
            {sources.map(({ key, icon: Icon, title, text, badge, onClick }) => (
              <button
                type="button"
                key={key}
                onClick={onClick}
                className={`relative rounded-[12px] border p-4 text-left ${
                  source === key
                    ? "border-[#1f4e89] bg-[#eef3fb] ring-[3px] ring-[#dbe7f6]"
                    : "border-[#e3e8ef] bg-white"
                }`}
              >
                {badge && (
                  <span className="absolute right-3 top-3 rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-bold">
                    {badge}
                  </span>
                )}
                <span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#e3f2f2] text-[#1f4e89]">
                  <Icon size={18} />
                </span>
                <span className="mt-3 block text-[14px] font-bold">{title}</span>
                <span className="mt-1 block text-[12.5px] text-[#5b6478]">
                  {text}
                </span>
              </button>
            ))}
          </div>
          {source !== "Regular" && (
            <p className="mx-6 mb-5 flex items-center gap-2 rounded-[10px] border border-blue-100 bg-blue-50 px-4 py-3 text-[13px] text-blue-900">
              <Info size={16} />
              {source === "Request"
                ? "Choose an approved request."
                : source === "Contract"
                  ? "Choose a vendor and tick items from the rate list."
                  : "Choose a vendor and tick the items due for reorder."}
            </p>
          )}
        </Section>

        {/* 2. ORDER DETAILS */}
        <Section step={2} title="Order Details">
          <div className="grid grid-cols-1 gap-x-5 gap-y-4 p-6 md:grid-cols-2 lg:grid-cols-4">
            {input("PO Number", "DOC_NO", {
              disabled: true,
              placeholder: "Auto on save",
            })}
            {input("PO Date", "DOC_DATE", { type: "date", redlabel: "*" })}
            {select("Delivery Branch", "DELIVERY_BRANCH_ID", branches, master.DELIVERY_BRANCH_ID,
              (v) => setMaster("DELIVERY_BRANCH_ID", Number(v) || null), true)}
            {select("Department", "DEPARTMENT_ID", departments, master.DEPARTMENT_ID,
              (v) => setMaster("DEPARTMENT_ID", Number(v) || null), true)}
            <Ainput title="Contact Number" type="text" name="contact" value={branch?.contact || ""} disabled />
            <Ainput title="City" type="text" name="city" value={branch?.city || ""} disabled />
            <Ainput title="State" type="text" name="state" value={branch?.state || ""} disabled />
            {select("Payment Terms", "PAYMENT_TERMS", PAYMENT_TERMS, master.PAYMENT_TERMS,
              (v) => setMaster("PAYMENT_TERMS", v))}
            <div className="md:col-span-2 lg:col-span-4">
              <Ainput title="Delivery Address" type="text" name="address" value={branch?.address || ""} disabled />
            </div>
          </div>
        </Section>

        {/* 3. VENDOR */}
        <Section step={3} title="Vendor Details">
          <div className="grid grid-cols-1 gap-x-5 gap-y-4 p-6 lg:grid-cols-4">
            <div>
              {select("Asset Category", "category", categories, category, setCategory)}
              <p className="mt-1 text-[12px] text-gray-400">
                Narrows the item lists
              </p>
            </div>
            <div className="flex items-start gap-2 lg:col-span-2">
              <div className="flex-1">
                {manualVendor ? (
                  <div className="grid grid-cols-3 gap-2">
                    {input("Vendor ID", "VENDOR_ID", { type: "number", redlabel: "*" })}
                    <div className="col-span-2">
                      {input("Vendor Name", "VENDOR_NAME", { redlabel: "*" })}
                    </div>
                  </div>
                ) : (
                  select("Vendor Name", "VENDOR_ID", vendors, master.VENDOR_ID, selectVendor, true)
                )}
              </div>
              <button type="button" title="Reload vendors" className={`${buttonClass} mt-6`} onClick={loadVendors}>
                <Repeat size={16} />
              </button>
              <button
                type="button"
                title="New / local vendor"
                className={`${buttonClass} mt-6`}
                onClick={() => {
                  setManualVendor((v) => !v);
                  selectVendor("");
                }}
              >
                <Plus size={16} />
              </button>
            </div>
            <button
              type="button"
              className={`${buttonClass} self-start lg:mt-6`}
              disabled={!master.VENDOR_ID}
              onClick={() =>
                Swal.fire(
                  escapeHtml(master.VENDOR_NAME),
                  escapeHtml(`${master.VENDOR_MOBILE} · ${master.VENDOR_EMAIL}`),
                )
              }
            >
              Vendor Details
            </button>

            {input("Contact Name", "VENDOR_CONTACT_NAME", { redlabel: "*" })}
            {input("Vendor Mobile No", "VENDOR_MOBILE", { redlabel: "*" })}
            <div className="lg:col-span-2">
              {input("Vendor Email", "VENDOR_EMAIL", { redlabel: "*" })}
            </div>
            <div className="lg:col-span-2">
              {input("Vendor Address", "VENDOR_ADDRESS")}
            </div>
            <button
              type="button"
              className={`${buttonClass} self-start lg:mt-6`}
              disabled={!master.VENDOR_ID}
              onClick={() =>
                vendorContract
                  ? setDialog({ type: "list", mode: "rate", contract: vendorContract })
                  : alertToast("No rate contract for this vendor", "info")
              }
            >
              <FileText size={16} /> View Rate List
            </button>
            {input("Note for vendor", "REMARK", { placeholder: "Optional" })}
          </div>
        </Section>

        {/* 4. ITEMS */}
        <div id="po-items" className="scroll-mt-20">
        <Section
          step={4}
          title="Item Details"
          right={
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={buttonClass}
                disabled={!vendorContract}
                onClick={() =>
                  setDialog({ type: "list", mode: "rate", contract: vendorContract })
                }
              >
                <FileText size={15} /> Add from Rate List
              </button>
              <button
                type="button"
                className={buttonClass}
                disabled={!dueItems(vendorContract).length}
                onClick={() =>
                  setDialog({ type: "list", mode: "reorder", contract: vendorContract })
                }
              >
                <Repeat size={15} /> Add from Reorder List
              </button>
              <button type="button" className={buttonClass} onClick={() => setDialog({ type: "request" })}>
                <ClipboardList size={15} /> From Purchase Request
                {!!pendingRequests.length && (
                  <span className="rounded-full bg-amber-400 px-1.5 text-[11px]">
                    {pendingRequests.length}
                  </span>
                )}
              </button>
            </div>
          }
        >
          <div className="mx-5 mt-4 flex items-center gap-2 rounded-[10px] border border-blue-100 bg-blue-50 px-4 py-3 text-[13px] text-blue-900">
            <Info size={16} />
            Tip: select the vendor first, then the asset category and items.
          </div>
          <div className="overflow-x-auto pb-3">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#f1f4f9] text-[11.5px] uppercase text-[#3d4659]">
                <tr>
                  {["#", "Subcategory", "Item code / HSN", "Item description & type", "UOM", "Quantity", "Unit price (₹)", "Disc %", "GST %", "Total price", "Deliver by", ""].map(
                    (h, i) => (
                      <th key={i} className="whitespace-nowrap px-3 py-3">{h}</th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {details.map((d, i) => (
                  <tr key={i} className="align-top">
                    <td className="px-3 py-4">{i + 1}</td>
                    <td className="px-3 py-3">
                      {d.REF_DTL_ID ? (
                        <span className="block w-[120px] pt-2">
                          {d.SUB_CATEGORY_NAME || "—"}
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
                        <option value="">Select</option>
                        {subCategories.map((s) => (
                          <option key={s.value} value={s.value}>{s.label}</option>
                        ))}
                      </select>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex gap-1">
                        <button type="button" className="h-9 whitespace-nowrap rounded-[8px] border border-[#1f4e89] px-3 text-[12.5px] font-semibold text-[#1f4e89]" disabled={!!d.REF_DTL_ID}
                          onClick={() => selectItem(i)}>
                          {d.ITEM_CODE || "Select Item"}
                        </button>
                        <input className={`${cellClass} w-[100px]`} placeholder="HSN/SAC" value={d.HSN_CODE || ""} onChange={(e) => patchRow(i, { HSN_CODE: e.target.value })} />
                      </div>
                    </td>
                    <td className="space-y-1.5 px-3 py-3">
                      <input className={`${cellClass} block w-[200px]`} placeholder="Item description" value={d.ITEM_DESC || ""} onChange={(e) => patchRow(i, { ITEM_DESC: e.target.value })} />
                      <input className={`${cellClass} block w-[150px]`} placeholder="Item type" value={d.ITEM_TYPE || ""} onChange={(e) => patchRow(i, { ITEM_TYPE: e.target.value })} />
                    </td>
                    <td className="px-3 py-3">
                      <select className={`${cellClass} w-[85px]`} value={d.UOM || ""} onChange={(e) => patchRow(i, { UOM: e.target.value })}>
                        <option value="">UOM</option>
                        {Array.from(new Set([d.UOM, ...uoms.map((u) => u.label)].filter(Boolean))).map((u: any) => (
                          <option key={u} value={u}>{u}</option>
                        ))}
                      </select>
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
                          value={d[field] ?? ""}
                          onChange={(e) => {
                            let value: any = e.target.value;
                            if (value !== "") {
                              value = Math.max(0, Number(value));
                              if (field === "DISC_PERCENT") value = Math.min(100, value);
                            }
                            patchRow(i, { [field]: value });
                          }}
                        />
                      </td>
                    ))}
                    <td className="px-3 py-3">
                      <select className={`${cellClass} w-[75px]`} value={Number(d.GST_PERCT) || 0} onChange={(e) => patchRow(i, { GST_PERCT: Number(e.target.value) })}>
                        {GST_RATES.map((r) => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                      </select>
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-right font-bold">{money(lines[i].total)}</td>
                    <td className="px-3 py-3">
                      <input type="date" className={cellClass} min={master.DOC_DATE || undefined} value={d.EXPECTED_DATE || ""} onChange={(e) => patchRow(i, { EXPECTED_DATE: e.target.value })} />
                    </td>
                    <td className="px-3 py-3">
                      <button type="button" title="Add row" className="mb-3 block text-[#1f4e89]" onClick={() => addRow(i)}>
                        <Plus size={16} />
                      </button>
                      <button type="button" title="Remove item" className="block text-red-700" onClick={() => removeRow(i)}>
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
          <div className="flex flex-wrap items-center gap-3 p-6">
            <label className={`${buttonClass} cursor-pointer`}>
              <Upload size={16} />
              {busy ? "Please wait..." : "Choose files"}
              <input type="file" multiple hidden accept=".pdf,.xls,.xlsx,image/*" onChange={uploadFiles} />
            </label>
            <span className="text-[13px] text-[#5b6478]">
              {files.length
                ? files.join(", ")
                : "Quotation, comparison sheet, approval mail – PDF, Excel or photo"}
            </span>
          </div>
        </Section>

        {/* 6. TERMS + TOTAL */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <Section
              step={6}
              title="Terms & Conditions"
              right={
                <div className="flex gap-1 rounded-[10px] bg-[#eef2f7] p-1">
                  {[
                    ["standard", "Standard"],
                    ["vendor", "Vendor terms"],
                    ["own", "Write my own"],
                  ].map(([key, label]) => (
                    <button
                      type="button"
                      key={key}
                      onClick={() => setTermsType(key)}
                      className={`rounded-[8px] px-3 py-1.5 text-[12.5px] font-semibold ${
                        termsType === key ? "bg-white text-[#1f4e89] shadow-sm" : "text-gray-600"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              }
            >
              <div className="p-6">
                <ATextArea
                  title=""
                  name="TERMS_TEXT"
                  value={terms}
                  disabled={termsType !== "own"}
                  handleInputChange={(_n: string, v: any) => setMaster("TERMS_TEXT", v)}
                  className="h-48 w-full"
                  placeholder={termsType === "vendor" ? "No vendor terms" : "Write your terms"}
                />
              </div>
            </Section>
          </div>

          <section className={`${cardClass} lg:col-span-2`}>
            <h3 className="flex items-center gap-2 border-b border-[#e3e8ef] px-6 py-4 text-[15px] font-bold">
              <Check size={16} /> Order Total
            </h3>
            <div className="space-y-2.5 p-6 text-[13.5px]">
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
              <div className="flex justify-between border-t pt-3 text-[17px] font-bold text-[#1f4e89]">
                <span>Grand total</span>
                <span>{money(grandTotal)}</span>
              </div>
              <p className="text-[12px] italic text-[#5b6478]">
                Rupees {inWords(grandTotal)} only
              </p>
            </div>
          </section>
        </div>
      </div>

      {/* BOTTOM BAR */}
      <div className={`${cardClass} flex flex-col justify-between gap-3 px-6 py-4 md:flex-row md:items-center`}>
        <div>
          <p className="text-[13.5px] text-[#5b6478]">
            Grand total <b className="text-[16px] text-[#171c2c]">{money(grandTotal)}</b>
          </p>
          <p className="mt-1 text-[12.5px] text-[#5b6478]">
            Approval: as per approval matrix
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={buttonClass} onClick={onBack}>
            Cancel
          </button>
          {!readOnly && (
            <>
              
              <button type="button" className={primaryClass} disabled={busy} onClick={save}>
                <Check size={16} /> Place Purchase Order
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default PurchaseOrderForm;