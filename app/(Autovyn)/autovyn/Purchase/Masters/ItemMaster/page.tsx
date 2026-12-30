"use client";
import { useCurrentUser } from "@/app/hooks/use-current-user";
import Ainput from "@/components/atoms/Input";
import MediumTitle from "@/components/atoms/MediumTitle";
import { Button } from "@/components/ui/button";
import axios from "axios";
import { useToast } from "@/components/ui/use-toast";
import React, { useEffect, useState } from "react";
import SelectSearch from "@/components/atoms/Select";
import { useSearchParams } from "next/navigation";
import Swal from "sweetalert2";
import Eselect from "@/components/atoms/EselectAsset";
import { IoCart } from "react-icons/io5";
import Image from "next/image";
import TutorialHelpButton from "@/components/TutorialHelpButton1";
function showSideAlert(message, type) {
  const Toast = Swal.mixin({
    toast: true,
    position: "top-end",
    showConfirmButton: false,
    timer: 3000,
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

interface PurchaseReq {
  Name: string | null;
  Model: string | null;
  Category: string | null;
  Subcategory: string | null;
  Asset_Nature: string | null;
  ITEM_TYPE: string | null;
  UOM1: string | null;
  Unit_Rate: string | null;
  Created_By: string | null;
  Location: string | null;
  Qty: string | null;
  ITEM_SUB_TYPE: string | null;
  Max_Qty: number | null;
  Min_Qty: number | null;
  Lead_Days: number | null;
}
const itemSubtype = [
  { value: "1", label: "Routine" },
  { value: "2", label: "Non-Routine" },
];


const PurchaseOrder = () => {
  const user = useCurrentUser();
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const UTD = searchParams.get("UTD");

  const initialPurchaseReq: PurchaseReq = {
    Name: null,
    Model: null,
    Category: null,
    Subcategory: null,
    Asset_Nature: null,
    ITEM_TYPE: null,
    UOM1: null,
    Unit_Rate: null,
    Created_By: user?.id,
    Location: user?.branch,
    Qty: "1",
    ITEM_SUB_TYPE: null,
    Max_Qty: null,
    Min_Qty: null,
    Lead_Days: null,
  };
  const [formData, setformData] = useState<PurchaseReq>(initialPurchaseReq);
  const [Assetcategory, setAssetcategory] = useState([]);
  const [UOMoption, setUOMoption] = useState([]);
  const [Itemname, setItemname] = useState([]);


  const [itemCategoryType, setItemCategoryType] = useState<string>("");

  const validateProduct = () => {
    if (!itemCategoryType) {
      toast({ title: "Please Select Item (Fixed / Consumable)", variant: "destructive" });
      return false;
    }
    if (!formData.Name?.trim()) {
      toast({ title: "Please Enter Item Name", variant: "destructive" });
      return false;
    }

    if (itemCategoryType === "Fixed" && !formData.Model?.trim()) {
      toast({ title: "Please Enter Item Serial No", variant: "destructive" });
      return false;
    }

    // if (!formData.Model?.trim()) {
    //   toast({ title: "Please Enter Item Code", variant: "destructive" });
    //   return false;
    // }

    if (!formData.Category) {
      toast({ title: "Please Select the Category", variant: "destructive" });
      return false;
    }

    if (!formData.Subcategory) {
      toast({ title: "Please Select the Subcategory", variant: "destructive" });
      return false;
    }

    if (!formData.ITEM_TYPE) {
      toast({ title: "Please Select the Item Type", variant: "destructive" });
      return false;
    }

    if (!formData.UOM1) {
      toast({ title: "Please Select the UOM", variant: "destructive" });
      return false;
    }

    if (!formData.Asset_Nature || !String(formData.Asset_Nature).trim()) {
      toast({ title: "Please Enter HSN Code", variant: "destructive" });
      return false;
    }

    if (!/^\d{4,8}$/.test(String(formData.Asset_Nature).trim())) {
      toast({ title: "HSN Code must be between 4 and 8 digits", variant: "destructive" });
      return false;
    }

    // Minimum Stock Mandatory
    if (
      formData.Min_Qty === null ||
      formData.Min_Qty === undefined ||
      String(formData.Min_Qty).trim() === ""
    ) {
      toast({
        title: "Please Enter Minimum Stock",
        variant: "destructive",
      });
      return false;
    }

    // Maximum Stock Mandatory
    if (
      formData.Max_Qty === null ||
      formData.Max_Qty === undefined ||
      String(formData.Max_Qty).trim() === ""
    ) {
      toast({
        title: "Please Enter Maximum Stock",
        variant: "destructive",
      });
      return false;
    }

    const minQty = Number(formData.Min_Qty);
    const maxQty = Number(formData.Max_Qty);

    if (
      !Number.isFinite(minQty) ||
      !Number.isFinite(maxQty) ||
      minQty < 0 ||
      maxQty < 0
    ) {
      toast({
        title: "Minimum and Maximum Stock must be valid non-negative numbers",
        variant: "destructive",
      });
      return false;
    }

    if (minQty > maxQty) {
      toast({
        title: "Minimum Stock cannot be greater than Maximum Stock",
        variant: "destructive",
      });
      return false;
    }

    return true;
  };
  const handleInputChange = (name, value) => {
    setformData((prevRow) => ({
      ...prevRow,
      [name]: value,
    }));
  };

  const calculateTotalSum = () => {
    let taxableValue = 0;
    let discountedPrice = 0;
    let taxAmount = 0;
    let netAmount = 0;



    return { taxableValue, discountedPrice, taxAmount, netAmount };
  };
  const totals = calculateTotalSum();

  const AddBranch = async () => {
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Purchase/PurchaseEntryAsset`,
        {},
        {
          headers: {
            compcode: user?.Comp_Code, name: user?.name,
          },
        }
      );
      console.log(result.data, "komalnuwal");
      setAssetcategory(result.data);
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  useEffect(() => {
    AddBranch();
  }, []);

  const ItemName = async () => {
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/purchase/getsubcategoryandUOM`,
        {
          category: formData.Category,
        },
        {
          headers: {
            compcode: user?.Comp_Code, name: user?.name,
          },
        }
      );
      console.log(result.data, "kskssksks");
      setItemname(result.data.result);
      setUOMoption(result.data.UOM);
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  useEffect(() => {
    if (formData.Category) {
      ItemName();
    }
  }, [formData?.Category]);

  const itemtype = [
    { value: "1", label: "Parts" },
    { value: "2", label: "Service" },
    { value: "3", label: "Capital Goods" },
  ];

  const AddProduct = async () => {
    if (!validateProduct()) return;
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Purchase/AddProductItems`,
        {
          formData: formData,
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
          text: "Item Added successfully.",
        });
        // Reset formdata1 and states
        setformData({
          Name: null,
          Model: null,
          Category: null,
          Subcategory: null,
          Asset_Nature: null,
          ITEM_TYPE: null,
          UOM1: null,
          Unit_Rate: null,
          Created_By: user?.id,
          Location: user?.branch,
          Qty: "1",
        });

        window.location.reload()
      }
    } catch (error) {
      console.log(error, "error");
      Swal.fire({
        icon: "error",
        title: `${error.response?.data.message}`,
      });
      console.error("Error fetching data:", error);
    }
  };

  const UpdateProduct = async () => {
    if (!validateProduct()) return;
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Purchase/UpdateProductItems`,
        {
          formData: formData,
          UTD: UTD,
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
          text: "Item Updated successfully.",
        });
        // Reset formdata1 and states
        setformData({
          Name: null,
          Model: null,
          Category: null,
          Subcategory: null,
          Asset_Nature: null,
          ITEM_TYPE: null,
          UOM1: null,
          Unit_Rate: null,
          Created_By: user?.id,
          Location: user?.branch,
          Qty: "1",
        });

        window.history.back();
      }
    } catch (error) {
      console.log(error, "error");
      Swal.fire({
        icon: "error",
        title: `${error.response?.data.message}`,
      });
      console.error("Error fetching data:", error);
    }
  };

  const SetProductforPurchase = async () => {
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Purchase/SetProductforPurchase`,
        {
          UTD: UTD,
        },
        {
          headers: {
            compcode: user?.Comp_Code, name: user?.name,
          },
        }
      );
      setformData({
        ...result.data.ItemMaster,
        Qty: result.data.ItemMaster?.Qty ?? "1",
      });
      setItemCategoryType(
        result.data.ItemMaster?.Model &&
          String(result.data.ItemMaster.Model).trim() !== ""
          ? "Fixed"
          : "Consumable",
      );
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  useEffect(() => {
    if (UTD) {
      SetProductforPurchase();
    }
  }, [UTD]);

  return (
    <div>
      <div className="grid grid-cols-12 gap-3">
        <div className="lg:col-span-12   md:col-span-12 col-span-12">

          <div className="col-span-12 flex flex-col md:flex-row md:items-center md:justify-between gap-3 mt-1">
            <div className="flex gap-3 items-center">
              {/* <IoCart size={34} className="shrink-0" title="Purchase" /> */}
              <Image src="/Purchase/Item_Master.svg" alt="Autovyn" width={60} height={60} className="text-white" />
              <div className="flex flex-col">
                <h1 className="font-bold text-lg sm:text-xl lg:text-2xl text-header dark:text-white uppercase">
                  ITEM MASTER CREATION
                </h1>

                <h2 className="font-semibold text-sm sm:text-base lg:text-lg text-[#757575] dark:text-white">
                  Manage purchase item master and vendor rate setup
                </h2>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 md:gap-3 w-full md:w-auto">
              <TutorialHelpButton
                moduleKey={"PURCHASE"}
                userId={user?.id}
              />
              {!UTD && (
                <Button variant="save" onClick={AddProduct} className="flex-1 sm:flex-none px-0 sm:px-8  md:px-8">
                  Save
                </Button>
              )}
              {UTD && (
                <Button variant="update" onClick={UpdateProduct} className="flex-1 sm:flex-none px-0 sm:px-6  md:px-6">
                  Update
                </Button>
              )}
              <Button variant={"print"} onClick={() => history.back()} className="flex-1 sm:flex-none px-0 sm:px-8  md:px-8">
                Back
              </Button>
            </div>

          </div>


          <div className="grid grid-cols-12 items-end mt-2 gap-2 md:gap-3  rounded-b p-2 md:p-4 bg-white dark:bg-black border border-borderColor dark:border-borderColor-dark shadow">
            <div className="col-span-12  lg:col-span-3  md:col-span-6">
              <SelectSearch
                name="itemCategoryType"
                options={[
                  { value: "Fixed", label: "Fixed" },
                  { value: "Consumable", label: "Consumable" },
                ]}
                title="Item"
                redlabel="*"
                selectedValue={itemCategoryType}
                handleInputChange={(_n: string, val: string) => {
                  setItemCategoryType(val);
                  if (val !== "Fixed") handleInputChange("Model", "");
                }}
              />
            </div>
            <div className="col-span-12  lg:col-span-3  md:col-span-6">
              <Ainput
                handleInputChange={handleInputChange}
                value={formData?.Name}
                type={"text"}
                title="Item Name"
                name={"Name"}
                autoComplete="off"
                redlabel="*"
              />
            </div>
            {itemCategoryType === "Fixed" && (
              <div className="col-span-12  lg:col-span-3  md:col-span-6">
                <Ainput
                  handleInputChange={handleInputChange}
                  value={formData?.Model}
                  type={"text"}
                  title="Item Serial No"
                  redlabel="*"
                  name={"Model"}
                />
              </div>
            )}
            <div className="col-span-12  lg:col-span-3  md:col-span-6">
              <SelectSearch
                name="Category"
                options={Assetcategory}
                handleInputChange={handleInputChange}
                title={"Asset Category"}
                errorMsg={!Assetcategory.length ? "No options Found" : ""}
                selectedValue={formData.Category}
                redlabel="*"
              />
            </div>
            <div className="col-span-12  lg:col-span-3  md:col-span-6">
              <SelectSearch
                name="Subcategory"
                options={Itemname}
                handleInputChange={handleInputChange}
                title={"Subcategory"}
                selectedValue={formData.Subcategory}
                redlabel="*"
              />
            </div>
            <div className="col-span-12  lg:col-span-3  md:col-span-6">
              <Ainput
                handleInputChange={handleInputChange}
                value={formData?.Asset_Nature}
                type={"text"}
                title="HSN Code"
                name={"Asset_Nature"}
                redlabel="*"
                ShortName
              />
            </div>
            <div className="col-span-12  lg:col-span-3  md:col-span-6">
              <SelectSearch
                name="ITEM_TYPE"
                options={itemtype}
                handleInputChange={handleInputChange}
                title={"Item Type"}
                selectedValue={formData.ITEM_TYPE}
                redlabel="*"
              />
            </div>
            <div className="col-span-12  lg:col-span-3  md:col-span-6">
              <SelectSearch
                name="UOM1"
                options={UOMoption}
                handleInputChange={handleInputChange}
                title={"UOM"}
                selectedValue={formData.UOM1}
                ShortName
                redlabel="*"
              />
            </div>
            <div className="col-span-12  lg:col-span-3  md:col-span-6">
              <Ainput
                handleInputChange={handleInputChange}
                value={formData?.Unit_Rate}
                type={"text"}

                title="Purchase Rate"
                name={"Unit_Rate"}
              />
            </div>
            <div className="col-span-12  lg:col-span-3  md:col-span-6 mt-1">
              <SelectSearch
                name="ITEM_SUB_TYPE"
                options={itemSubtype}
                handleInputChange={handleInputChange}
                title={"Item Sub Type"}
                selectedValue={formData.ITEM_SUB_TYPE}
              />
            </div>
            {/* // add new fields */}
            <div className="col-span-12  lg:col-span-3  md:col-span-6">
              <Ainput
                handleInputChange={handleInputChange}
                value={formData?.Lead_Days}
                type={"number"}
                title="Lead time (days)"
                name={"Lead_Days"}
              />
            </div>

            <div className="col-span-12  lg:col-span-3  md:col-span-6">
              <Ainput
                handleInputChange={handleInputChange}
                value={formData?.Min_Qty}
                type={"number"}
                title="Minimum stock"
                name={"Min_Qty"}
                redlabel="*"
              />
            </div>

            <div className="col-span-12  lg:col-span-3  md:col-span-6">
              <Ainput
                handleInputChange={handleInputChange}
                value={formData?.Max_Qty}
                type={"number"}
                title="Maximum stock"
                name={"Max_Qty"}
                redlabel="*"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PurchaseOrder;