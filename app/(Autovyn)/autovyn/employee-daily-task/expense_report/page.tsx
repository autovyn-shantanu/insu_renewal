"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import { useCurrentUser } from "@/app/hooks/use-current-user";
import AButton from "@/components/atoms/Buttton";
import Ainput from "@/components/atoms/Input";
import SelectSearch from "@/components/atoms/Select";
import DataTable from "@/components/Templates/reactTable";
import HashloaderComponent from "@/components/Templates/hashloader";
import { Eye, FileText, RefreshCw, Search, X } from "lucide-react";

interface ExpenseReportItem {
  UTD: number;
  Advance_ID?: number | null;
  Emp_Code: string;
  Emp_Name?: string | null;
  Designation?: string | null;
  Expense_Date: string;
  Expense_Category: string;
  Expense_Amount: number;
  Bill_Path?: string | null;
  Remarks?: string | null;
  Travel_Date?: string | null;
  Travel_Purpose?: string | null;
  Client_Location?: string | null;
  Advance_Amount: number;
  Total_Expenses: number;
  Balance_Amount: number;
  Fin_Appr?: number | null;
  Settlement_Status?: number | null;
  Overall_Status: string;
  Settlement_Status_Text: string;
}

interface ReportSummary {
  Total_Advance: number;
  Total_Expenses: number;
  Net_Balance: number;
  Total_Records: number;
}

const STATUS_OPTIONS = [
  { value: "", label: "All Status" },
  { value: "APPROVED", label: "Approved" },
  { value: "PENDING", label: "Pending" },
  { value: "REJECTED", label: "Rejected" },
  { value: "SETTLED", label: "Settled" },
  { value: "UNSETTLED", label: "Unsettled" },
];

function getMonthStartISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}-01`;
}

function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDateDisplay(d?: string | null): string {
  if (!d) return "-";
  const clean = String(d).slice(0, 10);
  const parts = clean.split("-");
  if (parts.length !== 3) return clean;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

function formatCurrency(val?: number | null): string {
  const num = Number(val || 0);
  return `₹${num.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export default function EmployeeExpenseReportPage() {
  const user = useCurrentUser();

  const [loading, setLoading] = useState(false);
  const [empCode, setEmpCode] = useState("");
  const [dateFrom, setDateFrom] = useState(getMonthStartISO());
  const [dateTo, setDateTo] = useState(getTodayISO());
  const [status, setStatus] = useState("");

  const [rows, setRows] = useState<ExpenseReportItem[]>([]);
  const [summary, setSummary] = useState<ReportSummary>({
    Total_Advance: 0,
    Total_Expenses: 0,
    Net_Balance: 0,
    Total_Records: 0,
  });

  const [previewBillPath, setPreviewBillPath] = useState<string | null>(null);
  const hasFetchedRef = useRef(false);

  const fetchReport = useCallback(async () => {
    if (!user?.Comp_Code) return;
    setLoading(true);
    try {
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/dailytask/getEmployeeExpenseReport`,
        {
          Emp_Code: empCode.trim() || undefined,
          DateFrom: dateFrom || undefined,
          DateTo: dateTo || undefined,
          Status: status || undefined,
        },
        {
          headers: { compcode: user.Comp_Code },
        }
      );

      if (res.data?.Status) {
        const mappedRows = (res.data.Result || []).map((item: any, idx: number) => ({
          ...item,
          sr_no: idx + 1,
        }));
        setRows(mappedRows);
        setSummary(
          res.data.Summary || {
            Total_Advance: 0,
            Total_Expenses: 0,
            Net_Balance: 0,
            Total_Records: 0,
          }
        );
      } else {
        Swal.fire({
          icon: "error",
          title: "Error",
          text: res.data?.Message || "Failed to fetch expense report",
        });
      }
    } catch (err: any) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: err?.response?.data?.Message || err?.message || "Error fetching expense report",
      });
    } finally {
      setLoading(false);
    }
  }, [user?.Comp_Code, empCode, dateFrom, dateTo, status]);

  useEffect(() => {
    if (user?.Comp_Code && !hasFetchedRef.current) {
      hasFetchedRef.current = true;
      fetchReport();
    }
  }, [user?.Comp_Code, fetchReport]);

  const columns = useMemo(
    () => [
      {
        Header: "SR.No",
        accessor: "sr_no",
        Cell: ({ value, row }: any) => (
          <span className="font-semibold">
            {value ?? (row?.index !== undefined ? row.index + 1 : "")}
          </span>
        ),
      },
      {
        Header: "Expense Date",
        accessor: "Expense_Date",
        Cell: ({ value }: any) => <span>{formatDateDisplay(value)}</span>,
      },
      { Header: "Emp Code", accessor: "Emp_Code" },
      {
        Header: "Employee Name",
        accessor: "Emp_Name",
        Cell: ({ value }: any) => <span>{value || "-"}</span>,
      },
      { Header: "Expense Type", accessor: "Expense_Category" },
      {
        Header: "Amount",
        accessor: "Expense_Amount",
        Cell: ({ value }: any) => (
          <span className="font-semibold text-primary">{formatCurrency(value)}</span>
        ),
      },
      {
        Header: "Advance Amt",
        accessor: "Advance_Amount",
        Cell: ({ value }: any) => <span>{formatCurrency(value)}</span>,
      },
      {
        Header: "Status",
        accessor: "Overall_Status",
        Cell: ({ row }: any) => {
          const st = row.original.Overall_Status;
          const settled = row.original.Settlement_Status_Text;
          const statusStyle =
            st === "APPROVED"
              ? { border: "1px solid #16a34a", color: "#16a34a", backgroundColor: "#dcfce7" }
              : st === "REJECTED"
                ? { border: "1px solid #dc2626", color: "#dc2626", backgroundColor: "#fee2e2" }
                : st === "PENDING"
                  ? { border: "1px solid #d97706", color: "#d97706", backgroundColor: "#fef3c7" }
                  : { border: "1px solid #6b7280", color: "#4b5563", backgroundColor: "#f3f4f6" };
          const settledStyle =
            settled === "Settled"
              ? { color: "#0284c7", backgroundColor: "#e0f2fe" }
              : { color: "#ea580c", backgroundColor: "#ffedd5" };
          return (
            <div className="flex flex-col gap-1 items-center">
              <span
                style={statusStyle}
                className="px-2 py-0.5 rounded text-xs font-semibold text-center"
              >
                {st}
              </span>
              {row.original.Advance_ID ? (
                <span
                  style={settledStyle}
                  className="px-2 py-0.5 rounded text-[11px] font-medium text-center"
                >
                  {settled}
                </span>
              ) : null}
            </div>
          );
        },
      },
      {
        Header: "Remarks",
        accessor: "Remarks",
        Cell: ({ value }: any) => <span>{value || "-"}</span>,
      },
      {
        Header: "Bill Image",
        id: "bill_image",
        Cell: ({ row }: any) => {
          const billPath = row.original?.Bill_Path;
          return billPath ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPreviewBillPath(billPath);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-primary text-white text-xs font-medium hover:opacity-90"
            >
              <Eye className="w-3.5 h-3.5" />
              View Image
            </button>
          ) : (
            <span className="text-xs text-gray-400">No Image</span>
          );
        },
      },
    ],
    []
  );

  const columnsDownload = useMemo(
    () =>
      columns
        .filter((col) => col.id !== "bill_image")
        .map((col) =>
          col.accessor === "sr_no" ? { Header: col.Header, accessor: col.accessor } : col
        ),
    [columns]
  );

  const billUrl = previewBillPath
    ? `${process.env.NEXT_PUBLIC_imagepath || "https://erp.autovyn.com/backend/fetch?filePath="}${encodeURIComponent(previewBillPath)}`
    : "";

  return (
    <div className="w-full p-3 md:p-5">
      <HashloaderComponent isLoading={loading} />

      {/* Header */}
      <div className="rounded-t bg-white dark:bg-dark mb-3 px-4 py-3 shadow-sm flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-primary" />
          <h1 className="text-lg md:text-xl font-bold uppercase text-gray-800 dark:text-white">
            Employee Expense Report
          </h1>
        </div>
        <AButton
          color="primary"
          text="Refresh"
          type="button"
          onClick={fetchReport}
          icon={<RefreshCw className="w-4 h-4 mr-1" />}
        />
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-dark rounded shadow-sm p-4 mb-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <Ainput
            title="Employee Code (Optional)"
            type="text"
            name="empCode"
            placeholder="All Employees"
            value={empCode}
            handleInputChange={(_name: string, val: string) => setEmpCode(val)}
          />
          <Ainput
            title="Date From"
            type="date"
            name="dateFrom"
            value={dateFrom}
            handleInputChange={(_name: string, val: string) => setDateFrom(val)}
          />
          <Ainput
            title="Date To"
            type="date"
            name="dateTo"
            value={dateTo}
            handleInputChange={(_name: string, val: string) => setDateTo(val)}
          />
          <SelectSearch
            title="Status"
            name="status"
            options={STATUS_OPTIONS}
            selectedValue={status}
            handleInputChange={(_name: string, val: string) => setStatus(val)}
          />
          <div className="flex items-end">
            <AButton
              color="save"
              text="Show Report"
              type="button"
              onClick={fetchReport}
              icon={<Search className="w-4 h-4 mr-1" />}
            />
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <div className="bg-white dark:bg-dark rounded shadow-sm p-4 border-l-4 border-blue-500">
          <p className="text-xs uppercase text-gray-500 font-semibold">Total Advance</p>
          <p className="text-lg font-bold text-gray-800 dark:text-white mt-1">
            {formatCurrency(summary.Total_Advance)}
          </p>
        </div>
        <div className="bg-white dark:bg-dark rounded shadow-sm p-4 border-l-4 border-amber-500">
          <p className="text-xs uppercase text-gray-500 font-semibold">Total Expenses</p>
          <p className="text-lg font-bold text-gray-800 dark:text-white mt-1">
            {formatCurrency(summary.Total_Expenses)}
          </p>
        </div>
        <div className="bg-white dark:bg-dark rounded shadow-sm p-4 border-l-4 border-green-500">
          <p className="text-xs uppercase text-gray-500 font-semibold">Net Balance</p>
          <p className="text-lg font-bold text-gray-800 dark:text-white mt-1">
            {formatCurrency(summary.Net_Balance)}
          </p>
        </div>
        <div className="bg-white dark:bg-dark rounded shadow-sm p-4 border-l-4 border-purple-500">
          <p className="text-xs uppercase text-gray-500 font-semibold">Total Records</p>
          <p className="text-lg font-bold text-gray-800 dark:text-white mt-1">
            {summary.Total_Records}
          </p>
        </div>
      </div>

      {/* Report Table */}
      <div className="bg-white dark:bg-dark rounded shadow-sm p-3 [&_thead]:static">
        <DataTable
          columns={columns}
          columnsDownload={columnsDownload}
          data={rows}
          onRowDoubleClick={() => {}}
          filterPosition="FilterData"
          numericFilterColumns={["Expense_Amount", "Advance_Amount"]}
        />
      </div>

      {/* Bill Image Preview Modal */}
      {previewBillPath && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white dark:bg-dark rounded-lg shadow-xl max-w-2xl w-full overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <h3 className="font-bold text-gray-800 dark:text-white">Bill Preview</h3>
              <button
                type="button"
                onClick={() => setPreviewBillPath(null)}
                className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 flex flex-col items-center justify-center max-h-[75vh] overflow-auto">
              {previewBillPath.toLowerCase().endsWith(".pdf") ? (
                <iframe src={billUrl} className="w-full h-[65vh] border rounded" title="Bill PDF" />
              ) : (
                <img
                  src={billUrl}
                  alt="Expense Bill"
                  className="max-w-full max-h-[65vh] object-contain rounded"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

