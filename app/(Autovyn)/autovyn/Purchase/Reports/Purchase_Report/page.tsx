"use client";
import React, { useEffect, useState } from "react";
import Ainput from "@/components/atoms/Input";
import SelectSearch from "@/components/atoms/Select";
import { Button } from "@/components/ui/button";
import DataTable from "./_approverTable";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import axios from "axios";
import { useCurrentUser } from "@/app/hooks/use-current-user";
import { FaUsers } from "react-icons/fa";

import { useToast } from "@/components/ui/use-toast";
import HashloaderComponent from "@/components/Templates/hashloader";
import {
  LuClipboardCheck,
  LuTrendingDown,
  LuTrendingUp,
  LuClock,
  LuFolderOpen,
  LuClipboardX,
} from "react-icons/lu";
import { FiMinus } from "react-icons/fi";
import Eselect from "@/components/atoms/Eselect";
import FileViewer from "@/components/atoms/FileviewerBank";
import { IoCart } from "react-icons/io5";
import Image from "next/image";

const PurchaseReport = ({ isUser, isReport = false }) => {
  const [tabledata, setTabledata] = useState([]);
  // const [popupdata, setPopupdata] = useState<OrderBooking>(intialpop);
  const [loader, setloader] = useState(false);
  const [D1, setD1] = useState(0);
  const [D2, setD2] = useState(0);
  const [D3, setD3] = useState(0);
  const [D4, setD4] = useState(0);

  const [status, setStatus] = useState(3);
  const [filter, setFilter] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [Department, setDepartment] = useState([]);
  const [Assetcategory, setAssetcategory] = useState([]);
  const [branch, setBranch] = useState([]);
  const user = useCurrentUser();
  const [count, setCount] = useState<number>(0);
  useEffect(() => {
    if (isUser) {
      // showdatafortable();
    } else {
      showdataforApprvertable(dates);
    }
  }, []);

  const StatusOption = [
    {
      value: "2",
      label: "Pending",
    },
    {
      value: "1",
      label: "Approved",
    },
    {
      value: "0",
      label: "Reject",
    },
    {
      value: "3",
      label: "All",
    },
  ];
  const columns1 = [
    { Header: "PR Number", accessor: "PrNumber" },
    {
      Header: "Req Date",
      accessor: "REQ_DATE",
      Cell: ({ value }) => {
        if (!value) return "";
        const date = new Date(value);
        const day = String(date.getDate()).padStart(2, "0");
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const year = date.getFullYear();
        return `${day}-${month}-${year}`;
      },
    },
    { Header: "Category", accessor: "CategoryName" },
    { Header: "Subcategory", accessor: "SubcategoryName" },
    { Header: "Department", accessor: "Department" },
    { Header: "Location", accessor: "LocationName" },
    { Header: "Pending At", accessor: "Approval_Status" },
    { Header: "Quantity", accessor: "Quantity" },
    { Header: "Total Price", accessor: "Total_Price" },
    { Header: "Preferred quotation", accessor: "PreferedQuotationName" },
    {
      Header: "Quotation1",
      Cell: ({ row }) => {
        const { quotation1 } = row.original; // Access SMBPath directly from the row data
        return quotation1 ? (
          <div className="">
            <FileViewer
              fileLink={`https://erp.autovyn.com/backend/fetch?filePath=${quotation1}`}
            />
          </div>
        ) : null; // Don't render anything if SMBPath is missing
      },
    },
    {
      Header: "Quotation2",
      Cell: ({ row }) => {
        const { quotation2 } = row.original; // Access SMBPath directly from the row data
        return quotation2 ? (
          <div className="">
            <FileViewer
              fileLink={`https://erp.autovyn.com/backend/fetch?filePath=${quotation2}`}
            />
          </div>
        ) : null; // Don't render anything if SMBPath is missing
      },
    },
    {
      Header: "Quotation3",
      Cell: ({ row }) => {
        const { quotation3 } = row.original; // Access SMBPath directly from the row data
        return quotation3 ? (
          <div className="">
            <FileViewer
              fileLink={`https://erp.autovyn.com/backend/fetch?filePath=${quotation3}`}
            />
          </div>
        ) : null; // Don't render anything if SMBPath is missing
      },
    },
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

  const changeTableData = (value: any) => {
    console.log(value, "valuevaluevalue");
    setStatus(value); // set selected status
    setFilter(filterData(tabledata, value)); // filter table data
    setDates((prevData) => ({
      ...prevData,
      status: value,
    }));
  };
  const renderDataCard = (
    title: any,
    icon: any,
    currentValue: any,
    previousValue: any,
    color: any,
    value: any
  ) => {
    return (
      <div
        onClick={() => changeTableData(value)}
        className="cursor-pointer  col-span-12 lg:col-span-3 border border-borderColor dark:border-borderColor-dark bg-white hover:dark:bg-[#090E34] hover:bg-[#F5F5F5] dark:bg-gray-800 rounded-b shadow p-3 dark:bg-primary dark:bg-opacity-10 flex justify-center items-center gap-4"
      >
        <div className="w-3/4 ">
          <p className=" text-2xl font-semibold  uppercase  flex items-center gap-x-2 text-ellipsis whitespace-nowrap">
            {icon}
            <p className={`text-2xl text-${color}`}>{currentValue}</p>
          </p>
          <p className="hover:underline font-semibold dark:text-gray-400 uppercase text-xs flex items-center gap-x-2 text-ellipsis whitespace-nowrap">
            {title}
          </p>
        </div>
        <div className="w-1/4 flex items-center gap-x-2">
          {previousValue}
          <div></div>
        </div>
      </div>
    );
  };
  const todayOneMonthBackDate = getCurrentDate(1);
  const [currentDate, setCurrentDate] = useState(getCurrentDate());
  const [dates, setDates] = useState({
    DATE_FROM: todayOneMonthBackDate,
    DATE_TO: currentDate,
    branch: user?.branch,
    Department: "",
    status: "",
    Assetcategory: "",
    DRIVE: false,
  });

  const handleDateChange = (name: any, value: any) => {
    setDates((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  const doubleclicked = (row, index) => {
    console.log(row, "row");
  };

  useEffect(() => {
    TotalCountRequestReport();
  }, []);

  const showdataforApprvertable = async (filterParams = dates) => {
    setIsLoading(true);
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Asset/TotalRequestReport`,
        {
          dateFrom: filterParams.DATE_FROM,
          dateto: filterParams.DATE_TO,
          Department: filterParams.Department,
          branch: filterParams.branch,
          Assetcategory: filterParams.Assetcategory,
        },
        {
          headers: {
            compcode: user?.Comp_Code,
            name: user?.name,
          },
        }
      );
      setTabledata(result?.data.result);
      setFilter(filterData(result?.data.result, status));
    } catch (error) {
      console.error("Error", error);
    } finally {
      setIsLoading(false);
    }
  };

  const TotalCountRequestReport = async (filterParams = dates) => {
    setIsLoading(true);

    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Asset/TotalCountRequestReport`,
        {
          dateFrom: filterParams?.DATE_FROM,
          dateto: filterParams?.DATE_TO,
          loc_code: filterParams?.branch,
          Department: filterParams?.Department,
          Assetcategory: filterParams?.Assetcategory,
        },
        {
          headers: {
            compcode: user?.Comp_Code,
            name: user?.name,
          },
        }
      );

      console.log(result, "TotalCountRequestReport");

      setD1(result?.data.result[0]?.Total_Requests || 0);
      setD2(result?.data.result[0]?.Total_Pending || 0);
      setD3(result?.data.result[0]?.Total_Approved || 0);
      setD4(result?.data.result[0]?.Total_Rejected || 0);

    } catch (error) {
      console.error("Error", error);
    } finally {
      setIsLoading(false);
    }
  };

  function filterData(dataArray, status) {
    if (status == "1") {
      return dataArray.filter((item) => item.Fin_Appr == "1");
    } else if (status == "0") {
      // Filter where Cre_Code is not null
      return dataArray.filter((item) => item.Fin_Appr == "0");
    } else if (status == "2") {
      // Filter where Cre_Code is not null
      return dataArray.filter((item) => item.Fin_Appr == null);
    } else if (status == "3") {
      return dataArray;
    }
  }

  const handleselectchange = (name: string, value: number) => {
    setStatus(value);
    setFilter(filterData(tabledata, value));
  };

  const handleDepartmentChange = (name: string, value: string) => {
    const updated = {
      ...dates,
      [name]: value,
    };
    setDates(updated);
    showdataforApprvertable(updated);
    TotalCountRequestReport(updated);
  };

  const handleBranchChange = (name: string, value: string) => {
    const updated = {
      ...dates,
      [name]: value,
    };
    setDates(updated);
    showdataforApprvertable(updated);
    TotalCountRequestReport(updated);
  };

  const handleCategoryChange = (name: string, value: string) => {
    const updated = {
      ...dates,
      [name]: value,
    };
    setDates(updated);
    showdataforApprvertable(updated);
    TotalCountRequestReport(updated);
  };

  useEffect(() => {
    const PrNumber = async () => {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Asset/AssetRequestPoNumber`,
        {
          EmpCode: user?.EMPCODE,
        },
        {
          headers: {
            compcode: user?.Comp_Code,
            name: user?.name,
          },
        }
      );
      console.log(response, "response.data");
      setDepartment(response.data.Department);
    };
    PrNumber();
  }, []);

  useEffect(() => {
    const Fatchmodel_group_color_branch = async () => {
      try {
        const result = await axios.post(
          `${process.env.NEXT_PUBLIC_URL}/fuel/Masters`,
          {
            multi_loc: user?.branch,
          },
          {
            headers: {
              compcode: user?.Comp_Code,
              name: user?.name,
            },
          }
        );
        setBranch(result.data.branch);
      } catch (error) {
        console.error("Error fetching data:", error);
      }
    };
    Fatchmodel_group_color_branch();
  }, []);

  useEffect(() => {
    AddCategory();
  }, []);
  const AddCategory = async () => {
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Asset/PurchaseEntryAsset`,
        {},
        {
          headers: { compcode: user?.Comp_Code, name: user?.name },
        }
      );
      console.log(result.data, "result.data");
      setAssetcategory(result.data);
    } catch (error) {
      console.error("Error fetching sequence number:", error);
    }
  };



  return (
    <div>
      <div>
        <div className="col-span-12 flex flex-col md:flex-row md:items-center md:justify-between gap-3 mt-1">
          <div className="flex gap-3 items-center">
            <Image src="/preSalesIcon/allotment_approver.svg" alt="Autovyn" width={50} height={50} className="text-white" />
            <div className="flex flex-col">
              <h1 className="font-bold text-lg sm:text-xl lg:text-2xl text-header dark:text-white uppercase">
                Purchase Request Report
              </h1>
              <h2 className="font-semibold text-sm sm:text-base lg:text-lg text-[#757575] dark:text-white">
                Purchase Request Analytics
              </h2>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 md:gap-3  px-11 md:px-0">

            <Button
              className="flex-1 sm:flex-none px-0 sm:px-8  md:px-8"
              variant={"print"}
              onClick={() => window.location.reload()}
            >
              Reset
            </Button>
            <Button
              className="flex-1 sm:flex-none px-0 sm:px-8  md:px-8"
              variant={"print"}
              onClick={() => history.back()}
            >
              back
            </Button>
          </div>
        </div>

        <div
          className="grid grid-cols-12 mt-2 gap-2 md:gap-3  rounded-b p-2 md:p-4 bg-white dark:bg-black border border-borderColor dark:border-borderColor-dark shadow"
          id="pdfContent"
        >
          <div className="lg:col-span-2 md:col-span-12 col-span-12 ">
            <Ainput
              title="DATE FROM"
              type="date"
              name="DATE_FROM"
              value={dates.DATE_FROM}
              handleInputChange={handleDateChange}
            />
          </div>
          <div className="lg:col-span-2 md:col-span-12 col-span-12 ">
            <Ainput
              title="DATE TO"
              type="date"
              name="DATE_TO"
              value={dates.DATE_TO}
              handleInputChange={handleDateChange}
            />
          </div>
          <div className="lg:col-span-1 md:col-span-6 col-span-12">
            <SelectSearch
              title="Status"
              options={StatusOption}
              name="status"
              handleInputChange={handleselectchange}
              selectedValue={dates.status?.toString()}
            />
          </div>
          <div className="lg:col-span-2 md:col-span-6 col-span-12">
            <Eselect
              h={"9"}
              title={"Department"}
              name={"Department"}
              option={Department}
              handleInputChange={handleDepartmentChange}
              initialValue={dates.Department?.toString()}
            />
          </div>
          <div className="lg:col-span-2 md:col-span-6 col-span-12">
            <Eselect
              h={"9"}
              title={"Branch"}
              name={"branch"}
              option={branch}
              handleInputChange={handleBranchChange}
              initialValue={dates.branch?.toString()}
            />
          </div>
          <div className="lg:col-span-2 md:col-span-6 col-span-12">
            <Eselect
              h={"9"}
              title={"Asset Category"}
              name={"Assetcategory"}
              option={Assetcategory}
              handleInputChange={handleCategoryChange}
              initialValue={dates.Assetcategory?.toString()}
            />
          </div>
          <div className="lg:col-span-1 md:col-span-6 col-span-12 md:mt-4 sm:mt-4">
            <div className="h-full flex items-end">
              <Button
                 onClick={() => {
    showdataforApprvertable(dates);
    TotalCountRequestReport(dates);
  }}
                className="w-full"
                variant={"save"}
              >
                Show
              </Button>
            </div>
          </div>
        </div>

        {/* <div className="md:col-span-3"></div> */}
        <div className="grid grid-cols-12 gap-3 mt-2">

          {renderDataCard(
            "Total Request",
            <LuClock className="text-primary" size={24} />,
            D1,
            <FiMinus className="text-primary" size={30} />,
            "primary",
            "3"
          )}

          {renderDataCard(
            "Total PENDING",
            <LuClipboardCheck className="text-yellow" size={24} />,
            D2,
            <LuTrendingUp className="text-yellow" size={30} />,
            "yellow",
            "2"
          )}

          {renderDataCard(
            "Total Approved",
            <LuClipboardCheck className="text-save" size={24} />,
            D3,
            <LuTrendingUp className="text-save" size={30} />,
            "save",
            "1"
          )}

          {renderDataCard(
            "Total Reject",
            <LuClipboardX className="text-exit" size={24} />,
            D4,
            <LuTrendingDown className="text-exit" size={30} />,
            "exit",
            "0"
          )}

        </div>

        <div className="grid grid-cols-12">
          <div className="col-span-12  mt-2 ">
            <DataTable
              columns={columns1}
              data={filter}
              onRowDoubleClick={doubleclicked}
              key={dates.status}
              onRowCountChange={setCount}
              // title={`Total Rows :- ${count}`}
              filterPosition="FilterData"
              numericFilterColumns={[]}
            />
          </div>
        </div>

      </div >

      <HashloaderComponent isLoading={isLoading} />
    </div >
  );
};

export default PurchaseReport;
