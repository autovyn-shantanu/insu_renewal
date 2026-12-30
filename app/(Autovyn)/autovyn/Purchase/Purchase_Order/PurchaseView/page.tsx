"use client";
import React, { useEffect, useState } from "react";
import Ainput from "@/components/atoms/Input";
import SelectSearch from "@/components/atoms/Select";
import { Button } from "@/components/ui/button";
import DataTable from "@/components/Templates/reactTable";
import axios from "axios";
import { useCurrentUser } from "@/app/hooks/use-current-user";
import Swal from "sweetalert2";
import { FaUsers } from "react-icons/fa";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import { useRouter } from "next/navigation";
import HashloaderComponent from "@/components/Templates/hashloader";
import FileViewer from "@/components/atoms/FileviewerBank";
import { useDateRange } from "@/app/hooks/use-date-range";
import { IoCart } from "react-icons/io5";
import Image from "next/image";

const Approver2 = ({ back }) => {
  const [remark, setRemark] = useState(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isClicked, setIsClicked] = useState(false);
  const user = useCurrentUser();
  const { toast } = useToast();
  const Router = useRouter();



  const formatDate = (dateString: any) => {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  };


  const [tabledata, setTabledata] = useState([]);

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
    { Header: "SRNO", accessor: "SRNO" },
    { Header: "Po Number", accessor: "PoNumber" },
    { Header: "Vendor Name", accessor: "Vendor_Name" },
    { Header: "Department", accessor: "DepartmentName" },
    { Header: "Order Date", accessor: "Req_Date", Cell: ({ value }) => formatDate(value), },
    { Header: "Asset Category", accessor: "Asset_Name" },
    // { Header: "SubCategory", accessor: "SubCategory" },
    // { Header: "Description", accessor: "Item_Description", },
    // { Header: "Quantity", accessor: "QuantityName" },
    // { Header: "Unit Price", accessor: "UnitPriceName", },
    // { Header: "Total Price", accessor: "TotalPriceName", },
    { Header: "Location", accessor: "Location" },
    {
  Header: "Print",
  accessor: "print",
  Cell: ({ row }) => (
    <Button
      variant={"print"}
      onClick={() => handlePrint(row.original)}
      className="px-6 py-1 bg-exit text-white hover:bg-primary rounded-md border-[3px]"
    >
      Download
    </Button>
  ),
},
    { Header: "Approver1 Name", accessor: "APPORVER1NAME" },
    { Header: "Approver1 Status", accessor: "Appr1Status", Cell: StatusCell, },
    { Header: "Approver1 Remark", accessor: "APPR_1_REM" },
    { Header: "Approver2 Name", accessor: "APPORVER2NAME" },
    { Header: "Approver2 Status", accessor: "Appr2Status", Cell: StatusCell, },
    { Header: "Approver2 Remark", accessor: "APPR_2_REM" },
    { Header: "Approver3 Name", accessor: "APPORVER3NAME" },
    { Header: "Approver3 Status", accessor: "Appr3Status", Cell: StatusCell, },
    { Header: "Approver3 Remark", accessor: "APPR_3_REM" },
    { Header: "Final Status", accessor: "FinApprStat", Cell: StatusCell, },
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
  const [status, setStatus] = useState("4");
  const [currentDate, setCurrentDate] = useState(getCurrentDate());
  const [popupdata, setPopupdata] = useState([]);

  const [dateRange, setDateRange] = useDateRange()
  const [dates, setDates] = useState({
    DATE_FROM: dateRange.from || getDateOneMonthAgo(),
    DATE_TO: dateRange.to || currentDate,
    branch: user?.branch,
    status: 3,
  });
  const [selectedrowdata, setsellectedrowdata] = useState([]);
  const [branch, setBranch] = useState([]);
  const [filter, setFilter] = useState([]);
  const [check, setCheck] = useState(true);

  const IssueOption = [
    { label: "All", value: "4" },
    { label: "Pending", value: "1" },
    { label: "Approved", value: "2" },
    { label: "Rejected", value: "3" },
  ];

  const handleDateChange = (name: any, value: any) => {
    setDates((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  const router = useRouter();

  const handlePrint = (row) => {
  if (!row.PdfPath) {
    toast({
      title: "PDF not available",
      variant: "destructive",
    });
    return;
  }

  const pdfUrl = `https://erp.autovyn.com/backend/fetch?filePath=${row.PdfPath}`;

  window.open(pdfUrl, "_blank");
};

  const doubleclicked = async (row) => {
    setIsClicked(true);
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Asset/purchaseorderdtl`,
        {
          UTD: row.SRNO,
        },
        {
          headers: {
            compcode: user?.Comp_Code, name: user?.name,
            token: user?.email,
          },
        }
      );
      setIsClicked(false);
      setPopupdata(result.data);
      console.log(result, "result");
    } catch (err) {
      setIsClicked(false);

      console.log(err);
    }
    setIsDialogOpen(true);
  };


  // const api = async () => {
  //   setIsClicked(true);
  //   try {
  //     const result = await axios.post(
  //       `${process.env.NEXT_PUBLIC_URL}/payout/payout`,
  //       {
  //         dateFrom: dates.DATE_FROM,
  //         dateto: dates.DATE_TO,
  //         multi_loc: user?.branch,
  //       },
  //       {
  //         headers: {
  //           compcode: user?.Comp_Code, name: user?.name,
  //           token: user?.email,
  //         },
  //       }
  //     );
  //     setBranch(result.data.branch);
  //     setIsClicked(false);
  //   } catch (err) {
  //     console.log(err);
  //   }
  //   //show branch
  // };


  useEffect(() => {
    // api();
    showdata();
  }, []);

  const showdata = async () => {
    setsellectedrowdata([]);

    if (dates.branch == "") {
      toast({
        title: `Please Select Branch`,
        variant: "destructive",
      });
    } else {
      setIsClicked(true);
      try {
        const result = await axios.post(
          `${process.env.NEXT_PUBLIC_URL}/Asset/PurchaseView`,
          {
            username: user?.name,
            dateFrom: dates.DATE_FROM,
            dateto: dates.DATE_TO,
            loc_code: dates?.branch,
          },
          {
            headers: {
              compcode: user?.Comp_Code, name: user?.name,
            },
          }
        );
        console.log(result.data.Result, "PurchaseView");
        setTabledata(result.data.Result);
        const data = filterData(result?.data.Result, status)
        setFilter(filterData(result?.data.Result, status));
        setIsClicked(false);
      } catch (err) {
        console.log(err);
        setIsClicked(false);
      } finally {
        setIsClicked(false);
      }
    }
  };




  function filterData(dataArray: any, status: any) {
    // console.log(dataArray, "dataarray");
    if (status == "1") {
      return dataArray.filter((item) => item.FinApprStat === "PENDING");
    } else if (status == "2") {
      return dataArray.filter((item) => item.FinApprStat === "APPROVED");
    } else if (status == "3") {
      return dataArray.filter((item) => item.FinApprStat === "REJECTED");
    }
    else {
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
        <div className="col-span-12 flex flex-col  gap-4 md:flex-row   md:justify-between mt-1">
          <div className="flex gap-3 items-center">
            <Image src="/preSalesIcon/allotment_approver.svg" alt="Autovyn" width={50} height={50} className="text-white" />
            <div className="">
              <h1 className=" gap-3 font-bold text-xl  lg:text-2xl text-header dark:text-white flex items-center gap-x-3 uppercase">
                ALL PURCHASE ORDER VIEW
              </h1>
              <h2 className="font-semibold  text-base  lg:text-lg text-[#757575] dark:text-white flex items-center">
                Purchase Order Status Overview
              </h2>
            </div>
          </div>
          <div className="flex gap-3 px-11 md:px-0 mt-0 md:mt-2">
            <Button type="button" variant={"print"} onClick={back} className="px-7">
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
          {/* <div className="md:col-span-3">
            <SelectSearch
              title="branch"
              options={branch}
              name={"branch"}
              handleInputChange={handleDateChange}
              selectedValue={dates.branch?.toString()}
              isSelectAll={true}
            />
          </div> */}
          <div className="md:col-span-3">
            <SelectSearch
              title={"status"}
              options={IssueOption}
              name={"status"}
              selectedValue={status}
              handleInputChange={handleselectchange}
            />
          </div>
          <div className="md:col-span-2 mt-6">
            <Button onClick={showdata} variant={"save"}>
              Show
            </Button>
          </div>

        </div>
        <div className="grid grid-cols-12">
          <div className="col-span-12  mt-2">
            <DataTable
              // status={dates.status}
              columns={columns}
              check={check}
              selectValue="UTD"
              data={filter}
              // setsellectedrowdata={setsellectedrowdata}
              height="500px"
              onRowDoubleClick={doubleclicked}
              filterPosition="FilterData"
              numericFilterColumns={[]}
            />
          </div>
        </div>

        



        <div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogContent className="w-full max-w-screen-2xl overflow-y-auto p-0 overflow-hidden
                            [&_button.absolute_svg]:w-8 [&_button.absolute_svg]:font-bold  bg-white dark:bg-black  
                            [&_button.absolute_svg]:h-6 [&_button_svg]:text-header [&_button_svg]:dark:text-white border dark:border-borderColor-dark">
              <div className="flex justify-between items-center px-6 py-4 bg-[#F3F8FC] dark:bg-black border-b border-borderColor dark:border-borderColor-dark">
                <h2 className="text-2xl font-bold text-[#1f3b73] dark:text-white">
                  Order Details
                </h2>

              </div>

              {/* BODY */}
              <div className="  xs:h-[600px] overflow-y-auto">

                <div className="rounded-lg px-6">
                  <div className="grid grid-cols-12 ">

                    <table className="col-span-12 table-auto w-full uppercase text-xs font-bold shadow rounded-lg">
                      <thead className="sticky top-0 z-10 border-b border-body-color h-6 bg-white dark:bg-primary dark:bg-opacity-10 text-black dark:text-white">
                        <tr className="border-b border-body-color">
                          <th className="border text-xs text-left px-2 py-3 text-ellipsis whitespace-nowrap">
                            Product Code
                          </th>
                          <th className="border text-xs text-left px-2 py-3 text-ellipsis whitespace-nowrap">
                            Subcategory
                          </th>
                          <th className="border text-xs text-left px-2 py-3 text-ellipsis whitespace-nowrap">
                            Description
                          </th>
                          <th className="border text-xs text-left px-2 py-3 text-ellipsis whitespace-nowrap">
                            Quantity
                          </th>
                          <th className="border text-xs text-left px-2 py-3 text-ellipsis whitespace-nowrap">
                            Unit Price
                          </th>
                          <th className="border text-xs text-left px-2 py-3 text-ellipsis whitespace-nowrap">
                            Discount
                          </th>
                          <th className="border text-xs text-left px-2 py-3 text-ellipsis whitespace-nowrap">
                            Total Price
                          </th>
                          <th className="border text-xs text-left px-2 py-3 text-ellipsis whitespace-nowrap">
                            Document
                          </th>
                              <th className="border text-xs text-left px-2 py-3 text-ellipsis whitespace-nowrap">
                            Preferred Quotation
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white bg-opacity-60 dark:bg-input rounded-lg text-black dark:text-white">
                        {popupdata &&
                          popupdata.map((vendor, index) => (
                            <tr
                              key={index}
                              className="hover:bg-grey cursor-pointer"
                            >
                              <td className="border text-left px-2 border-body-color py-2 text-ellipsis whitespace-nowrap">
                                {vendor.Product_Code}
                              </td>
                              <td className="border text-left px-2 border-body-color py-2 text-ellipsis whitespace-nowrap">
                                {vendor.SubCategory}
                              </td>
                              <td className="border text-left px-2 border-body-color py-2 text-ellipsis whitespace-nowrap">
                                {vendor.Item_Description}
                              </td>
                              <td className="border text-left px-2 border-body-color py-2 text-ellipsis whitespace-nowrap">
                                {vendor.Quantity}
                              </td>
                              <td className="border text-right px-2 border-body-color py-2 text-ellipsis whitespace-nowrap">
                                {vendor.Unit_Price}
                              </td>
                              <td className="border text-right px-2 border-body-color py-2 text-ellipsis whitespace-nowrap">
                                {vendor.Discount}
                              </td>
                              <td className="border text-right px-2 border-body-color py-2 text-ellipsis whitespace-nowrap">
                                {vendor.Total_Price}
                              </td>
                              <td className="border text-right px-2 border-body-color pb-2 text-ellipsis whitespace-nowrap">
                                {vendor?.Document && (
                                  <FileViewer
                                    fileLink={`https://erp.autovyn.com/backend/fetch?filePath=${vendor?.Document}`}
                                  />
                                )}
                              </td>
                              <td className="border text-right px-2 border-body-color pb-2 text-ellipsis whitespace-nowrap">
  {vendor?.PreferredDocument && (
    <FileViewer
      fileLink={`https://erp.autovyn.com/backend/fetch?filePath=${vendor.PreferredDocument}`}
    />
  )}
</td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <HashloaderComponent isLoading={isClicked} />

      </div>
    </div>
  );
};

export default Approver2;
