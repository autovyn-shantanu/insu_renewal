"use client";
import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import Link from "next/link";
import { useCurrentUser } from "@/app/hooks/use-current-user";
import {
    FiPlus,
    FiTruck,
    FiRefreshCw,
    FiInbox,
    FiClock,
    FiAlertCircle,
    FiFileText,
    FiBarChart2,
    FiList,
    FiCheck,
} from "react-icons/fi";

interface KpiData {
    waitingForApproval: number;
    pendingDeliveries: number;
    lateDeliveries: number;
    monthPurchaseValue: number;
    monthPoCount: number;
}

interface MonthlyRow {
    monthKey: string;
    shortLabel: string;
    fullLabel: string;
    poCount: number;
    orderValue: number;
    receivedValue: number;
    pendingValue: number;
}

interface CategoryRow {
    categoryName: string;
    poCount: number;
    spendValue: number;
}

interface TodoRow {
    type: string;
    tranId: number;
    tranType: number;
    docNo: string;
    title: string;
    details: string;
    amount: number;
    pendingSince: string | null;
    isDelayed: number;
}

interface RecentPO {
    TRAN_ID: number;
    DOC_NO: string;
    DOC_DATE: string;
    VENDOR_NAME: string;
    NET_AMOUNT: number;
    DOC_STATUS: number;
    firstItem: string | null;
    itemCount: number;
}

interface DashboardData {
    kpis: KpiData;
    monthlyPurchase: MonthlyRow[];
    spendByCategory: CategoryRow[];
    todoList: TodoRow[];
    recentPOs: RecentPO[];
}

const DOC_STATUS_MAP: Record<number, { label: string; cls: string }> = {
    0: { label: "Draft", cls: "bg-[#EEF1F6] text-[#3A4354]" },
    1: { label: "Pending Approval", cls: "bg-[#FDF1D3] text-[#7A5200]" },
    2: { label: "Approved", cls: "bg-[#DDF3E4] text-[#14653A]" },
    3: { label: "Rejected", cls: "bg-[#FBE3E1] text-[#9B1C14]" },
    4: { label: "On Hold", cls: "bg-[#EFE9FB] text-[#5B2BA6]" },
    5: { label: "Sent Back", cls: "bg-[#E0F1F4] text-[#0E6470]" },
    6: { label: "Closed", cls: "bg-[#DDF3E4] text-[#14653A]" },
    7: { label: "Partially Received", cls: "bg-[#FDF1D3] text-[#7A5200]" },
    8: { label: "Sent to Vendor", cls: "bg-[#E0F1F4] text-[#0E6470]" },
    9: { label: "Short Closed", cls: "bg-[#EEF1F6] text-[#3A4354]" },
    10: { label: "PO Created", cls: "bg-[#E0F1F4] text-[#0E6470]" },
};

const inr = (n: number, d = 0) =>
    "₹ " +
    (Number(n) || 0).toLocaleString("en-IN", {
        minimumFractionDigits: d,
        maximumFractionDigits: d,
    });

const inrK = (n: number) => {
    const v = Number(n) || 0;
    if (v >= 1e7) return "₹" + (v / 1e7).toFixed(1) + "Cr";
    if (v >= 1e5) return "₹" + (v / 1e5).toFixed(1) + "L";
    if (v >= 1e3) return "₹" + Math.round(v / 1e3) + "K";
    return "₹" + Math.round(v);
};

const formatDate = (s?: string | null) => {
    if (!s) return "—";
    const d = new Date(s);
    if (isNaN(d.getTime())) return String(s).slice(0, 10);
    return d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
};

const timeAgo = (s?: string | null) => {
    if (!s) return "—";
    const ms = Date.now() - new Date(s).getTime();
    if (isNaN(ms) || ms < 0) return "just now";
    const h = ms / 36e5;
    if (h < 1) return "just now";
    if (h < 24) return Math.floor(h) + " h";
    const d = Math.floor(h / 24);
    return d + (d === 1 ? " day" : " days");
};

const niceMax = (v: number) => {
    if (v <= 0) return 1;
    const p = Math.pow(10, Math.floor(Math.log10(v)));
    const n = v / p;
    return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
};

