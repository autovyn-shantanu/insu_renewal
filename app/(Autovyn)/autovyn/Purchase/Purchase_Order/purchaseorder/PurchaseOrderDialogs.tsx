"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Plus, Repeat, Search, X } from "lucide-react";

export type ContractItem = {
  ITEM_ID?: number;
  ITEM_CODE: string;
  ITEM_NAME: string;
  CATEGORY_ID?: number;
  SUB_CATEGORY_ID?: number;
  HSN_CODE?: string;
  UOM?: string;
  RATE: number;
  DISC_PERCENT?: number;
  GST_PERCENT?: number;
  MOQ?: number;
  LEAD_DAYS?: number;
  STOCK?: number;
  ITEM_DESCRIPTION?: string;
  SUGGESTED_QTY?: number; // > 0 matlab reorder due
};

export type Contract = {
  VENDOR_ID: number | string;
  VENDOR_NAME: string;
  CONTACT_NAME?: string;
  MOBILE?: string;
  EMAIL?: string;
  ADDRESS?: string;
  CONTRACT_NO?: string;
  VALID_TILL?: string;
  ITEMS: ContractItem[];
};

export const dueItems = (c?: Contract) =>
  (c?.ITEMS || []).filter((i) => Number(i.SUGGESTED_QTY) > 0);

const showDate = (date?: string) =>
  date
    ? new Date(`${date.slice(0, 10)}T00:00:00`).toLocaleDateString("en-GB")
    : "—";

const outlineClass =
  "rounded-[8px] border border-[#cfd6e2] bg-white px-4 py-2 text-[13px] font-semibold text-[#171c2c] hover:bg-gray-50";

const primaryClass =
  "flex items-center gap-2 rounded-[8px] bg-[#1f4e89] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#193f70] disabled:opacity-40";

