"use client";
import React, { useEffect, useRef, useState } from "react";
import Ainput from "@/components/atoms/Input";
import SelectSearch from "@/components/atoms/Select";
import { Button } from "@/components/ui/button";
import DataTable from "@/components/Templates/reactTable";
import axios from "axios";
import { useCurrentUser } from "@/app/hooks/use-current-user";
import Swal from "sweetalert2";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import HashloaderComponent from "@/components/Templates/hashloader";
import { ListChecks, Wallet } from "lucide-react";
import { useDateRange } from "@/app/hooks/use-date-range";

const TravelAdvanceApproval = () => {
  const [filtereddata, setFiltereddata] = useState<any[]>([]);
  const [remark, setRemark] = useState<string | null>(null);
  const [isClicked, setIsClicked] = useState(false);
  const user = useCurrentUser();
  const { toast } = useToast();
  const [globalDateRange] = useDateRange();

  // Modal States
  const [isModalVisible1, setIsModalVisible1] = useState(false);
  const [apprData, setApprData] = useState<any[]>([]);

  const [tabledata, setTabledata] = useState<any[]>([]);
  const [selectedrowdata, setsellectedrowdata] = useState<any[]>([]);
  const [check, setCheck] = useState(true);
  const [approvalTab, setApprovalTab] = useState<"advance" | "expense">("advance");
  const hasFetchedRef = useRef(false);

  function getCurrentDate(monthsBack = 0) {
    const today = new Date();
    today.setMonth(today.getMonth() - monthsBack);
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  const [dates, setDates] = useState({
    DATE_FROM: globalDateRange?.from || getCurrentDate(1),
    DATE_TO: globalDateRange?.to || getCurrentDate(),
    status: 2, // 2: Pending, 1: Approved, 0: Rejected
  });

  const Status = [
    { value: 2, label: "Pending" },
    { value: 1, label: "Approved" },
    { value: 0, label: "Reject" },
  ];

  const formatDate = (dateString: any) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return String(dateString);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  };

  const formatCurrency = (amount: any) => {
    const num = Number(amount || 0);
    return `₹${num.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const renderApproverBadge = (name: any, stat: any) => {
    if (!name || name === "-") return <span className="text-center block">-</span>;
    const style =
      stat == 1
        ? { border: "1.5px solid #16a34a", color: "#16a34a", backgroundColor: "transparent" }
        : stat == 0
          ? { border: "1.5px solid #dc2626", color: "#dc2626", backgroundColor: "transparent" }
          : { border: "1.5px solid #d97706", color: "#d97706", backgroundColor: "transparent" };
    return (
      <div style={style} className="p-1.5 rounded text-center text-xs font-bold shadow-sm">
        {name}
      </div>
    );
  };

  const columns1 = [
    {
      Header: "SR.No",
      accessor: "sr_no",
      Cell: ({ row }: any) => <span className="font-semibold">{row.index + 1}</span>,
    },
    { Header: "Emp Code", accessor: "Emp_Code" },
    { Header: "Employee Name", accessor: "Emp_Name" },
    { Header: "Designation", accessor: "Designation" },
    {
      Header: "Travel Date",
      accessor: "Travel_Date",
      Cell: ({ value }: any) => formatDate(value),
    },
    {
      Header: "Journey From",
      accessor: "Journey_From",
      Cell: ({ value }: any) => formatDate(value),
    },
    {
      Header: "Journey To",
      accessor: "Journey_To",
      Cell: ({ value }: any) => formatDate(value),
    },
    { Header: "Travel Purpose", accessor: "Travel_Purpose" },
    {
      Header: "Journey Description",
      accessor: "Journey_Description",
      Cell: ({ value }: any) => value || "-",
    },
    { Header: "Client / Audit Location", accessor: "Client_Location" },
    {
      Header: "Advance Amount",
      accessor: "Advance_Amount",
      Cell: ({ value }: any) => (
        <span className="font-bold text-emerald-700 dark:text-emerald-400">
          {formatCurrency(value)}
        </span>
      ),
    },
    {
      Header: "Total Expenses",
      accessor: "Total_Expenses",
      Cell: ({ value }: any) => formatCurrency(value),
    },
    {
      Header: "Balance Amount",
      accessor: "Balance_Amount",
      Cell: ({ value }: any) => {
        const num = Number(value || 0);
        return (
          <span
            className={`font-bold ${
              num > 0
                ? "text-amber-600 dark:text-amber-400"
                : num < 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : ""
            }`}
          >
            {formatCurrency(num)}
          </span>
        );
      },
    },
    {
      Header: "Applied Date",
      accessor: "CREATED_AT",
      Cell: ({ value }: any) => formatDate(value),
    },
    {
      Header: "Approver 1",
      accessor: "apr1_name",
      Cell: ({ row }: any) => renderApproverBadge(row.original.apr1_name, row.original.Appr_1_Stat),
    },
    { Header: "Appr 1 Remark", accessor: "Appr_1_Rem" },
    {
      Header: "Approver 2",
      accessor: "apr2_name",
      Cell: ({ row }: any) => renderApproverBadge(row.original.apr2_name, row.original.Appr_2_Stat),
    },
    { Header: "Appr 2 Remark", accessor: "Appr_2_Rem" },
    {
      Header: "Approver 3",
      accessor: "apr3_name",
      Cell: ({ row }: any) => renderApproverBadge(row.original.apr3_name, row.original.Appr_3_Stat),
    },
    { Header: "Appr 3 Remark", accessor: "Appr_3_Rem" },
    {
      Header: "Final Status",
      accessor: "Overall_Status",
      Cell: ({ row }: any) => {
        const status =
          row.original.Overall_Status ||
          (row.original.Fin_Appr == 1
            ? "APPROVED"
            : row.original.Fin_Appr == 0
              ? "REJECTED"
              : "PENDING");
        const style =
          status === "APPROVED" || row.original.Fin_Appr == 1
            ? { border: "1.5px solid #16a34a", color: "#16a34a", backgroundColor: "transparent" }
            : status === "REJECTED" || row.original.Fin_Appr == 0
              ? { border: "1.5px solid #dc2626", color: "#dc2626", backgroundColor: "transparent" }
              : { border: "1.5px solid #d97706", color: "#d97706", backgroundColor: "transparent" };
        return (
          <span
            style={style}
            className="px-2.5 py-1 rounded text-xs font-bold shadow-sm inline-block"
          >
            {status}
          </span>
        );
      },
    },
    {
      Header: "Settlement",
      accessor: "Settlement_Status",
      Cell: ({ row }: any) => {
        if (row.original.Settlement_Status == 1) {
          return (
            <span
              style={{ border: "1.5px solid #16a34a", color: "#16a34a", backgroundColor: "transparent" }}
              className="px-2.5 py-1 rounded text-xs font-bold shadow-sm inline-block"
              title={row.original.Settlement_Remarks || ""}
            >
              SETTLED ({row.original.Settled_By || "-"})
            </span>
          );
        }
        if (row.original.Fin_Appr == 1) {
          return (
            <Button
              type="button"
              size="sm"
              variant="update"
              onClick={(e) => {
                e.stopPropagation();
                handleSettle(row.original);
              }}
              className="h-7 px-3 text-xs font-bold"
            >
              Settle
            </Button>
          );
        }
        return <span className="text-center block">-</span>;
      },
    },
  ];

  useEffect(() => {
    if (!user || hasFetchedRef.current) return;
    hasFetchedRef.current = true;
    showDataOFAPPRVL();
    showdata();
  }, [user]);

  useEffect(() => {
    if (!user?.EMPCODE || !hasFetchedRef.current) return;
    showdata();
  }, [approvalTab]);

  useEffect(() => {
    setFiltereddata(filterByStatus(tabledata, Number(dates.status)));
  }, [dates.status, tabledata]);

  const showDataOFAPPRVL = async () => {
    try {
      const response = await axios
        .get(`${process.env.NEXT_PUBLIC_URL}/Crm/approvalmatrixfindOne`, {
          params: {
            empcode: user?.EMPCODE,
            module_code: "Travel",
          },
          headers: {
            compcode: user?.Comp_Code,
          },
        })
        .catch(() => null);

      if (response?.data?.Result) {
        setApprData(response.data.Result);
      } else {
        const resp2 = await axios
          .get(`${process.env.NEXT_PUBLIC_URL}/Crm/GetApprList`, {
            params: {
              Empcode: user?.EMPCODE,
              module: "Travel",
            },
            headers: {
              compcode: user?.Comp_Code,
            },
          })
          .catch(() => null);
        if (resp2?.data?.Result) {
          setApprData(resp2.data.Result);
        }
      }
    } catch (error) {
      console.error("Error fetching approval matrix:", error);
    }
  };

  function filterByStatus(data: any[], status: number) {
    if (status === 2) {
      return data.filter(
        (item) =>
          item.is_pending_for_me == 1 ||
          (item.status_khud_ka == null &&
            item.Fin_Appr == null &&
            (item.Current_Appr_Level === 1 || item.Appr_1_Stat !== null))
      );
    }
    if (status === 1) {
      return data.filter(
        (item) => item.Fin_Appr == 1 || (item.status_khud_ka == 1 && item.Fin_Appr == null)
      );
    }
    if (status === 0) {
      return data.filter(
        (item) =>
          (item.Fin_Appr == 0 && item.Fin_Appr !== 1) ||
          (item.status_khud_ka == 0 && item.Fin_Appr == null)
      );
    }
    return data;
  }

  const showdata = async () => {
    if (!user) return;
    setFiltereddata([]);
    setTabledata([]);
    setsellectedrowdata([]);

    setIsClicked(true);
    try {
      const viewEndpoint =
        approvalTab === "expense"
          ? `${process.env.NEXT_PUBLIC_URL}/dailytask/travelExpenseApproverView`
          : `${process.env.NEXT_PUBLIC_URL}/dailytask/travelAdvanceApproverView`;
      const result = await axios.post(
        viewEndpoint,
        {
          Appr_Code: user?.EMPCODE,
          DateFrom: dates.DATE_FROM,
          DateTo: dates.DATE_TO,
        },
        {
          headers: {
            compcode: user?.Comp_Code,
            name: user?.name,
          },
        }
      );

      const resList = result.data?.Result || [];
      setTabledata(resList);
      setFiltereddata(filterByStatus(resList, Number(dates.status)));
    } catch (err) {
      console.error("travelAdvanceApproverView error:", err);
      toast({
        title: "Error fetching travel advance approval data",
        variant: "destructive",
      });
    } finally {
      setIsClicked(false);
    }
  };

  const handleDateChange = (name: string, value: any) => {
    if (name === "status") {
      setIsClicked(true);
      setFiltereddata(filterByStatus(tabledata, Number(value)));
      setIsClicked(false);
    }
    setDates((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  const handleRemark = (_name: string, value: string) => {
    setRemark(value);
  };

  const approver = async () => {
    if (!selectedrowdata || selectedrowdata.length === 0) {
      toast({
        title: "Please select at least one travel advance request to approve",
        variant: "destructive",
      });
      return;
    }

    const confirmed = await Swal.fire({
      icon: "warning",
      title: "Approve Travel Advance(s)?",
      text: "Do you want to proceed with approving the selected travel advance request(s)?",
      confirmButtonText: "Yes, Approve",
      cancelButtonText: "Cancel",
      showCancelButton: true,
    });

    if (confirmed.isConfirmed) {
      setIsClicked(true);
      try {
        const approveEndpoint =
          approvalTab === "expense"
            ? `${process.env.NEXT_PUBLIC_URL}/dailytask/approveTravelExpense`
            : `${process.env.NEXT_PUBLIC_URL}/dailytask/approveTravelAdvance`;
        const result = await axios.post(
          approveEndpoint,
          {
            tran_id: selectedrowdata,
            Appr_Code: user?.EMPCODE,
            Remark: remark,
          },
          {
            headers: {
              compcode: user?.Comp_Code,
              name: user?.name,
            },
          }
        );

        if (result.data?.Status || result.data?.status) {
          toast({
            title: result.data?.Message || "Travel Advance(s) Approved Successfully",
            variant: "default",
          });
        }
        setsellectedrowdata([]);
        setCheck(false);
        setRemark(null);
        await showdata();
      } catch (err: any) {
        console.error("Approval error:", err);
        toast({
          title: err?.response?.data?.Message || "Error approving travel advance request(s)",
          variant: "destructive",
        });
      } finally {
        setIsClicked(false);
      }
    }
  };

  const reject = async () => {
    if (!selectedrowdata || selectedrowdata.length === 0) {
      toast({
        title: "Please select at least one travel advance request to reject",
        variant: "destructive",
      });
      return;
    }

    const confirmed = await Swal.fire({
      icon: "warning",
      title: "Reject Travel Advance(s)?",
      text: "Are you sure you want to reject the selected travel advance request(s)?",
      confirmButtonText: "Yes, Reject",
      cancelButtonText: "Cancel",
      showCancelButton: true,
    });

    if (confirmed.isConfirmed) {
      setIsClicked(true);
      try {
        const rejectEndpoint =
          approvalTab === "expense"
            ? `${process.env.NEXT_PUBLIC_URL}/dailytask/rejectTravelExpense`
            : `${process.env.NEXT_PUBLIC_URL}/dailytask/rejectTravelAdvance`;
        const result = await axios.post(
          rejectEndpoint,
          {
            tran_id: selectedrowdata,
            Appr_Code: user?.EMPCODE,
            Remark: remark,
          },
          {
            headers: {
              compcode: user?.Comp_Code,
              name: user?.name,
            },
          }
        );

        if (result.data?.Status || result.data?.status) {
          toast({
            title: result.data?.Message || "Travel Advance(s) Rejected Successfully",
            variant: "default",
          });
        }
        setsellectedrowdata([]);
        setCheck(false);
        setRemark(null);
        await showdata();
      } catch (err: any) {
        console.error("Rejection error:", err);
        toast({
          title: err?.response?.data?.Message || "Error rejecting travel advance request(s)",
          variant: "destructive",
        });
      } finally {
        setIsClicked(false);
      }
    }
  };

  const handleSettle = async (row: any) => {
    const bal = Number(row?.Balance_Amount || 0);
    const balText =
      bal > 0
        ? `Payable to Company: ${formatCurrency(bal)}`
        : bal < 0
          ? `Company Owes Employee: ${formatCurrency(Math.abs(bal))}`
          : "Balance: ₹0.00";

    const result = await Swal.fire({
      icon: "question",
      title: "Settle Travel Advance?",
      html: `<div style="font-size:13px;line-height:1.6">
        <b>${row?.Emp_Name || row?.Emp_Code}</b><br/>
        Advance: <b>${formatCurrency(row?.Advance_Amount)}</b> | Expenses: <b>${formatCurrency(row?.Total_Expenses)}</b><br/>
        <b>${balText}</b>
      </div>`,
      input: "text",
      inputLabel: "Settlement Remarks",
      inputPlaceholder: "e.g., Cash received / Paid via bank",
      showCancelButton: true,
      confirmButtonText: "Yes, Settle",
      cancelButtonText: "Cancel",
    });

    if (!result.isConfirmed) return;

    setIsClicked(true);
    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/dailytask/settleTravelAdvance`,
        {
          UTD: row.UTD,
          Settled_By: user?.EMPCODE || user?.name,
          Settlement_Remarks: result.value || "",
        },
        {
          headers: {
            compcode: user?.Comp_Code,
            name: user?.name,
          },
        }
      );

      if (response.data?.Status) {
        toast({
          title: response.data?.Message || "Travel Advance Settled Successfully",
          variant: "default",
        });
        await showdata();
      } else {
        toast({
          title: response.data?.Message || "Failed to settle travel advance",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      console.error("Settlement error:", err);
      toast({
        title: err?.response?.data?.Message || "Error settling travel advance",
        variant: "destructive",
      });
    } finally {
      setIsClicked(false);
    }
  };

  const expenseColumns = [
    {
      Header: "SR.No",
      accessor: "sr_no",
      Cell: ({ row }: any) => <span className="font-semibold">{row.index + 1}</span>,
    },
    { Header: "Emp Code", accessor: "Emp_Code" },
    { Header: "Employee Name", accessor: "Emp_Name" },
    { Header: "Designation", accessor: "Designation" },
    {
      Header: "Expense Date",
      accessor: "Expense_Date",
      Cell: ({ value }: any) => formatDate(value),
    },
    { Header: "Expense Type", accessor: "Expense_Category" },
    {
      Header: "Amount",
      accessor: "Expense_Amount",
      Cell: ({ value }: any) => <span className="font-semibold">{formatCurrency(value)}</span>,
    },
    {
      Header: "Bill Image",
      id: "bill_image",
      Cell: ({ row }: any) => {
        const billPath = row.original?.Bill_Path;
        if (!billPath) return <span>-</span>;
        const url = `${process.env.NEXT_PUBLIC_imagepath || "https://erp.autovyn.com/backend/fetch?filePath="}${encodeURIComponent(billPath)}`;
        return (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="text-xs font-semibold text-primary underline"
          >
            View Bill
          </a>
        );
      },
    },
    {
      Header: "Approver 1",
      accessor: "apr1_name",
      Cell: ({ row }: any) => renderApproverBadge(row.original.apr1_name, row.original.Appr_1_Stat),
    },
    {
      Header: "Approver 2",
      accessor: "apr2_name",
      Cell: ({ row }: any) => renderApproverBadge(row.original.apr2_name, row.original.Appr_2_Stat),
    },
    {
      Header: "Approver 3",
      accessor: "apr3_name",
      Cell: ({ row }: any) => renderApproverBadge(row.original.apr3_name, row.original.Appr_3_Stat),
    },
    { Header: "Remarks", accessor: "Remarks" },
  ];

  const doubleclicked = (_row: any) => {};

  return (
    <div>
      <div>
        {/* Header Banner */}
        <div className="flex gap-2 mb-2 px-2">
          <Button
            type="button"
            variant={approvalTab === "advance" ? "default" : "outline"}
            onClick={() => {
              setApprovalTab("advance");
              setsellectedrowdata([]);
              setTabledata([]);
              setFiltereddata([]);
            }}
          >
            Travel Advance Approval
          </Button>
          <Button
            type="button"
            variant={approvalTab === "expense" ? "default" : "outline"}
            onClick={() => {
              setApprovalTab("expense");
              setsellectedrowdata([]);
              setTabledata([]);
              setFiltereddata([]);
            }}
          >
            Travel Expense Approval
          </Button>
        </div>
        <div className="col-span-12 rounded-t bg-header dark:bg-black px-3 sm:px-6 py-2.5 border dark:border-borderColor-dark">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-4">
            <h1 className="font-bold text-xs sm:text-sm md:text-base lg:text-lg text-white dark:text-[#37a9dd] flex items-center gap-x-2 sm:gap-x-3 uppercase">
              <Wallet size={20} className="text-white shrink-0 sm:w-6 sm:h-6" />
              <span>EMPLOYEE TRAVEL ADVANCE APPROVAL GRID</span>
            </h1>
            <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
              <Button
                variant="update"
                title="View Approval Matrix"
                onClick={() => setIsModalVisible1(true)}
                className="h-8 px-2.5"
              >
                <ListChecks size={16} />
              </Button>
              <Button
                variant="print"
                onClick={() => window.history.back()}
                className="h-8 px-3 text-xs sm:text-sm"
              >
                Back
              </Button>
            </div>
          </div>
        </div>

        {/* Filter Controls */}
        <div
          className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-3 rounded-b p-3 sm:p-4 mt-3 bg-white dark:bg-black border border-[#b5bfcb] dark:border-[#D0D5DD] shadow"
          id="pdfContent"
        >
          <div className="col-span-1 sm:col-span-1 md:col-span-3">
            <Ainput
              title="DATE FROM"
              type="date"
              name="DATE_FROM"
              redlabel=""
              value={dates.DATE_FROM}
              handleInputChange={handleDateChange}
              onInput={() => {}}
            />
          </div>

          <div className="col-span-1 sm:col-span-1 md:col-span-3">
            <Ainput
              title="DATE TO"
              type="date"
              name="DATE_TO"
              redlabel=""
              value={dates.DATE_TO}
              handleInputChange={handleDateChange}
              onInput={() => {}}
            />
          </div>

          <div className="col-span-1 sm:col-span-1 md:col-span-4">
            <SelectSearch
              title="Status"
              options={Status}
              name="status"
              handleInputChange={handleDateChange}
              selectedValue={dates.status?.toString()}
            />
          </div>

          <div className="col-span-1 sm:col-span-1 md:col-span-2 flex items-end">
            <Button
              onClick={showdata}
              variant={"save"}
              className="w-full h-9 font-bold text-xs sm:text-sm"
            >
              Show
            </Button>
          </div>
        </div>

        {/* Table Content */}
        <div className="w-full p-2 sm:p-4 mt-3 bg-white dark:bg-black border border-[#b5bfcb] dark:border-[#D0D5DD] shadow rounded">
          <DataTable
            status={dates.status}
            columns={approvalTab === "expense" ? expenseColumns : columns1}
            check={check}
            selectValue="UTD"
            data={filtereddata}
            setsellectedrowdata={setsellectedrowdata}
            height="400px"
            texta="Approve"
            textr="Reject"
            onRowDoubleClick={doubleclicked}
            handlereject={reject}
            handleapprove={approver}
            remark={remark}
            handleRemark={handleRemark}
          />
        </div>

        {/* Approver Matrix Modal */}
        <Dialog open={isModalVisible1} onOpenChange={setIsModalVisible1}>
          <DialogContent className="w-[95vw] max-w-2xl max-h-[85vh] overflow-y-auto p-3 sm:p-6">
            <DialogHeader>
              <DialogTitle className="text-sm sm:text-base font-semibold">
                Travel Advance Approval List
              </DialogTitle>
              <DialogDescription asChild>
                <div className="mt-3 max-h-[350px] overflow-x-auto overflow-y-auto">
                  {apprData.length === 0 ? (
                    <div className="text-center text-gray-500 py-10 text-xs sm:text-sm">
                      No Approver Matrix Configured for Travel
                    </div>
                  ) : (
                    <div className="border rounded-lg overflow-x-auto">
                      <table className="w-full border text-xs min-w-[500px]">
                        <thead>
                          <tr className="bg-gray-100 text-left font-bold">
                            <th className="p-2 border">Approver 1A</th>
                            <th className="p-2 border">Approver 1B</th>
                            <th className="p-2 border">Approver 2A</th>
                            <th className="p-2 border">Approver 2B</th>
                            <th className="p-2 border">Approver 3A</th>
                            <th className="p-2 border">Approver 3B</th>
                          </tr>
                        </thead>
                        <tbody>
                          {apprData.map((item, index) => (
                            <tr key={index} className="hover:bg-blue-50">
                              <td className="border p-2">{item.approver1_A || "-"}</td>
                              <td className="border p-2">{item.approver1_B || "-"}</td>
                              <td className="border p-2">{item.approver2_A || "-"}</td>
                              <td className="border p-2">{item.approver2_B || "-"}</td>
                              <td className="border p-2">{item.approver3_A || "-"}</td>
                              <td className="border p-2">{item.approver3_B || "-"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </DialogDescription>
            </DialogHeader>
          </DialogContent>
        </Dialog>

        <HashloaderComponent isLoading={isClicked} />
      </div>
    </div>
  );
};

export default TravelAdvanceApproval;

