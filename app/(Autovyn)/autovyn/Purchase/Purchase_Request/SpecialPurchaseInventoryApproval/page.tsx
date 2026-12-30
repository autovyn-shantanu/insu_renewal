"use client";
import React, { useEffect, useState } from "react";
import Ainput from "@/components/atoms/Input";
import SelectSearch from "@/components/atoms/Select";
import { Button } from "@/components/ui/button";
import DataTable from "../../Purchase_Order/purchaseapproval/_approverTable";
import axios from "axios";
import { useCurrentUser } from "@/app/hooks/use-current-user";
import Swal from "sweetalert2";
import { FaUsers } from "react-icons/fa";
import { useToast } from "@/components/ui/use-toast";
import HashloaderComponent from "@/components/Templates/hashloader";
import { useDateRange } from "@/app/hooks/use-date-range";
import { IoCart } from "react-icons/io5";
import Image from "next/image";

const Approver2 = ({ back }) => {

  const [remark, setRemark] = useState(null);
  const [isClicked, setIsClicked] = useState(false)
  const user = useCurrentUser();
  const { toast } = useToast();

  const Status = [
    {
      value: 2,
      label: "Pending",
    },
    {
      value: 1,
      label: "Approved",
    },
    {
      value: 0,
      label: "Reject",
    },
  ];
  const [tabledata, setTabledata] = useState([]);

  const columns1 = [
    { Header: "Srno", accessor: "tran_id" },
    {
      Header: "Order Date", accessor: "Req_Date",
      Cell: ({ value }) => {
        if (!value) return ""; // Check for null or undefined value and return empty string

        const dateObj = new Date(value);

        if (isNaN(dateObj)) return ""; // Check if the date is invalid and return empty string

        const day = dateObj.getDate();
        const month = dateObj.toLocaleString("default", { month: "long" });
        const year = dateObj.getFullYear();
        const formattedDate = `${day} ${month} ${year}`;

        return formattedDate;
      },
    },
    { Header: "PR Number", accessor: "PrNumber" },
    { Header: "Asset Category", accessor: "Asset_Name" },
    { Header: "SubCategory", accessor: "SubcategoryName" },
    { Header: "Department", accessor: "DepartmentName" },
    { Header: "Description", accessor: "Item_Description" },
    { Header: "Quantity", accessor: "Quantity" },
    { Header: "Requested Amount", accessor: "Total_price" },
    { Header: "Monthly Purchase Limit", accessor: "Purchase_Limit" },
    { Header: "Total Purchased", accessor: "Total_Purchased" },
    { Header: "Purchase Pending", accessor: "Purchase_Pending" },
    { Header: "Approved Purchase Request", accessor: "Approved_Purchase_Request" },
    { Header: "Employee Name", accessor: "EmployeeName" },
    { Header: "Requested By", accessor: "RequestedBy" },
    { Header: "Location", accessor: "branch_name" },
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
  const todayOneMonthBackDate = getCurrentDate(1);
  const [currentDate, setCurrentDate] = useState(getCurrentDate());

  const [dateRange, setDateRange] = useDateRange()
  const [dates, setDates] = useState({
    DATE_FROM: dateRange.from || getDateOneMonthAgo(),
    DATE_TO: dateRange.to || currentDate,
    branch: user?.branch,
    status: 2,
  });
  const [selectedrowdata, setsellectedrowdata] = useState([]);
  const [branch, setBranch] = useState([]);
  const [check, setCheck] = useState(true);

  const approver = async () => {
    const confirmed = await Swal.fire({
      icon: 'warning',
      title: `${selectedrowdata.length} row(s) Selected To Approve`,
      text: `This action is irreversible and cannot be undone. Do you want to proceed?`,
      confirmButtonText: 'OK',
      cancelButtonText: 'Cancel',
      showCancelButton: true,
    });

    if (confirmed.isConfirmed) {
      setCheck(true);
      //approve button
      const tran_id = selectedrowdata;
      console.log(tran_id, "tranid")
      setIsClicked(true)
      try {
        const result = await axios.post(
          `${process.env.NEXT_PUBLIC_URL}/asset/approveby2forSpecialAseetRequest`,
          {
            tran_id: tran_id,
            Appr_Code: user?.EMPCODE,
            Remark: remark,
          },
          {
            headers: {
              compcode: user?.Comp_Code, name: user?.name,
            },
          }
        );

        Swal.fire({
          icon: "success",
          title: `${selectedrowdata.length} Approved Successfully`,
          text: " ...",
        });
        setsellectedrowdata([]);
        setCheck(false);
        setRemark(null);
        setIsClicked(true)
        await showdata();
      } catch (err) {

        toast({
          title: `${err.response.data.Message}`,
          variant: "destructive",
        });
        setsellectedrowdata([]);
        setCheck(false);
        setRemark(null);
      }
      setIsClicked(false)
    }
  };
  const reject = async () => {
    const confirmed = await Swal.fire({
      icon: 'warning',
      title: `${selectedrowdata.length} row(s) Selected To Reject`,
      text: `This action is irreversible and cannot be undone. Do you want to proceed?`,
      confirmButtonText: 'OK',
      cancelButtonText: 'Cancel',
      showCancelButton: true,
    });

    if (confirmed.isConfirmed) {
      setIsClicked(true)
      //reject button
      const tran_id = selectedrowdata;
      try {
        await axios.post(
          `${process.env.NEXT_PUBLIC_URL}/asset/rejectby2forSpecialAseetRequest`,
          {
            tran_id: tran_id,
            Appr_Code: user?.EMPCODE,
            Remark: remark,
          },
          {
            headers: {
              compcode: user?.Comp_Code, name: user?.name,
            },
          }
        );
        Swal.fire({
          icon: "success",
          title: `${selectedrowdata.length} Rejected Successfully`,
          text: " ...",
        });
        setsellectedrowdata([]);
        setCheck(false);
        setRemark(null);
        await showdata();
      } catch (err) {
        console.log(err);
        toast({
          title: `${err.response.data.Message}`,
          variant: "destructive",
        });
        setCheck(false);
        setRemark(null);
      }
      setIsClicked(false)
    }

  };

  const handleDateChange = (name: any, value: any) => {
    setDates((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };
  const doubleclicked = async (row) => {
  };
  const api = async () => {
    setIsClicked(true)
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/payout/payout`,
        {
          dateFrom: dates.DATE_FROM,
          dateto: dates.DATE_TO,
          multi_loc: user?.branch,
        },
        {
          headers: {
            compcode: user?.Comp_Code, name: user?.name,
            token: user?.email
          },
        }
      );
      setBranch(result.data.branch);
      setIsClicked(false)
    } catch (err) {
      console.log(err)
    }
    //show branch
  };
  useEffect(() => {
    api();
    showdata()
  }, []);


  const showdata = async () => {
    setsellectedrowdata([])

    if (dates.branch == "") {
      toast({
        title: `Please Select Branch`,
        variant: "destructive",
      });

    } else if (dates.status == "") {
      toast({
        title: `Please Select Status`,
        variant: "destructive",
      });
    } else {
      setIsClicked(true)
      setCheck(true)

      try {
        const result = await axios.post(
          `${process.env.NEXT_PUBLIC_URL}/Asset/ViewPurchaseRequestForSpecialApproval`,
          {
            username: user?.name,
            dateFrom: dates.DATE_FROM,
            dateto: dates.DATE_TO,
            loc_code: dates?.branch,
            status: dates.status,
            Appr_Code: user?.EMPCODE,
          },
          {
            headers: {
              compcode: user?.Comp_Code, name: user?.name,
            },
          }
        );
        setTabledata(result.data);
        console.log(result.data, "result.data")
        setIsClicked(false)
        setCheck(false)

      } catch (err) {
        console.log(err);

        setCheck(false)

        setIsClicked(false)
      }
    }
  };
  const handleRemark = (name, value) => {
    setRemark(value);
  };


  return (
    <div>
      <div className="pb-1">
        
        <div className="col-span-12 flex flex-col md:flex-row md:items-center md:justify-between gap-3 mt-1">
          <div className="flex gap-3 items-center">
            {/* <IoCart size={34} className="shrink-0" title="Purchase" /> */}
             <Image src="/Purchase/Item_Master.svg" alt="Autovyn" width={60} height={60} className="text-white" />
            <div className="flex flex-col">
              <h1 className="font-bold text-lg sm:text-xl lg:text-2xl text-header dark:text-white uppercase">
                SPECIAL PURCHASE APPROVER GRID
              </h1>
              <h2 className="font-semibold text-sm sm:text-base lg:text-lg text-[#757575] dark:text-white">
                 Approve or reject special purchase requests beyond standard limits
              </h2>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 md:gap-3 w-full md:w-auto">
            <Button variant={"print"} onClick={() => window.history.back()} className="flex-1 sm:flex-none px-0 sm:px-8  md:px-8">
              Back
            </Button>
          </div>
        </div>





        <div
          className="grid grid-cols-1 md:grid-cols-12 mt-2 gap-2 md:gap-3  rounded-b p-2 md:p-4 bg-white dark:bg-black border border-borderColor dark:border-borderColor-dark shadow"
          id="pdfContent"
        >
          <div className="md:col-span-2">
            <Ainput
              title="DATE FROM"
              type="date"
              name="DATE_FROM"
              value={dates.DATE_FROM}
              handleInputChange={handleDateChange}
            />
          </div>
          <div className="md:col-span-2">
            <Ainput
              title="DATE TO"
              type="date"
              name="DATE_TO"
              value={dates.DATE_TO}
              handleInputChange={handleDateChange}
            />
          </div>
          <div className="md:col-span-3">
            <SelectSearch
              title="branch"
              options={branch}
              name={"branch"}
              handleInputChange={handleDateChange}
              selectedValue={dates.branch?.toString()}
              isSelectAll={true}
            />
          </div>
          <div className="md:col-span-3">
            <SelectSearch
              title="Status"
              options={Status}
              name="status"
              handleInputChange={handleDateChange}
              selectedValue={dates.status?.toString()}
            />
          </div>
          <div className="md:col-span-2 mt-5">
            <Button onClick={showdata} variant={"save"} className="px-8">
              Show
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-12 mt-2 ">
          <div className="col-span-12">
            <DataTable
              status={dates.status}
              columns={columns1}
              check={check}
              selectValue="tran_id"
              data={tabledata}
              setsellectedrowdata={setsellectedrowdata}
              height="500px"
              texta="Approve"
              textr="Reject"
              onRowDoubleClick={doubleclicked}
              handlereject={reject}
              handleapprove={approver}
              remark={remark}
              handleRemark={handleRemark}
              filterPosition="FilterData"
              numericFilterColumns={[]}
            />
          </div>
        </div>

        <HashloaderComponent isLoading={isClicked} />

      </div>
    </div >
  );
};

export default Approver2;