export default function PurchaseDashboardPage() {
    const user = useCurrentUser();
    const [data, setData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [monthView, setMonthView] = useState<"graph" | "table">("graph");
    const [catView, setCatView] = useState<"graph" | "table">("graph");

    const compcode = (user as any)?.Comp_Code || (user as any)?.comp_code;

    const fetchDashboard = useCallback(async () => {
        if (!compcode) {
            setLoading(false);
            return;
        }
        setLoading(true);
        setError(null);
        try {
            const res = await axios.post(
                `${process.env.NEXT_PUBLIC_URL}/Purchase/getPurchaseDashboard`,
                {
                    empcode: user?.EMPCODE || null,
                    loc_code: user?.branch || null,
                },
                {
                    headers: {
                        compcode,
                    },
                }
            );
            if (res.data?.Status) {
                setData(res.data.Data);
            } else {
                setError(res.data?.Message || "Failed to load dashboard data");
            }
        } catch (err: any) {
            setError(
                err?.response?.data?.Message ||
                err?.message ||
                "Error fetching Purchase Dashboard"
            );
        } finally {
            setLoading(false);
        }
    }, [compcode, user?.EMPCODE, user?.branch]);

    useEffect(() => {
        fetchDashboard();
    }, [fetchDashboard]);

    const hr = new Date().getHours();
    const greet =
        hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";
    const todayStr = new Date().toLocaleDateString("en-IN", {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric",
    });
    const firstName = (user?.name || "User").split(" ")[0];

    const kpis = data?.kpis || {
        waitingForApproval: 0,
        pendingDeliveries: 0,
        lateDeliveries: 0,
        monthPurchaseValue: 0,
        monthPoCount: 0,
    };
    const months = data?.monthlyPurchase || [];
    const categories = data?.spendByCategory || [];
    const todoList = data?.todoList || [];
    const recentPOs = data?.recentPOs || [];

    const catTotal =
        categories.reduce((s, c) => s + Number(c.spendValue || 0), 0) || 1;
    const catMax = categories.length
        ? Number(categories[0].spendValue || 1)
        : 1;

    const maxMonthVal = niceMax(
        Math.max(...months.map((m) => Number(m.orderValue || 0)), 1)
    );

    const getTodoLink = (item: TodoRow) => {
        if (item.type === "Approve") {
            return item.tranType === 1
                ? "/autovyn/Purchase/Purchase_Request/Purchase_Req_Approval_View"
                : "/autovyn/Purchase/Purchase_Order/purchaseapproval";
        }
        if (item.type === "Create PO") {
            return "/autovyn/Purchase/Purchase_Order/purchaseorder";
        }
        return "/autovyn/Purchase/Purchase_Order/purchaseorder/PurchaseOrderForm";
    };

    return (
        <div className="min-h-screen bg-[#F4F6FA] dark:bg-black text-[#1A1F2B] p-2">
            <div className="w-full mx-auto flex flex-col gap-5">
                {/* Greeting Banner */}
                <div className="bg-[#FFFFFF] dark:bg-black border border-[#CBD5E1] dark:border-[#334155] rounded-[14px] p-3 px-4 flex flex-wrap items-center justify-between gap-4 shadow-sm">
                    <div>
                        <h1 className="text-[22px] font-bold tracking-tight text-[#1A1F2B] dark:text-white m-0">
                            {greet}, {firstName}
                        </h1>
                        <p className="text-[14px] text-[#5B6475] dark:text-[#CBD5E1] mt-1 mb-0">
                            {todayStr} ·{" "}
                            {todoList.length > 0 ? (
                                <>
                                    You have{" "}
                                    <b className="text-[#1A1F2B]">{todoList.length}</b>{" "}
                                    {todoList.length === 1 ? "item" : "items"} to review today
                                </>
                            ) : (
                                "Everything is on track"
                            )}
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Link
                            href="/autovyn/Purchase/Purchase_Request/PurchaseRequest"
                            className="h-12 px-4    rounded-[8px] bg-[#1F4E8C] hover:bg-[#163A69] text-[#FFFFFF] text-[14px] font-semibold inline-flex items-center gap-2 transition-colors"
                        >
                            <FiPlus size={16} />
                            Purchase Request
                        </Link>
                        <Link
                            href="/autovyn/Purchase/Purchase_Order/purchaseorder"
                            className="h-12 px-4 rounded-[8px] bg-[#1F4E8C] hover:bg-[#163A69] text-[#FFFFFF] text-[14px] font-semibold inline-flex items-center gap-2 transition-colors"
                        >
                            <FiPlus size={16} />
                            Purchase Order
                        </Link>
                        <Link
                            href="/autovyn/Purchase/Purchase_Order/Goods_Receipt_Note"
                            className="h-12 px-4 rounded-[8px] bg-[#FFFFFF] hover:bg-[#F7F9FC] border border-[#CBD3E1] text-[#1A1F2B] text-[14px] font-semibold inline-flex items-center gap-2 transition-colors"
                        >
                            <FiTruck size={16} />
                            Goods Receipt
                        </Link>

                        <button
                            type="button"
                            onClick={() => (window.history.back())}

                            className="h-12 px-3.5 rounded-[8px] bg-[#FFFFFF] hover:bg-[#F7F9FC] border border-[#CBD3E1] text-[#1A1F2B] text-[14px] font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-50"
                        >

                            ← Back
                        </button>
                        <button
                            type="button"
                            onClick={fetchDashboard}
                            disabled={loading}
                            className="h-12 px-3.5 rounded-[8px] bg-[#FFFFFF] hover:bg-[#F7F9FC] border border-[#CBD3E1] text-[#1A1F2B] text-[14px] font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-50"
                        >
                            <FiRefreshCw
                                size={15}
                                className={loading ? "animate-spin" : ""}
                            />
                            Refresh
                        </button>
                    </div>
                </div>

                {error && (
                    <div className="bg-[#FBE3E1] border border-[#EAB8B3] text-[#9B1C14] rounded-[10px] px-4 py-3 text-[13.5px] flex items-center gap-2">
                        <FiAlertCircle size={18} />
                        <span>{error}</span>
                    </div>
                )}

                {/* 4 KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <Link
                        href="/autovyn/Purchase/Purchase_Request/Purchase_Req_Approval_View"
                        className="bg-white dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#334155] hover:border-[#94A3B8] dark:hover:border-[#475569] text-[#334155] dark:text-white rounded-[14px] p-5 flex items-center gap-3.5 shadow-sm transition-colors"
                    >
                        <span className="w-10 h-10 rounded-[10px] bg-[#EFE9FB] text-[#5B2BA6] flex items-center justify-center shrink-0">
                            <FiInbox size={32} />
                        </span>
                        <span className="flex flex-col gap-0.5 min-w-0">
                            <span className="text-[14px] text-[#5B6475] dark:text-[#CBD5E1] font-semibold">
                                Waiting for my approval
                            </span>
                            <span className="text-[28px] font-bold tracking-tight text-[#1A1F2B] dark:text-white tabular-nums leading-tight">
                                {loading ? "…" : kpis.waitingForApproval}
                            </span>
                            <span className="text-[13px] text-[#8A93A5] dark:text-[#94A3B8]">
                                Requests &amp; purchase orders
                            </span>
                        </span>
                    </Link>
                    {/* eske ander link nhi lagaya h */}
                    <Link
                        href=""
                        className="bg-white dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#334155] hover:border-[#94A3B8] dark:hover:border-[#475569] text-[#334155] dark:text-white rounded-[14px] p-5 flex items-center gap-3.5 shadow-sm transition-colors"
                    >
                        <span className="w-10 h-10 rounded-[10px] bg-[#FDF1D3] text-[#7A5200] flex items-center justify-center shrink-0">
                            <FiTruck size={32} />
                        </span>
                        <span className="flex flex-col gap-0.5 min-w-0">
                            <span className="text-[14px] text-[#5B6475] dark:text-[#CBD5E1] font-semibold">
                                Pending deliveries
                            </span>
                            <span className="text-[28px] font-bold tracking-tight text-[#1A1F2B] dark:text-white tabular-nums leading-tight">
                                {loading ? "…" : kpis.pendingDeliveries}
                            </span>
                            <span className="text-[13px] text-[#8A93A5] dark:text-[#94A3B8]">
                                Open PO items to receive
                            </span>
                        </span>
                    </Link>

                    <Link
                        href="/autovyn/Purchase/Purchase_Order/backOrders"
                        className="bg-white dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#334155] hover:border-[#94A3B8] dark:hover:border-[#475569] text-[#334155] dark:text-white rounded-[14px] p-5 flex items-center gap-3.5 shadow-sm transition-colors"
                    >
                        <span className="w-10 h-10 rounded-[10px] bg-[#FBE3E1] text-[#9B1C14] flex items-center justify-center shrink-0">
                            <FiClock size={32} />
                        </span>
                        <span className="flex flex-col gap-0.5 min-w-0">
                            <span className="text-[14px] text-[#5B6475] dark:text-[#CBD5E1] font-semibold">
                                Late deliveries
                            </span>
                            <span className="text-[28px] font-bold tracking-tight text-[#1A1F2B] dark:text-white tabular-nums leading-tight">
                                {loading ? "…" : kpis.lateDeliveries}
                            </span>
                            <span className="text-[13px] text-[#8A93A5] dark:text-[#94A3B8]">
                                Past expected delivery date
                            </span>
                        </span>
                    </Link>

                    <Link
                        href="/autovyn/Purchase/Purchase_Order/purchaseorder"
                        className="bg-white dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#334155] hover:border-[#94A3B8] dark:hover:border-[#475569] text-[#334155] dark:text-white rounded-[14px] p-5 flex items-center gap-3.5 shadow-sm transition-colors"
                    >
                        <span className="w-10 h-10 rounded-[10px] bg-[#EEF3FA] text-[#1F4E8C] flex items-center justify-center shrink-0">
                            <FiFileText size={32} />
                        </span>
                        <span className="flex flex-col gap-0.5 min-w-0">
                            <span className="text-[14px] text-[#5B6475] dark:text-[#CBD5E1] font-semibold">
                                Purchased this month
                            </span>
                            <span className="text-[28px] font-bold tracking-tight text-[#1A1F2B] dark:text-white tabular-nums leading-tight">
                                {loading ? "…" : inrK(kpis.monthPurchaseValue)}
                            </span>
                            <span className="text-[13px] text-[#8A93A5] dark:text-[#94A3B8]">
                                {kpis.monthPoCount} purchase orders
                            </span>
                        </span>
                    </Link>
                </div>

                {/* Monthly Purchase & Spend by Category */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                    {/* Monthly Purchase */}
                    <div className="lg:col-span-7 border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#1E293B] text-[#334155] dark:text-white rounded-[14px] shadow-sm flex flex-col">
                        <div className="px-6 py-4 border-b border-[#EEF1F6] flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="text-[18px] font-semibold text-[#1A1F2B] dark:text-white m-0">
                                    Monthly purchase
                                </h2>
                                <p className="text-[13.5px] text-[#5B6475] dark:text-[#CBD5E1] mt-0.5 mb-0">
                                    Value of purchase orders, incl. GST
                                </p>
                            </div>
                            <div className="inline-flex bg-[#EEF1F6] rounded-[9px] p-0.5 gap-0.5">
                                <button
                                    type="button"
                                    onClick={() => setMonthView("graph")}
                                    className={`px-3.5 py-2 rounded-[7px] text-[13.5px] font-semibold inline-flex items-center gap-1.5 transition-colors ${monthView === "graph"
                                        ? "bg-[#FFFFFF] text-[#1F4E8C] shadow-sm"
                                        : "text-[#5B6475] hover:text-[#1A1F2B]"
                                        }`}
                                >
                                    <FiBarChart2 size={16} /> Graph
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setMonthView("table")}
                                    className={`px-3.5 py-2 rounded-[7px] text-[13.5px] font-semibold inline-flex items-center gap-1.5 transition-colors ${monthView === "table"
                                        ? "bg-[#FFFFFF] text-[#1F4E8C] shadow-sm"
                                        : "text-[#5B6475] hover:text-[#1A1F2B]"
                                        }`}
                                >
                                    <FiList size={16} /> Table
                                </button>
                            </div>
                        </div>

                        <div className="p-5 flex-1">
                            {monthView === "graph" ? (
                                months.length === 0 ? (
                                    <div className="py-10 text-center text-[#5B6475] text-[13px]">
                                        No purchase order data available
                                    </div>
                                ) : (
                                    <svg
                                        viewBox="0 0 640 240"
                                        className="w-full h-auto"
                                        role="img"
                                        aria-label="Monthly purchase value for the last 6 months"
                                    >
                                        {[0, 1, 2, 3, 4].map((i) => {
                                            const y = 22 + (240 - 22 - 30) * (1 - i / 4);
                                            return (
                                                <g key={i}>
                                                    <line
                                                        x1={52}
                                                        x2={634}
                                                        y1={y}
                                                        y2={y}
                                                        stroke={i === 0 ? "#CBD3E1" : "#EEF1F6"}
                                                    />
                                                    <text
                                                        x={44}
                                                        y={y + 4}
                                                        textAnchor="end"
                                                        fontSize="11"
                                                        fill="#8A93A5"
                                                    >
                                                        {inrK((maxMonthVal * i) / 4)}
                                                    </text>
                                                </g>
                                            );
                                        })}
                                        {months.map((m, i) => {
                                            const val = Number(m.orderValue || 0);
                                            const bw = (640 - 52 - 10) / months.length;
                                            const h = Math.max(
                                                val > 0 ? 4 : 0,
                                                ((240 - 22 - 30) * val) / maxMonthVal
                                            );
                                            const x = 52 + i * bw + bw * 0.26;
                                            const w = bw * 0.48;
                                            const y = 240 - 30 - h;
                                            const isLast = i === months.length - 1;
                                            return (
                                                <g key={m.monthKey}>
                                                    <rect
                                                        x={x}
                                                        y={y}
                                                        width={w}
                                                        height={h}
                                                        rx={4}
                                                        fill={isLast ? "#1F4E8C" : "#8FB0DC"}
                                                    >
                                                        <title>
                                                            {m.fullLabel}: {inr(val)} · {m.poCount} POs
                                                        </title>
                                                    </rect>
                                                    <text
                                                        x={x + w / 2}
                                                        y={230}
                                                        textAnchor="middle"
                                                        fontSize="11.5"
                                                        className="fill-[#5B6475] dark:fill-[#CBD5E1]"
                                                    >
                                                        {m.shortLabel}
                                                    </text>
                                                    {val > 0 && (
                                                        <text
                                                            x={x + w / 2}
                                                            y={y - 7}
                                                            textAnchor="middle"
                                                            fontSize="11"
                                                            fontWeight="600"
                                                            className="fill-[#3A4354] dark:fill-[#E2E8F0]"
                                                        >
                                                            {inrK(val)}
                                                        </text>
                                                    )}
                                                </g>
                                            );
                                        })}
                                    </svg>
                                )
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full border-collapse text-[14px]">
                                        <thead>
                                            <tr className="bg-[#F1F4F9] text-[#3A4354] text-[12px] uppercase tracking-wider">
                                                <th className="text-left py-2.5 px-3 border-b border-[#E1E6EF]">
                                                    Month
                                                </th>
                                                <th className="text-right py-2.5 px-3 border-b border-[#E1E6EF]">
                                                    POs
                                                </th>
                                                <th className="text-right py-2.5 px-3 border-b border-[#E1E6EF]">
                                                    Order value
                                                </th>
                                                <th className="text-right py-2.5 px-3 border-b border-[#E1E6EF]">
                                                    Received
                                                </th>
                                                <th className="text-right py-2.5 px-3 border-b border-[#E1E6EF]">
                                                    Still to receive
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {months
                                                .slice()
                                                .reverse()
                                                .map((m) => (
                                                    <tr
                                                        key={m.monthKey}
                                                        className="border-b border-[#EEF1F6]"
                                                    >
                                                        <td className="py-2.5 px-3 font-semibold">
                                                            {m.fullLabel}
                                                        </td>
                                                        <td className="py-2.5 px-3 text-right tabular-nums">
                                                            {m.poCount}
                                                        </td>
                                                        <td className="py-2.5 px-3 text-right tabular-nums">
                                                            {inr(m.orderValue)}
                                                        </td>
                                                        <td className="py-2.5 px-3 text-right tabular-nums">
                                                            {inr(m.receivedValue)}
                                                        </td>
                                                        <td className="py-2.5 px-3 text-right tabular-nums">
                                                            {inr(m.pendingValue)}
                                                        </td>
                                                    </tr>
                                                ))}
                                        </tbody>
                                        <tfoot>
                                            <tr className="font-bold bg-[#FAFBFD] dark:bg-[#0F172A] border-t border-[#E1E6EF] dark:border-[#334155]">
                                                <td className="py-2.5 px-3">Total</td>
                                                <td className="py-2.5 px-3 text-right tabular-nums">
                                                    {months.reduce((s, m) => s + Number(m.poCount || 0), 0)}
                                                </td>
                                                <td className="py-2.5 px-3 text-right tabular-nums">
                                                    {inr(months.reduce((s, m) => s + Number(m.orderValue || 0), 0))}
                                                </td>
                                                <td className="py-2.5 px-3 text-right tabular-nums">
                                                    {inr(months.reduce((s, m) => s + Number(m.receivedValue || 0), 0))}
                                                </td>
                                                <td className="py-2.5 px-3 text-right tabular-nums">
                                                    {inr(months.reduce((s, m) => s + Number(m.pendingValue || 0), 0))}
                                                </td>
                                            </tr>
                                        </tfoot>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Spend by Category */}
                    <div className="lg:col-span-5 border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#1E293B] text-[#334155] dark:text-white rounded-[14px] shadow-sm flex flex-col">
                        <div className="px-6 py-4 border-b border-[#EEF1F6] flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="text-[18px] font-semibold text-[#1A1F2B] dark:text-white m-0">
                                    Spend by category
                                </h2>
                                <p className="text-[13.5px] text-[#5B6475] dark:text-[#CBD5E1] mt-0.5 mb-0">
                                    Last 90 days, before GST
                                </p>
                            </div>
                            <div className="inline-flex bg-[#EEF1F6] rounded-[9px] p-0.5 gap-0.5">
                                <button
                                    type="button"
                                    onClick={() => setCatView("graph")}
                                    className={`px-3.5 py-2 rounded-[7px] text-[13.5px] font-semibold inline-flex items-center gap-1.5 transition-colors ${catView === "graph"
                                        ? "bg-[#FFFFFF] text-[#1F4E8C] shadow-sm"
                                        : "text-[#5B6475] hover:text-[#1A1F2B]"
                                        }`}
                                >
                                    <FiBarChart2 size={16} /> Graph
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setCatView("table")}
                                    className={`px-3.5 py-2 rounded-[7px] text-[13.5px] font-semibold inline-flex items-center gap-1.5 transition-colors ${catView === "table"
                                        ? "bg-[#FFFFFF] text-[#1F4E8C] shadow-sm"
                                        : "text-[#5B6475] hover:text-[#1A1F2B]"
                                        }`}
                                >
                                    <FiList size={16} /> Table
                                </button>
                            </div>
                        </div>

                        <div className="p-5 flex-1">
                            {categories.length === 0 ? (
                                <div className="py-10 text-center text-[#5B6475] text-[13px]">
                                    No category spend in the last 90 days
                                </div>
                            ) : catView === "graph" ? (
                                <div className="flex flex-col gap-3">
                                    {categories.slice(0, 7).map((c) => {
                                        const pct = Math.max(
                                            3,
                                            (Number(c.spendValue || 0) / catMax) * 100
                                        );
                                        return (
                                            <div
                                                key={c.categoryName}
                                                className="grid grid-cols-[150px_1fr_80px] gap-3 items-center text-[15px]"
                                            >
                                                <span className="truncate text-[#3A4354] dark:text-white font-medium">
                                                    {c.categoryName}
                                                </span>
                                                <span className="h-2.5 bg-[#EEF1F6] dark:bg-[#334155] rounded-full overflow-hidden">
                                                    <span
                                                        className="block h-full bg-[#2A6AB8] rounded-full"
                                                        style={{ width: `${pct}%` }}
                                                    />
                                                </span>
                                                <span className="text-right font-semibold tabular-nums text-[#1A1F2B] dark:text-white">
                                                    {inrK(c.spendValue)}
                                                </span>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full border-collapse text-[14px]">
                                        <thead>
                                            <tr className="bg-[#F1F4F9] text-[#3A4354] text-[12px] uppercase tracking-wider">
                                                <th className="text-left py-2.5 px-3 border-b border-[#E1E6EF]">
                                                    Category
                                                </th>
                                                <th className="text-right py-2.5 px-3 border-b border-[#E1E6EF]">
                                                    POs
                                                </th>
                                                <th className="text-right py-2.5 px-3 border-b border-[#E1E6EF]">
                                                    Value
                                                </th>
                                                <th className="text-right py-2.5 px-3 border-b border-[#E1E6EF]">
                                                    Share
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {categories.map((c) => (
                                                <tr
                                                    key={c.categoryName}
                                                    className="border-b border-[#EEF1F6]"
                                                >
                                                    <td className="py-2.5 px-3 font-semibold">
                                                        {c.categoryName}
                                                    </td>
                                                    <td className="py-2.5 px-3 text-right tabular-nums">
                                                        {c.poCount}
                                                    </td>
                                                    <td className="py-2.5 px-3 text-right tabular-nums">
                                                        {inr(c.spendValue)}
                                                    </td>
                                                    <td className="py-2.5 px-3 text-right tabular-nums">
                                                        {((Number(c.spendValue || 0) / catTotal) * 100).toFixed(1)}%
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* To-Do List */}
                <div className="border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#1E293B] text-[#334155] dark:text-white rounded-[14px] shadow-sm overflow-hidden">
                    <div className="px-6 py-4 border-b border-[#EEF1F6] flex items-center justify-between gap-3">
                        <div>
                            <h2 className="text-[18px] font-semibold text-[#1A1F2B] dark:text-white flex items-center gap-2 m-0">
                                <FiCheck size={16} className="text-[#1F4E8C]" />
                                To-do list
                            </h2>
                            <p className="text-[13.5px] text-[#5B6475] dark:text-[#CBD5E1] mt-0.5 mb-0">
                                Everything that needs action – most important first
                            </p>
                        </div>
                        <span className="text-[15px] text-[#5B6475] dark:text-[#CBD5E1]">
                            {todoList.length} {todoList.length === 1 ? "item" : "items"}
                        </span>
                    </div>

                    {todoList.length === 0 ? (
                        <div className="py-10 text-center text-[#5B6475] text-[13.5px]">
                            <b className="block text-[#1A1F2B] text-[15px] mb-1">
                                Nothing to do
                            </b>
                            All approvals, orders and deliveries are on track.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-[14px]">
                                <thead>
                                    <tr className="bg-[#F1F4F9] text-[#3A4354] text-[12px] uppercase tracking-wider">
                                        <th className="text-left py-3 px-4 border-b border-[#E1E6EF] w-[130px]">
                                            Type
                                        </th>
                                        <th className="text-left py-3 px-4 border-b border-[#E1E6EF]">
                                            What
                                        </th>
                                        <th className="text-left py-3 px-4 border-b border-[#E1E6EF]">
                                            Details
                                        </th>
                                        <th className="text-left py-3 px-4 border-b border-[#E1E6EF]">
                                            Waiting since
                                        </th>
                                        <th className="text-right py-3 px-4 border-b border-[#E1E6EF]"></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {todoList.slice(0, 12).map((row, idx) => {
                                        const badgeCls =
                                            row.type === "Approve"
                                                ? "bg-[#EFE9FB] text-[#5B2BA6]"
                                                : row.type === "Create PO"
                                                    ? "bg-[#E0F1F4] text-[#0E6470]"
                                                    : "bg-[#FBE3E1] text-[#9B1C14]";
                                        return (
                                            <tr
                                                key={`${row.type}-${row.tranId}-${idx}`}
                                                className="border-b border-[#EEF1F6] hover:bg-[#F8FAFD] dark:hover:bg-[#334155]"
                                            >
                                                <td className="py-3 px-4">
                                                    <span
                                                        className={`inline-flex items-center gap-1.5 text-[12px] font-semibold px-2.5 py-0.5 rounded-full ${badgeCls}`}
                                                    >
                                                        {row.type}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-4 font-semibold text-[#1A1F2B] dark:text-white">
                                                    {row.docNo} – {row.title}
                                                </td>
                                                <td className="py-3 px-4 text-[#5B6475] dark:text-[#CBD5E1]">
                                                    {row.details || "—"}
                                                </td>
                                                <td className="py-3 px-4">
                                                    {row.pendingSince ? (
                                                        row.isDelayed ? (
                                                            <span className="inline-flex items-center text-[12px] font-semibold px-2.5 py-0.5 rounded-full bg-[#FBE3E1] text-[#9B1C14]">
                                                                {timeAgo(row.pendingSince)} · delayed
                                                            </span>
                                                        ) : (
                                                            timeAgo(row.pendingSince)
                                                        )
                                                    ) : (
                                                        "—"
                                                    )}
                                                </td>
                                                <td className="py-3 px-4 text-right">
                                                    <Link
                                                        href={getTodoLink(row)}
                                                        className="h-9 px-3.5 rounded-[7px] bg-[#1F4E8C] hover:bg-[#163A69] text-[#FFFFFF] text-[14px] font-semibold inline-flex items-center"
                                                    >
                                                        {row.type === "Approve"
                                                            ? "Review"
                                                            : row.type === "Create PO"
                                                                ? "Create PO"
                                                                : "View"}
                                                    </Link>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {/* Recent Purchase Orders */}
                <div className="border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#1E293B] text-[#334155] dark:text-white rounded-[14px] shadow-sm overflow-hidden">
                    <div className="px-6 py-4 border-b border-[#EEF1F6] flex items-center justify-between gap-3">
                        <h2 className="text-[18px] font-semibold text-[#1A1F2B] dark:text-white m-0">
                            Recent purchase orders
                        </h2>
                        <Link
                            href="/autovyn/Purchase/Purchase_Order/purchaseorder"
                            className="h-9 px-3.5 rounded-[7px] border border-[#CBD3E1] bg-[#FFFFFF] hover:bg-[#F7F9FC] text-[#1A1F2B] text-[14px] font-semibold inline-flex items-center"
                        >
                            See all
                        </Link>
                    </div>

                    {recentPOs.length === 0 ? (
                        <div className="py-10 text-center text-[#5B6475] text-[13.5px]">
                            No purchase orders found
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-[14px]">
                                <thead>
                                    <tr className="bg-[#F1F4F9] text-[#3A4354] text-[12px] uppercase tracking-wider">
                                        <th className="text-left py-3 px-4 border-b border-[#E1E6EF]">
                                            PO No.
                                        </th>
                                        <th className="text-left py-3 px-4 border-b border-[#E1E6EF]">
                                            Date
                                        </th>
                                        <th className="text-left py-3 px-4 border-b border-[#E1E6EF]">
                                            Vendor
                                        </th>
                                        <th className="text-left py-3 px-4 border-b border-[#E1E6EF]">
                                            Items
                                        </th>
                                        <th className="text-right py-3 px-4 border-b border-[#E1E6EF]">
                                            Value
                                        </th>
                                        <th className="text-left py-3 px-4 border-b border-[#E1E6EF]">
                                            Status
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recentPOs.map((po) => {
                                        const st = DOC_STATUS_MAP[po.DOC_STATUS] || {
                                            label: "Unknown",
                                            cls: "bg-[#EEF1F6] text-[#3A4354]",
                                        };
                                        const itemSummary = po.firstItem
                                            ? po.itemCount > 1
                                                ? `${po.firstItem} +${po.itemCount - 1} more`
                                                : po.firstItem
                                            : "—";
                                        return (
                                            <tr
                                                key={po.TRAN_ID}
                                                className="border-b border-[#EEF1F6] hover:bg-[#F8FAFD] dark:hover:bg-[#334155]"
                                            >
                                                <td className="py-3 px-4 font-semibold text-[#1F4E8C]">
                                                    <Link href="/autovyn/Purchase/Purchase_Order/viewpurchaseorder">
                                                        {po.DOC_NO || `PO-${po.TRAN_ID}`}
                                                    </Link>
                                                </td>
                                                <td className="py-3 px-4">{formatDate(po.DOC_DATE)}</td>
                                                <td className="py-3 px-4">
                                                    {po.VENDOR_NAME || "—"}
                                                </td>
                                                <td className="py-3 px-4">{itemSummary}</td>
                                                <td className="py-3 px-4 text-right font-semibold tabular-nums">
                                                    {inr(po.NET_AMOUNT)}
                                                </td>
                                                <td className="py-3 px-4">
                                                    <span
                                                        className={`inline-flex items-center text-[12px] font-semibold px-2.5 py-0.5 rounded-full ${st.cls}`}
                                                    >
                                                        {st.label}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}