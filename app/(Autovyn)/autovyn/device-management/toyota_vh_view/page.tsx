"use client";

import DataTable from "@/components/Templates/reactTable";
import { Button } from "@/components/ui/button";
import Ainput from "@/components/atoms/Input";
import { Database } from "lucide-react";
import React, { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import HashloaderComponent from "@/components/Templates/hashloader";
import { useCurrentUser } from "@/app/hooks/use-current-user";

function getTodayISO(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getOneMonthAgoISO(): string {
  const d = new Date();
  d.setMonth(d.getMonth() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function ToyotaVhView() {
  const user = useCurrentUser();

  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [dateFrom, setDateFrom] = useState<string>(getOneMonthAgoISO());
  const [dateTo, setDateTo] = useState<string>(getTodayISO());
  const hasFetchedRef = useRef(false);

  const columns = [
    { Header: "UTD", accessor: "UTD" },
    { Header: "Category", accessor: "Category" },
    { Header: "RSBU", accessor: "RSBU" },
    { Header: "Dealer Group", accessor: "Dealer_Group" },
    { Header: "Dealer", accessor: "Dealer" },
    { Header: "Dealer Outlet Name", accessor: "Dealer_Outlet_Name" },
    { Header: "Dealer State", accessor: "Dealer_State" },
    { Header: "Dealer City", accessor: "Dealer_City" },
    { Header: "Model", accessor: "Model" },
    { Header: "Suffix", accessor: "Suffix" },
    { Header: "E.Color", accessor: "E_Color" },
    { Header: "Vehicle Dealer Code", accessor: "Vehicle_Dealer_Code" },
    { Header: "VIN No", accessor: "VIN_No" },
    { Header: "Assignment Date", accessor: "Assignment_Date" },
    { Header: "WDDP Date", accessor: "WDDP_Date" },
    { Header: "Yardout Date", accessor: "Yardout_Date" },
    { Header: "Arrival Date", accessor: "Arrival_Date" },
    { Header: "Stk Ageing", accessor: "Stk_Ageing" },
    { Header: "CO Number / Qty", accessor: "CO_Number_Quantity" },
    { Header: "Customer Name", accessor: "Customer_Name" },
    { Header: "Contact No", accessor: "Contact_No" },
    { Header: "Booking Date", accessor: "Booking_Date" },
    { Header: "Required Date", accessor: "Required_Date" },
    { Header: "CO Ageing", accessor: "CO_Ageing" },
    { Header: "Match Date", accessor: "Match_Date" },
    { Header: "Finance Status", accessor: "Finance_Status" },
    { Header: "Stock Status", accessor: "Stock_Status" },
    { Header: "Status of Delivery", accessor: "Status_of_Delivery" },
    { Header: "Team Leader", accessor: "Team_Leader" },
    { Header: "Sales Officer", accessor: "Sales_Officer" },
    { Header: "Deposit", accessor: "Deposit" },
    { Header: "Order ID", accessor: "ORDER_ID" },
    { Header: "Allocation / VIN No", accessor: "ALLOCATION_VIN_NO" },
    { Header: "Waiting Period", accessor: "WAITING_PERIOD" },
  ];

  const getToyotaMatchingData = useCallback(async (fromVal?: string, toVal?: string) => {
    if (!user?.Comp_Code) return;
    try {
      setLoading(true);

      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Crm/viewToyotaMatchingData`,
        {
          dateFrom: fromVal !== undefined ? fromVal : dateFrom,
          dateTo: toVal !== undefined ? toVal : dateTo,
        },
        {
          headers: {
            accept: "application/json",
            compcode: user?.Comp_Code,
            name: user?.name,
            "Content-Type": "application/json",
          },
        }
      );

      if (res.data?.Status) {
        setData(Array.isArray(res.data.Data) ? res.data.Data : []);
      } else {
        setData([]);
      }
    } catch (error) {
      console.error("Toyota Matching View Fetch Error:", error);
    } finally {
      setLoading(false);
    }
  }, [user, dateFrom, dateTo]);

  useEffect(() => {
    if (!user?.Comp_Code || hasFetchedRef.current) return;
    hasFetchedRef.current = true;
    getToyotaMatchingData();
  }, [user, getToyotaMatchingData]);

  return (
    <div className="p-4 grid gap-4">
      {/* HEADER */}
      <div className="bg-header flex items-center justify-between rounded-sm px-4 py-2">
        <div className="flex items-center gap-2 text-white font-bold">
          <Database className="h-5 w-5" />
          <h1 className="text-xl">Toyota Vehicle Matching View</h1>
        </div>

        <div className="flex gap-2">
          <Button variant="save" size="sm" onClick={() => getToyotaMatchingData()}>
            Refresh
          </Button>
          <Button
            variant="print"
            size="sm"
            onClick={() => window.history.back()}
          >
            Back
          </Button>
        </div>
      </div>

      {/* DATE FILTER */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end rounded-sm bg-white dark:bg-black p-3 shadow">
        <div className="sm:col-span-3">
          <Ainput
            title="Date From"
            type="date"
            name="dateFrom"
            redlabel=""
            value={dateFrom}
            handleInputChange={(_name: string, value: string) => setDateFrom(value)}
            onInput={() => {}}
          />
        </div>
        <div className="sm:col-span-3">
          <Ainput
            title="Date To"
            type="date"
            name="dateTo"
            redlabel=""
            value={dateTo}
            handleInputChange={(_name: string, value: string) => setDateTo(value)}
            onInput={() => {}}
          />
        </div>
        <div className="sm:col-span-4 flex gap-2 pb-0.5">
          <Button variant="save" size="sm" onClick={() => getToyotaMatchingData()}>
            Show
          </Button>
          {(dateFrom || dateTo) && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setDateFrom("");
                setDateTo("");
                getToyotaMatchingData("", "");
              }}
            >
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* TABLE */}
      <DataTable
        title={
          loading
            ? "Loading..."
            : `Toyota Vehicle Matching List (${data.length})`
        }
        columns={columns}
        data={data}
        selectValue="UTD"
        height={450}
        onRowClick={() => {}}
        onRowDoubleClick={() => {}}
        filterPosition="FilterData"
        enableColumnFilters={true}
      />
      <HashloaderComponent isLoading={loading} />
    </div>
  );
}

