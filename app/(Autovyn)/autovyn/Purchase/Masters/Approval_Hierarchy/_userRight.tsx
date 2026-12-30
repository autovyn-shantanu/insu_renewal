"use client";
import Swal from "sweetalert2";
import React, { useState, useEffect } from "react";
import Ainput from "@/components/atoms/Input";
import axios from "axios";
import SelectSearch from "@/components/atoms/Select";
import SmallTitle from "@/components/atoms/smallTitle";
import MediumTitle from "@/components/atoms/MediumTitle";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/app/hooks/use-current-user";
import CustomInputWithDatalist from "@/components/atoms/selectsearch";
import DataTable from "@/components/Templates/reactTable";
import { LuRefreshCcwDot } from "react-icons/lu";
import { useRouter } from "next/navigation";
import HashloaderComponent from "@/components/Templates/hashloader";
import { IoCart } from "react-icons/io5";
import Image from "next/image";

interface User {
  empcode: string | null;
  UTD: number;
  EMPNAME: string | null;
  module_code: string | null;
  approver1_A: string | null;
  approver1_B: string | null;
  approver2_A: string | null;
  approver2_B: string | null;
  approver3_A: string | null;
  approver3_B: string | null;
  Location: string | null;
  CORPORATEMAILID: string | null;
  MOBILE_NO: string | null;
  EMPLOYEEDESIGNATION: string | null;
  Created_by: string | null;
}

