"use client";
import React, { useEffect, useState } from "react";
import Ainput from "@/components/atoms/Input";
import SelectSearch from "@/components/atoms/Select";
import { Button } from "@/components/ui/button";
import DataTable from "./approverTable";
import axios from "axios";
import { useCurrentUser } from "@/app/hooks/use-current-user";
import Swal from "sweetalert2";
import { FaUsers } from "react-icons/fa";
import { useToast } from "@/components/ui/use-toast";
import HashloaderComponent from "@/components/Templates/hashloader";
import FileViewer from "@/components/atoms/FileviewerBank";
import { useDateRange } from "@/app/hooks/use-date-range";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { IoCart } from "react-icons/io5";
import Image from "next/image";

const Approver2 = ({ back }) => {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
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
  const PrefferedQuatation = [
    {
      value: 4,
      label: "Quotation 4",
    },
    {
      value: 3,
      label: "Quotation 3",
    },
    {
      value: 2,
      label: "Quotation 2",
    },
    {
      value: 1,
      label: "Quotation 1",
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
    { Header: "Department Name", accessor: "DepartmentName" },
    { Header: "Asset Category", accessor: "Asset_Name" },
    { Header: "SubCategory", accessor: "SubcategoryName" },
    { Header: "Description", accessor: "Item_Description" },
    { Header: "Quantity", accessor: "Quantity" },
    { Header: "Unit Price", accessor: "Unit_Price" },
    { Header: "Total Price", accessor: "Total_price" },
    { Header: "Employee Name", accessor: "EmployeeName" },
    { Header: "Requested By", accessor: "RequestedBy" },
    { Header: "Location", accessor: "branch_name" },
    {
      Header: "Approver 1",
      accessor: "apr1_name",
      Cell: ({ row }) => (
        <div
          className={` border-2 p-1  ${row.original.APPR_1_STAT == 1
            ? "border-save"
            : row.original.APPR_1_STAT == 0
              ? "border-exit"
              : "border-yellow"
            }`}
        >
          {row.original.apr1_name}
        </div>
      ),
    },
    { Header: "Approver1 Remark", accessor: "Appr_1_Rem" },
    {
      Header: "Approver 2",
      accessor: "apr2_name",
      Cell: ({ row }) => (
        <div
          className={` border-2 p-1  ${row.original.APPR_2_STAT == 1
            ? "border-save"
            : row.original.APPR_2_STAT == 0
              ? "border-exit"
              : "border-yellow"
            }`}
        >
          {row.original.apr2_name}
        </div>
      ),
    },
    { Header: "Approver2 Remark", accessor: "Appr_2_Rem" },
    {
      Header: "Approver 3",
      accessor: "apr3_name",
      Cell: ({ row }) => (
        <div
          className={` border-2 p-1  ${row.original.APPR_3_STAT == 1
            ? "border-save"
            : row.original.APPR_3_STAT == 0
              ? "border-exit"
              : "border-yellow"
            }`}
        >
          {row.original.apr3_name}
        </div>
      ),
    },
    { Header: "Approver3 Remark", accessor: "Appr_3_Rem" },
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

  interface PurchaseRequest {
    Quotation1: string | null;
    Quotation2: string | null;
    Quotation3: string | null;
    Quotation4: string | null;

  }
  const initialPurchaseRequest: PurchaseRequest = {
    Quotation1: null,
    Quotation2: null,
    Quotation3: null,
    Quotation4: null,
  };

  const [selectedRow, setSelectedRow] = useState<PurchaseRequest>(
    initialPurchaseRequest
  );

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
          `${process.env.NEXT_PUBLIC_URL}/asset/approveby2forAseetRequest`,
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
          `${process.env.NEXT_PUBLIC_URL}/asset/rejectby2forAseetRequest`,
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
  const handleselectrows = (name: any, value: any) => {
    setSelectedRow((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };
  const doubleclicked = async (row) => {
    setSelectedRow(row)
    setIsDialogOpen(true)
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
          `${process.env.NEXT_PUBLIC_URL}/Asset/VirePurchaseRequestForApproval`,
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

  const handleFileChange = (event, quotationNumber) => {
    const file = event.target.files[0];
    updatedataimage(file, quotationNumber)
  };

  const updatedataimage = async (selectedFile, status) => {
    if (!selectedFile) {
      toast({
        title: `Select an Image for Quotation ${status} to Upload`,
        variant: "destructive",
      });
      return;
    }
    try {
      const formdata1 = new FormData();
      formdata1.append("name", user?.name);
      formdata1.append("Image", selectedFile);

      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Asset/uploadedImage`,
        formdata1,
        {
          headers: {
            compcode: user?.Comp_Code, name: user?.name,
            token: user?.email,
          },
        }
      );

      const updatedQuotationKey = `Quotation${status}`;

      setSelectedRow((prevData) => {
        const updatedRow = { ...prevData, [updatedQuotationKey]: result.data };

        // Call AddQuotation only after state update
        AddQuotation(result.data, updatedRow, updatedQuotationKey);
        return updatedRow;
      });


      toast({
        title: `Document Uploaded Successfully for Quotation ${status}`,
        variant: "default",
      });
    } catch (error) {
      toast({
        title: `${error.response?.data.Message}`,
        variant: "destructive",
      });
      console.error("Error fetching data:", error);
    }
  };

  const AddQuotation = async (path, selectedRow, updatedQuotationKey) => {
    console.log(path, selectedRow, updatedQuotationKey, 'path, selectedRow, updatedQuotationKey');

    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Asset/AddQuotation`,
        { path: path, selectedRow: selectedRow, updatedQuotation: updatedQuotationKey, },
        {
          headers: {
            compcode: user?.Comp_Code, name: user?.name,
            token: user?.email,
          },
        }
      );
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  const setPrefferedQuatation = async (selectedRow) => {
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Asset/setPrefferedQuatation`,
        selectedRow,
        {
          headers: {
            compcode: user?.Comp_Code, name: user?.name,
            token: user?.email,
          },
        }
      );
      toast({
        title: `Successfully Marked as  Preffered Quatation`,
        variant: "default",
      });
      setIsDialogOpen(false)
      await showdata()
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  return (
    <div>
      <div className="pb-1">

        <div className="col-span-12 flex flex-col md:flex-row md:items-center md:justify-between gap-3 mt-1">
          <div className="flex gap-3 items-center">
            {/* <IoCart size={34} className="shrink-0" title="Purchase" /> */}
            <Image src="/preSalesIcon/approver_grid.svg" alt="Autovyn" width={25} height={25} className="text-white" />
            <div className="flex flex-col">
              <h1 className="font-bold text-lg sm:text-xl lg:text-2xl text-header dark:text-white uppercase">
                PURCHASE APPROVER GRID
              </h1>
              <h2 className="font-semibold text-sm sm:text-base lg:text-lg text-[#757575] dark:text-white">
                Approve or reject purchase requests with quotation comparison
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
          <div className="md:col-span-2 mt-6">
            <Button onClick={showdata} variant={"save"} className="px-8">
              Show
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-12 mt-2">
          <div className="col-span-12 ">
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
              empCode={user?.EMPCODE}
              filterPosition="FilterData"
              numericFilterColumns={[]}
            />
          </div>
        </div>

        <div className="col-span-12 mt-2 items-center ">
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogContent className="w-full max-w-[90rem] xs:h-[700px] p-0 overflow-hidden
            [&_button.absolute_svg]:w-8 [&_button.absolute_svg]:font-bold    
            [&_button.absolute_svg]:h-6 [&_button_svg]:text-header [&_button_svg]:dark:text-white border dark:border-borderColor-dark ">
              <DialogHeader>
                <DialogTitle>
                  <div className="flex justify-between items-center px-6 py-2 bg-[#F3F8FC] dark:bg-black border-b border-borderColor dark:border-borderColor-dark">
                    <h2 className="text-2xl font-bold text-[#1f3b73] dark:text-white">
                       Details
                    </h2>
                  </div>
                </DialogTitle>
                {/* <hr className="bg-body-color" /> */}
                <DialogDescription>
                  <div className="grid grid-cols-12 text-lg gap-3 h-full p-4">
                    <div className="col-span-4 items-center justify-center text-center">
                      <label className="flex  uppercase text-xs font-bold mb-1">
                        Quotation 1
                      </label>
                      {!selectedRow?.Quotation1 && (
                        <div className="">
                          <input
                            type="file"
                            title="upload Policy"
                            name="uploadDoc"
                            onChange={(event) => handleFileChange(event, 1)}
                            className="border border-borderColor dark:border-borderColor-dark h-9 w-full rounded-md dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors
                 file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500
                 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950
                 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800
                 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                          />
                        </div>
                      )}

                      {selectedRow?.Quotation1 && (
                        <div className="lg:col-span-3 md:col-span-6 col-span-12 -mt-6 ">
                          <FileViewer
                            fileLink={`https://erp.autovyn.com/backend/fetch?filePath=${selectedRow?.Quotation1}`}
                          />
                        </div>
                      )}
                    </div>
                    <div className="col-span-4 items-center justify-center text-center">
                      <label className="flex  uppercase text-xs font-bold mb-1">
                        Quotation 2
                      </label>
                      {!selectedRow?.Quotation2 && (
                        <div className="">
                          <input
                            type="file"
                            title="upload Policy"
                            name="uploadDoc"
                            onChange={(event) => handleFileChange(event, 2)}
                            className="border border-borderColor dark:border-borderColor-dark flex h-9 w-full  rounded-md dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                          />
                        </div>
                      )}
                      {selectedRow?.Quotation2 && (
                        <div className="lg:col-span-3 md:col-span-6 col-span-12 -mt-6 ">
                          <FileViewer
                            fileLink={`https://erp.autovyn.com/backend/fetch?filePath=${selectedRow?.Quotation2}`}
                          />
                        </div>
                      )}
                    </div>
                    <div className="col-span-4 items-center justify-center text-center">
                      <label className="flex  uppercase text-xs font-bold mb-1">
                        Quotation 3
                      </label>
                      {!selectedRow?.Quotation3 && (
                        <div className="">
                          <input
                            type="file"
                            title="upload Policy"
                            name="uploadDoc"
                            onChange={(event) => handleFileChange(event, 3)}
                            className="border border-borderColor dark:border-borderColor-dark flex h-9 w-full  rounded-md dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                          />
                        </div>
                      )}
                      {selectedRow?.Quotation3 && (
                        <div className="lg:col-span-3 md:col-span-6 col-span-12 -mt-6">
                          <FileViewer
                            fileLink={`https://erp.autovyn.com/backend/fetch?filePath=${selectedRow?.Quotation3}`}
                          />
                        </div>
                      )}
                    </div>
                    <div className="col-span-12 flex gap-x-3">
                      <div className="">
                        <label className="flex  uppercase text-xs font-bold mb-1">
                          Add Quotation 4
                        </label>
                        <input
                          type="file"
                          title="upload Policy"
                          name="uploadDoc"
                          onChange={(event) => handleFileChange(event, 4)}
                          className="border border-borderColor dark:border-borderColor-dark flex h-9 w-full  rounded-md dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                        />
                      </div>
                      <div className="">
                        {selectedRow?.Quotation4 && (
                          <div className="lg:col-span-3 md:col-span-6 col-span-12 mt-6">
                            <FileViewer
                              fileLink={`https://erp.autovyn.com/backend/fetch?filePath=${selectedRow?.Quotation4}`}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="col-span-12 flex gap-x-3 ">
                      <div className="w-72">
                        <SelectSearch
                          title="Select Preferred Quotation"
                          options={PrefferedQuatation}
                          name="PrefferedQuatation"
                          handleInputChange={handleselectrows}
                          selectedValue={selectedRow.PrefferedQuatation}
                        />
                      </div>
                      <Button
                        variant={"outline"}
                        onClick={() => setPrefferedQuatation(selectedRow)}
                        className="mt-6"
                      >
                        Mark as Preffered Quatation
                      </Button>
                    </div>
                  </div>
                </DialogDescription>
              </DialogHeader>
            </DialogContent>
          </Dialog>
        </div>

        <HashloaderComponent isLoading={isClicked} />

      </div>
    </div >
  );
};

export default Approver2;
