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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
    Group_Id: "",
    Created_by: user?.name,
  };

  const [formdata, setFormdata] = useState(initaldata);
  const [tabledata, setTabledata] = useState([]);
  const [DepartmentData, setDepartmentData] = useState([]);
  const [IsUpateDisabled, setIsUpateDisabled] = useState(true);
  const [IsSaveDisabled, setIsSaveDisabled] = useState(false);
  const [Id, setId] = useState([]);
  const [purchaseValues, setPurchaseValues] = useState({});
  const [IsDialogOpen6, setIsDialogOpen6] = useState(false);

  const columns = [
    {
      Header: "Request Id",
      accessor: "Id",
      width: 10,
    },
    {
      Header: "Subcategory Name",
      accessor: "name",
      width: 10,
    },
    {
      Header: "Category Name",
      accessor: "CategoryName",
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
    console.log(formdata, "formdata");
    try {
      // Now submit the subcategory data
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/purchase/Subcategory`,
        formdata,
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
          text: "SubCategory Added successfully.",
        });
        await employeeview();
        // Reset formdata1 and states
        setFormdata({
          name: "",
          Group_Id: "",
          Created_by: user?.name,
        });
      }
    } catch (error) {
      Swal.fire({
        icon: "error",
        title: `${error.response?.data.Message}`,
      });
      console.error("Error saving subcategory:", error);
    }
  };

  const updatebtn = async () => {
    try {
      // Update the category with new data
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/purchase/Updatesubcategory`,
        {
          name: formdata.name,
          id: Id,
          GroupId: formdata.Group_Id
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
          text: "Subcategory Updated successfully.",
        });

        await employeeview();
        // Reset form data
        setFormdata({
          name: "",
          Group_Id: "",
          Created_by: user?.name,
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
        `${process.env.NEXT_PUBLIC_URL}/purchase/AllAssetSubCategoryView`,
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

  const ondoubleclick = async (row) => {
    console.log(row, 'rowrowrow')
    setFormdata((prev) => ({
      ...prev,
      name: row.name || "",
      Group_Id: row.Group_Id || "",
      Created_by: row.Created_by || user?.name,
    }));
    setId(row.Id);
    setIsUpateDisabled(false);
    setIsSaveDisabled(true);
  };

  const SetPurchaseMonth = async () => {
    const values = Array.from({ length: 12 }, (_, index) => {
      const monthKey = String(index + 1).padStart(2, "0");
      return {
        Month: monthKey,
        Purchase_Value: purchaseValues[monthKey] || "",
      };
    }).filter((item) => item.Purchase_Value.trim() !== "");

    try {
      const payload = {
        SubcategoryId: Id,
        purchaseData: values,
        Created_by: user?.name
      };

      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/purchase/AddPurchaseMonth`,
        payload,
        {
          headers: {
            compcode: user?.Comp_Code, name: user?.name,
          },
        }
      );
      toast({
        title: `Purchase Value Set Successfully`,
        variant: "default",
      });
      setIsDialogOpen6(false);
    } catch (error) {
      console.error("Error sending data to backend:", error);
    }
  };

  const toggleMothWisePurchase = async () => {
    console.log(Id, "subId");

    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/purchase/ViewPurchaseMonth`,
        {
          subId: Id,
        },
        {
          headers: {
            compcode: user?.Comp_Code, name: user?.name,
          },
        }
      );
      console.log(result.data, "akakaak");

      const updatedValues = result.data.reduce((acc, item) => {
        acc[item.Month] = item.Purchase_Value; // Use the Month as key
        return acc;
      }, {});

      setPurchaseValues(updatedValues);
    } catch (error) {
      console.error("Error sending data to backend:", error);
    }
    setIsDialogOpen6(true);
  };

  const handleInputChangeMonth = (name, value) => {
    const monthKey = name.split("_")[1];
    setPurchaseValues((prev) => ({
      ...prev,
      [monthKey]: value,
    }));
  };

  const DepartmentMaster = async () => {
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/purchase/PurchaseEntryAsset`,
        {},
        {
          headers: {
            compcode: user?.Comp_Code, name: user?.name,
          },
        }
      );
      setDepartmentData(result.data);
    } catch (error) {
      console.error("Error occurred while making the get request:", error);
    }
  };

  useEffect(() => {
    DepartmentMaster();
  }, []);

  return (
    <main className=" w-full pb-1">

      <div className="col-span-12 flex flex-col md:flex-row md:items-center md:justify-between gap-3 mt-1">
 
        <div className="flex gap-3 items-center">
          {/* <IoCart size={34} className="shrink-0" title="Purchase" /> */}
           <Image src="/Purchase/category_Master.svg" alt="Autovyn" width={50} height={50} className="text-white" />
          <div className="flex flex-col">
            <h1 className="font-bold text-lg sm:text-xl lg:text-2xl text-header dark:text-white uppercase">
              ADD SUBCATEGORY
            </h1>
            <h2 className="font-semibold text-sm sm:text-base lg:text-lg text-[#757575] dark:text-white">
               Add and maintain asset subcategory master data
            </h2>
          </div>
        </div>

        {/* RIGHT SIDE BUTTONS */}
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


      <div className="grid grid-cols-12 w-full gap-3">
        <div className="col-span-12 xl:col-span-4  mt-2 gap-2 md:gap-3  rounded-b p-2 md:p-4 h-auto lg:h-auto sm:h-auto xl:h-[580px]  bg-white dark:bg-black border border-borderColor dark:border-borderColor-dark shadow">
          <div className="grid grid-cols-12 ">
            <div className="col-span-12 ">
              <Fselect
                name="Group_Id"
                option={DepartmentData}
                handleInputChange={handleInputChange}
                title={"Category"}
                initialValue={formdata.Group_Id}
                key={formdata.Group_Id}
              />
            </div>

            <div className="col-span-12   ">
              <Ainput
                title="Subcategory Name"
                type="text"
                handleInputChange={handleInputChange}
                name="name"
                value={formdata.name}
                autoComplete="off"
              />
            </div>
          </div>

        </div>

        <div className="col-span-12 xl:col-span-8">
          <CardContent className="grid grid-cols-12  mt-2 gap-2 md:gap-3  rounded-b p-2 md:p-4 bg-white dark:bg-black border border-borderColor dark:border-borderColor-dark shadow">
            <div className="col-span-12 xl:col-span-12">
              <DataTable
                columns={columns}
                data={tabledata}
                onRowDoubleClick={ondoubleclick}
                filterPosition="FilterData"
                numericFilterColumns={[]}
                height="450px"
              />
            </div>
          </CardContent>
        </div>
      </div>

      <div className="col-span-12 mt-2 items-center">
        <Dialog open={IsDialogOpen6} onOpenChange={setIsDialogOpen6}>
          <DialogContent className="w-[750px] max-w-screen-lg xs:h-[600px] [&_button.absolute_svg]:w-8 [&_button.absolute_svg]:font-bold    
            [&_button.absolute_svg]:h-6 [&_button_svg]:text-header [&_button_svg]:dark:text-white border dark:border-borderColor-dark p-0">
          
              {/* <DialogTitle className="text-2xl font-bold text-[#1f3b73] dark:text-white">
                <SmallTitle text="ADD MONTH WISE PURCHASE VALUE" />
              </DialogTitle> */}

              <div className="flex justify-between items-center px-6 py-2 bg-[#F3F8FC] dark:bg-black border-b border-borderColor dark:border-borderColor-dark">
              <h2 className="text-xl font-bold text-[#1f3b73] dark:text-white">
                ADD MONTH WISE PURCHASE VALUE
              </h2>

            </div>

              <DialogDescription>

                <div className="lg:col-span-12 md:col-span-12 col-span-12 xs:col-span-12 bg-white dark:bg-black px-3">
                  <table className="w-full border-collapse border border-borderColor dark:border-borderColor-dark text-left overflow-y-scroll">
                    <thead>
                      <tr className="bg-gray-100">
                        <th className="border border-borderColor dark:border-borderColor-dark px-4 py-2 text-header dark:text-white">
                          Month
                        </th>
                        <th className="border border-borderColor dark:border-borderColor-dark px-4 py-2 text-header dark:text-white">
                          Purchase Value
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {Array.from({ length: 12 }, (_, index) => {
                        const monthKey = String(index + 1).padStart(2, "0"); // e.g., "01", "02"
                        return (
                          <tr key={index}>
                            <td className="border border-borderColor dark:border-borderColor-dark px-2 pb-2">
                              {monthKey}
                            </td>
                            <td className="border border-borderColor dark:border-borderColor-dark px-2 pb-2">
                              <Ainput
                                type="text"
                                name={`purchaseValue_${monthKey}`}
                                value={purchaseValues[monthKey] || ""} // Use purchaseValues
                                handleInputChange={handleInputChangeMonth}
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  <div className="flex justify-center mt-4">
                    <Button variant={"save"} onClick={SetPurchaseMonth} className="px-10">
                      SET
                    </Button>
                  </div>
                </div>
              </DialogDescription>
           
          </DialogContent>
        </Dialog>
      </div>
    </main>
  );
};

export default Gatepass;
