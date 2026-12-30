"use client";
import React, { useEffect, useState } from "react";
import Ainput from "@/components/atoms/Input";
import SelectSearch from "@/components/atoms/Select";
import { Button } from "@/components/ui/button";
import DataTable from "@/components/Templates/reactTable";
import 'slick-carousel/slick/slick.css';
import 'slick-carousel/slick/slick-theme.css';
import axios from "axios";
import { useCurrentUser } from "@/app/hooks/use-current-user";
import { FaUsers } from "react-icons/fa";
import HashloaderComponent from "@/components/Templates/hashloader";
import { IoCart } from "react-icons/io5";
import Image from "next/image";
import { useDateRange } from "@/app/hooks/use-date-range";
const PurchaseReport = ({ isUser, isReport = false }) => {
    const [tabledata, setTabledata] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const user = useCurrentUser();

    useEffect(() => {
        if (isUser) {
            // showdatafortable();
        } else {
            showdataforApprvertable();
        }
    }, [])
    const columns1 = [
        { Header: "Category", accessor: "CategoryName" },
        { Header: "Total Req Reisd", accessor: "Total_Requests" },
        { Header: "Total Pending ", accessor: "Total_Pending" },
        { Header: "Total Approved ", accessor: "Total_Approved" },
        { Header: "Total Rejected ", accessor: "Total_Rejected" },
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


    const todayOneMonthBackDate = getCurrentDate(1);
    const [currentDate, setCurrentDate] = useState(getCurrentDate());
    const [globalDateRange] = useDateRange();
    const [dates, setDates] = useState({
        DATE_FROM:globalDateRange?.from || todayOneMonthBackDate,
        DATE_TO:globalDateRange?.to || currentDate,
        branch: user?.branch,
        status: "",
        DRIVE: false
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

    const showdataforApprvertable = async () => {
        setIsLoading(true);
        console.log(dates, "dates")
        try {

            const result = await axios.post(
                `${process.env.NEXT_PUBLIC_URL}/Asset/CategoryWiseReport`,
                {
                    // Loc_code: user?.branch,
                    dateFrom: dates?.DATE_FROM,
                    dateto: dates?.DATE_TO,

                },
                {
                    headers: { compcode: user?.Comp_Code, name: user?.name },
                }
            );

            console.log(result?.data.result, "ViewData")
            setTabledata(result?.data.result);

        } catch (error) {
            console.error("Error", error);
        }
        finally {
            setIsLoading(false);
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
                                Category Wise Report
                            </h1>
                            <h2 className="font-semibold text-sm sm:text-base lg:text-lg text-[#757575] dark:text-white">
                                Category-wise purchase analytics with approval workflow visibility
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

                <div
                    className="grid grid-cols-2 md:grid-cols-12  mt-2 gap-2 md:gap-3  rounded-b p-2 md:p-4 bg-white dark:bg-black border border-borderColor dark:border-borderColor-dark shadow"
                    id="pdfContent"
                >
                    <div className="md:col-span-2 ">
                        <Ainput
                            title="DATE FROM"
                            type="date"
                            name="DATE_FROM"
                            value={dates.DATE_FROM}
                            handleInputChange={handleDateChange}
                        />
                    </div>
                    <div className="md:col-span-2 ">
                        <Ainput
                            title="DATE TO"
                            type="date"
                            name="DATE_TO"
                            value={dates.DATE_TO}
                            handleInputChange={handleDateChange}
                        />
                    </div>


                    <div className="md:col-span-2">
                        <div className="h-full flex items-end">
                            <Button onClick={showdataforApprvertable} variant={"save"} className="px-8">
                                Show
                            </Button>
                        </div>
                    </div>
                </div>
                <div className="col-span-12 mt-3">
                    <DataTable
                        columns={columns1}
                        data={tabledata}
                        onRowDoubleClick={doubleclicked}
                        filterPosition="FilterData"
                        numericFilterColumns={[]}
                    />
                </div>
            </div>

            <HashloaderComponent isLoading={isLoading} />
        </div>
    );
};

export default PurchaseReport;
