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

interface DeviceItem {
  UTD: number;
  tran_type: number;
  device_type?: string | null;
  sequence_no: number;
  number: string;
  Created_By?: string | null;
  CREATED_AT?: string | null;
}

const TRAN_TYPE_OPTIONS = [
  { value: "1", label: "GPS Device (IMEI)" },
  { value: "2", label: "SIM" },
];

const DEVICE_TYPE_OPTIONS = [
  { value: "1", label: "EC33" },
  { value: "2", label: "EC08" },
];

function getDeviceTypeLabel(val?: string | null): string {
  if (String(val) === "1") return "EC33";
  if (String(val) === "2") return "EC08";
  return "-";
}

function formatDateTimeDisplay(val?: string | null): string {
  if (!val) return "-";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return String(val);
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, "0");
  const min = String(d.getMinutes()).padStart(2, "0");
  return `${dd}-${mm}-${yyyy} ${hh}:${min}`;
}

export default function EnterDeviceDetailPage() {
  const user = useCurrentUser();

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [tranType, setTranType] = useState<string>("1");
  const [deviceType, setDeviceType] = useState<string>("1");
  const [number, setNumber] = useState<string>("");
  const [editingUTD, setEditingUTD] = useState<number | null>(null);
  const [filterType, setFilterType] = useState<"ALL" | "1" | "2">("ALL");

  const [deviceList, setDeviceList] = useState<DeviceItem[]>([]);
  const hasFetchedRef = useRef(false);

  const fetchDeviceList = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_URL}/device/getDeviceList`,
        {
          headers: {
            compcode: user?.Comp_Code,
            name: user?.name,
          },
        }
      );
      if (response.data?.Status && Array.isArray(response.data.Result)) {
        setDeviceList(response.data.Result);
      } else {
        setDeviceList([]);
      }
    } catch (error: any) {
      console.error("Error fetching device list:", error);
      Swal.fire({
        icon: "error",
        title: "Error",
        text: error?.response?.data?.Message || "Failed to load device/SIM list",
      });
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user || hasFetchedRef.current) return;
    hasFetchedRef.current = true;
    fetchDeviceList();
  }, [user, fetchDeviceList]);

  const resetForm = () => {
    setEditingUTD(null);
    setDeviceType("1");
    setNumber("");
  };

  const handleEditRow = useCallback((row: DeviceItem) => {
    setEditingUTD(row.UTD);
    setTranType(String(row.tran_type));
    setDeviceType(row.device_type ? String(row.device_type) : "1");
    setNumber(row.number || "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const cleanNumber = number.trim();
    const numericTranType = Number(tranType);

    if (numericTranType !== 1 && numericTranType !== 2) {
      Swal.fire({
        icon: "warning",
        title: "Validation",
        text: "Please select Type (GPS Device or SIM)",
      });
      return;
    }

    if (numericTranType === 1 && deviceType !== "1" && deviceType !== "2") {
      Swal.fire({
        icon: "warning",
        title: "Validation",
        text: "Please select Device Type (EC33 or EC08)",
      });
      return;
    }

    if (!cleanNumber) {
      Swal.fire({
        icon: "warning",
        title: "Validation",
        text: numericTranType === 1 ? "Device IMEI number is mandatory" : "SIM number is mandatory",
      });
      return;
    }

    setSaving(true);
    try {
      const isEdit = editingUTD !== null;
      const endpoint = isEdit ? "/device/updateDevice" : "/device/saveDevice";
      const payload = isEdit
        ? {
            UTD: editingUTD,
            tran_type: numericTranType,
            device_type: numericTranType === 1 ? deviceType : null,
            number: cleanNumber,
          }
        : {
            tran_type: numericTranType,
            device_type: numericTranType === 1 ? deviceType : null,
            number: cleanNumber,
            Created_By: user?.EMPCODE || user?.name || "",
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
        const savedSeq = response.data?.Result?.sequence_no;
        await Swal.fire({
          icon: "success",
          title: isEdit ? "Updated" : "Saved",
          text: savedSeq
            ? `${response.data.Message} (Sequence No: ${savedSeq})`
            : response.data.Message,
        });
        resetForm();
        await fetchDeviceList();
      } else {
        Swal.fire({
          icon: "error",
          title: "Error",
          text: response.data?.Message || "Operation failed",
        });
      }
    } catch (error: any) {
      console.error("Save/Update device error:", error);
      Swal.fire({
        icon: "error",
        title: "Error",
        text: error?.response?.data?.Message || "Failed to save device/SIM",
      });
    } finally {
      setSaving(false);
    }
  };

  const gpsCount = useMemo(
    () => deviceList.filter((item) => Number(item.tran_type) === 1).length,
    [deviceList]
  );

  const simCount = useMemo(
    () => deviceList.filter((item) => Number(item.tran_type) === 2).length,
    [deviceList]
  );

  const displayedSequenceNo = useMemo(() => {
    const numericType = Number(tranType);
    if (editingUTD !== null) {
      const editingRow = deviceList.find((item) => item.UTD === editingUTD);
      if (
        editingRow &&
        Number(editingRow.tran_type) === numericType &&
        (numericType !== 1 || String(editingRow.device_type || "") === deviceType)
      ) {
        return String(editingRow.sequence_no);
      }
    }
    const maxSeq = deviceList
      .filter((item) => {
        if (Number(item.tran_type) !== numericType) return false;
        if (numericType === 1) {
          return String(item.device_type || "") === deviceType;
        }
        return true;
      })
      .reduce((max, item) => Math.max(max, Number(item.sequence_no) || 0), 0);
    return String(maxSeq + 1);
  }, [deviceList, tranType, deviceType, editingUTD]);

  const filteredList = useMemo(() => {
    if (filterType === "ALL") return deviceList;
    return deviceList.filter((item) => String(item.tran_type) === filterType);
  }, [deviceList, filterType]);

  const columns = useMemo(
    () => [
          {
            Header: "Seq No",
            accessor: "sequence_no",
            Cell: ({ row }: any) => (
              <span className="font-bold text-slate-800 dark:text-white">
                {row.original.sequence_no}
              </span>
            ),
          },
      {
        Header: "Type",
        accessor: "tran_type",
        Cell: ({ row }: any) => {
          const isGps = Number(row.original.tran_type) === 1;
          return (
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-md font-semibold ${
                isGps
                  ? "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
                  : "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
              }`}
            >
              {isGps ? "GPS Device" : "SIM"}
            </span>
          );
        },
      },
      ...(filterType !== "2"
        ? [
            {
              Header: "Device Type",
              accessor: "device_type",
              Cell: ({ row }: any) =>
                Number(row.original.tran_type) === 1
                  ? getDeviceTypeLabel(row.original.device_type)
                  : "-",
            },
          ]
        : []),
      {
        Header: "IMEI / SIM Number",
        accessor: "number",
        Cell: ({ row }: any) => (
          <span className="font-mono font-semibold text-slate-800 dark:text-slate-100 ">
            {row.original.number}
          </span>
        ),
      },
      {
        Header: "Created By",
        accessor: "Created_By",
        Cell: ({ row }: any) => row.original.Created_By || "-",
      },
      {
        Header: "Created At",
        accessor: "CREATED_AT",
        Cell: ({ row }: any) => formatDateTimeDisplay(row.original.CREATED_AT),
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
    [handleEditRow, filterType]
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
                Device Management
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Save &amp; manage GPS Device IMEI numbers and SIM numbers
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
              <Cpu className="h-3.5 w-3.5" />
              GPS Devices: {gpsCount}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
              <Smartphone className="h-3.5 w-3.5" />
              SIMs: {simCount}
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

      {/* Entry / Edit Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl bg-white p-4 shadow-md dark:bg-primary dark:bg-opacity-10"
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
            {editingUTD !== null ? `Update Record (UTD: ${editingUTD})` : "Add New Device / SIM"}
          </h2>
        
        </div>

        <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-12">
          <div className="md:col-span-2">
            <SelectSearch
              title="Type"
              name="tranType"
              options={TRAN_TYPE_OPTIONS}
              selectedValue={tranType}
              handleInputChange={(_name: string, value: string) => setTranType(value)}
              redlabel="*"
            />
          </div>

          {tranType === "1" && (
            <div className="md:col-span-2">
              <SelectSearch
                title="Device Type"
                name="deviceType"
                options={DEVICE_TYPE_OPTIONS}
                selectedValue={deviceType}
                handleInputChange={(_name: string, value: string) => setDeviceType(value)}
                redlabel="*"
              />
            </div>
          )}

          <div className="md:col-span-2">
            <Ainput
              title="Sequence No"
              type="text"
              name="sequenceNo"
              redlabel=""
              value={displayedSequenceNo}
              readOnly="true"
              handleInputChange={() => {}}
              onInput={() => {}}
              placeholder="Auto"
            />
          </div>

          <div className={tranType === "1" ? "md:col-span-3" : "md:col-span-5"}>
            <Ainput
              title={tranType === "1" ? "Device IMEI Number" : "SIM Number"}
              type="text"
              name="number"
              redlabel="*"
              value={number}
              handleInputChange={(_name: string, value: string) => setNumber(value)}
              onInput={() => {}}
              placeholder={
                tranType === "1" ? "Enter Device IMEI Number" : "Enter SIM Number"
              }
            />
          </div>

          <div className="flex gap-2 pb-0.5 md:col-span-3">
            <AButton
              type="submit"
              text={
                saving
                  ? "Saving..."
                  : editingUTD !== null
                  ? "Update"
                  : "Save"
              }
              color="save"
            />
            {editingUTD !== null && (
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

      {/* Filter Tabs + DataTable */}
      <div className="rounded-xl bg-white p-4 shadow-md dark:bg-primary dark:bg-opacity-10">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: "ALL", label: `All (${deviceList.length})` },
                { key: "1", label: `GPS Devices (${gpsCount})` },
                { key: "2", label: `SIMs (${simCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilterType(tab.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold uppercase tracking-wide transition ${
                  filterType === tab.key
                    ? "bg-primary text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

       
        </div>

        <DataTable
          columns={columns}
          data={filteredList}
          onRowDoubleClick={(row: DeviceItem) => handleEditRow(row)}
          title={`Device & SIM List (${filteredList.length})`}
          selectValue="UTD"
        />
      </div>

      <HashloaderComponent isLoading={loading || saving} />
    </div>
  );
}
