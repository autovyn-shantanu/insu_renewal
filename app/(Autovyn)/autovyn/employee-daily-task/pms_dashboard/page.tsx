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
import { Award, BarChart3, CheckCircle2, RefreshCw, Search, Star, X } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell as RechartsCell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface TeamEmployee {
  Emp_Code: string;
  Emp_Name: string;
}

interface PMSItem {
  sr_no?: number;
  Emp_Code: string;
  Emp_Name?: string | null;
  Designation?: string | null;
  Total_Tasks: number;
  Completed_Tasks: number;
  In_Progress_Tasks: number;
  Pending_Tasks: number;
  Task_Score: number;
  Present_Days: number;
  Effective_Working_Days: number;
  WO_Days: number;
  Comp_Off_Days: number;
  Attendance_Score: number;
  Final_Score: number;
  Grade: string;
  Review_UTD?: number | null;
  Manager_Rating?: number | null;
  Manager_Remarks?: string | null;
  Review_Status: string;
}

const MONTH_OPTIONS = [
  { value: "1", label: "January" },
  { value: "2", label: "February" },
  { value: "3", label: "March" },
  { value: "4", label: "April" },
  { value: "5", label: "May" },
  { value: "6", label: "June" },
  { value: "7", label: "July" },
  { value: "8", label: "August" },
  { value: "9", label: "September" },
  { value: "10", label: "October" },
  { value: "11", label: "November" },
  { value: "12", label: "December" },
];

const RATING_OPTIONS = [
  { value: "5", label: "5 - Outstanding" },
  { value: "4", label: "4 - Exceeds Expectations" },
  { value: "3", label: "3 - Meets Expectations" },
  { value: "2", label: "2 - Needs Improvement" },
  { value: "1", label: "1 - Unsatisfactory" },
];

