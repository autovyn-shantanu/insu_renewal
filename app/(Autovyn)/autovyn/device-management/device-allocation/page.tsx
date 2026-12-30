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
import { Cpu, RefreshCw, Smartphone } from "lucide-react";

interface AvailableItem {
  UTD: number;
  tran_type: number;
  device_type?: string | null;
  sequence_no: number;
  number: string;
}

function getDeviceTypeLabel(val?: string | null): string {
  if (String(val) === "1") return "EC33";
  if (String(val) === "2") return "EC08";
  return "";
}

interface AllocationItem {
  UTD: number;
  dlr_id: string;
  device_seq_no: number;
  device_number: string;
  sim_seq_no?: number | null;
  sim_number?: string | null;
  charge_type: string;
  issue_date: string;
  Created_By?: string | null;
  CREATED_AT?: string | null;
}

const CHARGE_TYPE_OPTIONS = [
  { value: "FOC", label: "Free of Cost (FOC)" },
  { value: "Paid", label: "Paid" },
];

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

function makeItemKey(seqNo?: number | null, num?: string | null): string {
  if (!seqNo || !num) return "";
  return `${seqNo}||${num}`;
}

function parseItemKey(key: string): { seqNo: number | null; number: string | null } {
  if (!key) return { seqNo: null, number: null };
  const sepIndex = key.indexOf("||");
  if (sepIndex === -1) return { seqNo: null, number: null };
  const seq = Number(key.slice(0, sepIndex));
  const num = key.slice(sepIndex + 2);
  if (!Number.isInteger(seq) || seq <= 0 || !num) {
    return { seqNo: null, number: null };
  }
  return { seqNo: seq, number: num };
}