const UserRightsPage = () => {
  //States
  const user = useCurrentUser();
  const initialUser: User = {
    empcode: null,
    UTD: 0,
    EMPNAME: null,
    module_code: null,
    approver1_A: null,
    approver1_B: null,
    approver2_A: null,
    approver2_B: null,
    approver3_A: null,
    approver3_B: null,
    Location: null,
    CORPORATEMAILID: null,
    MOBILE_NO: null,
    EMPLOYEEDESIGNATION: null,
    Created_by: user?.id,
  };
  const [options, setOptions] = useState(null);
  const [ModuleOptions, setModuleOptions] = useState([]);
  const [Department, setDepartment] = useState([]);
  const [User, setUser] = useState<User>(initialUser);
  const [UserCode, setUserCode] = useState(null);
  const [tabledata, settabledata] = useState([]);
  const [isClicked, setisClicked] = useState(false);
  const [Location, setLocation] = useState([]);

  useEffect(() => {
    setisClicked(true);
    fetchData();
  }, []);

  useEffect(() => { }, [isClicked]);
  useEffect(() => {
    if (User.module_code && User.branch && User.department) {
      fetchUserData();
    }
  }, [User.module_code, User.branch, User.department]);

  function showSideAlert(message, type) {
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
  const fetchUserData = async () => {
    try {
      setisClicked(true);
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/users/BranchNameAndDepartmentapprovalmatrixfindOne`,
        {
          module_code: User.module_code,
          branch: User.branch,
          department: User.department,
        },
        {
          headers: {
            compcode: user?.Comp_Code,
            name: user?.name,
          },
        }
      );
      setisClicked(false);
      const data = response.data;
      // console.log(data,"data")
      settabledata(
        [...(data.approval_matrix || [])].sort(
          (a: any, b: any) => Number(b.UTD) - Number(a.UTD)
        )
      );
      setUser((prev: User) => ({
        ...prev,
        UTD: 0,
        approver1_A: null,
        approver1_B: null,
        approver1_C: null,
        approver2_A: null,
        approver2_B: null,
        approver2_C: null,
        approver3_A: null,
        approver3_B: null,
        approver3_C: null,
        ...data?.result,
        Created_by: user?.id,
      }));
    } catch (error) {
      setisClicked(false);
      console.error("An error occurred while fetching data:", error);
      throw error; // Throwing the error to propagate it to the caller
    }
  };

  const fetchData = async () => {
    if (options) return;
    setisClicked(true);
    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/users/findAllEmployee`,
        {
          branch: user?.branch,
        },
        {
          headers: {
            compcode: user?.Comp_Code,
            name: user?.name,
          },
        }
      );
      setOptions(response.data.data);
      setModuleOptions(response.data.BranchNameAndDepartment);
      setLocation(response.data.location);
      setDepartment(response.data.department);
      setisClicked(false);
    } catch (e) {
      setisClicked(false);
      console.log(e);
    }
  };

  const handleSelectChange = async (name, value) => {
    try {
      setUserCode(value);
      setUser(initialUser);
      setUser((prev: User) => ({
        ...prev,
        [name]: value,
      }));
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  const handleInputChange = (name: string, value: any): void => {
    setUser((prev: User) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleModuleInputChange = (name: string, value: any): void => {
    console.log(name, value, "inside select change ");
    console.log(tabledata);
    const foundItem = tabledata?.find((item) => item.module_code === value);
    console.log(foundItem);
    if (foundItem) {
      setUser((prev: User) => ({
        ...prev,
        ...foundItem,
      }));
    } else {
      setUser((prev: User) => ({
        ...prev,
        [name]: value,
        UTD: 0,
        approver1_A: null,
        approver1_B: null,
        approver2_A: null,
        approver2_B: null,
        approver3_A: null,
        approver3_B: null,
      }));
    }
  };

  const doubleclicked = (row) => {
    setUser((prev: User) => ({
      ...prev,
      ...row,
    }));
  };

  const updateUserData = async () => {
    try {
      setisClicked(true);

      if (!User.module_code) {
        showSideAlert("Please select a Module", "warning");
        setisClicked(false);
        return;
      }
      if (!User.branch || !User.department) {
        showSideAlert("Please select both Branch and Department", "warning");
        setisClicked(false);
        return;
      }

      const approverFields = [
        "approver1_A",
        "approver1_B",
        "approver1_C",
        "approver2_A",
        "approver2_B",
        "approver2_C",
        "approver3_A",
        "approver3_B",
        "approver3_C",
      ];
      const enteredApprovers = approverFields
        .map((f) => String((User as any)[f] || "").trim())
        .filter(Boolean);

      const duplicateExists = (tabledata || []).some((row: any) => {
        if (User.UTD && Number(row.UTD) === Number(User.UTD)) return false;
        const sameCombo =
          String(row.module_code || "") === String(User.module_code || "") &&
          String(row.branch || "") === String(User.branch || "") &&
          String(row.department || "") === String(User.department || "");
        if (!sameCombo) return false;
        return approverFields.some((f) => {
          const val = String(row[f] || "").trim();
          return val && enteredApprovers.includes(val);
        });
      });

      if (duplicateExists) {
        showSideAlert(
          "This approver code already exists for the selected Module, Branch, and Department.",
          "warning"
        );
        setisClicked(false);
        return;
      }
      if (
        !User.approver1_A &&
        !User.approver1_B &&
        !User.approver2_A &&
        !User.approver2_B &&
        !User.approver3_A &&
        !User.approver3_B
      ) {
        showSideAlert("Please select An Approval", "warning");
        setisClicked(false);
        return;
      }

      // Check if this is an update (existing record has UTD value)
      const isUpdate = User.UTD && User.UTD !== 0;

      
      const response = await axios.post(
        
        `${process.env.NEXT_PUBLIC_URL}/users/BranchNameAndDepartmentapprovalmatrixsave`,
        { ...User, Created_by: user?.id },
        {
          headers: {
            compcode: user?.Comp_Code,
            name: user?.name,
          },
        }
      );

      if (response.status === 200) {
        setisClicked(false);
        fetchUserData();

        // Show appropriate message based on action
        if (isUpdate) {
          showSideAlert("Approval hierarchy updated successfully.", "success");
        } else {
          showSideAlert("Approval hierarchy created successfully.", "success");
        }
      }
    } catch (error) {
      setisClicked(false);
      const isUpdate = User.UTD && User.UTD !== 0;

      Swal.fire({
        icon: "error",
        title: "Error!",
        text: `Failed to ${isUpdate ? 'update' : 'create'} approval hierarchy. Please try again.`,
      });

      showSideAlert(`Failed to ${isUpdate ? 'update' : 'create'} approval hierarchy. Please try again.`, "error");
      throw error;
    }
  };


  const columns1 = [
    { Header: "UTD", accessor: "UTD" },
    { Header: "Module", accessor: "module_code" },
    { Header: "department", accessor: "department1" },
    { Header: "branch", accessor: "branch1" },
    { Header: "Apr 1 A", accessor: "approver1_A" },
    { Header: "Apr 1 B", accessor: "approver1_B" },
    { Header: "Apr 1 C", accessor: "approver1_C" },
    { Header: "Apr 2 A", accessor: "approver2_A" },
    { Header: "Apr 2 B", accessor: "approver2_B" },
    { Header: "Apr 2 C", accessor: "approver2_C" },
    { Header: "Apr 3 A", accessor: "approver3_A" },
    { Header: "Apr 3 B", accessor: "approver3_B" },
    { Header: "Apr 3 C", accessor: "approver3_C" },
  ];

  const router = useRouter();

  const back = () => {
    history.back();
  };

  return (
    <main className="grid grid-cols-12 w-full gap-3 ">
      <section className=" bg-blueGray-50 col-span-12 pb-2">
        <div className="w-full">

          <div className="col-span-12 flex flex-col  gap-4 md:flex-row   md:justify-between mt-1">
            <div className="flex gap-3 items-center">
              <Image src="/Purchase/Approval_Hierarchy.svg" alt="Autovyn" width={50} height={50} className="text-white" />
              {/* <IoCart size={38} className="" title="Purchase" /> */}
              <div className="">
                <h1 className=" gap-3 font-bold text-xl  lg:text-2xl text-header dark:text-white flex items-center gap-x-3 uppercase">
                  Approval Hierarchy
                </h1>
                <h2 className="font-semibold  text-base  lg:text-lg text-[#757575] dark:text-white flex items-center">
                  Manage module, branch and department wise approval workflow
                </h2>
              </div>
            </div>
            <div className="flex gap-3 px-11 md:px-0 mt-0 md:mt-2">
              <Button
                type="button"
                variant={User.UTD && User.UTD !== 0 ? "update" : "save"}
                className="px-7"
                onClick={updateUserData}
              >
                {User.UTD && User.UTD !== 0 ? "Update" : "Save"}
              </Button>
              <Button type="button" variant={"print"} onClick={back} className="px-7">
                Back
              </Button>
            </div>
          </div>



          <div className="grid grid-cols-12">
            <div className="col-span-12  mt-2 gap-2 md:gap-3  rounded-b p-2 md:p-4 bg-white dark:bg-black border border-borderColor dark:border-borderColor-dark shadow">
              <div className="flex flex-wrap">
                <div className=" w-full lg:w-1/3 px-1">
                  <SelectSearch
                    name={"module_code"}
                    title={"Module"}
                    selectedValue={User.module_code}
                    options={ModuleOptions}
                    handleInputChange={handleModuleInputChange}
                    labelClass="text-base font-semibold  dark:!text-[#38bdf8]"
                  />
                </div>
                <div className="w-full lg:w-1/3 px-1">
                  <SelectSearch
                    name={"branch"}
                    title={"Branch"}
                    selectedValue={User.branch}
                    options={Location}
                    handleInputChange={handleModuleInputChange}
                    labelClass="text-base font-semibold  dark:!text-[#38bdf8]"
                  />
                </div>
                <div className="w-full lg:w-1/3 px-1">
                  <SelectSearch
                    name={"department"}
                    title={"Department"}
                    selectedValue={User.department}
                    options={Department}
                    handleInputChange={handleModuleInputChange}
                    labelClass="text-base font-semibold  dark:!text-[#38bdf8]"
                  />
                </div>
                <div className="w-full lg:w-1/3 px-1">
                  <CustomInputWithDatalist
                    className={""}
                    idPrefix="approver1_A"
                    name="approver1_A"
                    title="Approver 1 (A)"
                    options={options}
                    selectedValue={User.approver1_A}
                    handleInputChange={handleInputChange}
                  />
                </div>
                <div className="w-full lg:w-1/3 px-1">
                  <CustomInputWithDatalist
                    className={""}
                    idPrefix="approver1_B"
                    name="approver1_B"
                    title={"Approver 1 (B)"}
                    options={options}
                    selectedValue={User.approver1_B}
                    handleInputChange={handleInputChange}
                  />
                </div>
                <div className="w-full lg:w-1/3 px-1">
                  <CustomInputWithDatalist
                    className={""}
                    idPrefix="approver1_C"
                    name="approver1_C"
                    title={"Approver 1 (C)"}
                    options={options}
                    selectedValue={User.approver1_C}
                    handleInputChange={handleInputChange}
                  />
                </div>
                <div className="w-full lg:w-1/3 px-1">
                  <CustomInputWithDatalist
                    className={""}
                    idPrefix="approver2_A"
                    name="approver2_A"
                    title={"Approver 2 (A)"}
                    options={options}
                    selectedValue={User.approver2_A}
                    handleInputChange={handleInputChange}
                  />
                </div>
                <div className="w-full lg:w-1/3 px-1">
                  <CustomInputWithDatalist
                    className={""}
                    idPrefix="approver2_B"
                    name="approver2_B"
                    title={"Approver 2 (B)"}
                    options={options}
                    selectedValue={User.approver2_B}
                    handleInputChange={handleInputChange}
                  />
                </div>
                <div className="w-full lg:w-1/3 px-1">
                  <CustomInputWithDatalist
                    className={""}
                    idPrefix="approver2_C"
                    name="approver2_C"
                    title={"Approver 2 (C)"}
                    options={options}
                    selectedValue={User.approver2_C}
                    handleInputChange={handleInputChange}
                  />
                </div>
                <div className="w-full lg:w-1/3 px-1">
                  <CustomInputWithDatalist
                    className={""}
                    idPrefix="approver3_A"
                    name="approver3_A"
                    title={"Approver 3 (A)"}
                    options={options}
                    selectedValue={User.approver3_A}
                    handleInputChange={handleInputChange}
                  />
                </div>
                <div className="w-full lg:w-1/3 px-1">
                  <CustomInputWithDatalist
                    className={""}
                    idPrefix="approver3_B"
                    name="approver3_B"
                    title={"Approver 3 (B)"}
                    options={options}
                    selectedValue={User.approver3_B}
                    handleInputChange={handleInputChange}
                  />
                </div>
                <div className="w-full lg:w-1/3 px-1">
                  <CustomInputWithDatalist
                    className={""}
                    idPrefix="approver3_C"
                    name="approver3_C"
                    title={"Approver 3 (C)"}
                    options={options}
                    selectedValue={User.approver3_C}
                    handleInputChange={handleInputChange}
                  />
                </div>
              </div>
            </div>
            <div className="col-span-12 mt-2 gap-2 md:gap-3  rounded-b p-2 md:p-4 bg-white dark:bg-black border border-borderColor dark:border-borderColor-dark shadow">
              <DataTable
                columns={columns1}
                selectValue="UTD"
                data={tabledata}
                height="350px"
                onRowDoubleClick={doubleclicked}
                filterPosition="FilterData"
                numericFilterColumns={[]}

              />
            </div>
          </div>
        </div>
      </section>

      <HashloaderComponent isLoading={isClicked} />
    </main>
  );
};

export default UserRightsPage;
