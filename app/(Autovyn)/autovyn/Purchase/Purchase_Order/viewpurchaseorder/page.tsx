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

    const Status = [
        {
            value: 2,
            label: "Order Pending At Approver 1",
        },
    ];
    const [tabledata, setTabledata] = useState([]);

    const columns1 = [
        { Header: "Srno", accessor: "UTD" },
        { Header: "PO Number", accessor: "PoNumber" },
        { Header: "Department Name", accessor: "DepartmentName" },
        { Header: "Location", accessor: "Location" },
        { Header: "Vendor Name", accessor: "Vendor_Name" },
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
        { Header: "Total Amount", accessor: "Total_Price" },
        { Header: "Asset Category", accessor: "Asset_Name" },
        { Header: "Number of Items", accessor: "Total_Items" },
        // { Header: "Requested By", accessor: "srm_name" },
        { Header: "City", accessor: "City" },
        { Header: "State", accessor: "State" },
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
    const [status, setStatus] = useState("2");
    const [currentDate, setCurrentDate] = useState(getCurrentDate());
    const [popupdata, setPopupdata] = useState([]);

    const [dateRange, setDateRange] = useDateRange()
    const [dates, setDates] = useState({
        DATE_FROM: dateRange.from || getDateOneMonthAgo(),
        DATE_TO: dateRange.to || currentDate,
        branch: user?.branch,
        status: 0,
    });
    const [selectedrowdata, setsellectedrowdata] = useState([]);
    const [branch, setBranch] = useState([]);
    const [filter, setFilter] = useState([]);
    const [check, setCheck] = useState(true);



    const handleDateChange = (name: any, value: any) => {
        setDates((prevData) => ({
            ...prevData,
            [name]: value,
        }));
    };

    const router = useRouter();
    const doubleclicked = async (row) => {
        router.push(`/autovyn/Purchase/Purchase_Order/purchaseorder?UTD=${row.UTD}`)
    };

    const api = async () => {
        setIsClicked(true);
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
                    `${process.env.NEXT_PUBLIC_URL}/Asset/PurchaseOrderView`,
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
                setTabledata(result.data.Result);
                const data = filterData(result?.data.Result, status)

                setFilter(filterData(result?.data.Result, status));

                setIsClicked(false);
            } catch (err) {
                console.log(err);
                setIsClicked(false);
            }
        }
    };
    const handleRemark = (name, value) => {
        setRemark(value);
    };



    function filterData(dataArray, status) {
        console.log(dataArray, "dataarray");
        if (status == "0") {
            return dataArray.filter((item) => item.PurchaseEntryUTD === null && item.Fin_Appr === 1);
        } else if (status == "1") {
            return dataArray.filter((item) => item.PurchaseEntryUTD !== null && item.Fin_Appr === 1);
        }
        else if (status == "2") {
            return dataArray.filter((item) => item.Fin_Appr === null);
        }
        else if (status == "3") {
            return dataArray.filter((item) => item.Fin_Appr === 0);
        }
    }

    const handleselectchange = (name: string, value: number) => {
        console.log(value, 'valueeee')
        setStatus(value);
        setFilter(filterData(tabledata, value));
    };

    return (
        <div>
            <div>

                <div className="col-span-12 flex flex-col  gap-4 md:flex-row   md:justify-between mt-1">
                    <div className="flex gap-3 items-center">
                        <Image src="/Purchase/Purchase_Entry.svg" alt="Autovyn" width={50} height={50} className="text-white" />
                        <div className="">
                            <h1 className=" gap-3 font-bold text-xl  lg:text-2xl text-header dark:text-white flex items-center gap-x-3 uppercase">
                                PURCHASE VIEW
                            </h1>
                            <h2 className="font-semibold  text-base  lg:text-lg text-[#757575] dark:text-white flex items-center">
                                View and manage purchase orders pending for approval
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
                    className="grid grid-cols-1 md:grid-cols-12  mt-2 gap-2 md:gap-3  rounded-b p-2 md:p-4 bg-white dark:bg-black border border-borderColor dark:border-borderColor-dark shadow"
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
                            title={"status"}
                            options={Status}
                            name={"status"}
                            selectedValue={status}
                            handleInputChange={handleselectchange}
                        />
                    </div>
                    <div className="md:col-span-2 mt-6">
                        <Button onClick={showdata} variant={"save"} className="px-8">
                            Show
                        </Button>
                    </div>
                </div>
                <div className="md:col-span-12  mt-2 ">
                    <DataTable
                        status={dates.status}
                        columns={columns1}
                        check={check}
                        selectValue="UTD"
                        data={filter}
                        setsellectedrowdata={setsellectedrowdata}
                        height="500px"
                        texta="Approve"
                        textr="Reject"
                        onRowDoubleClick={doubleclicked}
                        remark={remark}
                        handleRemark={handleRemark}
                        filterPosition="FilterData"
                        numericFilterColumns={[]}
                    />
                </div>
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogContent className="w-full dark:bg-primaryop bg-off max-w-screen-md xs:h-[500px]">
                        <DialogHeader>
                            <DialogTitle>Order Details</DialogTitle>
                            <hr className="bg-body-color" />
                            <DialogDescription>
                                <div className="grid grid-cols-12 w-full h-full text-xs lg:text-sm items-start overflow-auto">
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
                                                    </tr>
                                                ))}
                                        </tbody>
                                    </table>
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

export default Approver2;