export default function PMSDashboardPage() {
  const user = useCurrentUser();
  const now = new Date();

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [month, setMonth] = useState(String(now.getMonth() + 1));
  const [year, setYear] = useState(String(now.getFullYear()));
  const [empCode, setEmpCode] = useState("");

  const [teamEmployees, setTeamEmployees] = useState<TeamEmployee[]>([]);
  const [teamLoaded, setTeamLoaded] = useState(false);
  const [rows, setRows] = useState<PMSItem[]>([]);
  const [scoreboardRows, setScoreboardRows] = useState<PMSItem[]>([]);

  const isManager = teamEmployees.length > 0;

  // Review Modal State
  const [reviewItem, setReviewItem] = useState<PMSItem | null>(null);
  const [managerRating, setManagerRating] = useState("5");
  const [managerRemarks, setManagerRemarks] = useState("");

  const hasFetchedRef = useRef(false);

  const yearOptions = useMemo(() => {
    const cur = new Date().getFullYear();
    return [cur - 1, cur, cur + 1].map((y) => ({ value: String(y), label: String(y) }));
  }, []);

  const employeeOptions = useMemo(
    () => [
      { value: "", label: "All Team Employees" },
      ...teamEmployees.map((emp) => ({
        value: emp.Emp_Code,
        label: `${emp.Emp_Code} - ${emp.Emp_Name}`,
      })),
    ],
    [teamEmployees]
  );

  const fetchTeamEmployees = useCallback(async () => {
    if (!user?.Comp_Code || !user?.EMPCODE) return;
    try {
      const res = await axios.get(
        `${process.env.NEXT_PUBLIC_URL}/dailytask/getManagerTeamEmployees`,
        {
          params: { Manager_Code: user.EMPCODE },
          headers: { compcode: user.Comp_Code },
        }
      );
      if (res.data?.Status) {
        setTeamEmployees(res.data.Result || []);
      }
    } catch (err) {
      console.error("Error fetching team employees:", err);
    } finally {
      setTeamLoaded(true);
    }
  }, [user?.Comp_Code, user?.EMPCODE]);

  const fetchPMS = useCallback(async () => {
    if (!user?.Comp_Code || !user?.EMPCODE) return;
    setLoading(true);
    try {
      const payload = isManager
        ? {
            Month: Number(month),
            Year: Number(year),
            Manager_Code: user.EMPCODE,
            Emp_Code: empCode || undefined,
          }
        : {
            Month: Number(month),
            Year: Number(year),
            Emp_Code: user.EMPCODE,
          };

      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/dailytask/getEmployeePMSSummary`,
        payload,
        {
          headers: { compcode: user.Comp_Code },
        }
      );

      if (res.data?.Status) {
        const mapped = (res.data.Result || []).map((item: PMSItem, idx: number) => ({
          ...item,
          sr_no: idx + 1,
        }));
        setRows(mapped);
        if (isManager) {
          setScoreboardRows(mapped);
        } else {
          const allRes = await axios.post(
            `${process.env.NEXT_PUBLIC_URL}/dailytask/getEmployeePMSSummary`,
            { Month: Number(month), Year: Number(year) },
            { headers: { compcode: user.Comp_Code } }
          );
          if (allRes.data?.Status) {
            setScoreboardRows(allRes.data.Result || []);
          } else {
            setScoreboardRows(mapped);
          }
        }
      } else {
        Swal.fire({
          icon: "error",
          title: "Error",
          text: res.data?.Message || "Failed to fetch PMS summary",
        });
      }
    } catch (err: any) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: err?.response?.data?.Message || err?.message || "Error fetching PMS summary",
      });
    } finally {
      setLoading(false);
    }
  }, [user?.Comp_Code, user?.EMPCODE, isManager, month, year, empCode]);

  useEffect(() => {
    if (user?.Comp_Code && user?.EMPCODE && !hasFetchedRef.current) {
      hasFetchedRef.current = true;
      fetchTeamEmployees();
    }
  }, [user?.Comp_Code, user?.EMPCODE, fetchTeamEmployees]);

  useEffect(() => {
    if (teamLoaded && user?.Comp_Code && user?.EMPCODE) {
      fetchPMS();
    }
  }, [teamLoaded, user?.Comp_Code, user?.EMPCODE, fetchPMS]);

  const summary = useMemo(() => {
    const count = rows.length;
    if (count === 0) {
      return { avgFinal: 0, avgTask: 0, avgAtt: 0, totalCompOff: 0 };
    }
    const sumFinal = rows.reduce((acc, r) => acc + Number(r.Final_Score || 0), 0);
    const sumTask = rows.reduce((acc, r) => acc + Number(r.Task_Score || 0), 0);
    const sumAtt = rows.reduce((acc, r) => acc + Number(r.Attendance_Score || 0), 0);
    const sumComp = rows.reduce((acc, r) => acc + Number(r.Comp_Off_Days || 0), 0);
    return {
      avgFinal: Number((sumFinal / count).toFixed(2)),
      avgTask: Number((sumTask / count).toFixed(2)),
      avgAtt: Number((sumAtt / count).toFixed(2)),
      totalCompOff: Number(sumComp.toFixed(2)),
    };
  }, [rows]);

  const gradeCounts = useMemo(() => {
    const counts: Record<string, number> = { "A+": 0, A: 0, B: 0, C: 0 };
    for (const r of rows) {
      const g = r.Grade || "C";
      counts[g] = (counts[g] || 0) + 1;
    }
    return counts;
  }, [rows]);

  const rankedRows = useMemo(
    () =>
      [...scoreboardRows].sort(
        (a, b) => Number(b.Final_Score || 0) - Number(a.Final_Score || 0)
      ),
    [scoreboardRows]
  );

  const handleOpenReview = (item: PMSItem) => {
    setReviewItem(item);
    setManagerRating(item.Manager_Rating ? String(item.Manager_Rating) : "5");
    setManagerRemarks(item.Manager_Remarks || "");
  };

  const handleSaveReview = async (status: "Draft" | "Finalized") => {
    if (!reviewItem || !user?.Comp_Code || !user?.EMPCODE) return;
    setSaving(true);
    try {
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/dailytask/savePMSReview`,
        {
          Emp_Code: reviewItem.Emp_Code,
          Review_Month: Number(month),
          Review_Year: Number(year),
          Total_Tasks: reviewItem.Total_Tasks,
          Completed_Tasks: reviewItem.Completed_Tasks,
          In_Progress_Tasks: reviewItem.In_Progress_Tasks,
          Pending_Tasks: reviewItem.Pending_Tasks,
          Task_Score: reviewItem.Task_Score,
          Present_Days: reviewItem.Present_Days,
          Effective_Working_Days: reviewItem.Effective_Working_Days,
          WO_Days: reviewItem.WO_Days,
          Comp_Off_Days: reviewItem.Comp_Off_Days,
          Attendance_Score: reviewItem.Attendance_Score,
          Final_Score: reviewItem.Final_Score,
          Grade: reviewItem.Grade,
          Manager_Code: user.EMPCODE,
          Manager_Rating: Number(managerRating),
          Manager_Remarks: managerRemarks.trim() || undefined,
          Status: status,
          Created_By: user.EMPCODE,
        },
        {
          headers: { compcode: user.Comp_Code },
        }
      );

      if (res.data?.Status) {
        Swal.fire({
          icon: "success",
          title: "Success",
          text: res.data?.Message || "PMS Review Saved",
        });
        setReviewItem(null);
        fetchPMS();
      } else {
        Swal.fire({
          icon: "error",
          title: "Error",
          text: res.data?.Message || "Failed to save PMS review",
        });
      }
    } catch (err: any) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: err?.response?.data?.Message || err?.message || "Error saving PMS review",
      });
    } finally {
      setSaving(false);
    }
  };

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
      { Header: "Emp Code", accessor: "Emp_Code" },
      {
        Header: "Employee Name",
        accessor: "Emp_Name",
        Cell: ({ value }: any) => <span>{value || "-"}</span>,
      },
      { Header: "Total Tasks", accessor: "Total_Tasks" },
      { Header: "Completed", accessor: "Completed_Tasks" },
      {
        Header: "Task %",
        accessor: "Task_Score",
        Cell: ({ value }: any) => <span className="font-semibold">{Number(value || 0)}%</span>,
      },
      { Header: "Present Days", accessor: "Present_Days" },
      { Header: "WO", accessor: "WO_Days" },
      {
        Header: "Comp Off",
        accessor: "Comp_Off_Days",
        Cell: ({ value }: any) => (
          <span className="font-semibold text-blue-600">{Number(value || 0)}</span>
        ),
      },
      {
        Header: "Attendance %",
        accessor: "Attendance_Score",
        Cell: ({ value }: any) => <span className="font-semibold">{Number(value || 0)}%</span>,
      },
      {
        Header: "Final Score",
        accessor: "Final_Score",
        Cell: ({ value }: any) => (
          <span className="font-bold text-primary">{Number(value || 0)}%</span>
        ),
      },
      {
        Header: "Grade",
        accessor: "Grade",
        Cell: ({ value }: any) => {
          const g = String(value || "C");
          const style =
            g === "A+"
              ? { border: "1px solid #16a34a", color: "#16a34a", backgroundColor: "#dcfce7" }
              : g === "A"
                ? { border: "1px solid #2563eb", color: "#2563eb", backgroundColor: "#dbeafe" }
                : g === "B"
                  ? { border: "1px solid #d97706", color: "#d97706", backgroundColor: "#fef3c7" }
                  : { border: "1px solid #dc2626", color: "#dc2626", backgroundColor: "#fee2e2" };
          return (
            <span style={style} className="px-2.5 py-0.5 rounded text-xs font-bold">
              {g}
            </span>
          );
        },
      },
      {
        Header: "Review Status",
        accessor: "Review_Status",
        Cell: ({ value }: any) => {
          const st = String(value || "Pending Review");
          const style =
            st === "Finalized"
              ? { color: "#16a34a", backgroundColor: "#dcfce7" }
              : st === "Draft"
                ? { color: "#d97706", backgroundColor: "#fef3c7" }
                : { color: "#4b5563", backgroundColor: "#f3f4f6" };
          return (
            <span style={style} className="px-2 py-0.5 rounded text-xs font-semibold">
              {st}
            </span>
          );
        },
      },
      {
        Header: "Action",
        id: "review_action",
        Cell: ({ row }: any) => {
          const item: PMSItem = row.original;
          const isFinal = item.Review_Status === "Finalized";
          return (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleOpenReview(item);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-primary text-white text-xs font-medium hover:opacity-90"
            >
              <Star className="w-3.5 h-3.5" />
              {isFinal ? "View" : "Review"}
            </button>
          );
        },
      },
    ],
    []
  );

  const columnsDownload = useMemo(
    () =>
      columns
        .filter((col) => col.id !== "review_action")
        .map((col) =>
          col.accessor === "sr_no" ? { Header: col.Header, accessor: col.accessor } : col
        ),
    [columns]
  );

  return (
    <div className="w-full min-h-screen bg-slate-50/70 dark:bg-transparent p-3 md:p-5">


      {/* Header */}
      <div
        style={{ border: "1px solid rgba(148, 163, 184, 0.25)", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}
        className="rounded-xl bg-white dark:bg-dark mb-4 px-5 py-3.5 flex flex-wrap items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2">
          <Award className="w-5 h-5 text-primary" />
          <h1 className="text-lg md:text-xl font-bold uppercase text-gray-800 dark:text-white">
            PMS Dashboard (Task &amp; Attendance)
          </h1>
        </div>
        <AButton
          color="primary"
          text="Refresh"
          type="button"
          onClick={fetchPMS}
          icon={<RefreshCw className="w-4 h-4 mr-1" />}
        />
      </div>

      {/* Filters */}
      <div
        style={{ border: "1px solid rgba(148, 163, 184, 0.25)", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}
        className="bg-white dark:bg-dark rounded-xl p-4 mb-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <SelectSearch
            title="Month"
            name="month"
            options={MONTH_OPTIONS}
            selectedValue={month}
            handleInputChange={(_name: string, val: string) => setMonth(val)}
          />
          <SelectSearch
            title="Year"
            name="year"
            options={yearOptions}
            selectedValue={year}
            handleInputChange={(_name: string, val: string) => setYear(val)}
          />
          {isManager && (
            <SelectSearch
              title="Team Employee"
              name="empCode"
              options={employeeOptions}
              selectedValue={empCode}
              handleInputChange={(_name: string, val: string) => setEmpCode(val)}
            />
          )}
          <div className="flex items-end">
            <AButton
              color="save"
              text="Show PMS"
              type="button"
              onClick={fetchPMS}
              icon={<Search className="w-4 h-4 mr-1" />}
            />
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <div
          style={{ border: "1px solid rgba(148, 163, 184, 0.25)", borderLeft: "4px solid #3b82f6", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}
          className="bg-white dark:bg-dark rounded-xl p-4"
        >
          <p className="text-xs uppercase text-gray-500 font-semibold">Team Avg Final Score</p>
          <p className="text-2xl font-bold text-gray-800 dark:text-white mt-1">{summary.avgFinal}%</p>
        </div>
        <div
          style={{ border: "1px solid rgba(148, 163, 184, 0.25)", borderLeft: "4px solid #16a34a", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}
          className="bg-white dark:bg-dark rounded-xl p-4"
        >
          <p className="text-xs uppercase text-gray-500 font-semibold">Avg Task Score (50%)</p>
          <p className="text-2xl font-bold text-gray-800 dark:text-white mt-1">{summary.avgTask}%</p>
        </div>
        <div
          style={{ border: "1px solid rgba(148, 163, 184, 0.25)", borderLeft: "4px solid #d97706", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}
          className="bg-white dark:bg-dark rounded-xl p-4"
        >
          <p className="text-xs uppercase text-gray-500 font-semibold">Avg Attendance (50%)</p>
          <p className="text-2xl font-bold text-gray-800 dark:text-white mt-1">{summary.avgAtt}%</p>
        </div>
        <div
          style={{ border: "1px solid rgba(148, 163, 184, 0.25)", borderLeft: "4px solid #8b5cf6", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}
          className="bg-white dark:bg-dark rounded-xl p-4"
        >
          <p className="text-xs uppercase text-gray-500 font-semibold">Total Comp Offs</p>
          <p className="text-2xl font-bold text-gray-800 dark:text-white mt-1">
            {summary.totalCompOff} Days
          </p>
        </div>
      </div>

      {/* Charts Section */}
      {rows.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
          {/* Employee-wise Interactive Bar Chart (Recharts) */}
          <div className="lg:col-span-2 bg-white dark:bg-dark rounded shadow-sm p-4">
            <div className="flex items-center gap-2 mb-3">
              <BarChart3 className="w-4 h-4 text-primary" />
              <h2 className="text-sm font-bold uppercase text-gray-700 dark:text-gray-200">
                Employee Performance (Task % vs Attendance % vs Final %)
              </h2>
            </div>
            <div className="w-full h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={rows.slice(0, 12).map((r) => ({
                    name: r.Emp_Name ? r.Emp_Name.split(" ")[0] : r.Emp_Code,
                    Task: Number(r.Task_Score || 0),
                    Attendance: Number(r.Attendance_Score || 0),
                    Final: Number(r.Final_Score || 0),
                  }))}
                  margin={{ top: 10, right: 16, left: 0, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} unit="%" />
                  <Tooltip cursor={{ fill: "rgba(148, 163, 184, 0.12)" }} />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  <Bar dataKey="Task" name="Task %" fill="#16a34a" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Attendance" name="Attendance %" fill="#d97706" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Final" name="Final %" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Grade Distribution Interactive Pie Chart (Recharts) */}
          <div className="bg-white dark:bg-dark rounded shadow-sm p-4">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle2 className="w-4 h-4 text-primary" />
              <h2 className="text-sm font-bold uppercase text-gray-700 dark:text-gray-200">
                Grade Distribution
              </h2>
            </div>
            <div className="w-full h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[
                      { name: "A+ (90%+)", value: gradeCounts["A+"] || 0, color: "#16a34a" },
                      { name: "A (75%-89%)", value: gradeCounts["A"] || 0, color: "#2563eb" },
                      { name: "B (60%-74%)", value: gradeCounts["B"] || 0, color: "#d97706" },
                      { name: "C (<60%)", value: gradeCounts["C"] || 0, color: "#dc2626" },
                    ].filter((d) => d.value > 0)}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="45%"
                    innerRadius={48}
                    outerRadius={80}
                    paddingAngle={3}
                    label={({ name, value }) => `${name.split(" ")[0]}: ${value}`}
                  >
                    {[
                      { name: "A+ (90%+)", value: gradeCounts["A+"] || 0, color: "#16a34a" },
                      { name: "A (75%-89%)", value: gradeCounts["A"] || 0, color: "#2563eb" },
                      { name: "B (60%-74%)", value: gradeCounts["B"] || 0, color: "#d97706" },
                      { name: "C (<60%)", value: gradeCounts["C"] || 0, color: "#dc2626" },
                    ]
                      .filter((d) => d.value > 0)
                      .map((entry, idx) => (
                        <RechartsCell key={`cell-${idx}`} fill={entry.color} />
                      ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Scorecard Table (Manager Only) */}
      {isManager && (
        <div className="bg-white dark:bg-dark rounded shadow-sm p-3 [&_thead]:static">
          <DataTable
            columns={columns}
            columnsDownload={columnsDownload}
            data={rows}
            onRowDoubleClick={() => { }}
            filterPosition="FilterData"
            numericFilterColumns={["Task_Score", "Attendance_Score", "Final_Score"]}
          />
        </div>
      )}

      {/* Top 3 Performers Cards + All Employees Ranking Table */}
      {rankedRows.length > 0 && (
        <div className="mt-5">
          <h2 className="text-sm font-bold uppercase text-gray-700 dark:text-gray-200 mb-3">
            PMS Scoreboard &mdash; Top 3 Performers
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
            {rankedRows.slice(0, 3).map((emp, idx) => {
              const rankColors = [
                { borderHex: "#eab308", badgeStyle: { backgroundColor: "#fef9c3", color: "#854d0e" }, label: "Rank #1" },
                { borderHex: "#94a3b8", badgeStyle: { backgroundColor: "#f1f5f9", color: "#334155" }, label: "Rank #2" },
                { borderHex: "#d97706", badgeStyle: { backgroundColor: "#fef3c7", color: "#92400e" }, label: "Rank #3" },
              ][idx];
              return (
                <div
                  key={emp.Emp_Code}
                  style={{ border: "1px solid rgba(148, 163, 184, 0.25)", borderLeft: `4px solid ${rankColors.borderHex}`, boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}
                  className="bg-white dark:bg-dark rounded-xl p-4"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span style={rankColors.badgeStyle} className="px-2 py-0.5 rounded text-xs font-bold">
                      {rankColors.label}
                    </span>
                    <span className="text-sm font-bold text-primary">{emp.Final_Score}%</span>
                  </div>
                  <p className="font-bold text-gray-800 dark:text-white truncate">
                    {emp.Emp_Name || emp.Emp_Code}
                  </p>
                  <p className="text-xs text-gray-500 mb-2">
                    {emp.Emp_Code} {emp.Designation ? `• ${emp.Designation}` : ""}
                  </p>
                  <div
                    style={{ borderTop: "1px solid rgba(148, 163, 184, 0.2)" }}
                    className="flex justify-between text-xs text-gray-600 dark:text-gray-300 pt-2"
                  >
                    <span>Task: {emp.Task_Score}%</span>
                    <span>Attendance: {emp.Attendance_Score}%</span>
                    <span className="font-bold">Grade: {emp.Grade}</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div
            style={{ border: "1px solid rgba(148, 163, 184, 0.25)", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}
            className="bg-white dark:bg-dark rounded-xl p-4"
          >
            <h3 className="text-sm font-bold uppercase text-gray-700 dark:text-gray-200 mb-3">
              All Employees Ranking
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr
                    style={{ borderBottom: "1px solid rgba(148, 163, 184, 0.2)" }}
                    className="bg-slate-50 dark:bg-slate-800 text-gray-600 dark:text-gray-200 uppercase"
                  >
                    <th className="py-2.5 px-3 font-semibold">Rank</th>
                    <th className="py-2.5 px-3 font-semibold">Emp Code</th>
                    <th className="py-2.5 px-3 font-semibold">Employee Name</th>
                    <th className="py-2.5 px-3 font-semibold">Designation</th>
                    <th className="py-2.5 px-3 font-semibold">Task %</th>
                    <th className="py-2.5 px-3 font-semibold">Attendance %</th>
                    <th className="py-2.5 px-3 font-semibold">Final Score</th>
                    <th className="py-2.5 px-3 font-semibold">Grade</th>
                  </tr>
                </thead>
                <tbody>
                  {rankedRows.map((emp, idx) => {
                    const gradeBg =
                      emp.Grade === "A+"
                        ? "#10b981"
                        : emp.Grade === "A"
                          ? "#3b82f6"
                          : emp.Grade === "B"
                            ? "#f59e0b"
                            : "#ef4444";
                    return (
                      <tr
                        key={emp.Emp_Code}
                        style={{ borderBottom: "1px solid rgba(148, 163, 184, 0.15)" }}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50"
                      >
                        <td className="py-2.5 px-3 font-bold text-gray-700 dark:text-gray-200">
                          {idx + 1}
                        </td>
                        <td className="py-2.5 px-3 text-gray-600 dark:text-gray-300">{emp.Emp_Code}</td>
                        <td className="py-2.5 px-3 font-medium text-gray-800 dark:text-white">
                          {emp.Emp_Name || "-"}
                        </td>
                        <td className="py-2.5 px-3 text-gray-600 dark:text-gray-300">
                          {emp.Designation || "-"}
                        </td>
                        <td className="py-2.5 px-3">{emp.Task_Score}%</td>
                        <td className="py-2.5 px-3">{emp.Attendance_Score}%</td>
                        <td className="py-2.5 px-3 font-bold text-primary">{emp.Final_Score}%</td>
                        <td className="py-2.5 px-3">
                          <span
                            style={{ backgroundColor: gradeBg, color: "#ffffff" }}
                            className="px-2.5 py-0.5 rounded-full text-[11px] font-bold inline-block"
                          >
                            {emp.Grade}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Manager Review Modal */}
      {reviewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div
            style={{ border: "1px solid rgba(148, 163, 184, 0.25)" }}
            className="bg-white dark:bg-dark rounded-xl shadow-2xl max-w-2xl w-full"
          >
            <div
              style={{ borderBottom: "1px solid rgba(148, 163, 184, 0.2)" }}
              className="flex items-center justify-between px-6 py-4"
            >
              <h3 className="text-base font-bold text-gray-800 dark:text-white">
                PMS Review - {reviewItem.Emp_Name || reviewItem.Emp_Code}
              </h3>
              <button
                type="button"
                onClick={() => setReviewItem(null)}
                className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 flex flex-col gap-4">
              <div className="grid grid-cols-3 gap-2 text-center bg-gray-50 dark:bg-slate-800 p-2.5 rounded text-xs">
                <div>
                  <p className="text-gray-500">Task Score</p>
                  <p className="font-bold">{reviewItem.Task_Score}%</p>
                </div>
                <div>
                  <p className="text-gray-500">Attendance</p>
                  <p className="font-bold">{reviewItem.Attendance_Score}%</p>
                </div>
                <div>
                  <p className="text-gray-500">Final / Grade</p>
                  <p className="font-bold text-primary">
                    {reviewItem.Final_Score}% ({reviewItem.Grade})
                  </p>
                </div>
              </div>

              <SelectSearch
                title="Manager Rating"
                name="managerRating"
                options={RATING_OPTIONS}
                selectedValue={managerRating}
                handleInputChange={(_name: string, val: string) => setManagerRating(val)}
              />

              <Ainput
                title="Manager Remarks"
                type="text"
                name="managerRemarks"
                placeholder="Enter feedback / remarks"
                value={managerRemarks}
                handleInputChange={(_name: string, val: string) => setManagerRemarks(val)}
              />

              {reviewItem.Review_Status !== "Finalized" && (
                <div className="flex justify-end gap-2 mt-2">
                  <AButton
                    color="primary"
                    text="Save Draft"
                    type="button"
                    onClick={() => handleSaveReview("Draft")}
                  />
                  <AButton
                    color="save"
                    text="Finalize Review"
                    type="button"
                    onClick={() => handleSaveReview("Finalized")}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      <HashloaderComponent isLoading={loading || saving} />
    </div>
  );
}

