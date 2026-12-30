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
import {
  AlertTriangle,
  Calendar,
  ClipboardList,
  Trash2,
  X,
} from "lucide-react";

interface TaskTypeOption {
  Misc_Code: number | string;
  Misc_Name: string;
  Misc_Abbr?: string | null;
}

interface DailyTaskItem {
  UTD: number;
  Emp_Code: string;
  Task_Date: string;
  Task_Type: string;
  Task_Type_Name?: string | null;
  Client_Name?: string | null;
  Location?: string | null;
  Remarks?: string | null;
  Start_Time?: string | null;
  End_Time?: string | null;
  Completion_Status?: "Yes" | "No" | "Partially Completed" | null;
  Report_Mailed?: string | null;
  Report_Whatsapp?: string | null;
  Pending_Remarks?: string | null;
  Next_Day_Followup?: string | null;
}

interface QueuedSlot {
  id: string;
  Task_Type: string;
  Task_Type_Name: string;
  Client_Name: string;
  Location: string;
  Remarks: string;
  Start_Time: string;
  End_Time: string;
}

function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatTime(t?: string | null): string {
  if (!t) return "-";
  const match = String(t).match(/(\d{2}:\d{2})/);
  return match ? match[1] : String(t);
}

function formatDateDisplay(d?: string | null): string {
  if (!d) return "-";
  const clean = String(d).slice(0, 10);
  const parts = clean.split("-");
  if (parts.length !== 3) return clean;
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

export default function EnterDailyTaskPage() {
  const user = useCurrentUser();

  const [loading, setLoading] = useState(false);
  const [empCode, setEmpCode] = useState("");
  const [taskDate, setTaskDate] = useState<string>(getTodayISO());

  // Master Options (misc_mst type 691)
  const [taskTypes, setTaskTypes] = useState<TaskTypeOption[]>([]);

  // Form State
  const [selectedTaskType, setSelectedTaskType] = useState("");
  const [clientName, setClientName] = useState("");
  const [location, setLocation] = useState("");
  const [remarks, setRemarks] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [multiSlotMode, setMultiSlotMode] = useState(false);
  const [queuedSlots, setQueuedSlots] = useState<QueuedSlot[]>([]);
  const [editingTaskUTD, setEditingTaskUTD] = useState<number | null>(null);

  // Tab State
  const [activeTab, setActiveTab] = useState<"daily-task" | "travel-advance" | "travel-expense">("daily-task");

  // Lists
  const [todayTasks, setTodayTasks] = useState<DailyTaskItem[]>([]);
  const [pendingTasks, setPendingTasks] = useState<DailyTaskItem[]>([]);

  // Travel Advance Form State
  const [travelTaskUTD, setTravelTaskUTD] = useState("");
  const [travelDate, setTravelDate] = useState<string>(getTodayISO());
  const [journeyFrom, setJourneyFrom] = useState("");
  const [journeyTo, setJourneyTo] = useState("");
  const [journeyDescription, setJourneyDescription] = useState("");
  const [travelPurpose, setTravelPurpose] = useState("");
  const [clientLocation, setClientLocation] = useState("");
  const [advanceAmount, setAdvanceAmount] = useState("");

  // Travel Advances, Expenses & Ledger State
  const [myAdvances, setMyAdvances] = useState<any[]>([]);
  const [myExpenses, setMyExpenses] = useState<any[]>([]);
  const [ledgerSummary, setLedgerSummary] = useState({
    Total_Approved_Advance: 0,
    Total_Expenses: 0,
    Net_Ledger_Balance: 0,
  });

  // Travel Expense Form State
  const [expAdvanceID, setExpAdvanceID] = useState("");
  const [expDate, setExpDate] = useState<string>(getTodayISO());
  const [expCategory, setExpCategory] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expRemarks, setExpRemarks] = useState("");
  const [expBillFile, setExpBillFile] = useState<File | null>(null);
  const [editingExpenseUTD, setEditingExpenseUTD] = useState<number | null>(null);
  const billFileInputRef = useRef<HTMLInputElement | null>(null);

  // Refs to prevent duplicate/unwanted API calls on re-renders or input changes
  const hasFetchedTypesRef = useRef(false);
  const hasFetchedInitialTasksRef = useRef(false);
  const hasFetchedTravelRef = useRef(false);

  // Evening Update Modal
  const [editingTask, setEditingTask] = useState<DailyTaskItem | null>(null);
  const [completionStatus, setCompletionStatus] = useState<"Yes" | "No" | "Partially Completed">("Yes");
  const [reportMailed, setReportMailed] = useState<"Y" | "N">("N");
  const [reportWhatsapp, setReportWhatsapp] = useState<"Y" | "N">("N");
  const [pendingRemarks, setPendingRemarks] = useState("");
  const [nextDayFollowup, setNextDayFollowup] = useState("");

  useEffect(() => {
    if (!user) return;
    const defaultEmp = user?.EMPCODE || user?.Emp_Code || user?.empCode || "";
    if (defaultEmp && !empCode) {
      setEmpCode(String(defaultEmp));
    }
  }, [user, empCode]);

  const taskTypeOptions = useMemo(
    () =>
      taskTypes.map((opt) => ({
        value: String(opt.Misc_Code),
        label: opt.Misc_Name,
      })),
    [taskTypes]
  );

  const [expenseCategories, setExpenseCategories] = useState<
    { Misc_Code: number | string; Misc_Name: string; Misc_Abbr?: string | null; MISC_ADD1?: string | null }[]
  >([]);

  const expenseCategoryOptions = useMemo(
    () =>
      expenseCategories.map((cat) => {
        const limitNum = cat.MISC_ADD1 ? Number(cat.MISC_ADD1) : NaN;
        const hasLimit = !isNaN(limitNum) && limitNum > 0;
        return {
          value: cat.Misc_Name,
          label: hasLimit ? `${cat.Misc_Name} (Limit: ₹${limitNum})` : cat.Misc_Name,
        };
      }),
    [expenseCategories]
  );

  const approvedAdvanceOptions = useMemo(
    () =>
      myAdvances
        .filter((adv) => adv.Fin_Appr === 1 && adv.Settlement_Status !== 1)
        .map((adv) => ({
          value: String(adv.UTD),
          label: `${formatDateDisplay(adv.Travel_Date)} - ${adv.Client_Location} (Adv: ₹${Number(adv.Advance_Amount || 0).toLocaleString("en-IN")})`,
        })),
    [myAdvances]
  );

  const activeLedgerSummary = useMemo(() => {
    if (expAdvanceID) {
      const selected = myAdvances.find((adv) => String(adv.UTD) === String(expAdvanceID));
      if (selected) {
        return {
          Total_Approved_Advance: Number(selected.Advance_Amount || 0),
          Total_Expenses: Number(selected.Total_Expenses || 0),
          Net_Ledger_Balance: Number(selected.Balance_Amount || 0),
        };
      }
    }
    return {
      Total_Approved_Advance: 0,
      Total_Expenses: 0,
      Net_Ledger_Balance: 0,
    };
  }, [expAdvanceID, myAdvances]);

  const filteredExpenses = useMemo(() => {
    if (!expAdvanceID) return [];
    return myExpenses.filter((exp) => String(exp.Advance_ID) === String(expAdvanceID));
  }, [expAdvanceID, myExpenses]);

  const linkedTaskOptions = useMemo(() => {
    const all = [...todayTasks, ...pendingTasks];
    const seen = new Set<number>();
    return all
      .filter((item) => {
        if (item.Completion_Status === "Yes") return false;
        if (seen.has(item.UTD)) return false;
        seen.add(item.UTD);
        return true;
      })
      .map((item) => ({
        value: String(item.UTD),
        label: `${formatDateDisplay(item.Task_Date)} - ${item.Task_Type_Name || item.Task_Type}${item.Client_Name ? ` (${item.Client_Name})` : ""}`,
      }));
  }, [todayTasks, pendingTasks]);

  const selectedTaskName = useMemo(() => {
    const found = taskTypes.find((t) => String(t.Misc_Code) === String(selectedTaskType));
    return found?.Misc_Name || "";
  }, [taskTypes, selectedTaskType]);

  const isWFH = useMemo(() => {
    return (
      selectedTaskName.toLowerCase().includes("work from home") ||
      selectedTaskName.toLowerCase() === "wfh"
    );
  }, [selectedTaskName]);

  const fetchTaskTypes = useCallback(async () => {
    if (!user) return;
    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_URL}/dailytask/getTaskTypeList`,
        {
          headers: {
            compcode: user?.Comp_Code,
            name: user?.name,
          },
        }
      );
      if (response.data?.Status && Array.isArray(response.data.Result)) {
        setTaskTypes(response.data.Result);
      }
      const expCatRes = await axios.get(
        `${process.env.NEXT_PUBLIC_URL}/dailytask/getExpenseCategoryList`,
        {
          headers: {
            compcode: user?.Comp_Code,
            name: user?.name,
          },
        }
      );
      if (expCatRes.data?.Status && Array.isArray(expCatRes.data.Result)) {
        setExpenseCategories(expCatRes.data.Result);
      }
    } catch (error: any) {
      console.error("Error fetching task types:", error);
      Swal.fire({
        icon: "error",
        title: "Error",
        text: error?.response?.data?.Message || "Failed to load task types",
      });
    }
  }, [user]);

  const fetchTasks = useCallback(async () => {
    if (!user || !empCode.trim()) return;
    setLoading(true);
    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_URL}/dailytask/getTodayAndPendingTasks`,
        {
          params: {
            Emp_Code: empCode.trim(),
            Task_Date: taskDate || getTodayISO(),
          },
          headers: {
            compcode: user?.Comp_Code,
            name: user?.name,
          },
        }
      );
      if (response.data?.Status) {
        setTodayTasks(Array.isArray(response.data.TodayTasks) ? response.data.TodayTasks : []);
        setPendingTasks(Array.isArray(response.data.PendingTasks) ? response.data.PendingTasks : []);
      }
    } catch (error: any) {
      console.error("Error fetching tasks:", error);
      Swal.fire({
        icon: "error",
        title: "Error",
        text: error?.response?.data?.Message || "Failed to load tasks",
      });
    } finally {
      setLoading(false);
    }
  }, [user, empCode, taskDate]);

  useEffect(() => {
    if (!user || hasFetchedTypesRef.current) return;
    hasFetchedTypesRef.current = true;
    fetchTaskTypes();
  }, [user, fetchTaskTypes]);

  useEffect(() => {
    if (!user || !empCode.trim() || hasFetchedInitialTasksRef.current) return;
    hasFetchedInitialTasksRef.current = true;
    fetchTasks();
  }, [user, empCode, fetchTasks]);

  const fetchTravelData = useCallback(async () => {
    if (!user || !empCode.trim()) return;
    setLoading(true);
    try {
      const [advRes, expRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/dailytask/getMyTravelAdvances`, {
          params: { Emp_Code: empCode.trim() },
          headers: { compcode: user?.Comp_Code, name: user?.name },
        }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/dailytask/getTravelExpenses`, {
          params: { Emp_Code: empCode.trim() },
          headers: { compcode: user?.Comp_Code, name: user?.name },
        }),
      ]);

      if (advRes.data?.Status) {
        setMyAdvances(Array.isArray(advRes.data.Result) ? advRes.data.Result : []);
        if (advRes.data.LedgerSummary) {
          setLedgerSummary(advRes.data.LedgerSummary);
        }
      }
      if (expRes.data?.Status) {
        setMyExpenses(Array.isArray(expRes.data.Result) ? expRes.data.Result : []);
      }
    } catch (error: any) {
      console.error("Error fetching travel data:", error);
      Swal.fire({
        icon: "error",
        title: "Error",
        text: error?.response?.data?.Message || "Failed to load travel data",
      });
    } finally {
      setLoading(false);
    }
  }, [user, empCode]);

  useEffect(() => {
    if (
      (activeTab === "travel-advance" || activeTab === "travel-expense") &&
      user &&
      empCode.trim() &&
      !hasFetchedTravelRef.current
    ) {
      hasFetchedTravelRef.current = true;
      fetchTravelData();
    }
  }, [activeTab, user, empCode, fetchTravelData]);

  const validateCurrentSlot = (): boolean => {
    if (!empCode.trim()) {
      Swal.fire({ icon: "warning", title: "Validation", text: "Emp Code is required" });
      return false;
    }
    if (!selectedTaskType) {
      Swal.fire({ icon: "warning", title: "Validation", text: "Please select a Daily Task" });
      return false;
    }
    if ((isWFH || multiSlotMode) && (!startTime || !endTime)) {
      Swal.fire({
        icon: "warning",
        title: "Validation",
        text: "Start Time and End Time are required in WFH / Time-Slot mode",
      });
      return false;
    }
    if (startTime && endTime && startTime >= endTime) {
      Swal.fire({
        icon: "warning",
        title: "Validation",
        text: "End Time must be later than Start Time",
      });
      return false;
    }
    if (isWFH && (!clientName.trim() || !remarks.trim())) {
      Swal.fire({
        icon: "warning",
        title: "Validation",
        text: "Client/Project Name and Task Description (Remarks) are required for WFH",
      });
      return false;
    }
    return true;
  };

  const resetFormFields = () => {
    setSelectedTaskType("");
    setClientName("");
    setLocation("");
    setRemarks("");
    setStartTime("");
    setEndTime("");
  };

  const handleAddSlotToQueue = () => {
    if (!validateCurrentSlot()) return;
    const newSlot: QueuedSlot = {
      id: `${Date.now()}-${Math.random()}`,
      Task_Type: selectedTaskType,
      Task_Type_Name: selectedTaskName,
      Client_Name: clientName.trim(),
      Location: location.trim(),
      Remarks: remarks.trim(),
      Start_Time: startTime,
      End_Time: endTime,
    };
    setQueuedSlots((prev) => [...prev, newSlot]);
    setClientName("");
    setLocation("");
    setRemarks("");
    setStartTime(endTime);
    setEndTime("");
  };

  const handleRemoveQueuedSlot = (id: string) => {
    setQueuedSlots((prev) => prev.filter((s) => s.id !== id));
  };

  const handleEditTaskClick = (task: DailyTaskItem) => {
    setEditingTaskUTD(task.UTD);
    setSelectedTaskType(String(task.Task_Type || ""));
    setClientName(task.Client_Name || "");
    setLocation(task.Location || "");
    setRemarks(task.Remarks || "");
    const sTime = formatTime(task.Start_Time);
    const eTime = formatTime(task.End_Time);
    setStartTime(sTime !== "-" ? sTime : "");
    setEndTime(eTime !== "-" ? eTime : "");
    setQueuedSlots([]);
  };

  const handleCancelEditTask = () => {
    setEditingTaskUTD(null);
    resetFormFields();
  };

  const handleSaveTasks = async () => {
    if (!user) return;
    if (!empCode.trim()) {
      Swal.fire({ icon: "warning", title: "Validation", text: "Emp Code is required" });
      return;
    }

    if (editingTaskUTD) {
      if (!validateCurrentSlot()) return;
      setLoading(true);
      try {
        const response = await axios.post(
          `${process.env.NEXT_PUBLIC_URL}/dailytask/updateDailyTask`,
          {
            UTD: editingTaskUTD,
            Task_Type: selectedTaskType,
            Client_Name: clientName.trim(),
            Location: location.trim(),
            Remarks: remarks.trim(),
            Start_Time: startTime || null,
            End_Time: endTime || null,
          },
          {
            headers: {
              compcode: user?.Comp_Code,
              name: user?.name,
            },
          }
        );
        if (response.data?.Status) {
          Swal.fire({
            icon: "success",
            title: "Success",
            text: response.data.Message || "Task Updated Successfully",
          });
          setEditingTaskUTD(null);
          resetFormFields();
          await fetchTasks();
        } else {
          Swal.fire({
            icon: "error",
            title: "Error",
            text: response.data?.Message || "Failed to update task",
          });
        }
      } catch (error: any) {
        console.error("Error updating task:", error);
        Swal.fire({
          icon: "error",
          title: "Error",
          text: error?.response?.data?.Message || "Error updating task",
        });
      } finally {
        setLoading(false);
      }
      return;
    }

    let payload: any;
    if (queuedSlots.length > 0) {
      const slotsToSave = [...queuedSlots];
      if (selectedTaskType && (remarks.trim() || clientName.trim() || startTime || endTime)) {
        if (!validateCurrentSlot()) return;
        slotsToSave.push({
          id: "current",
          Task_Type: selectedTaskType,
          Task_Type_Name: selectedTaskName,
          Client_Name: clientName.trim(),
          Location: location.trim(),
          Remarks: remarks.trim(),
          Start_Time: startTime,
          End_Time: endTime,
        });
      }
      payload = {
        tasks: slotsToSave.map((s) => ({
          Emp_Code: empCode.trim(),
          Task_Date: taskDate || getTodayISO(),
          Task_Type: s.Task_Type,
          Client_Name: s.Client_Name,
          Location: s.Location,
          Remarks: s.Remarks,
          Start_Time: s.Start_Time || null,
          End_Time: s.End_Time || null,
          Created_By: user?.name || empCode.trim(),
        })),
      };
    } else {
      if (!validateCurrentSlot()) return;
      payload = {
        Emp_Code: empCode.trim(),
        Task_Date: taskDate || getTodayISO(),
        Task_Type: selectedTaskType,
        Client_Name: clientName.trim(),
        Location: location.trim(),
        Remarks: remarks.trim(),
        Start_Time: startTime || null,
        End_Time: endTime || null,
        Created_By: user?.name || empCode.trim(),
      };
    }

    setLoading(true);
    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/dailytask/saveDailyTask`,
        payload,
        {
          headers: {
            compcode: user?.Comp_Code,
            name: user?.name,
          },
        }
      );
      if (response.data?.Status) {
        Swal.fire({
          icon: "success",
          title: "Success",
          text: response.data.Message || "Task Saved Successfully",
        });
        setQueuedSlots([]);
        resetFormFields();
        await fetchTasks();
      } else {
        Swal.fire({
          icon: "error",
          title: "Error",
          text: response.data?.Message || "Failed to save task",
        });
      }
    } catch (error: any) {
      console.error("Error saving task:", error);
      Swal.fire({
        icon: "error",
        title: "Error",
        text: error?.response?.data?.Message || "Error saving task",
      });
    } finally {
      setLoading(false);
    }
  };

  const openUpdateModal = (task: DailyTaskItem) => {
    setEditingTask(task);
    setCompletionStatus(task.Completion_Status || "Yes");
    setReportMailed(task.Report_Mailed === "Y" ? "Y" : "N");
    setReportWhatsapp(task.Report_Whatsapp === "Y" ? "Y" : "N");
    setPendingRemarks(task.Pending_Remarks || "");
    setNextDayFollowup(task.Next_Day_Followup || "");
  };

  const handleUpdateStatus = async () => {
    if (!user || !editingTask) return;
    if (
      (completionStatus === "No" || completionStatus === "Partially Completed") &&
      !pendingRemarks.trim()
    ) {
      Swal.fire({
        icon: "warning",
        title: "Validation",
        text: "Task is incomplete, please enter Pending Remarks",
      });
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/dailytask/updateTaskStatus`,
        {
          UTD: editingTask.UTD,
          Completion_Status: completionStatus,
          Report_Mailed: reportMailed,
          Report_Whatsapp: reportWhatsapp,
          Pending_Remarks: pendingRemarks.trim(),
          Next_Day_Followup: nextDayFollowup.trim(),
        },
        {
          headers: {
            compcode: user?.Comp_Code,
            name: user?.name,
          },
        }
      );
      if (response.data?.Status) {
        Swal.fire({
          icon: "success",
          title: "Updated",
          text: response.data.Message || "Task Status Updated Successfully",
        });
        setEditingTask(null);
        await fetchTasks();
      } else {
        Swal.fire({
          icon: "error",
          title: "Error",
          text: response.data?.Message || "Failed to update task status",
        });
      }
    } catch (error: any) {
      console.error("Error updating task status:", error);
      Swal.fire({
        icon: "error",
        title: "Error",
        text: error?.response?.data?.Message || "Error updating task status",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSelectLinkedTask = (_name: string, value: string) => {
    setTravelTaskUTD(value);
    const all = [...todayTasks, ...pendingTasks];
    const found = all.find((t) => String(t.UTD) === String(value));
    if (found) {
      if (!clientLocation.trim() && (found.Location || found.Client_Name)) {
        setClientLocation([found.Client_Name, found.Location].filter(Boolean).join(" - "));
      }
      if (!travelPurpose.trim() && (found.Task_Type_Name || found.Remarks)) {
        setTravelPurpose(found.Remarks || found.Task_Type_Name || "");
      }
    }
  };

  const handleApplyTravelAdvance = async () => {
    if (!user) return;
    if (!empCode.trim()) {
      Swal.fire({ icon: "warning", title: "Validation", text: "Emp Code is required" });
      return;
    }
    if (!travelDate || !travelPurpose.trim() || !clientLocation.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Validation",
        text: "Travel Date, Travel Purpose, and Client / Audit Location are required",
      });
      return;
    }
    if (journeyFrom && journeyTo && journeyTo < journeyFrom) {
      Swal.fire({
        icon: "warning",
        title: "Validation",
        text: "Journey To date cannot be earlier than Journey From date",
      });
      return;
    }
    const amt = advanceAmount === "" ? 0 : Number(advanceAmount);
    if (isNaN(amt) || amt < 0) {
      Swal.fire({
        icon: "warning",
        title: "Validation",
        text: "Please enter a valid Advance Amount",
      });
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/dailytask/applyTravelAdvance`,
        {
          Emp_Code: empCode.trim(),
          Task_UTD: travelTaskUTD ? Number(travelTaskUTD) : null,
          Travel_Date: travelDate,
          Journey_From: journeyFrom || null,
          Journey_To: journeyTo || null,
          Journey_Description: journeyDescription.trim() || null,
          Travel_Purpose: travelPurpose.trim(),
          Client_Location: clientLocation.trim(),
          Advance_Amount: amt,
          Created_By: user?.name || empCode.trim(),
        },
        {
          headers: {
            compcode: user?.Comp_Code,
            name: user?.name,
          },
        }
      );
      if (response.data?.Status) {
        Swal.fire({
          icon: "success",
          title: "Success",
          text: response.data.Message || "Travel Advance Request Submitted Successfully",
        });
        setTravelTaskUTD("");
        setTravelDate(getTodayISO());
        setJourneyFrom("");
        setJourneyTo("");
        setJourneyDescription("");
        setTravelPurpose("");
        setClientLocation("");
        setAdvanceAmount("");
        await fetchTravelData();
      } else {
        Swal.fire({
          icon: "error",
          title: "Error",
          text: response.data?.Message || "Failed to submit travel advance request",
        });
      }
    } catch (error: any) {
      console.error("Error applying travel advance:", error);
      Swal.fire({
        icon: "error",
        title: "Error",
        text: error?.response?.data?.Message || "Error submitting travel advance request",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEditExpenseClick = (row: any) => {
    setEditingExpenseUTD(row.UTD);
    if (row.Advance_ID) setExpAdvanceID(String(row.Advance_ID));
    setExpDate(row.Expense_Date ? String(row.Expense_Date).slice(0, 10) : getTodayISO());
    setExpCategory(row.Expense_Category || "");
    setExpAmount(row.Expense_Amount !== undefined && row.Expense_Amount !== null ? String(row.Expense_Amount) : "");
    setExpRemarks(row.Remarks || "");
    setExpBillFile(null);
    if (billFileInputRef.current) {
      billFileInputRef.current.value = "";
    }
  };

  const handleCancelEditExpense = () => {
    setEditingExpenseUTD(null);
    setExpDate(getTodayISO());
    setExpCategory("");
    setExpAmount("");
    setExpRemarks("");
    setExpBillFile(null);
    if (billFileInputRef.current) {
      billFileInputRef.current.value = "";
    }
  };

  const handleAddTravelExpense = async () => {
    if (!user) return;
    if (!empCode.trim()) {
      Swal.fire({ icon: "warning", title: "Validation", text: "Emp Code is required" });
      return;
    }
    if (!expDate || !expCategory) {
      Swal.fire({
        icon: "warning",
        title: "Validation",
        text: "Expense Date and Expense Category are required",
      });
      return;
    }
    const amt = Number(expAmount);
    if (isNaN(amt) || amt <= 0) {
      Swal.fire({
        icon: "warning",
        title: "Validation",
        text: "Please enter a valid Expense Amount greater than 0",
      });
      return;
    }

    const matchedCat = expenseCategories.find(
      (c) => String(c.Misc_Name).trim().toLowerCase() === String(expCategory).trim().toLowerCase()
    );
    const catLimit = matchedCat?.MISC_ADD1 ? Number(matchedCat.MISC_ADD1) : NaN;
    const isLimitExceeded = !isNaN(catLimit) && catLimit > 0 && amt > catLimit;

    if (isLimitExceeded && !expBillFile && !editingExpenseUTD) {
      Swal.fire({
        icon: "warning",
        title: "Bill Required",
        text: `Bill image is mandatory when ${expCategory} exceeds fixed limit (₹${catLimit})`,
      });
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      if (editingExpenseUTD) {
        formData.append("UTD", String(editingExpenseUTD));
      } else {
        formData.append("Emp_Code", empCode.trim());
        if (expAdvanceID) formData.append("Advance_ID", expAdvanceID);
        formData.append("Created_By", user?.name || empCode.trim());
      }
      formData.append("Expense_Date", expDate);
      formData.append("Expense_Category", expCategory);
      formData.append("Expense_Amount", String(amt));
      if (expRemarks.trim()) formData.append("Remarks", expRemarks.trim());
      if (expBillFile) {
        formData.append("photo", expBillFile);
      }

      const endpoint = editingExpenseUTD
        ? `${process.env.NEXT_PUBLIC_URL}/dailytask/updateTravelExpense`
        : `${process.env.NEXT_PUBLIC_URL}/dailytask/addTravelExpense`;

      const response = await axios.post(endpoint, formData, {
        headers: {
          compcode: user?.Comp_Code,
          name: user?.name,
          "Content-Type": "multipart/form-data",
        },
      });

      if (response.data?.Status) {
        Swal.fire({
          icon: "success",
          title: "Success",
          text:
            response.data.Message ||
            (editingExpenseUTD
              ? "Travel Expense Updated Successfully"
              : "Travel Expense Saved Successfully"),
        });
        setEditingExpenseUTD(null);
        setExpDate(getTodayISO());
        setExpCategory("");
        setExpAmount("");
        setExpRemarks("");
        setExpBillFile(null);
        if (billFileInputRef.current) {
          billFileInputRef.current.value = "";
        }
        await fetchTravelData();
      } else {
        Swal.fire({
          icon: "error",
          title: "Error",
          text: response.data?.Message || "Failed to save travel expense",
        });
      }
    } catch (error: any) {
      console.error("Error adding travel expense:", error);
      Swal.fire({
        icon: "error",
        title: "Error",
        text: error?.response?.data?.Message || "Error saving travel expense",
      });
    } finally {
      setLoading(false);
    }
  };

  const getBillUrl = (billPath?: string | null) => {
    if (!billPath) return "";
    const str = String(billPath).trim();
    if (str.startsWith("http://") || str.startsWith("https://")) return str;
    const cleanPath = str.startsWith("/") ? str.substring(1) : str;
    const fileBaseUrl = process.env.Next_Public_File || "https://erp.autovyn.com/backend";
    return `${fileBaseUrl}/fetch?filePath=${cleanPath}`;
  };

  const getStatusBadge = (status?: string | null) => {
    if (status === "Yes") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
          Yes (Completed)
        </span>
      );
    }
    if (status === "Partially Completed") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
          Partially Completed
        </span>
      );
    }
    if (status === "No") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:bg-rose-900/40 dark:text-rose-300">
          No (Pending)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
        Not Updated
      </span>
    );
  };

  const advanceColumns = useMemo(
    () => [
      {
        Header: "Travel Date",
        accessor: "Travel_Date",
        Cell: ({ value }: any) => formatDateDisplay(value),
      },
      {
        Header: "Journey From",
        accessor: "Journey_From",
        Cell: ({ value }: any) => formatDateDisplay(value),
      },
      {
        Header: "Journey To",
        accessor: "Journey_To",
        Cell: ({ value }: any) => formatDateDisplay(value),
      },
      { Header: "Purpose", accessor: "Travel_Purpose" },
      {
        Header: "Journey Description",
        accessor: "Journey_Description",
        Cell: ({ value }: any) => value || "-",
      },
      { Header: "Client / Location", accessor: "Client_Location" },
      {
        Header: "Advance (₹)",
        accessor: "Advance_Amount",
        Cell: ({ value }: any) => `₹${Number(value || 0).toLocaleString("en-IN")}`,
      },
      {
        Header: "Expenses (₹)",
        accessor: "Total_Expenses",
        Cell: ({ value }: any) => `₹${Number(value || 0).toLocaleString("en-IN")}`,
      },
      {
        Header: "Balance (₹)",
        accessor: "Balance_Amount",
        Cell: ({ value }: any) => {
          const num = Number(value || 0);
          return (
            <span className={num > 0 ? "text-amber-600 font-bold" : num < 0 ? "text-emerald-600 font-bold" : ""}>
              ₹{num.toLocaleString("en-IN")}
            </span>
          );
        },
      },
      { Header: "Approval", accessor: "Overall_Status" },
      { Header: "Settlement", accessor: "Settlement_Status_Text" },
    ],
    []
  );

  const expenseColumns = useMemo(
    () => [
      {
        Header: "Expense Date",
        accessor: "Expense_Date",
        Cell: ({ value }: any) => formatDateDisplay(value),
      },
      { Header: "Category", accessor: "Expense_Category" },
      {
        Header: "Linked Trip",
        accessor: "Client_Location",
        Cell: ({ row }: any) =>
          row.original.Client_Location
            ? `${formatDateDisplay(row.original.Travel_Date)} - ${row.original.Client_Location}`
            : "Direct Expense",
      },
      {
        Header: "Amount (₹)",
        accessor: "Expense_Amount",
        Cell: ({ value }: any) => (
          <span className="font-semibold">₹{Number(value || 0).toLocaleString("en-IN")}</span>
        ),
      },
      {
        Header: "Status",
        accessor: "Expense_Status",
        Cell: ({ value }: any) => {
          const st = String(value || "APPROVED").toUpperCase();
          const badgeStyle =
            st === "APPROVED"
              ? { border: "1px solid #16a34a", color: "#16a34a", backgroundColor: "#dcfce7" }
              : st === "REJECTED"
                ? { border: "1px solid #dc2626", color: "#dc2626", backgroundColor: "#fee2e2" }
                : { border: "1px solid #d97706", color: "#d97706", backgroundColor: "#fef3c7" };
          return (
            <span style={badgeStyle} className="px-2 py-0.5 rounded text-xs font-semibold">
              {st}
            </span>
          );
        },
      },
      {
        Header: "Remarks",
        accessor: "Remarks",
        Cell: ({ value }: any) => value || "-",
      },
      {
        Header: "Bill / Ticket",
        accessor: "Bill_Path",
        Cell: ({ value }: any) =>
          value ? (
            <a
              href={getBillUrl(value)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="text-xs font-semibold text-primary underline"
            >
              View Bill
            </a>
          ) : (
            "-"
          ),
      },
      {
        Header: "Action",
        accessor: "UTD",
        cellAlign: "center",
        Cell: ({ row }: any) =>
          row.original.Settlement_Status !== 1 ? (
            <div onClick={(e) => e.stopPropagation()}>
              <AButton
                type="button"
                text="Edit"
                color="primary"
                onClick={() => handleEditExpenseClick(row.original)}
              />
            </div>
          ) : (
            "-"
          ),
      },
    ],
    []
  );

  const taskColumns = useMemo(
    () => [
      {
        Header: "Task Type",
        accessor: "Task_Type_Name",
        Cell: ({ row }: any) => (
          <span className="font-semibold">
            {row.original.Task_Type_Name || row.original.Task_Type}
          </span>
        ),
      },
      {
        Header: "Time Slot",
        accessor: "Start_Time",
        Cell: ({ row }: any) =>
          row.original.Start_Time || row.original.End_Time
            ? `${formatTime(row.original.Start_Time)} - ${formatTime(row.original.End_Time)}`
            : "-",
      },
      {
        Header: "Client / Company",
        accessor: "Client_Name",
        Cell: ({ row }: any) => row.original.Client_Name || "-",
      },
      {
        Header: "Location",
        accessor: "Location",
        Cell: ({ row }: any) => row.original.Location || "-",
      },
      {
        Header: "Remarks",
        accessor: "Remarks",
        Cell: ({ row }: any) => (
          <div>
            <div>{row.original.Remarks || "-"}</div>
            {row.original.Pending_Remarks && (
              <div className="text-[11px] text-rose-500">
                Pending: {row.original.Pending_Remarks}
              </div>
            )}
          </div>
        ),
      },
      {
        Header: "Status",
        accessor: "Completion_Status",
        Cell: ({ row }: any) => getStatusBadge(row.original.Completion_Status),
      },
      {
        Header: "Mail / WA",
        accessor: "Report_Mailed",
        Cell: ({ row }: any) => (
          <span className="text-xs">
            Mail: <b>{row.original.Report_Mailed || "-"}</b> | WA:{" "}
            <b>{row.original.Report_Whatsapp || "-"}</b>
          </span>
        ),
      },
      {
        Header: "Edit",
        accessor: "Edit_Action",
        cellAlign: "center",
        Cell: ({ row }: any) => (
          <div onClick={(e) => e.stopPropagation()}>
            <AButton
              type="button"
              text="Edit"
              color="primary"
              onClick={() => handleEditTaskClick(row.original)}
            />
          </div>
        ),
      },
      {
        Header: "Action",
        accessor: "UTD",
        cellAlign: "center",
        Cell: ({ row }: any) => (
          <div onClick={(e) => e.stopPropagation()}>
            <AButton
              type="button"
              text="Update Status"
              color="primary"
              onClick={() => openUpdateModal(row.original)}
            />
          </div>
        ),
      },
    ],
    []
  );

  return (
    <div className="w-full space-y-4 p-2 md:p-4">

      {/* Header */}
      <div className="rounded-xl bg-white p-4 shadow-md dark:bg-primary dark:bg-opacity-10">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <ClipboardList className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold uppercase tracking-wide text-slate-800 dark:text-white">
                Employee Daily Task
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daily task entry, WFH time slots &amp; evening completion status
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 md:flex md:items-end">
            <div className="md:w-36">
              <Ainput
                title="Emp Code"
                type="text"
                name="empCode"
                redlabel="*"
                value={empCode}
                readOnly="true"
                handleInputChange={(_name, value) => setEmpCode(value)}
                onInput={() => {}}
                placeholder="Emp Code"
              />
            </div>
            <div className="md:w-44">
              <Ainput
                title="Task Date"
                type="date"
                name="taskDate"
                redlabel=""
                value={taskDate}
                handleInputChange={(_name, value) => setTaskDate(value)}
                onInput={() => {}}
              />
            </div>
            <div className="flex flex-wrap items-center gap-1 pb-0.5">
              <AButton
                type="button"
                text="Submit"
                color="primary"
                onClick={activeTab === "daily-task" ? fetchTasks : fetchTravelData}
              />
              <AButton
                type="button"
                text="Refresh"
                color="primary"
                onClick={() => window.location.reload()}
              />
              <AButton
                type="button"
                text="Back"
                color="exit"
                onClick={() => window.history.back()}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 rounded-xl bg-white p-2 shadow-md dark:bg-primary dark:bg-opacity-10">
        <button
          type="button"
          onClick={() => setActiveTab("daily-task")}
          className={`rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-wide transition ${
            activeTab === "daily-task"
              ? "bg-primary text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          Daily Task
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("travel-advance")}
          className={`rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-wide transition ${
            activeTab === "travel-advance"
              ? "bg-primary text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          Travel Advance
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("travel-expense")}
          className={`rounded-lg px-4 py-2 text-xs font-bold uppercase tracking-wide transition ${
            activeTab === "travel-expense"
              ? "bg-primary text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          Travel Expense
        </button>
      </div>

      {activeTab === "daily-task" && (
        <>
      {/* Pending Tasks Carry-Forward Banner */}
      {pendingTasks.length > 0 && (
        <div className="rounded-xl bg-amber-50/80 p-4 shadow-md dark:bg-amber-950/30">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <h2 className="text-sm font-bold uppercase tracking-wide">
                Previous Pending Tasks ({pendingTasks.length})
              </h2>
            </div>
            <span className="text-xs text-amber-700 dark:text-amber-400">
              Incomplete tasks from previous days — please update or follow up
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {pendingTasks.map((pt) => (
              <div
                key={pt.UTD}
                className="flex flex-col justify-between rounded-lg border border-amber-200 bg-white p-3 dark:border-amber-800/50 dark:bg-slate-900"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      <Calendar className="mr-1 inline h-3.5 w-3.5" />
                      {formatDateDisplay(pt.Task_Date)}
                    </span>
                    {getStatusBadge(pt.Completion_Status)}
                  </div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-white">
                    {pt.Task_Type_Name || pt.Task_Type}
                    {pt.Client_Name ? ` — ${pt.Client_Name}` : ""}
                  </p>
                  {pt.Pending_Remarks && (
                    <p className="text-xs text-rose-600 dark:text-rose-400">
                      <span className="font-semibold">Pending Remarks:</span> {pt.Pending_Remarks}
                    </p>
                  )}
                  {pt.Next_Day_Followup && (
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      <span className="font-semibold">Follow-up:</span> {pt.Next_Day_Followup}
                    </p>
                  )}
                </div>
                <div className="mt-2.5 flex justify-end">
                  <AButton
                    type="button"
                    text="Update / Close Task"
                    color="primary"
                    onClick={() => openUpdateModal(pt)}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Daily Task Form */}
      <div className="rounded-xl bg-white p-4 shadow-md dark:bg-primary dark:bg-opacity-10">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5 dark:border-slate-700">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-800 dark:text-white">
            Add Daily Task {isWFH ? "(Work From Home - Time Slot Required)" : ""}
          </h2>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={multiSlotMode || isWFH}
              onChange={(e) => setMultiSlotMode(e.target.checked)}
              disabled={isWFH}
              className="h-4 w-4 rounded border-slate-300 accent-primary"
            />
            Multiple Time Slots Mode
          </label>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-4">
            <SelectSearch
              title="Daily Task"
              name="selectedTaskType"
              options={taskTypeOptions}
              selectedValue={selectedTaskType}
              handleInputChange={(_name: string, value: string) => setSelectedTaskType(value)}
              redlabel="*"
            />
          </div>

          <div className="md:col-span-4">
            <Ainput
              title="Client / Company / Project Name"
              type="text"
              name="clientName"
              redlabel={isWFH ? "*" : ""}
              value={clientName}
              handleInputChange={(_name, value) => setClientName(value)}
              onInput={() => {}}
              placeholder="Enter client or project name"
            />
          </div>

          <div className="md:col-span-4">
            <Ainput
              title="Location (if applicable)"
              type="text"
              name="location"
              redlabel=""
              value={location}
              handleInputChange={(_name, value) => setLocation(value)}
              onInput={() => {}}
              placeholder="Audit / Meeting location"
            />
          </div>

          {(isWFH || multiSlotMode) && (
            <>
              <div className="md:col-span-3">
                <Ainput
                  title="Start Time"
                  type="time"
                  name="startTime"
                  redlabel="*"
                  value={startTime}
                  handleInputChange={(_name, value) => setStartTime(value)}
                  onInput={() => {}}
                />
              </div>

              <div className="md:col-span-3">
                <Ainput
                  title="Completion Time"
                  type="time"
                  name="endTime"
                  redlabel="*"
                  value={endTime}
                  handleInputChange={(_name, value) => setEndTime(value)}
                  onInput={() => {}}
                />
              </div>
            </>
          )}

          <div className={isWFH || multiSlotMode ? "md:col-span-6" : "md:col-span-12"}>
            <Ainput
              title="Task Details / Remarks"
              type="text"
              name="remarks"
              redlabel={isWFH ? "*" : ""}
              value={remarks}
              handleInputChange={(_name, value) => setRemarks(value)}
              onInput={() => {}}
              placeholder="Enter task description or remarks"
            />
          </div>
        </div>

        {/* Queued Multi-Slot Preview */}
        {queuedSlots.length > 0 && (
          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-900/60">
            <p className="mb-2 text-xs font-bold uppercase text-slate-600 dark:text-slate-300">
              Queued Time Slots ({queuedSlots.length})
            </p>
            <div className="space-y-1.5">
              {queuedSlots.map((slot) => (
                <div
                  key={slot.id}
                  className="flex items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-bold text-primary">
                      {slot.Start_Time} - {slot.End_Time}
                    </span>
                    <span className="font-semibold text-slate-800 dark:text-white">
                      {slot.Task_Type_Name}
                    </span>
                    {slot.Client_Name && (
                      <span className="text-slate-600 dark:text-slate-300">({slot.Client_Name})</span>
                    )}
                    {slot.Remarks && (
                      <span className="text-slate-500 dark:text-slate-400">— {slot.Remarks}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveQueuedSlot(slot.id)}
                    className="text-rose-500 hover:text-rose-700"
                    title="Remove slot"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 flex flex-wrap justify-end gap-2">
          {!editingTaskUTD && (isWFH || multiSlotMode) && (
            <AButton
              type="button"
              text="Add Time Slot"
              color="primary"
              onClick={handleAddSlotToQueue}
            />
          )}
          {editingTaskUTD && (
            <AButton
              type="button"
              text="Cancel"
              color="exit"
              onClick={handleCancelEditTask}
            />
          )}
          <AButton
            type="button"
            text={
              editingTaskUTD
                ? "Update Task"
                : queuedSlots.length > 0
                  ? `Save All (${queuedSlots.length} Slots)`
                  : "Save Task"
            }
            color="primary"
            onClick={handleSaveTasks}
          />
        </div>
      </div>

      {/* Today's Tasks Table */}
      <div className="rounded-xl bg-white p-4 shadow-md dark:bg-primary dark:bg-opacity-10">
        <DataTable
          columns={taskColumns}
          data={todayTasks}
          onRowDoubleClick={(row: DailyTaskItem) => openUpdateModal(row)}
          title={`Tasks for ${formatDateDisplay(taskDate)} (${todayTasks.length})`}
          selectValue="UTD"
        />
      </div>
        </>
      )}

      {activeTab === "travel-advance" && (
        <div className="rounded-xl bg-white p-4 shadow-md dark:bg-primary dark:bg-opacity-10">
          <div className="mb-4 border-b border-slate-200 pb-2.5 dark:border-slate-700">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-800 dark:text-white">
              Travel Advance Request
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
            <div className="md:col-span-3">
              <SelectSearch
                title="Linked Task"
                name="travelTaskUTD"
                options={linkedTaskOptions}
                selectedValue={travelTaskUTD}
                handleInputChange={handleSelectLinkedTask}
                redlabel=""
              />
            </div>

            <div className="md:col-span-3">
              <Ainput
                title="Request Date"
                type="date"
                name="travelDate"
                redlabel="*"
                value={travelDate}
                handleInputChange={(_name, value) => setTravelDate(value)}
                onInput={() => {}}
              />
            </div>

            <div className="md:col-span-3">
              <Ainput
                title="Journey From"
                type="date"
                name="journeyFrom"
                redlabel="*"
                value={journeyFrom}
                handleInputChange={(_name, value) => setJourneyFrom(value)}
                onInput={() => {}}
              />
            </div>

            <div className="md:col-span-3">
              <Ainput
                title="Journey To"
                type="date"
                name="journeyTo"
                redlabel="*"
                value={journeyTo}
                handleInputChange={(_name, value) => setJourneyTo(value)}
                onInput={() => {}}
              />
            </div>

            <div className="md:col-span-4">
              <Ainput
                title="Client / Audit Location"
                type="text"
                name="clientLocation"
                redlabel="*"
                value={clientLocation}
                handleInputChange={(_name, value) => setClientLocation(value)}
                onInput={() => {}}
                placeholder="Enter client or audit location"
              />
            </div>

            <div className="md:col-span-5">
              <Ainput
                title="Travel Purpose"
                type="text"
                name="travelPurpose"
                redlabel="*"
                value={travelPurpose}
                handleInputChange={(_name, value) => setTravelPurpose(value)}
                onInput={() => {}}
                placeholder="Enter travel purpose"
              />
            </div>

            <div className="md:col-span-3">
              <Ainput
                title="Advance Amount"
                type="number"
                name="advanceAmount"
                redlabel="*"
                value={advanceAmount}
                handleInputChange={(_name, value) => setAdvanceAmount(value)}
                onInput={() => {}}
                placeholder="Enter advance amount"
              />
            </div>

            <div className="md:col-span-12">
              <label className="mb-1 mt-1 block text-xs font-bold text-[#193A69] dark:text-[#E2E8F0]">
                Journey Description
              </label>
              <textarea
                rows={2}
                value={journeyDescription}
                onChange={(e) => setJourneyDescription(e.target.value)}
                placeholder="Enter complete journey description..."
                className="w-full rounded-md border border-slate-300 bg-white p-2 text-sm text-slate-800 outline-none focus:border-primary dark:border-slate-600 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <AButton
              type="button"
              text="Submit Advance Request"
              color="primary"
              onClick={handleApplyTravelAdvance}
            />
          </div>

          <div className="mt-6">
            <DataTable
              columns={advanceColumns}
              data={myAdvances}
              onRowDoubleClick={() => {}}
              title={`My Travel Advance Requests (${myAdvances.length})`}
              selectValue="UTD"
            />
          </div>
        </div>
      )}

      {activeTab === "travel-expense" && (
        <div className="space-y-4">
          {/* Employee Open Ledger Summary */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-xl bg-white p-4 shadow-md dark:bg-primary dark:bg-opacity-10">
              <p className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                {expAdvanceID ? "Selected Trip Advance" : "Approved Advance (Unsettled)"}
              </p>
              <p className="mt-1 text-xl font-bold text-slate-800 dark:text-white">
                ₹{Number(activeLedgerSummary.Total_Approved_Advance || 0).toLocaleString("en-IN")}
              </p>
            </div>

            <div className="rounded-xl bg-white p-4 shadow-md dark:bg-primary dark:bg-opacity-10">
              <p className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                Total Expenses
              </p>
              <p className="mt-1 text-xl font-bold text-slate-800 dark:text-white">
                ₹{Number(activeLedgerSummary.Total_Expenses || 0).toLocaleString("en-IN")}
              </p>
            </div>

            <div className="rounded-xl bg-white p-4 shadow-md dark:bg-primary dark:bg-opacity-10">
              <p className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                Net Ledger Balance
              </p>
              <p
                className={`mt-1 text-xl font-bold ${
                  Number(activeLedgerSummary.Net_Ledger_Balance) > 0
                    ? "text-amber-600 dark:text-amber-400"
                    : Number(activeLedgerSummary.Net_Ledger_Balance) < 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-slate-800 dark:text-white"
                }`}
              >
                ₹{Math.abs(Number(activeLedgerSummary.Net_Ledger_Balance || 0)).toLocaleString("en-IN")}{" "}
                {expAdvanceID && (
                  <span className="text-xs font-semibold">
                    {Number(activeLedgerSummary.Net_Ledger_Balance) > 0
                      ? "(Payable to Company)"
                      : Number(activeLedgerSummary.Net_Ledger_Balance) < 0
                        ? "(Company Owes You)"
                        : "(Settled)"}
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Submit Travel Expense Form */}
          <div className="rounded-xl bg-white p-4 shadow-md dark:bg-primary dark:bg-opacity-10">
            <div className="mb-4 border-b border-slate-200 pb-2.5 dark:border-slate-700">
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-800 dark:text-white">
                Submit Travel Expense
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              <div className="md:col-span-4">
                <SelectSearch
                  title="Approved Travel Advance (Optional)"
                  name="expAdvanceID"
                  options={approvedAdvanceOptions}
                  selectedValue={expAdvanceID}
                  handleInputChange={(_name: string, value: string) => setExpAdvanceID(value)}
                  redlabel=""
                />
              </div>

              <div className="md:col-span-4">
                <Ainput
                  title="Expense Date"
                  type="date"
                  name="expDate"
                  redlabel="*"
                  value={expDate}
                  handleInputChange={(_name, value) => setExpDate(value)}
                  onInput={() => {}}
                />
              </div>

              <div className="md:col-span-4">
                <SelectSearch
                  title="Expense Category"
                  name="expCategory"
                  options={expenseCategoryOptions}
                  selectedValue={expCategory}
                  handleInputChange={(_name: string, value: string) => setExpCategory(value)}
                  redlabel="*"
                />
              </div>

              <div className="md:col-span-4">
                <Ainput
                  title="Expense Amount"
                  type="number"
                  name="expAmount"
                  redlabel="*"
                  value={expAmount}
                  handleInputChange={(_name, value) => setExpAmount(value)}
                  onInput={() => {}}
                  placeholder="Enter expense amount"
                />
              </div>

              <div className="md:col-span-4">
                <label className="mb-1 mt-1 block text-xs font-bold text-[#193A69] dark:text-[#E2E8F0]">
                  Upload Ticket / Bill
                </label>
                <input
                  ref={billFileInputRef}
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => setExpBillFile(e.target.files?.[0] || null)}
                  className="h-9 w-full rounded-md border border-slate-600 bg-white px-2 py-1 text-xs text-slate-800 shadow-sm dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div className="md:col-span-4">
                <Ainput
                  title="Remarks"
                  type="text"
                  name="expRemarks"
                  redlabel=""
                  value={expRemarks}
                  handleInputChange={(_name, value) => setExpRemarks(value)}
                  onInput={() => {}}
                  placeholder="Enter expense remarks"
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap justify-end gap-2">
              {editingExpenseUTD && (
                <AButton
                  type="button"
                  text="Cancel"
                  color="exit"
                  onClick={handleCancelEditExpense}
                />
              )}
              <AButton
                type="button"
                text={editingExpenseUTD ? "Update Expense" : "Submit Expense"}
                color="primary"
                onClick={handleAddTravelExpense}
              />
            </div>
          </div>

          {/* Submitted Expenses Table */}
          <div className="rounded-xl bg-white p-4 shadow-md dark:bg-primary dark:bg-opacity-10">
            <DataTable
              columns={expenseColumns}
              data={filteredExpenses}
              onRowDoubleClick={() => {}}
              title={`Submitted Travel Expenses (${filteredExpenses.length})`}
              selectValue="UTD"
            />
          </div>
        </div>
      )}

      {/* Evening Check-out / Status Update Modal */}
      {editingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-5 shadow-2xl dark:bg-slate-900">
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-2.5 dark:border-slate-700">
              <div>
                <h3 className="text-base font-bold text-slate-800 dark:text-white">
                  Update Task Completion Status
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {editingTask.Task_Type_Name || editingTask.Task_Type}
                  {editingTask.Client_Name ? ` — ${editingTask.Client_Name}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingTask(null)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                  Task Completed? <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["Yes", "No", "Partially Completed"] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setCompletionStatus(opt)}
                      className={`rounded-md border px-2 py-2 text-xs font-semibold transition ${
                        completionStatus === opt
                          ? "border-primary bg-primary text-white"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                    Report Mailed?
                  </label>
                  <div className="flex gap-2">
                    {(["Y", "N"] as const).map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setReportMailed(val)}
                        className={`flex-1 rounded-md border py-1.5 text-xs font-semibold ${
                          reportMailed === val
                            ? "border-primary bg-primary text-white"
                            : "border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        }`}
                      >
                        {val === "Y" ? "Yes" : "No"}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                    Shared on WhatsApp?
                  </label>
                  <div className="flex gap-2">
                    {(["Y", "N"] as const).map((val) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setReportWhatsapp(val)}
                        className={`flex-1 rounded-md border py-1.5 text-xs font-semibold ${
                          reportWhatsapp === val
                            ? "border-primary bg-primary text-white"
                            : "border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        }`}
                      >
                        {val === "Y" ? "Yes" : "No"}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase text-slate-600 dark:text-slate-300">
                  Pending Work Remarks{" "}
                  {(completionStatus === "No" || completionStatus === "Partially Completed") && (
                    <span className="text-rose-500">*</span>
                  )}
                </label>
                <textarea
                  rows={2}
                  value={pendingRemarks}
                  onChange={(e) => setPendingRemarks(e.target.value)}
                  placeholder="Enter remaining pending work details..."
                  className="w-full rounded-md border border-slate-300 bg-white p-2.5 text-sm text-slate-800 outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <Ainput
                  title="Next Day Follow-up Requirement"
                  type="text"
                  name="nextDayFollowup"
                  redlabel=""
                  value={nextDayFollowup}
                  handleInputChange={(_name, value) => setNextDayFollowup(value)}
                  onInput={() => {}}
                  placeholder="Enter follow-up required for next day..."
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <AButton
                type="button"
                text="Cancel"
                color="exit"
                onClick={() => setEditingTask(null)}
              />
              <AButton
                type="button"
                text="Save Status"
                color="primary"
                onClick={handleUpdateStatus}
              />
            </div>
          </div>
        </div>
      )}
    <HashloaderComponent isLoading={loading} />

    </div>
  );
}
