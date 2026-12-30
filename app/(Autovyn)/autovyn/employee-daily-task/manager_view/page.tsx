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
import { ClipboardList, PlusCircle, RefreshCw, Search, Trash2 } from "lucide-react";

interface TeamEmployee {
  Emp_Code: string;
  Emp_Name: string;
  Designation?: string | null;
}

interface TaskTypeOption {
  Misc_Code: number | string;
  Misc_Name: string;
}

interface ManagerTaskItem {
  UTD: number;
  sr_no?: number;
  Emp_Code: string;
  Emp_Name?: string | null;
  Designation?: string | null;
  Task_Date: string;
  Task_Type: string;
  Task_Type_Name?: string | null;
  Client_Name?: string | null;
  Location?: string | null;
  Remarks?: string | null;
  Start_Time?: string | null;
  End_Time?: string | null;
  Task_Status: "Pending" | "In Progress" | "Completed";
}

const STATUS_OPTIONS = [
  { value: "", label: "All Status" },
  { value: "Pending", label: "Pending" },
  { value: "In Progress", label: "In Progress" },
  { value: "Completed", label: "Completed" },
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

function formatTime(t?: string | null): string {
  if (!t) return "-";
  const match = String(t).match(/(\d{2}:\d{2})/);
  return match ? match[1] : String(t);
}

export default function ManagerViewPage() {
  const user = useCurrentUser();

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [teamEmployees, setTeamEmployees] = useState<TeamEmployee[]>([]);
  const [taskTypes, setTaskTypes] = useState<TaskTypeOption[]>([]);
  const [tasks, setTasks] = useState<ManagerTaskItem[]>([]);

  // Assign Task Form State
  const [assignEmpCode, setAssignEmpCode] = useState("");
  const [assignDate, setAssignDate] = useState(getTodayISO());
  const [assignTaskType, setAssignTaskType] = useState("");
  const [assignClient, setAssignClient] = useState("");
  const [assignLocation, setAssignLocation] = useState("");
  const [assignStartTime, setAssignStartTime] = useState("");
  const [assignEndTime, setAssignEndTime] = useState("");
  const [assignRemarks, setAssignRemarks] = useState("");
  const [multiSlotMode, setMultiSlotMode] = useState(false);
  const [queuedSlots, setQueuedSlots] = useState<
    {
      id: string;
      Task_Type: string;
      Task_Type_Name: string;
      Client_Name: string;
      Location: string;
      Remarks: string;
      Start_Time: string;
      End_Time: string;
    }[]
  >([]);

  // Filter State
  const [filterEmpCode, setFilterEmpCode] = useState("");
  const [dateFrom, setDateFrom] = useState(getMonthStartISO());
  const [dateTo, setDateTo] = useState(getTodayISO());
  const [filterStatus, setFilterStatus] = useState("");

  const hasFetchedRef = useRef(false);

  const employeeOptions = useMemo(
    () =>
      teamEmployees.map((emp) => ({
        value: emp.Emp_Code,
        label: `${emp.Emp_Code} - ${emp.Emp_Name}`,
      })),
    [teamEmployees]
  );

  const filterEmployeeOptions = useMemo(
    () => [{ value: "", label: "All Team Employees" }, ...employeeOptions],
    [employeeOptions]
  );

  const taskTypeOptions = useMemo(
    () =>
      taskTypes.map((opt) => ({
        value: String(opt.Misc_Code),
        label: opt.Misc_Name,
      })),
    [taskTypes]
  );

  const fetchInitialMasters = useCallback(async () => {
    if (!user?.Comp_Code || !user?.EMPCODE) return;
    try {
      const [empRes, typeRes] = await Promise.all([
        axios.get(`${process.env.NEXT_PUBLIC_URL}/dailytask/getManagerTeamEmployees`, {
          params: { Manager_Code: user.EMPCODE },
          headers: { compcode: user.Comp_Code },
        }),
        axios.get(`${process.env.NEXT_PUBLIC_URL}/dailytask/getTaskTypeList`, {
          headers: { compcode: user.Comp_Code },
        }),
      ]);

      if (empRes.data?.Status) {
        setTeamEmployees(empRes.data.Result || []);
      }
      if (typeRes.data?.Status) {
        setTaskTypes(typeRes.data.Result || []);
      }
    } catch (err) {
      console.error("Error fetching manager masters:", err);
    }
  }, [user?.Comp_Code, user?.EMPCODE]);

  const fetchTeamTasks = useCallback(async () => {
    if (!user?.Comp_Code || !user?.EMPCODE) return;
    setLoading(true);
    try {
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/dailytask/getManagerEmployeeTasks`,
        {
          Manager_Code: user.EMPCODE,
          Emp_Code: filterEmpCode || undefined,
          DateFrom: dateFrom || undefined,
          DateTo: dateTo || undefined,
          Status: filterStatus || undefined,
        },
        {
          headers: { compcode: user.Comp_Code },
        }
      );

      if (res.data?.Status) {
        const mapped = (res.data.Result || []).map((row: ManagerTaskItem, idx: number) => ({
          ...row,
          sr_no: idx + 1,
        }));
        setTasks(mapped);
      } else {
        Swal.fire({
          icon: "error",
          title: "Error",
          text: res.data?.Message || "Failed to fetch team tasks",
        });
      }
    } catch (err: any) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: err?.response?.data?.Message || err?.message || "Error fetching team tasks",
      });
    } finally {
      setLoading(false);
    }
  }, [user?.Comp_Code, user?.EMPCODE, filterEmpCode, dateFrom, dateTo, filterStatus]);

  useEffect(() => {
    if (user?.Comp_Code && user?.EMPCODE && !hasFetchedRef.current) {
      hasFetchedRef.current = true;
      fetchInitialMasters();
      fetchTeamTasks();
    }
  }, [user?.Comp_Code, user?.EMPCODE, fetchInitialMasters, fetchTeamTasks]);

  const handleAddSlot = () => {
    if (!assignEmpCode || !assignDate || !assignTaskType) {
      Swal.fire({
        icon: "warning",
        title: "Validation",
        text: "Employee, Task Date, and Task Type are mandatory",
      });
      return;
    }
    if (!assignStartTime || !assignEndTime) {
      Swal.fire({
        icon: "warning",
        title: "Validation",
        text: "Start Time and End Time are required in Multiple Time Slots Mode",
      });
      return;
    }
    if (assignEndTime <= assignStartTime) {
      Swal.fire({
        icon: "warning",
        title: "Validation",
        text: "End Time must be greater than Start Time",
      });
      return;
    }
    const matchedType = taskTypes.find((t) => String(t.Misc_Code) === String(assignTaskType));
    setQueuedSlots((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random()}`,
        Task_Type: assignTaskType,
        Task_Type_Name: matchedType?.Misc_Name || assignTaskType,
        Client_Name: assignClient.trim(),
        Location: assignLocation.trim(),
        Remarks: assignRemarks.trim(),
        Start_Time: assignStartTime,
        End_Time: assignEndTime,
      },
    ]);
    setAssignStartTime("");
    setAssignEndTime("");
    setAssignRemarks("");
  };

  const handleAssignTask = async () => {
    if (!user?.Comp_Code || !user?.EMPCODE) return;

    if (multiSlotMode) {
      if (!assignEmpCode || !assignDate) {
        Swal.fire({
          icon: "warning",
          title: "Validation",
          text: "Employee and Task Date are mandatory",
        });
        return;
      }
      if (queuedSlots.length === 0) {
        Swal.fire({
          icon: "warning",
          title: "Validation",
          text: "Please add at least one time slot to the queue",
        });
        return;
      }
      setSaving(true);
      try {
        for (const slot of queuedSlots) {
          const res = await axios.post(
            `${process.env.NEXT_PUBLIC_URL}/dailytask/assignTaskByManager`,
            {
              Manager_Code: user.EMPCODE,
              Emp_Code: assignEmpCode,
              Task_Date: assignDate,
              Task_Type: slot.Task_Type,
              Client_Name: slot.Client_Name || undefined,
              Location: slot.Location || undefined,
              Start_Time: slot.Start_Time,
              End_Time: slot.End_Time,
              Remarks: slot.Remarks || undefined,
            },
            { headers: { compcode: user.Comp_Code } }
          );
          if (!res.data?.Status) {
            throw new Error(res.data?.Message || "Failed to assign task slot");
          }
        }
        Swal.fire({
          icon: "success",
          title: "Success",
          text: `${queuedSlots.length} Task(s) Assigned Successfully`,
        });
        setQueuedSlots([]);
        setAssignClient("");
        setAssignLocation("");
        fetchTeamTasks();
      } catch (err: any) {
        Swal.fire({
          icon: "error",
          title: "Error",
          text: err?.response?.data?.Message || err?.message || "Error assigning tasks",
        });
      } finally {
        setSaving(false);
      }
      return;
    }

    if (!assignEmpCode || !assignDate || !assignTaskType) {
      Swal.fire({
        icon: "warning",
        title: "Validation",
        text: "Employee, Task Date, and Task Type are mandatory",
      });
      return;
    }

    setSaving(true);
    try {
      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/dailytask/assignTaskByManager`,
        {
          Manager_Code: user.EMPCODE,
          Emp_Code: assignEmpCode,
          Task_Date: assignDate,
          Task_Type: assignTaskType,
          Client_Name: assignClient.trim() || undefined,
          Location: assignLocation.trim() || undefined,
          Start_Time: assignStartTime || undefined,
          End_Time: assignEndTime || undefined,
          Remarks: assignRemarks.trim() || undefined,
        },
        {
          headers: { compcode: user.Comp_Code },
        }
      );

      if (res.data?.Status) {
        Swal.fire({
          icon: "success",
          title: "Success",
          text: res.data?.Message || "Task Assigned Successfully",
        });
        setAssignClient("");
        setAssignLocation("");
        setAssignStartTime("");
        setAssignEndTime("");
        setAssignRemarks("");
        fetchTeamTasks();
      } else {
        Swal.fire({
          icon: "error",
          title: "Error",
          text: res.data?.Message || "Failed to assign task",
        });
      }
    } catch (err: any) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: err?.response?.data?.Message || err?.message || "Error assigning task",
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
      {
        Header: "Task Date",
        accessor: "Task_Date",
        Cell: ({ value }: any) => <span>{formatDateDisplay(value)}</span>,
      },
      { Header: "Emp Code", accessor: "Emp_Code" },
      {
        Header: "Employee Name",
        accessor: "Emp_Name",
        Cell: ({ value }: any) => <span>{value || "-"}</span>,
      },
      {
        Header: "Task Type",
        accessor: "Task_Type_Name",
        Cell: ({ value, row }: any) => <span>{value || row.original.Task_Type}</span>,
      },
      {
        Header: "Client Name",
        accessor: "Client_Name",
        Cell: ({ value }: any) => <span>{value || "-"}</span>,
      },
      {
        Header: "Location",
        accessor: "Location",
        Cell: ({ value }: any) => <span>{value || "-"}</span>,
      },
      {
        Header: "Time",
        id: "task_time",
        Cell: ({ row }: any) => (
          <span>
            {formatTime(row.original.Start_Time)} - {formatTime(row.original.End_Time)}
          </span>
        ),
      },
      {
        Header: "Status",
        accessor: "Task_Status",
        Cell: ({ value }: any) => {
          const st = String(value || "Pending");
          const badgeStyle =
            st === "Completed"
              ? { border: "1px solid #16a34a", color: "#16a34a", backgroundColor: "#dcfce7" }
              : st === "In Progress"
                ? { border: "1px solid #d97706", color: "#d97706", backgroundColor: "#fef3c7" }
                : { border: "1px solid #dc2626", color: "#dc2626", backgroundColor: "#fee2e2" };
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
        Cell: ({ value }: any) => <span>{value || "-"}</span>,
      },
    ],
    []
  );

  const columnsDownload = useMemo(
    () =>
      columns
        .filter((col) => col.id !== "task_time")
        .map((col) =>
          col.accessor === "sr_no" ? { Header: col.Header, accessor: col.accessor } : col
        ),
    [columns]
  );

  return (
    <div className="w-full p-3 md:p-5">
      <HashloaderComponent isLoading={loading || saving} />

      {/* Header */}
      <div className="rounded-t bg-white dark:bg-dark mb-3 px-4 py-3 shadow-sm flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ClipboardList className="w-5 h-5 text-primary" />
          <h1 className="text-lg md:text-xl font-bold uppercase text-gray-800 dark:text-white">
            Manager View - Team Daily Tasks
          </h1>
        </div>
        <AButton
          color="primary"
          text="Refresh"
          type="button"
          onClick={fetchTeamTasks}
          icon={<RefreshCw className="w-4 h-4 mr-1" />}
        />
      </div>

      {/* Assign New Task Form */}
      <div className="bg-white dark:bg-dark rounded shadow-sm p-4 mb-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="text-sm font-bold uppercase text-gray-700 dark:text-gray-200">
            Assign New Task to Employee
          </h2>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 dark:text-gray-200 cursor-pointer">
            <input
              type="checkbox"
              checked={multiSlotMode}
              onChange={(e) => {
                setMultiSlotMode(e.target.checked);
                if (!e.target.checked) {
                  setAssignStartTime("");
                  setAssignEndTime("");
                  setQueuedSlots([]);
                }
              }}
              className="h-4 w-4 rounded border-gray-300"
            />
            Multiple Time Slots Mode
          </label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
          <SelectSearch
            title="Select Employee *"
            name="assignEmpCode"
            options={employeeOptions}
            selectedValue={assignEmpCode}
            handleInputChange={(_name: string, val: string) => setAssignEmpCode(val)}
          />
          <Ainput
            title="Task Date *"
            type="date"
            name="assignDate"
            value={assignDate}
            handleInputChange={(_name: string, val: string) => setAssignDate(val)}
          />
          <SelectSearch
            title="Task Type *"
            name="assignTaskType"
            options={taskTypeOptions}
            selectedValue={assignTaskType}
            handleInputChange={(_name: string, val: string) => setAssignTaskType(val)}
          />
          <Ainput
            title="Client Name"
            type="text"
            name="assignClient"
            placeholder="Enter client name"
            value={assignClient}
            handleInputChange={(_name: string, val: string) => setAssignClient(val)}
          />
          <Ainput
            title="Location"
            type="text"
            name="assignLocation"
            placeholder="Enter location"
            value={assignLocation}
            handleInputChange={(_name: string, val: string) => setAssignLocation(val)}
          />
          {multiSlotMode && (
            <>
              <Ainput
                title="Start Time *"
                type="time"
                name="assignStartTime"
                value={assignStartTime}
                handleInputChange={(_name: string, val: string) => setAssignStartTime(val)}
              />
              <Ainput
                title="End Time *"
                type="time"
                name="assignEndTime"
                value={assignEndTime}
                handleInputChange={(_name: string, val: string) => setAssignEndTime(val)}
              />
            </>
          )}
          <Ainput
            title="Remarks"
            type="text"
            name="assignRemarks"
            placeholder="Enter remarks"
            value={assignRemarks}
            handleInputChange={(_name: string, val: string) => setAssignRemarks(val)}
          />
        </div>

        {multiSlotMode && queuedSlots.length > 0 && (
          <div className="mt-3 border rounded p-2 bg-gray-50 dark:bg-slate-800">
            <p className="text-xs font-semibold mb-2">Queued Time Slots ({queuedSlots.length})</p>
            <div className="flex flex-col gap-1.5">
              {queuedSlots.map((slot, i) => (
                <div
                  key={slot.id}
                  className="flex items-center justify-between text-xs bg-white dark:bg-dark px-2.5 py-1.5 rounded border"
                >
                  <span>
                    <strong>#{i + 1}</strong> {slot.Start_Time} - {slot.End_Time} | {slot.Task_Type_Name}
                    {slot.Client_Name ? ` | ${slot.Client_Name}` : ""}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQueuedSlots((prev) => prev.filter((s) => s.id !== slot.id))}
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-3 flex justify-end gap-2">
          {multiSlotMode && (
            <AButton
              color="primary"
              text="Add Slot"
              type="button"
              onClick={handleAddSlot}
              icon={<PlusCircle className="w-4 h-4 mr-1" />}
            />
          )}
          <AButton
            color="save"
            text={multiSlotMode ? `Assign ${queuedSlots.length || ""} Tasks` : "Assign Task"}
            type="button"
            onClick={handleAssignTask}
            icon={<PlusCircle className="w-4 h-4 mr-1" />}
          />
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-dark rounded shadow-sm p-4 mb-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <SelectSearch
            title="Filter by Employee"
            name="filterEmpCode"
            options={filterEmployeeOptions}
            selectedValue={filterEmpCode}
            handleInputChange={(_name: string, val: string) => setFilterEmpCode(val)}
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
            title="Task Status"
            name="filterStatus"
            options={STATUS_OPTIONS}
            selectedValue={filterStatus}
            handleInputChange={(_name: string, val: string) => setFilterStatus(val)}
          />
          <div className="flex items-end">
            <AButton
              color="primary"
              text="Show Tasks"
              type="button"
              onClick={fetchTeamTasks}
              icon={<Search className="w-4 h-4 mr-1" />}
            />
          </div>
        </div>
      </div>

      {/* Team Tasks Table */}
      <div className="bg-white dark:bg-dark rounded shadow-sm p-3 [&_thead]:static">
        <DataTable
          columns={columns}
          columnsDownload={columnsDownload}
          data={tasks}
          onRowDoubleClick={() => {}}
          filterPosition="FilterData"
        />
      </div>
    </div>
  );
}

