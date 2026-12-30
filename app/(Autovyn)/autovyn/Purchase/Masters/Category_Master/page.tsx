"use client";
import React, { useEffect, useState } from "react";
import Ainput from "@/components/atoms/Input";
import { Button } from "@/components/ui/button";
import axios from "axios";
import Swal from "sweetalert2";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { FaUsers } from "react-icons/fa";
import SmallTitle from "@/components/atoms/smallTitle";
import SelectSearch from "@/components/atoms/Select";
import DataTable from "@/components/Templates/reactTable";
import MediumTitle from "@/components/atoms/MediumTitle";
import { useCurrentUser } from "@/app/hooks/use-current-user";
import { useToast } from "@/components/ui/use-toast";
import Fselect from "@/components/atoms/Fselectuser";
import { IoCart } from "react-icons/io5";
import Image from "next/image";

const Gatepass = () => {
  const user = useCurrentUser();
  const { toast } = useToast();
  const [isClicked, setIsClicked] = useState(false);

  const getCurrentDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const initaldata = {
    name: "",
    DEPARTMENT: "",
    Created_by: user?.name,
    Asset_Type: 2,
  };

  const [formdata, setFormdata] = useState(initaldata);
  const [tabledata, setTabledata] = useState([]);
  const [DepartmentData, setDepartmentData] = useState([]);
  const [IsUpateDisabled, setIsUpateDisabled] = useState(true);
  const [IsSaveDisabled, setIsSaveDisabled] = useState(false);
  const [Id, setId] = useState([]);

  const columns = [
    {
      Header: "Request Id",
      accessor: "Id",
      width: 10,
    },
    {
      Header: "Name",
      accessor: "name",
      width: 10,
    },
    {
      Header: "Department",
      accessor: "Department",
      width: 10,
    },
    {
      Header: "Created By",
      accessor: "Created_by",
      width: 10,
    },
  ];

  const handleTableClick = async (row) => {
    console.log(row, "roe");
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/purchase/UpdateEmployeeAssetIssue`,
        {
          loc_code: user?.branch,
          UTD: row,
          EmpCode: user?.EMPCODE,
        },
        {
          headers: {
            compcode: user?.Comp_Code, name: user?.name,
          },
        }
      );
      console.log(result.data?.Result, "result.data?.Result");
      setFormdata((prevData) => ({
        ...prevData,
        ...result.data?.Result,
      }));
    } catch (error) {
      console.error("Error occurred while making the get request:", error);
    }
  };

  const handleInputChange = (name, value) => {
    setFormdata((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  const submitbtn = async () => {
    if (!formdata.DEPARTMENT) {
      toast({
        title: "Please Select a Department",
        variant: "destructive",
      });
      return;
    }
    try {
      // Proceed with saving the category
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/purchase`,
        { ...formdata }, // Ensure the icon is included
        {
          headers: {
            compcode: user?.Comp_Code, name: user?.name,
          },
        }
      );

      if (result.status === 200) {
        Swal.fire({
          icon: "success",
          title: "Success!",
          text: "Category Added successfully.",
        });

        await employeeview();
        // Reset form data
        setFormdata({
          name: "",
          Created_by: user?.name,
          DEPARTMENT: "",
          Asset_Type: 2,
        });
      }
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: `${error.response?.data?.Message || "An error occurred"}`,
      });
    }
  };

  const updatebtn = async () => {

    if (!formdata.DEPARTMENT) {
      toast({
        title: "Please Select a Department",
        variant: "destructive",
      });
      return;
    }

    try {
      // Update the category with new data
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/purchase/Updatecategory`,
        {
          name: formdata.name,
          id: Id,
          DEPARTMENT: formdata.DEPARTMENT,
        },
        {
          headers: {
            compcode: user?.Comp_Code, name: user?.name,
          },
        }
      );

      if (result.status === 200) {
        Swal.fire({
          icon: "success",
          title: "Success!",
          text: "Category Updated successfully.",
        });

        await employeeview();
        // Reset form data
        setFormdata({
          name: "",
          Created_by: user?.name,
          DEPARTMENT: "",
          Asset_Type: 2,
        });
        setIsUpateDisabled(true);
        setIsSaveDisabled(false);
      }
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: "Error",
        text: `${error.response?.data?.Message || "An error occurred"}`,
      });
    }
  };

  const employeeview = async () => {
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/purchase/AllAssetCategoryView`,
        {},
        {
          headers: {
            compcode: user?.Comp_Code, name: user?.name,
          },
        }
      );
      console.log(result.data?.Result, "result.data?.Result");
      setTabledata(result.data?.Result);
    } catch (error) {
      console.error("Error occurred while making the get request:", error);
    }
  };

  useEffect(() => {
    employeeview();
  }, []);

  const DepartmentMaster = async () => {
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/purchase/DepartmentData`,
        {},
        {
          headers: {
            compcode: user?.Comp_Code, name: user?.name,
          },
        }
      );
      setDepartmentData(result.data.Result);
    } catch (error) {
      console.error("Error occurred while making the get request:", error);
    }
  };

  useEffect(() => {
    DepartmentMaster();
  }, []);

  const ondoubleclick = async (row) => {
    setFormdata((prev) => ({
      ...prev,
      name: row.name || "",
      DEPARTMENT: row.DEPARTMENT || "",
      Created_by: row.Created_by || user?.name,
      Asset_Type: row.Asset_Type || 2,
    }));
    setId(row.Id);
    setIsUpateDisabled(false);
    setIsSaveDisabled(true);
  };

  return (
    <main className=" w-full">

      <div className="col-span-12 flex flex-col md:flex-row md:items-center md:justify-between gap-3 mt-1">

        {/* LEFT SIDE */}
        <div className="flex gap-3 items-center">
          {/* <IoCart size={34} className="shrink-0" title="Purchase" /> */}
           <Image src="/Purchase/category_Master.svg" alt="Autovyn" width={50} height={50} className="text-white" />
          <div className="flex flex-col">
            <h1 className="font-bold text-lg sm:text-xl lg:text-2xl text-header dark:text-white uppercase">
              ADD CATEGORY
            </h1>
            <h2 className="font-semibold text-sm sm:text-base lg:text-lg text-[#757575] dark:text-white">
              Create and manage asset categories department wise
            </h2>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 md:gap-3 w-full md:w-auto">
          <Button
            variant={"save"}
            onClick={submitbtn}
            disabled={IsSaveDisabled}
            className="flex-1 sm:flex-none px-0 sm:px-8  md:px-8"
          >
            Save
          </Button>

          <Button
            variant={"update"}
            onClick={updatebtn}
            disabled={IsUpateDisabled}
            className="flex-1 sm:flex-none px-0 sm:px-6  md:px-6"
          >
            Update
          </Button>

          <Button
            variant={"print"}
            onClick={() => window.history.back()}
            className="flex-1 sm:flex-none px-0 sm:px-8  md:px-8"
          >
            Back
          </Button>
        </div>

      </div>

      <div className="grid grid-cols-12  gap-3 w-full" >
        <div className="col-span-12 xl:col-span-4  mt-2 gap-2 md:gap-3  rounded-b p-2 md:p-4 h-auto lg:h-auto sm:h-auto xl:h-[580px]  bg-white dark:bg-black border border-borderColor dark:border-borderColor-dark shadow">

          <div className="grid grid-cols-12">
            <div className="col-span-12 md:col-span-12  items-center justify-center" >
              <Ainput
                title="Name"
                type="text"
                handleInputChange={handleInputChange}
                name={"name"}
                value={formdata.name}
                autoComplete="off"
              />
            </div>
            <div className="col-span-12 md:col-span-12  items-center justify-center ">
              <Fselect
                key={formdata.DEPARTMENT || "empty"}
                name="DEPARTMENT"
                option={DepartmentData}
                handleInputChange={handleInputChange}
                title={"Department"}
                initialValue={formdata.DEPARTMENT}
              />
            </div>
          </div>
        </div>

        <div className="col-span-12 xl:col-span-8">
          <div className="grid grid-cols-12 mt-2 gap-2 md:gap-3  rounded-b p-2 md:p-4 bg-white dark:bg-black border border-borderColor dark:border-borderColor-dark shadow">
            <div className="col-span-12 xl:col-span-12">
              <DataTable
                columns={columns}
                data={tabledata}
                onRowDoubleClick={ondoubleclick}
                filterPosition="FilterData"
                numericFilterColumns={[]}
                // height={200}
                height="450px"
              />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};

export default Gatepass;