// ==================================================
// COMMON DIALOG
// ==================================================
const Dialog = ({
  title,
  width = "max-w-[840px]",
  onClose,
  footer,
  children,
}: {
  title: string;
  width?: string;
  onClose: () => void;
  footer?: React.ReactNode;
  children: React.ReactNode;
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[9999] flex items-start justify-center bg-[#0f172a]/45 p-3 pt-[4vh] font-[Inter,system-ui,sans-serif]"
    >
      <div
        className={`flex max-h-[92vh] w-full ${width} flex-col overflow-hidden rounded-[14px] bg-white text-[#171c2c] shadow-2xl`}
      >
        <div className="flex items-center justify-between border-b border-[#e3e8ef] px-5 py-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1 rounded-[8px] border border-[#cfd6e2] px-3 py-1.5 text-[12.5px] font-semibold"
            >
              <ArrowLeft size={14} /> Back
            </button>
            <h3 className="text-[16px] font-bold text-[#171c2c]">{title}</h3>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="rounded-[8px] border border-[#cfd6e2] p-2"
          >
            <X size={16} />
          </button>
        </div>
        <div className="overflow-auto p-5">{children}</div>
        <div className="flex flex-wrap justify-end gap-2 border-t border-[#e3e8ef] bg-[#f8f9fc] px-5 py-3">
          {footer || (
            <button type="button" className={outlineClass} onClick={onClose}>
              Close
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
};

const Empty = ({ text }: { text: string }) => (
  <p className="rounded-[10px] border border-dashed border-[#cfd6e2] p-6 text-center text-[13px] text-[#5b6478]">
    {text}
  </p>
);

// ==================================================
// VENDOR DETAILS
// ==================================================
export const VendorDetailsDialog = ({
  name,
  fields,
  onOpen,
  onClose,
}: {
  name: string;
  fields: [string, string][];
  onOpen: () => void;
  onClose: () => void;
}) => (
  <Dialog
    title={`Vendor Details – ${name}`}
    onClose={onClose}
    footer={
      <>
        <button type="button" className={outlineClass} onClick={onOpen}>
          Open vendor record
        </button>
        <button type="button" className={primaryClass} onClick={onClose}>
          Done
        </button>
      </>
    }
  >
    <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 md:grid-cols-3">
      {fields.map(([label, value]) => (
        <div key={label} className="min-w-0 break-words">
          <p className="text-[12.5px] text-[#5b6478]">{label}</p>
          <p className="mt-1 text-[14px] font-semibold">{value || "—"}</p>
        </div>
      ))}
    </div>
  </Dialog>
);

// ==================================================
// 1. FROM PURCHASE REQUEST
// ==================================================
export const RequestDialog = ({
  requests,
  onAdd,
  onClose,
}: {
  requests: {
    number: string;
    item: string;
    info: string;
    raw: any;
  }[];
  onAdd: (request: any) => void;
  onClose: () => void;
}) => (
  <Dialog title="Add from Purchase Request" onClose={onClose}>
    <p className="mb-4 text-[13px] text-[#5b6478]">
      Approved requests that don&apos;t have a purchase order yet.
    </p>
    {!requests.length && <Empty text="No approved request is pending." />}
    <div className="space-y-2">
      {requests.map((r) => (
        <div
          key={r.number}
          className="flex items-center gap-4 rounded-[12px] border border-[#e3e8ef] px-5 py-3 shadow-sm"
        >
          <span className="rounded-[8px] bg-purple-100 px-3 py-2 text-[11px] font-bold text-purple-800">
            PR
          </span>
          <div className="flex-1">
            <p className="text-[14px] text-[#171c2c]">
              <b>{r.number}</b> · {r.item}
            </p>
            <p className="text-[12.5px] text-[#5b6478]">{r.info}</p>
          </div>
          <button
            type="button"
            className={primaryClass}
            onClick={() => onAdd(r.raw)}
          >
            Add
          </button>
        </div>
      ))}
    </div>
  </Dialog>
);

// ==================================================
// 2. CHOOSE VENDOR (rate contract / reorder)
// ==================================================
export const VendorDialog = ({
  mode,
  contracts,
  onPick,
  onClose,
}: {
  mode: "rate" | "reorder";
  contracts: Contract[];
  onPick: (contract: Contract) => void;
  onClose: () => void;
}) => {
  const list =
    mode === "reorder"
      ? contracts.filter((c) => dueItems(c).length)
      : contracts;

  return (
    <Dialog
      title={
        mode === "reorder"
          ? "Choose vendor – reorder list"
          : "Choose vendor – rate contract"
      }
      width="max-w-[720px]"
      onClose={onClose}
    >
      <p className="mb-4 text-[13px] text-[#5b6478]">
        {mode === "reorder"
          ? "Vendors with items marked for reorder in Vendor Master → Item Rate Contract."
          : "Vendors with an active rate contract."}
      </p>
      {!list.length && <Empty text="No vendor found." />}
      <div className="overflow-hidden rounded-[10px] border-[#e3e8ef] shadow-sm">
        {list.map((c) => {
          const items = mode === "reorder" ? dueItems(c) : c.ITEMS;
          return (
            <button
              type="button"
              key={c.VENDOR_ID}
              onClick={() => onPick(c)}
              className="flex w-full items-center gap-4 border-b border-[#eef1f6] px-4 py-3 text-left hover:bg-[#f8fafd]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[#eef3fb] text-[#1f4e89]">
                <Repeat size={16} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] font-bold">
                  {c.VENDOR_NAME}
                </span>
                <span className="block truncate text-[12px] text-[#5b6478]">
                  {items.map((i) => i.ITEM_NAME).join(", ")}
                </span>
              </span>
              <span className="rounded-full bg-amber-100 px-3 py-1 text-[11.5px] font-semibold text-amber-800">
                ● {items.length} {mode === "reorder" ? "due" : "items"}
              </span>
            </button>
          );
        })}
      </div>
    </Dialog>
  );
};

// ==================================================
// 3. RATE LIST / REORDER ITEMS
// ==================================================
export const RateListDialog = ({
  mode,
  contract,
  existingQty,
  onAdd,
  onClose,
}: {
  mode: "rate" | "reorder";
  contract: Contract;
  existingQty?: Record<string, number>;
  onAdd: (items: (ContractItem & { QTY: number })[]) => void;
  onClose: () => void;
}) => {
  const items = mode === "reorder" ? dueItems(contract) : contract.ITEMS;

  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    items.forEach((i) => {
      if (existingQty && existingQty[String(i.ITEM_CODE)] > 0) {
        init[i.ITEM_CODE] = true;
      }
    });
    return init;
  });
  const [qty, setQty] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    items.forEach((i) => {
      const q = existingQty?.[String(i.ITEM_CODE)];
      if (q && q > 0) init[i.ITEM_CODE] = String(q);
      else if (mode === "reorder" && Number(i.SUGGESTED_QTY) > 0) {
        init[i.ITEM_CODE] = String(i.SUGGESTED_QTY);
      }
    });
    return init;
  });
  const [error, setError] = useState("");

  const visible = items.filter((i) =>
    `${i.ITEM_NAME} ${i.ITEM_CODE}`
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  const count = items.filter((i) => picked[i.ITEM_CODE]).length;

  const add = () => {
    const selected = items
      .filter((i) => picked[i.ITEM_CODE])
      .map((i) => ({
        ...i,
        QTY: Number(qty[i.ITEM_CODE] || 0),
      }));

    const empty = selected.find((i) => i.QTY <= 0);
    if (empty) {
      setError(`${empty.ITEM_NAME}: quantity must be greater than 0`);
      return;
    }
    onAdd(selected);
  };

  return (
    <Dialog
      title={`${mode === "reorder" ? "Reorder List" : "Rate List"} – ${contract.VENDOR_NAME}`}
      width="max-w-[920px]"
      onClose={onClose}
      footer={
        <>
          {error && (
            <span className="mr-auto self-center text-[12.5px] text-red-700">
              {error}
            </span>
          )}
          <button type="button" className={outlineClass} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className={primaryClass}
            disabled={!count}
            onClick={add}
          >
            <Plus size={15} /> Add selected to order
          </button>
        </>
      }
    >
      <p className="mb-5 text-[12.5px] text-[#5b6478]">
        Contract {contract.CONTRACT_NO || "—"} · valid till{" "}
        {showDate(contract.VALID_TILL)}. Tick the items you need (typing a
        quantity ticks it) and click <b>Add to order</b>.
      </p>

      <div className="relative mb-4 max-w-[285px]">
        <Search
          size={14}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
        />
        <input
          autoFocus
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search item..."
          className="h-9 w-full rounded-[8px] border border-[#cfd6e2] pl-9 pr-3 text-[13px] outline-none focus:border-[#1f4e89]"
        />
      </div>

      <div className="overflow-x-auto rounded-[10px] border border-[#e3e8ef]">
        <table className="w-full text-left text-[12.5px]">
          <thead className="bg-[#f1f4f9] text-[11px] uppercase text-[#3d4659]">
            <tr>
              <th className="px-4 py-3">
                <input
                  type="checkbox"
                  aria-label="Select all"
                  checked={
                    !!visible.length && visible.every((i) => picked[i.ITEM_CODE])
                  }
                  onChange={(e) =>
                    setPicked((prev) => ({
                      ...prev,
                      ...Object.fromEntries(
                        visible.map((i) => [i.ITEM_CODE, e.target.checked]),
                      ),
                    }))
                  }
                />
              </th>
              {["Item", "UOM", "Rate", "Disc %", "GST %", "MOQ", "Lead time", "In stock", "Quantity"].map(
                (h) => (
                  <th key={h} className="whitespace-nowrap px-3 py-3">
                    {h}
                  </th>
                ),
              )}
            </tr>
          </thead>
          <tbody>
            {!visible.length && (
              <tr>
                <td colSpan={10} className="py-6 text-center text-[#5b6478]">
                  No item found.
                </td>
              </tr>
            )}
            {visible.map((i) => (
              <tr key={i.ITEM_CODE} className="border-t border-[#eef1f6]">
                <td className="px-4 py-2.5">
                  <input
                    type="checkbox"
                    aria-label={i.ITEM_NAME}
                    checked={!!picked[i.ITEM_CODE]}
                    onChange={(e) => {
                      setError("");
                      setPicked((p) => ({
                        ...p,
                        [i.ITEM_CODE]: e.target.checked,
                      }));
                    }}
                  />
                </td>
                <td className="px-3 py-2.5">
                  <b>{i.ITEM_NAME}</b>
                  <div className="text-[11.5px] text-[#5b6478]">
                    {i.ITEM_DESCRIPTION}
                    {Number(i.SUGGESTED_QTY) > 0 && (
                      <span className="font-semibold text-red-700">
                        {" "}
                        · suggested {i.SUGGESTED_QTY}
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-3">{i.UOM}</td>
                <td className="whitespace-nowrap px-3 font-bold">
                  ₹{Number(i.RATE).toLocaleString("en-IN")}
                </td>
                <td className="px-3">{i.DISC_PERCENT || 0}</td>
                <td className="px-3">{i.GST_PERCENT ?? "—"}</td>
                <td className="px-3">{i.MOQ ?? "—"}</td>
                <td className="whitespace-nowrap px-3">
                  {i.LEAD_DAYS != null ? `${i.LEAD_DAYS} days` : "—"}
                </td>
                <td className="px-3">
                  {i.STOCK != null && (
                    <span
                      className={`whitespace-nowrap rounded-full px-2 py-1 text-[11px] font-semibold ${
                        Number(i.SUGGESTED_QTY) > 0 || Number(i.STOCK) <= 0
                          ? "bg-red-100 text-red-800"
                          : "bg-green-100 text-green-800"
                      }`}
                    >
                      {i.STOCK} {i.UOM}
                    </span>
                  )}
                </td>
                <td className="px-3">
                  <input
                    type="number"
                    min={0}
                    value={qty[i.ITEM_CODE] ?? ""}
                    placeholder={String(i.SUGGESTED_QTY || 0)}
                    onChange={(e) => {
                      const value = e.target.value;
                      setError("");
                      setQty((q) => ({ ...q, [i.ITEM_CODE]: value }));
                      setPicked((p) => ({
                        ...p,
                        [i.ITEM_CODE]: Number(value) > 0,
                      }));
                    }}
                    className="h-8 w-[72px] rounded-[8px] border border-[#cfd6e2] px-2 outline-none focus:border-[#1f4e89]"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Dialog>
  );
};