export default function DeviceAllocationPage() {
  const user = useCurrentUser();

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [dealers, setDealers] = useState<string[]>([]);
  const [availableDevices, setAvailableDevices] = useState<AvailableItem[]>([]);
  const [availableSims, setAvailableSims] = useState<AvailableItem[]>([]);
  const [allocations, setAllocations] = useState<AllocationItem[]>([]);

  const [dlrId, setDlrId] = useState<string>("");
  const [selectedDeviceKey, setSelectedDeviceKey] = useState<string>("");
  const [selectedSimKey, setSelectedSimKey] = useState<string>("");
  const [chargeType, setChargeType] = useState<string>("FOC");
  const [issueDate, setIssueDate] = useState<string>(getTodayISO());
  const [editingRow, setEditingRow] = useState<AllocationItem | null>(null);

  const hasFetchedRef = useRef(false);

  const fetchDealerList = useCallback(async () => {
    if (!user) return;
    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_URL}/device/getDealerList`,
        {
          headers: {
            compcode: user?.Comp_Code,
            name: user?.name,
          },
        }
      );
      if (response.data?.Status && Array.isArray(response.data.Result)) {
        setDealers(response.data.Result);
      } else {
        setDealers([]);
      }
    } catch (error: any) {
      console.error("Error fetching dealer list:", error);
      Swal.fire({
        icon: "error",
        title: "Error",
        text: error?.response?.data?.Message || "Failed to load dealer list",
      });
    }
  }, [user]);

  const fetchAvailableDevicesAndSims = useCallback(async () => {
    if (!user) return;
    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_URL}/device/getAvailableDevicesAndSims`,
        {
          headers: {
            compcode: user?.Comp_Code,
            name: user?.name,
          },
        }
      );
      if (response.data?.Status) {
        setAvailableDevices(Array.isArray(response.data.Devices) ? response.data.Devices : []);
        setAvailableSims(Array.isArray(response.data.Sims) ? response.data.Sims : []);
      } else {
        setAvailableDevices([]);
        setAvailableSims([]);
      }
    } catch (error: any) {
      console.error("Error fetching available devices and SIMs:", error);
      Swal.fire({
        icon: "error",
        title: "Error",
        text: error?.response?.data?.Message || "Failed to load available devices and SIMs",
      });
    }
  }, [user]);

  const fetchAllocations = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_URL}/device/getDeviceAllocations`,
        {
          headers: {
            compcode: user?.Comp_Code,
            name: user?.name,
          },
        }
      );
      if (response.data?.Status && Array.isArray(response.data.Result)) {
        setAllocations(response.data.Result);
      } else {
        setAllocations([]);
      }
    } catch (error: any) {
      console.error("Error fetching device allocations:", error);
      Swal.fire({
        icon: "error",
        title: "Error",
        text: error?.response?.data?.Message || "Failed to load device allocations",
      });
    } finally {
      setLoading(false);
    }
  }, [user]);

  const fetchAllData = useCallback(async () => {
    if (!user) return;
    await fetchDealerList();
    await fetchAvailableDevicesAndSims();
    await fetchAllocations();
  }, [user, fetchDealerList, fetchAvailableDevicesAndSims, fetchAllocations]);

  useEffect(() => {
    if (!user || hasFetchedRef.current) return;
    hasFetchedRef.current = true;
    fetchAllData();
  }, [user, fetchAllData]);

  const resetForm = () => {
    setEditingRow(null);
    setDlrId("");
    setSelectedDeviceKey("");
    setSelectedSimKey("");
    setChargeType("FOC");
    setIssueDate(getTodayISO());
  };

  const handleEditRow = useCallback((row: AllocationItem) => {
    setEditingRow(row);
    setDlrId(row.dlr_id || "");
    setSelectedDeviceKey(makeItemKey(row.device_seq_no, row.device_number));
    setSelectedSimKey(makeItemKey(row.sim_seq_no, row.sim_number));
    setChargeType(row.charge_type || "FOC");
    setIssueDate(row.issue_date ? String(row.issue_date).slice(0, 10) : getTodayISO());
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const dealerOptions = useMemo(() => {
    const set = new Set<string>(dealers);
    if (editingRow?.dlr_id) {
      set.add(editingRow.dlr_id);
    }
    return Array.from(set)
      .sort((a, b) => a.localeCompare(b))
      .map((d) => ({ value: d, label: d }));
  }, [dealers, editingRow]);

  const deviceOptions = useMemo(() => {
    const opts = availableDevices.map((item) => {
      const typeLabel = getDeviceTypeLabel(item.device_type);
      return {
        value: makeItemKey(item.sequence_no, item.number),
        label: typeLabel
          ? `GPS (${typeLabel}) ${item.sequence_no} - ${item.number}`
          : `GPS ${item.sequence_no} - ${item.number}`,
      };
    });
    if (editingRow) {
      const editKey = makeItemKey(editingRow.device_seq_no, editingRow.device_number);
      if (editKey && !opts.some((o) => o.value === editKey)) {
        opts.unshift({
          value: editKey,
          label: `GPS ${editingRow.device_seq_no} - ${editingRow.device_number} (Current)`,
        });
      }
    }
    return opts;
  }, [availableDevices, editingRow]);

  const simOptions = useMemo(() => {
    const opts: { value: string; label: string }[] = [
      { value: "", label: "-- No SIM (Optional) --" },
      ...availableSims.map((item) => ({
        value: makeItemKey(item.sequence_no, item.number),
        label: `SIM ${item.sequence_no} - ${item.number}`,
      })),
    ];
    if (editingRow && editingRow.sim_seq_no && editingRow.sim_number) {
      const editKey = makeItemKey(editingRow.sim_seq_no, editingRow.sim_number);
      if (editKey && !opts.some((o) => o.value === editKey)) {
        opts.splice(1, 0, {
          value: editKey,
          label: `SIM ${editingRow.sim_seq_no} - ${editingRow.sim_number} (Current)`,
        });
      }
    }
    return opts;
  }, [availableSims, editingRow]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (!dlrId.trim()) {
      Swal.fire({ icon: "warning", title: "Validation", text: "Please select Dealer ID" });
      return;
    }

    const parsedDevice = parseItemKey(selectedDeviceKey);
    if (!parsedDevice.seqNo || !parsedDevice.number) {
      Swal.fire({ icon: "warning", title: "Validation", text: "Please select a GPS Device" });
      return;
    }

    const parsedSim = parseItemKey(selectedSimKey);

    if (!chargeType) {
      Swal.fire({ icon: "warning", title: "Validation", text: "Please select Charge Type (FOC / Paid)" });
      return;
    }

    if (!issueDate) {
      Swal.fire({ icon: "warning", title: "Validation", text: "Please select Issue Date" });
      return;
    }

    setSaving(true);
    try {
      const isEdit = editingRow !== null;
      const endpoint = isEdit ? "/device/updateDeviceAllocation" : "/device/saveDeviceAllocation";
      const payload = {
        ...(isEdit ? { UTD: editingRow.UTD } : { Created_By: user?.EMPCODE || user?.name || "" }),
        dlr_id: dlrId.trim(),
        device_seq_no: parsedDevice.seqNo,
        device_number: parsedDevice.number,
        sim_seq_no: parsedSim.seqNo,
        sim_number: parsedSim.number,
        charge_type: chargeType,
        issue_date: issueDate,
      };

      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}${endpoint}`,
        payload,
        {
          headers: {
            compcode: user?.Comp_Code,
            name: user?.name,
          },
        }
      );

      if (response.data?.Status) {
        await Swal.fire({
          icon: "success",
          title: isEdit ? "Updated" : "Allocated",
          text: response.data.Message || "Success",
        });
        resetForm();
        await fetchAllData();
      } else {
        Swal.fire({
          icon: "error",
          title: "Error",
          text: response.data?.Message || "Operation failed",
        });
      }
    } catch (error: any) {
      console.error("Save/Update allocation error:", error);
      Swal.fire({
        icon: "error",
        title: "Error",
        text: error?.response?.data?.Message || "Failed to save device allocation",
      });
    } finally {
      setSaving(false);
    }
  };

  const columns = useMemo(
    () => [
      {
        Header: "Dealer ID",
        accessor: "dlr_id",
        Cell: ({ row }: any) => (
          <span className="font-bold text-slate-800 dark:text-white">
            {row.original.dlr_id}
          </span>
        ),
      },
      {
        Header: "Device Seq",
        accessor: "device_seq_no",
        Cell: ({ row }: any) => `${row.original.device_seq_no}`,
      },
      {
        Header: "Device IMEI",
        accessor: "device_number",
        Cell: ({ row }: any) => (
          <span className="font-mono font-semibold text-slate-800 dark:text-slate-100">
            {row.original.device_number}
          </span>
        ),
      },
      {
        Header: "SIM Seq",
        accessor: "sim_seq_no",
        Cell: ({ row }: any) =>
          row.original.sim_seq_no ? `${row.original.sim_seq_no}` : "-",
      },
      {
        Header: "SIM Number",
        accessor: "sim_number",
        Cell: ({ row }: any) =>
          row.original.sim_number ? (
            <span className="font-mono font-semibold text-slate-800 dark:text-slate-100">
              {row.original.sim_number}
            </span>
          ) : (
            "-"
          ),
      },
      {
        Header: "Charge Type",
        accessor: "charge_type",
        Cell: ({ row }: any) => {
          const isFoc = String(row.original.charge_type).toUpperCase() === "FOC";
          return (
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                isFoc
                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                  : "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
              }`}
            >
              {row.original.charge_type}
            </span>
          );
        },
      },
      {
        Header: "Issue Date",
        accessor: "issue_date",
        Cell: ({ row }: any) => formatDateDisplay(row.original.issue_date),
      },
      {
        Header: "Action",
        accessor: "UTD",
        Cell: ({ row }: any) => (
          <div
            onClick={(e) => e.stopPropagation()}
            className="[&_button]:transform-none"
          >
            <AButton
              type="button"
              text="Edit"
              color="primary"
              onClick={() => handleEditRow(row.original)}
            />
          </div>
        ),
      },
    ],
    [handleEditRow]
  );

  return (
    <div className="w-full space-y-4 p-2 md:p-4">
      {/* Header */}
      <div className="rounded-xl bg-white p-4 shadow-md dark:bg-primary dark:bg-opacity-10">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold uppercase tracking-wide text-slate-800 dark:text-white">
                Device Allocation
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Assign available GPS Devices &amp; SIMs to Dealers (FOC / Paid)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
              <Cpu className="h-3.5 w-3.5" />
              Available Devices: {availableDevices.length}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
              <Smartphone className="h-3.5 w-3.5" />
              Available SIMs: {availableSims.length}
            </span>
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

      {/* Allocation Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl bg-white p-4 shadow-md dark:bg-primary dark:bg-opacity-10"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
            {editingRow !== null
              ? `Update Allocation (UTD: ${editingRow.UTD})`
              : "Assign Device & SIM to Dealer"}
          </h2>
         
        </div>

        <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-12">
          <div className="md:col-span-3">
            <SelectSearch
              title="Dealer (dlr_id)"
              name="dlrId"
              options={dealerOptions}
              selectedValue={dlrId}
              handleInputChange={(_name: string, value: string) => setDlrId(value)}
              redlabel="*"
            />
          </div>

          <div className="md:col-span-3">
            <SelectSearch
              title="GPS Device (Seq - IMEI)"
              name="selectedDeviceKey"
              options={deviceOptions}
              selectedValue={selectedDeviceKey}
              handleInputChange={(_name: string, value: string) => setSelectedDeviceKey(value)}
              redlabel="*"
            />
          </div>

          <div className="md:col-span-3">
            <SelectSearch
              title="SIM (Seq - Number) [Optional]"
              name="selectedSimKey"
              options={simOptions}
              selectedValue={selectedSimKey}
              handleInputChange={(_name: string, value: string) => setSelectedSimKey(value)}
              redlabel=""
            />
          </div>

          <div className="md:col-span-3">
            <SelectSearch
              title="Charge Type"
              name="chargeType"
              options={CHARGE_TYPE_OPTIONS}
              selectedValue={chargeType}
              handleInputChange={(_name: string, value: string) => setChargeType(value)}
              redlabel="*"
            />
          </div>

          <div className="md:col-span-3">
            <Ainput
              title="Issue Date"
              type="date"
              name="issueDate"
              redlabel="*"
              value={issueDate}
              handleInputChange={(_name: string, value: string) => setIssueDate(value)}
              onInput={() => {}}
            />
          </div>

          <div className="flex gap-2 pb-0.5 md:col-span-4">
            <AButton
              type="submit"
              text={
                saving
                  ? "Saving..."
                  : editingRow !== null
                  ? "Update"
                  : "Save"
              }
              color="save"
            />
            {editingRow !== null && (
              <AButton
                type="button"
                text="Cancel"
                color="exit"
                onClick={resetForm}
              />
            )}
          </div>
        </div>
      </form>

      {/* Allocations List */}
      <div className="rounded-xl bg-white p-4 shadow-md dark:bg-primary dark:bg-opacity-10">
    

        <DataTable
          columns={columns}
          data={allocations}
          onRowDoubleClick={(row: AllocationItem) => handleEditRow(row)}
          title={`Device Allocation List (${allocations.length})`}
          selectValue="UTD"
        />
      </div>

      <HashloaderComponent isLoading={loading || saving} />
    </div>
  );
}

