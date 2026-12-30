"use client"
import { FaUsers } from "react-icons/fa";
import { EButton } from "@/components/atoms/Ebutton";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import axios from "axios";
import { useCurrentUser } from "@/app/hooks/use-current-user";
import DataTable from "@/components/Templates/reactTable";
import { useFormData } from "../Context/FormDataContext";
import { useRouter } from "next/navigation";
import Eselect from "@/components/atoms/Eselect";
import HashloaderComponent from "@/components/Templates/hashloader";
import Ainput from "@/components/atoms/Input";
import { IoCart } from "react-icons/io5";
import Image from "next/image";
const columns1 = [
  { Header: "Sr No", accessor: "TRAN_ID" },
  { Header: "UTD", accessor: "UTD" },
  { Header: "Invoice No.", accessor: "INV_NO" },
  { Header: "Ledger Name", accessor: "LedgerName" },
  {
    Header: "Inv. Date", accessor: "InvoiceDate",
  },
  { Header: "Vendor Inv. Date", accessor: "VendorInvDate" },
  { Header: "Vendor Inv. No", accessor: "VendorInvNo" },
  {
    Header: "Invoice Amt.",
    accessor: "Inv_Amt",
    align: "right",
    Cell: ({ value }) => parseFloat(value).toFixed(2)  // Formatting to two decimal places
  },
];


const View = () => {
  const user = useCurrentUser();
  const router = useRouter();
  const [Datatable, setDatatable] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [FormData, setFormData] = useState({
    value: ""
  });

  const handleInputChange = (name, value) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    console.log(name, value, "handle")
  }

  const tabledata_api = async () => {
    try {
      setIsLoading(true)
      const result = await axios.post(`${process.env.NEXT_PUBLIC_URL}/Asset/EntryView`, {
        Loc_Code: user?.branch,
        TRAN_TYPE: 1,
        dateFrom: dates.DATE_FROM,
        dateto: dates.DATE_TO,
      }, {
        headers: {
          compcode: user?.Comp_Code, name: user?.name,
        },
      });
      setIsLoading(false)
      setDatatable(result.data.Data);
    } catch (error) {
      setIsLoading(false)
      console.error("Error fetching data:", error);
    }
  }

  useEffect(() => {
    tabledata_api();
  }, []);

  const onDoubleClicked = (row) => {
    setIsLoading(true)
    router.push(`/autovyn/Purchase/Purchase_Entry/PurchaseEntry?UTD=${row?.UTD}`);
    setIsLoading(true)
  }

  const PurchaseFunction = () => {
    setFormData((prev) => ({
      ...prev,
      value: "1",
    }));
  }

  const SaleFunction = () => {
    setFormData((prev) => ({
      ...prev,
      value: "2",
    }));
  }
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

  const handleBack = () => {
    history.back();
  };
  const todayOneMonthBackDate = getCurrentDate(1);
  const [currentDate, setCurrentDate] = useState(getCurrentDate());
  const [dates, setDates] = useState({
    DATE_FROM: todayOneMonthBackDate,
    DATE_TO: currentDate,
  });
  const handleDateChange = (name: any, value: any) => {
    setDates((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  return (
    <>
       
      <div className="col-span-12 flex flex-col md:flex-row md:items-center md:justify-between gap-3 mt-1">
        <div className="flex gap-3 items-center">
          <Image src="/Purchase/Purchase_Order.svg" alt="Autovyn" width={50} height={50} className="text-white" />
          <div className="flex flex-col">
            <h1 className="font-bold text-lg sm:text-xl lg:text-2xl text-header dark:text-white uppercase">
              View  Purchase
            </h1>
            <h2 className="font-semibold text-sm sm:text-base lg:text-lg text-[#757575] dark:text-white">
              Track and review all purchase entries
            </h2>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 md:gap-3  px-11 md:px-0">
          <Button
            className="flex-1 sm:flex-none px-0 sm:px-8  md:px-8"
            variant={"print"}
            onClick={() => history.back()}
          >
            back
          </Button>
        </div>
      </div>



      <div className="col-span-12 mt-2">
        <DataTable
          data={Datatable}
          onRowDoubleClick={onDoubleClicked}
          columns={columns1}
          filterPosition="FilterData"
          numericFilterColumns={[]} 
          height="500px"
          />
          
      </div>
      <HashloaderComponent isLoading={isLoading} />
    </>
  );
};

export default View;
