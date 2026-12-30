"use client";
import React, { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import DataTable from "@/components/Templates/reactTable";
import axios from "axios";
import { useCurrentUser } from "@/app/hooks/use-current-user";
import Swal from "sweetalert2";
import HashloaderComponent from "@/components/Templates/hashloader";
import Image from "next/image";

function showSideAlert(message: any, type: any) {
  const Toast = Swal.mixin({
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    timer: 5000,
    timerProgressBar: true,
    customClass: {
      container: "side-alert-container",
      popup: `side-alert-${type}`,
      title: "side-alert-title",
      icon: "side-alert-icon",
    },
  });

  Toast.fire({
    icon: type,
    title: message,
  });
}

export default function ToyotaVhExcelImport() {
  const user = useCurrentUser();

  const [excelfile, setFile] = useState<any>();
  const [isLoadingonpage, setisLoadingonpage] = useState(false);
  const [tabledata, setTabledata] = useState<any[]>([]);
  const [erroredData, setErroredData] = useState<any[]>([]);
  const [correctData, setCorrectData] = useState<any[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isRequestInFlightRef = useRef(false);

  const columns1 = [
    {
      Header: "REJECTION REASONS",
      accessor: "rejectionReasons",
      Cell: ({ value }: any) => (
        <span className="text-exit font-semibold">{value || "-"}</span>
      ),
    },
    { Header: "SR NO", accessor: "UTD" },
    { Header: "EXCEL ROW", accessor: "Excel_Row" },
    { Header: "CATEGORY", accessor: "Category" },
    { Header: "RSBU", accessor: "RSBU" },
    { Header: "DEALER GROUP", accessor: "Dealer_Group" },
    { Header: "DEALER", accessor: "Dealer" },
    { Header: "OUTLET NAME", accessor: "Dealer_Outlet_Name" },
    { Header: "MODEL", accessor: "Model" },
    { Header: "SUFFIX", accessor: "Suffix" },
    { Header: "E.COLOR", accessor: "E_Color" },
    { Header: "VIN NO", accessor: "VIN_No" },
    { Header: "ASSIGNMENT DATE", accessor: "Assignment_Date" },
    { Header: "WDDP DATE", accessor: "WDDP_Date" },
    { Header: "YARDOUT DATE", accessor: "Yardout_Date" },
    { Header: "ARRIVAL DATE", accessor: "Arrival_Date" },
    { Header: "STK AGEING", accessor: "Stk_Ageing" },
    { Header: "CO NUMBER / QTY", accessor: "CO_Number_Quantity" },
    { Header: "CUSTOMER NAME", accessor: "Customer_Name" },
    { Header: "CONTACT NO", accessor: "Contact_No" },
    { Header: "STATUS OF DELIVERY", accessor: "Status_of_Delivery" },
    { Header: "ORDER ID", accessor: "ORDER_ID" },
  ];

  const handleDownloadSample = async () => {
    if (isRequestInFlightRef.current) return;
    try {
      if (!user?.Comp_Code) {
        showSideAlert("Compcode missing", "error");
        return;
      }

      isRequestInFlightRef.current = true;
      setisLoadingonpage(true);

      const res = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Crm/downloadToyotaMatchingSample`,
        {},
        {
          responseType: "blob",
          headers: {
            accept: "application/json",
            compcode: user?.Comp_Code,
            name: user?.name,
          },
        }
      );

      const contentDisposition = res.headers?.["content-disposition"] || "";
      const match = contentDisposition.match(/filename="?([^"]+)"?/i);
      const fileName = match?.[1] || "Toyota_Matching_Sample.xlsx";

      const url = window.URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      setisLoadingonpage(false);
    } catch (error: any) {
      setisLoadingonpage(false);
      console.error("Sample download error:", error);
      showSideAlert(
        error?.response?.data?.Message || "Failed to download sample file",
        "error"
      );
    } finally {
      isRequestInFlightRef.current = false;
    }
  };

  const handleImportClick = async () => {
    if (isRequestInFlightRef.current) return;
    try {
      if (!user?.Comp_Code) {
        showSideAlert("Compcode missing", "error");
        return;
      }
      if (!excelfile) {
        showSideAlert("Please select an Excel or CSV file.", "error");
        return;
      }

      isRequestInFlightRef.current = true;
      setTabledata([]);
      setErroredData([]);
      setCorrectData([]);
      setisLoadingonpage(true);

      const formData = new FormData();
      formData.append("excel", excelfile, excelfile.name);

      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Crm/importToyotaMatchingExcel`,
        formData,
        {
          headers: {
            accept: "application/json",
            compcode: user?.Comp_Code,
            name: user?.name,
          },
        }
      );

      if (response.status === 200 && response.data?.Status) {
        const correctMapped = (response?.data?.CorrectData || []).map(
          (x: any, idx: number) => ({
            UTD: x?.UTD ?? x?.Excel_Row ?? idx + 1,
            ...x,
          })
        );
        const erroredMapped = (response?.data?.ErroredData || []).map(
          (x: any, idx: number) => ({
            UTD: x?.UTD ?? x?.Excel_Row ?? idx + 1,
            ...x,
          })
        );

        setCorrectData(correctMapped);
        setErroredData(erroredMapped);
        setTabledata(correctMapped.length > 0 ? correctMapped : erroredMapped);

        showSideAlert(
          `${response.data?.Message || "Import completed"} (Inserted: ${correctMapped.length})`,
          "success"
        );
      } else {
        showSideAlert(
          response?.data?.Message || "Failed to import file",
          "error"
        );
      }

      setisLoadingonpage(false);
    } catch (error: any) {
      setisLoadingonpage(false);
      console.error("Import error:", error);
      showSideAlert(
        error?.response?.data?.Message || "Invalid Request",
        "error"
      );
    } finally {
      isRequestInFlightRef.current = false;
    }
  };

  const handleChange = (event: any) => {
    const file = event.target.files?.[0];
    if (file) {
      const extension = file.name.split(".").pop()?.toLowerCase();
      if (extension === "xlsx" || extension === "xls" || extension === "csv") {
        setFile(file);
      } else {
        setFile(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
        showSideAlert(
          "Please select a valid Excel or CSV file (.xlsx, .xls, .csv)",
          "error"
        );
      }
    }
  };

  const handleErrorDataClick = () => setTabledata(erroredData);
  const handleCorrectDataClick = () => setTabledata(correctData);

  return (
    <div className="grid grid-cols-12 gap-4">
      {/* ===== HEADER ===== */}
      <div className="col-span-12">
        <div className="rounded-t bg-header dark:bg-black px-2 md:px-6 py-2 border dark:border-borderColor-dark">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex">
              <h1 className="font-bold sm:text-sm md:text-lg lg:text-xl text-white dark:text-[#37a9dd] flex items-center gap-x-3 uppercase">
                <Image
                  src="/Payrollicon/Excel_Import.png"
                  alt="Autovyn"
                  width={25}
                  height={25}
                />
                Toyota Vehicle Matching Excel Import
              </h1>
            </div>
            <div className="flex justify-between gap-x-2">
              <Button variant={"save"} onClick={handleDownloadSample}>
                Download Sample
              </Button>
              <Button variant={"print"} onClick={() => window.history.back()}>
                Back
              </Button>
            </div>
          </div>
        </div>

        {/* ===== FILE INPUT ===== */}
        <div className="mt-3 gap-2 md:gap-3 rounded-b p-2 md:p-4 bg-white dark:bg-black border border-borderColor dark:border-borderColor-dark shadow">
          <div className="flex flex-wrap gap-4 items-center">
            <input
              type="file"
              className="pt-1.5 border border-borderColor dark:border-borderColor-dark 
                lg:w-1/4 md:w-1/2 flex h-9 w-full rounded-md dark:bg-input bg-white 
                px-3 py-1 text-sm shadow-sm transition-colors file:border-0 
                file:bg-transparent file:text-sm file:font-medium 
                placeholder:text-slate-500 focus-visible:outline-none 
                focus-visible:ring-1 focus-visible:ring-slate-950 
                disabled:cursor-not-allowed disabled:opacity-50 
                dark:border-slate-800 dark:placeholder:text-slate-400 
                dark:focus-visible:ring-slate-300"
              accept=".xlsx, .xls, .csv"
              onChange={handleChange}
              ref={fileInputRef}
            />
            <Button variant={"save"} onClick={handleImportClick}>
              Import
            </Button>

            {excelfile && (
              <span className="text-sm text-gray-500 dark:text-gray-400 truncate max-w-xs">
                📄 {excelfile.name}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ===== SUMMARY BAR ===== */}
      <div className="col-span-12">
        <div
          className="mt-0 gap-2 md:gap-3 rounded-b p-2 md:p-4 bg-white dark:bg-black 
          border border-borderColor dark:border-borderColor-dark shadow flex flex-wrap 
          items-center gap-4 font-bold"
        >
          <div className="text-save">Imported Rows :- {correctData?.length}</div>
          <div className="text-exit">Non-Imported Rows :- {erroredData?.length}</div>

          <Button
            variant="outline"
            className="ml-4"
            onClick={handleCorrectDataClick}
          >
            Imported Data
          </Button>
          <Button variant="outline" onClick={handleErrorDataClick}>
            Non-Imported Data
          </Button>
        </div>
        <div
          className="mt-0 gap-2 md:gap-3 rounded-b p-2 md:p-4 bg-white dark:bg-black 
          border border-borderColor dark:border-borderColor-dark shadow flex flex-wrap 
          items-center gap-4 font-bold"
        >
          <span>Note :</span>
          <span className="text-exit">
            Upload Sample Excel (.xlsx) or Toyota CTDMS Matching Data Report (.xlsx, .xls, .csv). Metadata header rows and footer rows are handled automatically.
          </span>
        </div>
      </div>

      {/* ===== DATA TABLE ===== */}
      <div className="col-span-12 mt-0 items-center gap-0 md:gap-3 rounded-b p-2 md:p-4 bg-white dark:bg-black border border-borderColor dark:border-borderColor-dark shadow">
        <DataTable
          onRowDoubleClick={() => {}}
          columns={columns1}
          selectValue="UTD"
          data={tabledata}
          height="350px"
          filterPosition="FilterData"
          numericFilterColumns={[]}
        />
      </div>

      <HashloaderComponent isLoading={isLoadingonpage} />
    </div>
  );
}

