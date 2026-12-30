"use client";
import React, { useEffect, useState } from "react";
import Ainput from "@/components/atoms/Input";
import SelectSearch from "@/components/atoms/Select";
import { Button } from "@/components/ui/button";
import DataTable from "@/components/Templates/reactTable";
import axios from "axios";
import { useCurrentUser } from "@/app/hooks/use-current-user";
import { FaUsers } from "react-icons/fa";
import { useToast } from "@/components/ui/use-toast";
import { useRouter } from "next/navigation";
import HashloaderComponent from "@/components/Templates/hashloader";
import { useDateRange } from "@/app/hooks/use-date-range";
import TutorialHelpButton from "@/components/TutorialHelpButton1";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { IoCart } from "react-icons/io5";
import Image from "next/image";

const Approver2 = () => {
  const [isClicked, setIsClicked] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [popupdata, setPopupdata] = useState([]);
  const [isRateDialogOpen, setIsRateDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [rateContractData, setRateContractData] = useState<any>({
    summary: {
      vendorsRegistered: 0,
      lowestContractRate: 0,
      timesPurchased: 0,
      lowestPaid: 0,
      highestPaid: 0,
      lastBought: null,
    },
    rateContracts: [],
    purchaseHistory: [],
  });
  const [dialogSearch, setDialogSearch] = useState("");
  const user = useCurrentUser();
  const { toast } = useToast();
  const Router = useRouter();
  const [tabledata, setTabledata] = useState([]);
  const columns1 = [
    { Header: "Srno", accessor: "UTD" },
    { Header: "Asset Name", accessor: "Name" },
    { Header: "Item Serial No ", accessor: "Model" },
    {
      Header: "Rate Contract",
      accessor: "RateContract",
      Cell: ({ row }: any) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openRateContractDialog(row.original);
          }}
          style={{ backgroundColor: "#1e40af" }}
          className="text-xs text-white font-medium px-3 py-1.5 rounded-md whitespace-nowrap hover:opacity-90 transition"
        >
          Rate Contract
        </button>
      ),
    },
    { Header: "Category Name", accessor: "Category_Name" },
    { Header: "Subcategory Name", accessor: "Subcategory_Name" },
    { Header: "HSN Code", accessor: "Asset_Nature" },
    { Header: "Item Type", accessor: "ITEM_TYPE_NAME" },
    { Header: "UOM", accessor: "UOM1Name" },
    { Header: "Purchase Rate", accessor: "Unit_Rate" },
  ];

  function getCurrentDate(monthsBack = 0) {
    const today = new Date();
    today.setMonth(today.getMonth() - monthsBack);
    const year = today.getFullYear();
    let month = today.getMonth() + 1;
    let day = today.getDate();
    if (month < 10) {
      month = "0" + month;
    }
    if (day < 10) {
      day = "0" + day;
    }
    return `${year}-${month}-${day}`;
  }

  function getDateOneMonthAgo() {
    const currentDate = new Date();
    currentDate.setMonth(currentDate.getMonth() - 1); // Subtract one month
    return currentDate.toISOString().split("T")[0];
  }
  const [currentDate, setCurrentDate] = useState(getCurrentDate());

  const [dateRange, setDateRange] = useDateRange();
  const [globalDateRange] = useDateRange();

  const [dates, setDates] = useState({
    DATE_FROM: globalDateRange?.from || dateRange.from || getDateOneMonthAgo(),
    DATE_TO: globalDateRange?.to || dateRange.to || currentDate,
    branch: user?.branch,
    status: 0,
  });
  const [selectedrowdata, setsellectedrowdata] = useState([]);
  const [branch, setBranch] = useState([]);
  const [check, setCheck] = useState(true);
  const handleDateChange = (name: any, value: any) => {
    setDates((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  const router = useRouter();
  const doubleclicked = async (row) => {
    router.push(`/autovyn/Purchase/Masters/ItemMaster?UTD=${row.UTD}`)
  };

  const openRateContractDialog = async (item: any) => {
    setSelectedItem(item);
    setDialogSearch("");
    setIsRateDialogOpen(true);
    setIsClicked(true);
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Purchase/getItemRateContractDetails`,
        {
          item_code: item?.UTD,
          multi_loc: user?.branch,
        },
        {
          headers: {
            compcode: user?.Comp_Code,
            name: user?.name,
          },
        }
      );
      if (result.data?.Status && result.data?.Result) {
        setRateContractData(result.data.Result);
      } else {
        setRateContractData({
          summary: {
            vendorsRegistered: 0,
            lowestContractRate: 0,
            timesPurchased: 0,
            lowestPaid: 0,
            highestPaid: 0,
            lastBought: null,
          },
          rateContracts: [],
          purchaseHistory: [],
        });
      }
    } catch (err) {
      console.error(err);
      toast({
        title: "Failed to fetch rate contract details",
        variant: "destructive",
      });
    } finally {
      setIsClicked(false);
    }
  };

  const formatDisplayDate = (dateStr: any) => {
    if (!dateStr) return "—";
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleDateString("en-GB");
  };

  const rateContractColumns = [
    {
      Header: "Vendor",
      accessor: "vendor_name",
      Cell: ({ row }: any) => {
        const rc = row.original;
        const rate = Number(rc.rate || 0);
        const disc = Number(rc.disc || 0);
        const netRate = rate - (rate * disc) / 100;
        const isCheapest =
          netRate > 0 &&
          netRate === Number(rateContractData?.summary?.lowestContractRate);
        return (
          <div>
            <div className="flex items-center gap-2 font-semibold text-slate-800 dark:text-white">
              <span>{rc.vendor_name || "—"}</span>
              {isCheapest && (
                <span
                  style={{ backgroundColor: "#dcfce7", color: "#15803d" }}
                  className="px-2 py-0.5 text-[11px] rounded-full font-semibold"
                >
                  • Cheapest
                </span>
              )}
            </div>
            <div className="text-xs text-slate-400">{rc.vendor_code || ""}</div>
          </div>
        );
      },
    },
    {
      Header: "Status",
      accessor: "status",
      Cell: ({ row }: any) => {
        const status = row.original.status;
        const isActive = String(status || "").toUpperCase() === "ACTIVE";
        return (
          <span
            style={
              isActive
                ? { backgroundColor: "#dcfce7", color: "#15803d" }
                : { backgroundColor: "#fef3c7", color: "#b45309" }
            }
            className="px-2.5 py-0.5 text-xs rounded-full font-medium inline-block"
          >
            • {status || "—"}
          </span>
        );
      },
    },
    { Header: "Rate", accessor: "rate" },
    { Header: "Disc %", accessor: "disc" },
    {
      Header: "Net Rate",
      accessor: "net_rate",
      Cell: ({ row }: any) => {
        const rc = row.original;
        const rate = Number(rc.rate || 0);
        const disc = Number(rc.disc || 0);
        const netRate = rate - (rate * disc) / 100;
        const isCheapest =
          netRate > 0 &&
          netRate === Number(rateContractData?.summary?.lowestContractRate);
        return (
          <span
            style={
              isCheapest
                ? { backgroundColor: "#ecfdf5", color: "#15803d", padding: "4px 8px", borderRadius: "6px" }
                : undefined
            }
            className="font-bold"
          >
            {netRate}
          </span>
        );
      },
    },
    { Header: "GST %", accessor: "gst" },
    { Header: "MOQ", accessor: "moq" },
    {
      Header: "Lead Time",
      accessor: "lead_days",
      Cell: ({ row }: any) =>
        row.original.lead_days ? `${row.original.lead_days} days` : "—",
    },
    {
      Header: "Valid Till",
      accessor: "rc_to",
      Cell: ({ row }: any) => formatDisplayDate(row.original.rc_to),
    },
    {
      Header: "Reorder",
      accessor: "reorder",
      Cell: () => "—",
    },
  ];

  const purchaseHistoryColumns = [
    {
      Header: "#",
      accessor: "PO_TRAN_ID",
      Cell: ({ row }: any) => row.index + 1,
    },
    {
      Header: "Date",
      accessor: "PO_DATE",
      Cell: ({ row }: any) => formatDisplayDate(row.original.PO_DATE),
    },
    {
      Header: "PO No.",
      accessor: "PO_NO",
      Cell: ({ row }: any) => (
        <span className="text-blue-600 underline">{row.original.PO_NO || "—"}</span>
      ),
    },
    { Header: "Vendor", accessor: "VENDOR_NAME" },
    {
      Header: "Qty",
      accessor: "QTY",
      Cell: ({ row }: any) => `${row.original.QTY} ${row.original.UNIT || ""}`,
    },
    {
      Header: "Rate (₹)",
      accessor: "RATE",
      Cell: ({ row }: any) => {
        const rate = Number(row.original.RATE || 0);
        const isLowest =
          rate > 0 && rate === Number(rateContractData?.summary?.lowestPaid);
        const isHighest =
          rate > 0 && rate === Number(rateContractData?.summary?.highestPaid);
        return (
          <span
            style={
              isLowest
                ? { backgroundColor: "#ecfdf5", color: "#15803d", padding: "4px 8px", borderRadius: "6px" }
                : isHighest
                  ? { backgroundColor: "#fef2f2", color: "#b91c1c", padding: "4px 8px", borderRadius: "6px" }
                  : undefined
            }
            className="font-bold"
          >
            {rate}
          </span>
        );
      },
    },
    {
      Header: "Status",
      accessor: "DOC_STATUS",
      Cell: ({ row }: any) => {
        const isPartial = row.original.DOC_STATUS == 2;
        return (
          <span
            style={
              isPartial
                ? { backgroundColor: "#fef3c7", color: "#b45309" }
                : { backgroundColor: "#dcfce7", color: "#15803d" }
            }
            className="px-2.5 py-0.5 text-xs rounded-full font-medium inline-block"
          >
            • {isPartial ? "Partially Received" : "Closed"}
          </span>
        );
      },
    },
  ];

  const filteredRateContracts = (rateContractData?.rateContracts || []).filter(
    (r: any) => {
      if (!dialogSearch.trim()) return true;
      const q = dialogSearch.toLowerCase();
      return (
        String(r.vendor_name || "").toLowerCase().includes(q) ||
        String(r.vendor_code || "").toLowerCase().includes(q)
      );
    }
  );

  const filteredPurchaseHistory = (rateContractData?.purchaseHistory || []).filter(
    (p: any) => {
      if (!dialogSearch.trim()) return true;
      const q = dialogSearch.toLowerCase();
      return (
        String(p.VENDOR_NAME || "").toLowerCase().includes(q) ||
        String(p.PO_NO || "").toLowerCase().includes(q)
      );
    }
  );

  const api = async () => {
    setIsClicked(true);
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/purchase/payout`,
        {
          dateFrom: dates.DATE_FROM,
          dateto: dates.DATE_TO,
          multi_loc: user?.branch,
        },
        {
          headers: {
            compcode: user?.Comp_Code, name: user?.name,
            token: user?.email,
          },
        }
      );
      setBranch(result.data.branch);
      setIsClicked(false);
    } catch (err) {
      console.log(err);
    }
    //show branch
  };
  useEffect(() => {
    api();
    showdata();
  }, []);

  const showdata = async () => {
    setTabledata([]);
    setIsClicked(true);
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/purchase/ViewProductforPurchase`,
        {
          dateFrom: dates.DATE_FROM,
          dateto: dates.DATE_TO,
        },
        {
          headers: {
            compcode: user?.Comp_Code, name: user?.name,
          },
        }
      );
      setTabledata(result.data.result);
      setIsClicked(false);
    } catch (err) {
      console.log(err);
      setIsClicked(false);
    }
  };

  return (
    <div className="w-full overflow-x-hidden">
      <div className="w-full min-w-0">

        <div className="col-span-12 flex flex-col md:flex-row md:items-center md:justify-between gap-3 mt-1">
          <div className="flex gap-3 items-center">
            <Image src="/Purchase/Item_Master_View.svg" alt="Autovyn" width={60} height={60} className="text-white" />
            <div className="flex flex-col">
              <h1 className="font-bold text-lg sm:text-xl lg:text-2xl text-header dark:text-white uppercase">
                ITEM MASTER VIEW
              </h1>

              <h2 className="font-semibold text-sm sm:text-base lg:text-lg text-[#757575] dark:text-white">
                Monitor and manage item master purchase records
              </h2>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 md:gap-3 w-full md:w-auto">
            <TutorialHelpButton
              moduleKey={"PURCHASE"}
              userId={user?.id}
            />
            <Button variant={"print"} onClick={() => history.back()} className="flex-1 sm:flex-none px-0 sm:px-8  md:px-8">
              Back
            </Button>
          </div>
        </div>


        <div
          className="grid grid-cols-1 md:grid-cols-12  mt-2 gap-2 md:gap-3  rounded-b p-2 md:p-4 bg-white dark:bg-black border border-borderColor dark:border-borderColor-dark shadow"
          id="pdfContent"
        >
          <div className="md:col-span-3">
            <Ainput
              title="DATE FROM"
              type="date"
              name="DATE_FROM"
              value={dates.DATE_FROM}
              handleInputChange={handleDateChange}
            />
          </div>
          <div className="md:col-span-3">
            <Ainput
              title="DATE TO"
              type="date"
              name="DATE_TO"
              value={dates.DATE_TO}
              handleInputChange={handleDateChange}
            />
          </div>

          <div className="md:col-span-2 mt-6">
            <Button onClick={showdata} variant={"save"} className="px-8">
              Show
            </Button>
          </div>

        </div>
        <div className="item-master-table-wrap md:col-span-12 mt-2 min-w-0 w-full overflow-hidden">
          <style jsx global>{`
            .item-master-table-wrap table thead:nth-of-type(2) {
              top: 48px !important;
            }
          `}</style>
          <DataTable
            status={dates.status}
            columns={columns1}
            check={check}
            selectValue="UTD"
            data={tabledata}
            setsellectedrowdata={setsellectedrowdata}
            height="500px"
            texta="Approve"
            textr="Reject"
            onRowDoubleClick={doubleclicked}
            filterPosition="FilterData"
            numericFilterColumns={[]}
          />
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="w-full dark:bg-primaryop bg-off max-w-screen-lg xs:h-[500px]">
            <DialogHeader>
              <DialogTitle>Order Details</DialogTitle>
              <hr className="bg-body-color" />
              <DialogDescription>
                <div className="grid grid-cols-12 w-full h-full text-xs lg:text-sm items-start overflow-auto">
                  <table className="col-span-12 table-auto w-full uppercase text-xs font-bold shadow rounded-lg">
                    <thead className="sticky top-0 z-10 border-b border-body-color h-6 bg-white dark:bg-primary dark:bg-opacity-10 text-black dark:text-white">
                      <tr className="border-b border-body-color">
                        <th className="border text-xs text-left px-2 py-3 text-ellipsis whitespace-nowrap">
                          Serial No.
                        </th>
                        <th className="border text-xs text-left px-2 py-3 text-ellipsis whitespace-nowrap">
                          Subcategory
                        </th>
                        <th className="border text-xs text-left px-2 py-3 text-ellipsis whitespace-nowrap">
                          Asset Name
                        </th>
                        <th className="border text-xs text-left px-2 py-3 text-ellipsis whitespace-nowrap">
                          Transfer Quantity
                        </th>
                        <th className="border text-xs text-left px-2 py-3 text-ellipsis whitespace-nowrap">
                          Description
                        </th>
                        <th className="border text-xs text-left px-2 py-3 text-ellipsis whitespace-nowrap">
                          Remark
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white bg-opacity-60 dark:bg-input rounded-lg text-black dark:text-white">
                      {popupdata &&
                        popupdata?.map((Pooling, index) => (
                          <tr
                            key={index}
                            className="hover:bg-grey cursor-pointer"
                          >
                            <td className="border text-left px-2 border-body-color py-2 text-ellipsis whitespace-nowrap">
                              {Pooling.SerialNo}
                            </td>
                            <td className="border text-left px-2 border-body-color py-2 text-ellipsis whitespace-nowrap">
                              {Pooling.SubCategory}
                            </td>
                            <td className="border text-left px-2 border-body-color py-2 text-ellipsis whitespace-nowrap">
                              {Pooling.ProductName}
                            </td>
                            <td className="border text-left px-2 border-body-color py-2 text-ellipsis whitespace-nowrap">
                              {Pooling.Asset_Issue_Qty}
                            </td>
                            <td className="border text-left px-2 border-body-color py-2 text-ellipsis whitespace-nowrap">
                              {Pooling.Description}
                            </td>
                            <td className="border text-left px-2 border-body-color py-2 text-ellipsis whitespace-nowrap">
                              {Pooling.Reason}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </DialogDescription>
            </DialogHeader>
          </DialogContent>
        </Dialog>

        <Dialog open={isRateDialogOpen} onOpenChange={setIsRateDialogOpen}>
          <DialogContent className="w-full dark:bg-primaryop bg-white max-w-6xl max-h-[90vh] overflow-y-auto p-5 md:p-6 rounded-2xl border-0 shadow-2xl">
            <DialogHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsRateDialogOpen(false)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white rounded-lg shadow-sm hover:shadow transition"
                  >
                    <span>←</span> Back
                  </button>
                  <DialogTitle className="text-base md:text-lg font-bold text-slate-900 dark:text-white">
                    {selectedItem?.Name || "Item"}{" "}
                    {selectedItem?.Model ? (
                      <span className="text-sm font-normal text-slate-400">
                        · {selectedItem.Model}
                      </span>
                    ) : null}
                  </DialogTitle>
                </div>
              </div>
            </DialogHeader>

            {/* 6 Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-2">
              <div
                style={{ boxShadow: "0 0 12px rgba(0, 0, 0, 0.08)" }}
                className="p-3.5 rounded-xl bg-white dark:bg-black"
              >
                <div className="text-xs text-slate-500 font-medium">Vendors registered</div>
                <div className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                  {rateContractData?.summary?.vendorsRegistered ?? 0}
                </div>
              </div>
              <div
                style={{ boxShadow: "0 0 12px rgba(0, 0, 0, 0.08)" }}
                className="p-3.5 rounded-xl bg-white dark:bg-black"
              >
                <div className="text-xs text-slate-500 font-medium">Lowest contract rate</div>
                <div className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                  ₹{rateContractData?.summary?.lowestContractRate ?? 0}
                </div>
              </div>
              <div
                style={{ boxShadow: "0 0 12px rgba(0, 0, 0, 0.08)" }}
                className="p-3.5 rounded-xl bg-white dark:bg-black"
              >
                <div className="text-xs text-slate-500 font-medium">Times purchased</div>
                <div className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                  {rateContractData?.summary?.timesPurchased ?? 0}
                </div>
              </div>
              <div
                style={{ boxShadow: "0 0 12px rgba(0, 0, 0, 0.08)" }}
                className="p-3.5 rounded-xl bg-white dark:bg-black"
              >
                <div className="text-xs text-slate-500 font-medium">Lowest paid</div>
                <div className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                  ₹{rateContractData?.summary?.lowestPaid ?? 0}
                </div>
              </div>
              <div
                style={{ boxShadow: "0 0 12px rgba(0, 0, 0, 0.08)" }}
                className="p-3.5 rounded-xl bg-white dark:bg-black"
              >
                <div className="text-xs text-slate-500 font-medium">Highest paid</div>
                <div className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                  ₹{rateContractData?.summary?.highestPaid ?? 0}
                </div>
              </div>
              <div
                style={{ boxShadow: "0 0 12px rgba(0, 0, 0, 0.08)" }}
                className="p-3.5 rounded-xl bg-white dark:bg-black"
              >
                <div className="text-xs text-slate-500 font-medium">Last bought</div>
                <div className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                  {formatDisplayDate(rateContractData?.summary?.lastBought)}
                </div>
              </div>
            </div>

            {/* Search Bar */}
            <div className="relative mt-4">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">
                🔍
              </span>
              <Ainput
                title="Search"
                type="text"
                placeholder="search here"
                name="dialogSearch"
                value={dialogSearch}
                handleInputChange={(_name, value) => setDialogSearch(value)}
                
              />
            </div>

            {/* Table 1: Vendors registered for this item */}
            <div className="mt-5">
              <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-2 flex items-center gap-1.5">
                <span>📄</span> Vendors registered for this item (rate contract)
              </h3>
              <div className="rounded-xl overflow-hidden bg-white dark:bg-black shadow-md">
                <DataTable
                  columns={rateContractColumns}
                  data={filteredRateContracts}
                  height="240px"
                  filterPosition="FilterData"
                  numericFilterColumns={[]}
                  onRowDoubleClick={() => { }}
                />
              </div>
            </div>

            {/* Table 2: Purchase history - all vendors */}
            <div className="mt-5">
              <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-2 flex items-center gap-1.5">
                <span>🕒</span> Purchase history – all vendors{" "}
                <span className="text-xs font-normal text-slate-500">
                  (<span style={{ color: "#15803d" }}>green = lowest</span>,{" "}
                  <span style={{ color: "#b91c1c" }}>red = highest</span>)
                </span>
              </h3>
              <div className="rounded-xl overflow-hidden bg-white dark:bg-black shadow-md">
                <DataTable
                  columns={purchaseHistoryColumns}
                  data={filteredPurchaseHistory}
                  height="240px"
                  filterPosition="FilterData"
                  numericFilterColumns={[]}
                  onRowDoubleClick={() => { }}
                />
              </div>
            </div>

            <div className="flex justify-end mt-4">
              <button
                type="button"
                onClick={() => setIsRateDialogOpen(false)}
                style={{ backgroundColor: "#1e40af" }}
                className="px-6 py-2 text-sm font-medium text-white rounded-lg hover:opacity-90 transition"
              >
                Done
              </button>
            </div>
          </DialogContent>
        </Dialog>

        <HashloaderComponent isLoading={isClicked} />

      </div>
    </div>
  );
};

export default Approver2;
