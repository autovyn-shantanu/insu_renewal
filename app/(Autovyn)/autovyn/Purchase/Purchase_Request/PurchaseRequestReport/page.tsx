"use client";
import DataTable from "@/components/Templates/reactTable";
import { useEffect, useState } from "react";
import axios from "axios";
import { useCurrentUser } from "@/app/hooks/use-current-user";
import Ainput from "@/components/atoms/Input";
import { useRouter } from "next/navigation";
import HashloaderComponent from "@/components/Templates/hashloader";
import { Button } from "@/components/ui/button";
import { FaUsers } from "react-icons/fa";
import TutorialHelpButton from "@/components/TutorialHelpButton1";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import DataTable1 from "../../../asset/AssetRequestView/approvertable";
import { useDateRange } from "@/app/hooks/use-date-range";
import SelectSearch from "@/components/atoms/Select";
import { IoCart } from "react-icons/io5";
import Image from "next/image";

export default function page() {
  const user = useCurrentUser();
  const [tabledata, setTabledata] = useState([]);

  const formatDate = (dateString: any) => {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  };

  const getStatusClass = (value: string) => {
    if (value === "REJECTED") return "border-2 border-exit";
    if (value === "APPROVED") return "border-2 border-green";
    if (value === "PENDING") return "border-2 border-yellow";
    return "";
  };

  const StatusCell = ({ value }: { value: string }) => {
    if (!value) return null;

    return (
      <div
        className={`px-2 py-1 rounded border-[3px] text-center align-right ${getStatusClass(
          value
        )}`}
      >
        {value}
      </div>
    );
  };

  const columns = [
    { Header: "SRNO", accessor: "tran_id" },
    { Header: "PR Number", accessor: "PrNumber" },
    {
      Header: "Request Date",
      accessor: "Req_Date",
      Cell: ({ value }) => formatDate(value),
    },
    { Header: "Request Raise", accessor: "Request_Raiser" },
    { Header: "Request Type", accessor: "Request_Type_Name" },
    { Header: "Department", accessor: "DepartmentName" },
    { Header: "Category", accessor: "CategoryName" },
    // { Header: "SubCategory", accessor: "SubCategoryName" },
    // { Header: "Description", accessor: "Description", },
    // { Header: "Quantity", accessor: "RealQuantity" },
    { Header: "Location", accessor: "Location" },
    { Header: "Number of Items", accessor: "Total_Items" },
    { Header: "Unit Price", accessor: "Total_Price" },
    { Header: "Status", accessor: "Status" },
  ];

  const columns2 = [
    { Header: "UTD", accessor: "UTD" },
    { Header: "Product Code", accessor: "Product_Code" },
    { Header: "Subcategory", accessor: "SubCategory" },
    { Header: "Description", accessor: "Item_Description" },
    { Header: "Quantity", accessor: "Quantity" },
    { Header: "Unit Price", accessor: "Unit_Price" },
    { Header: "Total Price", accessor: "Total_Price" },
    { Header: "Approver1 Name", accessor: "Approver1" },
    { Header: "Status1", accessor: "Appr1Status", Cell: StatusCell },
    { Header: "Approver1 Remark", accessor: "Appr1Remark" },
    { Header: "Approver2 Name", accessor: "Approver2" },
    { Header: "Status2", accessor: "Appr2Status", Cell: StatusCell },
    { Header: "Approver2 Remark", accessor: "Appr2Remark" },
    { Header: "Approver3 Name", accessor: "Approver3" },
    { Header: "Status3", accessor: "Appr3Status", Cell: StatusCell },
    { Header: "Approver3 Remark", accessor: "Appr3Remark" },
    { Header: "Final Status", accessor: "FinalStatus", Cell: StatusCell },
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

  const [isLoading, setIsLoading] = useState(false);
  const todayOneMonthBackDate = getCurrentDate(1);
  const [popupdata, setPopupdata] = useState([]);
  const [isClicked, setIsClicked] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [globalFilter, setGlobalFilter] = useState("");
  const [status, setStatus] = useState("3");
  const [filter, setFilter] = useState([]);
  const [currentDate, setCurrentDate] = useState(getCurrentDate());
  const [globalDateRange] = useDateRange();
  const [dates, setDates] = useState({
    DATE_FROM:globalDateRange?.from || todayOneMonthBackDate,
    DATE_TO:globalDateRange?.to || currentDate,
    status: 3,
  });

  const IssueOption = [
    { label: "All", value: "3" },
    { label: "Open", value: "1" },
    { label: "Close", value: "2" },
  ];

  const handleDateChange = (name: any, value: any) => {
    setDates((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  useEffect(() => {
    ShowData();
  }, []);

  const ShowData = async () => {
    console.log(dates, "date");
    setIsLoading(true);
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Asset/PurchaseRequestView`,
        {
          loc_code: user?.branch,
          dateFrom: dates?.DATE_FROM,
          dateto: dates?.DATE_TO,
        },
        {
          headers: { compcode: user?.Comp_Code },
        }
      );
      console.log(result?.data?.Result, "PurchaseReportview");
      setTabledata(result?.data?.Result);
      setFilter(filterData(result?.data.Result, status));
    } catch (error) {
      console.error("Error", error);
    } finally {
      setIsLoading(false);
    }
  };

  const [count, setCount] = useState<number>(0);

  const doubleclicked = async (row) => {
    console.log(row, "row");
    // setIsClicked(true);
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Asset/AssetRequestdtlView`,
        {
          UTD: row.tran_id,
          Location: user?.branch,
        },
        {
          headers: {
            compcode: user?.Comp_Code,
            name: user?.name,
            token: user?.email,
          },
        }
      );
      //   setIsClicked(false);
      setPopupdata(result.data);
      console.log(result, "result");
    } catch (err) {
      setIsClicked(false);

      console.log(err);
    }
    setIsDialogOpen(true);
  };

  function filterData(dataArray, status) {
    if (status == "1") {
      return dataArray.filter((item) => item.Status === "OPEN");
    } else if (status == "2") {
      // Filter where Cre_Code is not null
      return dataArray.filter((item) => item.Status === "CLOSE");
    } else {
      return dataArray
    }
  }

  const handleselectchange = (name: string, value: number) => {
    setStatus(value);
    setFilter(filterData(tabledata, value));
  };


  return (
    <div>
      <div>

        <div className="col-span-12 flex flex-col md:flex-row md:items-center md:justify-between gap-3 mt-1">
          <div className="flex gap-3 items-center">
            {/* <IoCart size={34} className="shrink-0" title="Purchase" /> */}
            <Image src="/preSalesIcon/Dashboard_Icon.svg" alt="Autovyn" width={50} height={50} className="text-white" />
            <div className="flex flex-col">
              <h1 className="font-bold text-lg sm:text-xl lg:text-2xl text-header dark:text-white uppercase">
                All Purchase Request View
              </h1>
              <h2 className="font-semibold text-sm sm:text-base lg:text-lg text-[#757575] dark:text-white">
                View and manage purchase requests with real-time approval status and details
              </h2>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 md:gap-3 w-full md:w-auto">
            <TutorialHelpButton
                moduleKey={"PURCHASE"}
                userId={user?.id}
              />
            <Button variant={"print"} onClick={() => window.history.back()} className="flex-1 sm:flex-none px-0 sm:px-8  md:px-8">
              Back
            </Button>
          </div>
        </div>


        <div className="grid grid-cols-1 md:grid-cols-12 mt-2 gap-2 md:gap-3  rounded-b p-2 md:p-4 bg-white dark:bg-black border border-borderColor dark:border-borderColor-dark shadow">
          <div className="lg:col-span-2 md:col-span-6 col-span-12 ">
            <Ainput
              title="DATE FROM"
              type="date"
              name="DATE_FROM"
              value={dates.DATE_FROM}
              handleInputChange={handleDateChange}
            />
          </div>
          <div className="lg:col-span-2 md:col-span-6 col-span-12">
            <Ainput
              title="DATE TO"
              type="date"
              name="DATE_TO"
              value={dates.DATE_TO}
              handleInputChange={handleDateChange}
            />
          </div>
          <div className="lg:col-span-2 md:col-span-6 col-span-12">
            <SelectSearch
              title={"status"}
              options={IssueOption}
              name={"status"}
              selectedValue={status}
              handleInputChange={handleselectchange}
            />
          </div>
          <div className="lg:col-span-1 md:col-span-2 lg:mt-5 mt-2 md:mt-5">
            <Button
              variant={"save"}
              className="mt-1 w-full px-8"
              color="primary"
              onClick={ShowData}
            >
              {" "}
              show{" "}
            </Button>
          </div>
        </div>


        <div className="col-span-12 mt-3">
          <DataTable
            columns={columns}
            data={filter}
            onRowDoubleClick={doubleclicked}
            filterPosition="FilterData"
            numericFilterColumns={[]}
            onRowCountChange={setCount}
            height="500px"
            // title={`Total Rows :- ${count}`}
          />
        </div>
      </div>


      <div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="w-full max-w-screen-2xl overflow-y-auto p-0 overflow-hidden
            [&_button.absolute_svg]:w-8 [&_button.absolute_svg]:font-bold    
            [&_button.absolute_svg]:h-6 [&_button_svg]:text-header [&_button_svg]:dark:text-white border dark:border-borderColor-dark">

            <div className="flex justify-between items-center px-6 py-2 bg-[#F3F8FC] dark:bg-black border-b border-borderColor dark:border-borderColor-dark">
              <h2 className="text-2xl font-bold text-[#1f3b73] dark:text-white">
                Order Details
              </h2>

            </div>

            {/* BODY */}
            <div className="bg-white dark:bg-black  xs:h-[500px] overflow-y-auto">

              <div className="rounded-lg px-6 p-2 ">
                <div className="grid grid-cols-12 ">

                  <div className=" col-span-12 w-full flex justify-end mb-3">
                    <input
                      className="border border-borderColor dark:border-borderColor-dark px-3 w-52 dark:text-white py-1.5 dark:bg-input rounded text-sm shadow focus:outline-none focus:ring ease-linear transition-all duration-150"
                      type="text"
                      value={globalFilter}
                      onChange={(e) => setGlobalFilter(e.target.value)}
                      placeholder="Search..."
                    />
                  </div>


                  <div className="col-span-12">
                    <DataTable1
                      columns={columns2}
                      selectValue="UTD"
                      data={popupdata}
                      height="100%"
                      onRowDoubleClick={() => console.log("aa")}
                      globalFilter={globalFilter}
                      setGlobalFilter={setGlobalFilter}
                    />
                  </div>
                </div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>


      <HashloaderComponent isLoading={isLoading} />
    </div>
  );
}
