"use client";
import { useCurrentUser } from "@/app/hooks/use-current-user";
import { useState, useRef, useEffect } from "react";
import { FaUsers } from "react-icons/fa";
import axios from "axios";
import DataTable from "@/components/Templates/reactTable";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/use-toast";
import Swal from "sweetalert2";
import ATextArea from "@/components/atoms/textArea";
import Ainput from "@/components/atoms/Input";
import { EButton } from "@/components/atoms/Ebutton";
import { useFormData } from "../Purchase_Entry/Context/FormDataContext";
import { useReactToPrint } from "react-to-print";
import { Button } from "@/components/ui/button";
import Printpage from "./PurchasePrint1";
import InventorySelect from "@/components/atoms/inventoryselect";
import Eselect from "@/components/atoms/EselectAsset";
import HashloaderComponent from "@/components/Templates/hashloader";
import InventorySelect1 from "@/components/atoms/inventoryselect1";
import FileViewer from "../../asset/_FileViewer";
import { useSearchParams } from "next/navigation";
import { IoCart } from "react-icons/io5";
import Image from "next/image";

const itemtype = [
  { value: "2", label: "Parts" },
  { value: "3", label: "Service" },
  { value: "4", label: "Capital Goods" },
];

const registrationtype = [
  { value: "0", label: "Unknown" },
  { value: "1", label: "Composition" },
  { value: "2", label: "Consumer" },
  { value: "3", label: "Regular" },
  { value: "4", label: "Unregistered" },
];

const reverscharge = [
  { value: "0", label: "No" },
  { value: "1", label: "Yes" },
];
const Categoryoption1 = [
  { value: "0", label: "Eligible" },
  { value: "1", label: "In-Eligible" },
  { value: "2", label: "Exempted" },
  { value: "3", label: "Non GST" },
  { value: "4", label: "Not a Supply" },
  { value: "5", label: "Nil Rated" },
];

const AssetType = [
  { value: "0", label: "Serialized Asset" },
  { value: "1", label: "Non - Serialized Asset" },
]

const columns1 = [
  { Header: "Asset Name", accessor: "Name" },
  { Header: "Item", accessor: "Product_Code" },
  { Header: "Description", accessor: "Item_Name" },
  { Header: "Unit Price", accessor: "Basic_Price" },
  { Header: "HSN/SAC", accessor: "HSN" },
  { Header: "UOM", accessor: "UOM1Label" },
  { Header: "Available Qty", accessor: "Available_Quantity" },
];
const Form = ({ flagno, heading }) => {
  const user = useCurrentUser();
  const { toast } = useToast();
  const getCurrentDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };
  const [categoryoption, setcategoryoption] = useState(Categoryoption1);

  function showSideAlert(message: any, type: any) {
    const Toast = Swal.mixin({
      toast: true,
      position: "bottom-end",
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

  const formatDateInput = (date) => {
    const year = date.getFullYear();
    let month = (date.getMonth() + 1).toString().padStart(2, "0");
    let day = date.getDate().toString().padStart(2, "0");
    return `${year}-${month}-${day}`;
  };
  const CURRENTDATE = formatDateInput(new Date());

  const [formdata, setFormdata] = useState({
    Bill_Date: getCurrentDate(),
    Ref_Dt: "",
    Loc_Code: user?.branch,
    Tran_Type: "",
    Seq_No: "",
    Bill_No: "",
    print_name: "",
    LEDG_ACNT: "",
    Sale_Type: "",
    Narration: "",
    State_Code: "",
    GST: "",
    registration_type: null,
    Is_Rcm: "",
    DISP_ADD: "",
    Exp_Ledg4: "",
    Exp_Perc4: "",
    Exp_Amt4: "",
    Exp_Ledg5: "",
    Exp_Perc5: "",
    Exp_Amt5: "",
    Exp_Ledg6: "",
    Exp_Perc6: "",
    Exp_Amt6: "",
    Exp_Ledg7: "",
    Exp_Perc7: "",
    Exp_Amt7: "",
    Exp_Ledg8: "",
    Exp_Perc8: "",
    Exp_Amt8: "",
  });
  const searchParams = useSearchParams();
  const search = searchParams.get("UTD");
  const [booknameoption, setBooknameoption] = useState([]);
  const [ExpLedger, setExpLedger] = useState([]);
  const [PoOrders, setPoOrders] = useState([]);
  const [IncomeLedger, setIncomeLedger] = useState([]);
  const [ExpenseLedger, setExpenseLedger] = useState([]);
  const [Categoryoption, setCategoryoption] = useState([]);
  const [SubCategoryoption, setSubCategoryoption] = useState([]);
  const [partyacoption, setpartyacoption] = useState([]);
  const [ledgeroption, setLedgeroption] = useState([]);
  const [Brandsoption, setBrandsoption] = useState([]);
  const [batchoptions, setBatchoptions] = useState([]);
  const [Uomoption, setUomoption] = useState([]);
  const [isClicked, setIsClicked] = useState(false);
  const [EmpExperience, setEmpExperience] = useState([]);
  const [state, setState] = useState([]);
  const [currentRow, setCurrentRow] = useState({
    CURR_STOCK: "",
    SRNO: "",
    Sale_ledg1: "",
    Item_Name: "",
    Product_Code: "",
    // BATCH: "",
    // BRAND1: "",
    Location1: user?.branch,
    Cost_Center1: "",
    Category: "",
    SubCategory: "",
    Item_Type: "",
    HSN: "",
    Sup_Qty: "",
    UOM1: "",
    Basic_Price: "",
    discp: "",
    Disc_Amt: "",
    Taxable: "",
    Assessable_Rate: "",
    CGST_Perc: "",
    CGST: "",
    SGST_Perc: "",
    SGST: "",
    IGST_Perc: "",
    IGST: "",
    Cess_Perc: "",
    Cess_Amt: "",
    Inv_Amt: "",
    serialNumbers: [],
    isMaintain: false,
  });
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDialogOpen1, setIsDialogOpen1] = useState(false);
  const [Branch, setBranch] = useState([]);
  const [itemnamedropdown, setItemnamedropdown] = useState(null);
  const [itemnameinput, setItemnameinput] = useState(true);
  const [CostCenter, setCostCenter] = useState([]);
  const [Nature, setNature] = useState();
  const [Heading, setHeading] = useState();
  const [GstsFlag, setGstsFlag] = useState(2);
  const [statecode, setStatecode] = useState();
  const [Headingnameforsave, setHeadingnameforsave] = useState();
  const [showbatchInput, setShowbatchInput] = useState();
  const [showbatchDropdown, setShowbatchDropdown] = useState();
  const [showBranddropdow, setShowBranddropdow] = useState();
  const [Items, setItems] = useState([])

  const [selectedLabel, setSelectedLabel] = useState({
    Sale_ledg1Label: "",
    Item_NameLabel: "",
    // BRAND1Label: "",
    Location1Label: "",
    Cost_Center1Label: "",
    UOM1Label: "",
    Item_TypeLabel: "",
    CategoryLabel: "",
  });
  const { formData1, setFormData1 } = useFormData();
  const [ErrorMassage, setErrorMassage] = useState({});
  const [CURR_STOCKDisabled, setCURR_STOCKDisabled] = useState(false);
  const [isBRAND1Disabled, setIsBRAND1Disabled] = useState(false);
  const [Qty, setQty] = useState(true);
  const [isItem_TypeDisabled, setisItem_TypeDisabled] = useState(false);
  const [isdiscpDisabled, setIsdiscpDisabled] = useState(false);
  const [isUOM1Disabled, setIsUOM1Disabled] = useState(false);
  const [isBasic_PriceDisabled, setBasic_PriceDisabled] = useState(false);
  const [isHSNDisabled, setIsHSNDisabled] = useState(false);
  const [isCategoryDisabled, setIsCategoryDisabled] = useState(false);
  const [isLocation1Disabled, setIsLocation1Disabled] = useState(false);
  const [cgstprec, setCgstprec] = useState([]);
  const [igstprec, setIgstprec] = useState([]);
  const [cessprec, setCessprec] = useState([]);
  const [Isprint_name, setIsprint_name] = useState(false);
  const [IsState_Code, setIsState_Code] = useState(false);
  const [IsGST, setIsGST] = useState(false);
  const [Gstrequire, setGstrequire] = useState(false);
  const [selectedRowIndex, setSelectedRowIndex] = useState(-1);
  const [isLoading, setIsLoading] = useState(false);
  const [qtyflag, setQtyflag] = useState(2);
  const [Totalqty, setTotalqty] = useState();
  const srnoInputRef = useRef(null);
  const [compLogo, setCompLogo] = useState(null)
  const [MarutiLogo, setMarutiLogo] = useState(null)

  useEffect(() => {
    fetchCompLogoAndMarutiLogo();
  }, []);


  const fetchCompLogoAndMarutiLogo = async () => {
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/quotation/getMarutiLogoAndCompLogo`,
        {
          multi_loc: user?.branch,
        },
        {
          headers: {
            compcode: user?.Comp_Code, name: user?.name,
          },
        }
      );
      console.log(result, "fetchCompLogoAndMarutiLogo");
      setCompLogo(result.data.complogo)
      setMarutiLogo(result.data.MarutilogoImg)

    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };



  const handleKeyDown = (e) => {
    if (e.key === "Tab" && !e.shiftKey) {
      e.preventDefault();
      if (srnoInputRef.current) {
        srnoInputRef.current.focus();
      }
    }
  };
  const handleLabelChange = (name, label) => {
    console.log(label, "labeldsfcdfv");
    if (name === "Item_Name") {
      const firstPipeIndex = label.indexOf("|");
      const secondPipeIndex = label.indexOf("|", firstPipeIndex + 1);
      console.log(firstPipeIndex, "firstPipeIndex");
      if (
        firstPipeIndex !== -1 &&
        secondPipeIndex !== -1 &&
        secondPipeIndex > firstPipeIndex
      ) {
        const modifiedLabel = label
          .slice(firstPipeIndex + 1, secondPipeIndex)
          .trim(); // Trim whitespace around the extracted label
        return modifiedLabel;
      } else {
        console.warn("Unexpected label format for Item_Name:", label);
      }
    } else {
      const modifiedName = name + "Label";
      return label;
    }
  };
  useEffect(() => {
    const filteredArray = ExpLedger?.filter(
      (obj) => obj.value == currentRow?.Sale_ledg1
    );
    setSelectedLabel((prev) => ({
      ...prev,
      Sale_ledg1Label: filteredArray[0]?.label,
    }));
  }, [currentRow?.Sale_ledg1]);




  // useEffect(() => {
  //   const filteredArray = Brandsoption?.filter(
  //     (obj) => obj.value == currentRow?.BRAND1
  //   );
  //   setSelectedLabel((prev) => ({
  //     ...prev,
  //     BRAND1Label: filteredArray[0]?.label,
  //   }));
  // }, [currentRow?.BRAND1]);

  useEffect(() => {
    const filteredArray = Branch?.filter(
      (obj) => obj.value == currentRow?.Location1

    );
    setSelectedLabel((prev) => ({
      ...prev,
      Location1Label: filteredArray[0]?.label,
    }));
  }, [currentRow?.Location1]);

  useEffect(() => {
    const filteredArray = CostCenter?.filter(
      (obj) => obj.value == currentRow?.Cost_Center1
    );
    setSelectedLabel((prev) => ({
      ...prev,
      Cost_Center1Label: filteredArray[0]?.label,
    }));
  }, [currentRow?.Cost_Center1]);

  useEffect(() => {
    let array = Categoryoption;
    const filteredArray = array?.filter(
      (obj) => obj.value == currentRow?.Category
    );
    setSelectedLabel((prev) => ({
      ...prev,
      Category_Name: filteredArray[0]?.label,
    }));
  }, [currentRow?.Category]);

  useEffect(() => {
    let array = Categoryoption1;
    const filteredArray = array?.filter(
      (obj) => obj.value == currentRow?.CategoryGst
    );
    setSelectedLabel((prev) => ({
      ...prev,
      CategoryGst_Name: filteredArray[0]?.label,
    }));
  }, [currentRow?.CategoryGst]);

  useEffect(() => {
    let array = SubCategoryoption;
    const filteredArray = array?.filter(
      (obj) => obj.value == currentRow?.SubCategory
    );
    if (filteredArray.length > 0) {
      setisMaintain(filteredArray[0]?.Series)
      setCurrentRow((prev) => ({
        ...prev,
        isMaintain: filteredArray[0]?.Series
      }))
    }
    setSelectedLabel((prev) => ({
      ...prev,
      SubCategory_Name: filteredArray[0]?.label,
    }));
  }, [currentRow?.SubCategory]);

  useEffect(() => {
    const findsub = async () => {
      try {
        const result = await axios.post(
          `${process.env.NEXT_PUBLIC_URL}/Asset/findsub`,
          {
            Category: currentRow?.Category,
            issue: true
          },
          {
            headers: { compcode: user?.Comp_Code, name: user?.name },
          }
        );
        setSubCategoryoption(result.data.Result);
      } catch (error) {
        console.error("Error fetching sequence number:", error);
      }
    };
    if (currentRow?.Category) {
      findsub();
    }
  }, [currentRow?.Category]);

  useEffect(() => {
    let array = SubCategoryoption;
    const filteredArray = array?.filter(
      (obj) => obj.value == currentRow?.SubCategory
    );
    setSelectedLabel((prev) => ({
      ...prev,
      SubCategory_Name: filteredArray[0]?.label,
    }));
  }, [currentRow?.SubCategory]);

  useEffect(() => {
    const filteredArray = itemtype?.filter(
      (obj) => obj.value == currentRow?.Item_Type
    );
    setSelectedLabel((prev) => ({
      ...prev,
      Item_TypeLabel: filteredArray[0]?.label,
    }));
  }, [currentRow?.Item_Type]);

  useEffect(() => {
    const filteredArray = Uomoption?.filter(
      (obj) => obj.value == currentRow?.UOM1
    );
    setSelectedLabel((prev) => ({
      ...prev,
      UOM1Label: filteredArray[0]?.label,
    }));
  }, [currentRow?.UOM1]);

  //for readonly the input fields cgst sgst igst
  useEffect(() => {
    console.log(statecode, formdata?.State_Code, 'formdata?.State_Code')
    if (
      statecode == undefined ||
      formdata?.State_Code == undefined ||
      statecode == "" ||
      formdata?.State_Code == ""
    ) {
      console.log("first one")
      setGstsFlag(2); // Either or both are undefined or empty
    } else if (parseFloat(statecode) == parseFloat(formdata?.State_Code)) {
      console.log("Second one")
      setGstsFlag(1); // Both are equal
    } else {
      console.log("Third one")
      setGstsFlag(0); // Both are not equal
    }
    console.log("isme aaya h ")
  }, [statecode, formdata?.State_Code]);

  //inventory or not
  useEffect(() => {
    showitemtype();
  }, [Nature?.INV_Book]);

  const showitemtype = () => {
    if (Nature?.INV_Book == 1 && Nature?.Book_type == 7) {
      setItemnamedropdown(true);
      setItemnameinput(false);
      setHeading("Inventory");
      setShowbatchInput(true);
      setShowbatchDropdown(false);
      setShowBranddropdow(true);
      setCurrentRow((prevRow) => ({
        ...prevRow,
        Item_Code: null,
      }));
    } else if (Nature?.INV_Book == 1 && Nature?.Book_type == 8) {
      setItemnamedropdown(true);
      setItemnameinput(false);
      setHeading("Inventory");
      setShowbatchDropdown(true);
      setShowbatchInput(false);
      setShowBranddropdow(true);
      setCurrentRow((prevRow) => ({
        ...prevRow,
        Item_Code: null,
      }));
    } else {
      setItemnamedropdown(false);
      setItemnameinput(true);
      setHeading("");
      setShowbatchDropdown(false);
      setShowbatchInput(false);
      setShowBranddropdow(false);
      setCurrentRow((prevRow) => ({
        ...prevRow,
        Item_Code: null,
      }));
    }
  };

  //for heading name
  useEffect(() => {
    setHeadingname();
  }, [Heading, heading]);
  const setHeadingname = () => {
    if (heading == "Purchase" && Heading == "Inventory") {
      setHeadingnameforsave(1);
    } else if (heading == "Purchase" && Heading == "") {
      setHeadingnameforsave(7);
    } else if (heading == "Sale" && Heading == "Inventory") {
      setHeadingnameforsave(2);
    } else if (heading == "Sale" && Heading == "") {
      setHeadingnameforsave(8);
    } else {
    }
  };

  const handleInputChange2 = (name: keyof RowData, value: string) => {
    setCurrentRow((prevRow) => ({
      ...prevRow,
      [name]: value,
    }));
    console.log(currentRow.Basic_Price, 'basic price')
  };

  const [isMaintain, setisMaintain] = useState(false)
  const handleRowDoubleClick = async (rowData, index) => {
    console.log(rowData, "slslslslslslslsl")
    setisMaintain(rowData.isMaintain)
    setCurrentRow(rowData)
    const key = rowData.Item_Name;
    setSelectedRowIndex(index);
    setCurrentRow({
      ...rowData,
      Item_Name: rowData.Item_Name,
      Item_NameLabel: rowData.Item_NameLabel,
    });
  };

  const masterdata = async () => {
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Asset/findMastersPurchase`,
        {
          multi_loc: user?.branch,
          flag: flagno,
        },
        {
          headers: {
            compcode: user?.Comp_Code, name: user?.name,
          },
        }
      );
      setBooknameoption(result.data.book_mst);
      setExpLedger(result.data.PostLedg);
      setExpenseLedger(result.data.ExpenseLedger);
      setIncomeLedger(result.data.IncomeLedger);
      setpartyacoption(result.data.VendorAc);
      setLedgeroption(result.data.ExpLedger);
      setState(result.data.States);
      setBranch(result.data.AllBranches);
      setBrandsoption(result.data.BRANDS);
      setUomoption(result.data.UOM);
      setCostCenter(result.data.Cost_Center);
      if (flagno == "1" || flagno == "2") {
        const bookWithInvBook1 = result.data.book_mst.find(
          (book) => book.Inv_Book === 1
        );
        if (bookWithInvBook1) {
          setFormdata((prev) => ({
            ...prev,
            Tran_Type: bookWithInvBook1.value,
          }));
        }
      }
      if (search) {
        await fatchdata()
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };
  const handleInputForm = (name, value) => {
    const gstRegex =
      /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}[Z]{1}[0-9A-Z]{1}$/;
    if (name === "GST") {
      if (formdata && ["1", "2", "3"].includes(formdata.registration_type)) {
        if (value && !gstRegex.test(value)) {
          setErrorMassage({
            ...ErrorMassage,
            gstmassage: "Invalid GST Number",
          });
        } else {
          setErrorMassage({ ...ErrorMassage, gstmassage: "" });
        }
      } else {
        setErrorMassage({ ...ErrorMassage, gstmassage: "" });
      }
    } else if (name === "Narration") {
      if (!value || value.length > 10) {
        setErrorMassage({ ...ErrorMassage, narrationmassage: "" });
      } else {
        setErrorMassage({
          ...ErrorMassage,
          narrationmassage: "NARRATION CAN'T BE BLANK",
        });
      }
    } else if (
      name === "Exp_Perc4" ||
      name === "Exp_Perc5" ||
      name === "Exp_Perc6" ||
      name === "Exp_Perc7" ||
      name === "Exp_Perc8"
    ) {
      if (parseInt(value) > 100) {
        value = 100;
        showSideAlert("Please Fill Percent Below 100", "warning");
      }
    }

    setFormdata((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  useEffect(() => {
    masterdata();
  }, [flagno]);

  useEffect(() => {
    if (formdata?.Tran_Type) {
      bill_no_api();
      Seq_no_api();
    }
  }, [formdata?.Tran_Type]);

  const bill_no_api = async () => {
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Accounts/FindInvNo`,
        {
          book: formdata.Tran_Type,
        },
        {
          headers: { compcode: user?.Comp_Code, name: user?.name },
        }
      );
      if (formData1?.TRAN_Id) {
        setNature(result.data.nature[0]);
      } else {
        setFormdata((prev) => ({
          ...prev,
          Bill_No: result.data.inv_no.bill_no,
        }));
        setNature(result.data.nature[0]);
      }
    } catch (error) {
      console.error("Error fetching bill number:", error);
    }
  };

  const Seq_no_api = async () => {
    if (!formData1.TRAN_Id)
      try {
        const result = await axios.post(
          `${process.env.NEXT_PUBLIC_URL}/Accounts/FindSeqNo`,
          {
            Tran_Type: formdata.Tran_Type,
          },
          {
            headers: { compcode: user?.Comp_Code, name: user?.name },
          }
        );
        setFormdata((prev) => ({
          ...prev,
          Seq_No: result.data.Seq_No,
        }));
      } catch (error) {
        console.error("Error fetching sequence number:", error);
      }
  };
  useEffect(() => {
    AddCategory();
  }, []);
  const AddCategory = async () => {
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Asset/PurchaseEntryAsset`,
        {},
        {
          headers: { compcode: user?.Comp_Code, name: user?.name },
        }
      );
      console.log(result.data, "result.data");
      setCategoryoption(result.data);
    } catch (error) {
      console.error("Error fetching sequence number:", error);
    }
  };
  useEffect(() => {
    if (formdata?.LEDG_ACNT) {
      selectstate();
      gstflagapi();
    }
  }, [formdata?.LEDG_ACNT]);

  const selectstate = async () => {
    if (!formData1.TRAN_Id) {
      try {
        const result = await axios.post(
          `${process.env.NEXT_PUBLIC_URL}/Accounts/FindLedgerData`,
          {
            Ledg_Code: formdata?.LEDG_ACNT,
            Loc_Code: user?.branch,
          },
          {
            headers: {
              compcode: user?.Comp_Code, name: user?.name,
            },
          }
        );
        // setIsState_Code(result.data.Data?.State_Code && result.data.Data?.State_Code !==0 ? true : false);
        // setIsprint_name(result.data.Data?.print_name ? true : false);
        // setIsGST(result.data.Data?.GST ? true : false);
        setFormdata((prev) => ({
          ...prev,
          GST: result.data.Data?.GST,
          State_Code:
            result.data.Data?.State_Code && result.data.Data?.State_Code !== 0
              ? result.data.Data?.State_Code
              : null,
          print_name: result.data.Data?.print_name,
        }));
      } catch (error) {
        console.error("Error fetching data:", error);
      }
    }
  };

  const gstflagapi = async () => {
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Accounts/BranchState`,
        {
          Loc_Code: user?.branch,
        },
        {
          headers: {
            compcode: user?.Comp_Code, name: user?.name,
          },
        }
      );
      setStatecode(result.data.State_Code);
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  useEffect(() => {
    gstvalueapi();
  }, [currentRow.Item_Type]);

  const gstvalueapi = async () => {
    // console.log(currentRow.Item_Type, "currentRow.Item_Type");
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Inventory/ItemTaxRates`,
        {
          ITEM_TYPE: currentRow.Item_Type,
        },
        {
          headers: {
            compcode: user?.Comp_Code, name: user?.name,
          },
        }
      );
      setCessprec(result.data.CessRates);
      setCgstprec(result.data.GstHalfRates);
      setIgstprec(result.data.GstRates);
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  useEffect(() => {
    BasicValue();
  }, [currentRow?.Sup_Qty, currentRow?.Basic_Price]);

  const BasicValue = () => {
    let Sup_Qty = parseFloat(currentRow?.Sup_Qty || 0);
    let Basic_Price = parseFloat(currentRow?.Basic_Price || 0);
    let BasicValue = Sup_Qty * Basic_Price;
    setCurrentRow((prevData) => ({
      ...prevData,
      Taxable: parseFloat(BasicValue).toFixed(2),
    }));
  };

  useEffect(() => {
    Assessablevalue();
  }, [currentRow?.discp, currentRow?.Taxable]);

  const Assessablevalue = () => {
    let DiscP = parseFloat(currentRow?.discp || 0);
    let BasicValue = parseFloat(currentRow?.Taxable || 0);
    let DisAmt = (BasicValue * DiscP) / 100;
    let Assessable_Rat = BasicValue - DisAmt;
    setCurrentRow((prevData) => ({
      ...prevData,
      Assessable_Rate: parseFloat(Assessable_Rat).toFixed(2),
      Disc_Amt: parseFloat(DisAmt).toFixed(2),
    }));
  };

  useEffect(() => {
    calculategsts();
  }, [
    currentRow?.Assessable_Rate,
    currentRow?.CGST_Perc,
    currentRow?.SGST_Perc,
    currentRow?.IGST_Perc,
    currentRow?.Cess_Perc,
  ]);

  const calculategsts = () => {
    let Assessable_Rate = parseFloat(currentRow?.Assessable_Rate || 0);
    let CGST_Perc = parseFloat(currentRow?.CGST_Perc || 0);
    let SGST_Perc = parseFloat(currentRow?.SGST_Perc || 0);
    let IGST_Perc = parseFloat(currentRow?.IGST_Perc || 0);
    let Cess_Perc = parseFloat(currentRow?.Cess_Perc || 0);
    let CGST_Am = (Assessable_Rate * CGST_Perc) / 100;
    let SGST_Am = (Assessable_Rate * SGST_Perc) / 100;
    let IGST_Am = (Assessable_Rate * IGST_Perc) / 100;
    let Cess_Am = (Assessable_Rate * Cess_Perc) / 100;
    let totalTaxAmt = Assessable_Rate + CGST_Am + SGST_Am + IGST_Am + Cess_Am;
    setCurrentRow((prevData) => ({
      ...prevData,
      CGST: parseFloat(CGST_Am).toFixed(2),
      SGST: parseFloat(SGST_Am).toFixed(2),
      IGST: parseFloat(IGST_Am).toFixed(2),
      Cess_Amt: parseFloat(Cess_Am).toFixed(2),
      Inv_Amt: parseFloat(totalTaxAmt).toFixed(2),
    }));
  };

  let totalAssessableRate = 0;
  let totalCGST = 0;
  let totalSGST = 0;
  let totalIGST = 0;
  let totalDisc_Amt = 0;
  let totalCess_Amt = 0;
  let totalInv_Amt = 0;
  let totaltotalinvoce = 0;
  let totalTaxable = 0;

  EmpExperience?.forEach((obj) => {
    totalAssessableRate += parseFloat(obj["Assessable_Rate"]);
    totalCGST += parseFloat(obj["CGST"]);
    totalSGST += parseFloat(obj["SGST"]);
    totalIGST += parseFloat(obj["IGST"]);
    totalCess_Amt += parseFloat(obj["Cess_Amt"]);
    totalDisc_Amt += parseFloat(obj["Disc_Amt"]);
    totalInv_Amt += parseFloat(obj["Inv_Amt"]);
    totaltotalinvoce += parseFloat(obj["totalinvoce"]);
    totalTaxable += parseFloat(obj["Taxable"]);
  });

  useEffect(() => {
    tableamount();
  }, [
    currentRow?.Assessable_Rate,
    formdata?.Exp_Perc4,
    formdata?.Exp_Perc5,
    formdata?.Exp_Perc6,
    formdata?.Exp_Perc7,
    formdata?.Exp_Perc8,
  ]);
  const tableamount = () => {
    let Exp_Perc4 = parseFloat(formdata?.Exp_Perc4 || 0);
    let Exp_Perc5 = parseFloat(formdata?.Exp_Perc5 || 0);
    let Exp_Perc6 = parseFloat(formdata?.Exp_Perc6 || 0);
    let Exp_Perc7 = parseFloat(formdata?.Exp_Perc7 || 0);
    let Exp_Perc8 = parseFloat(formdata?.Exp_Perc8 || 0);
    let Exp_Amt4 = (totalAssessableRate * Exp_Perc4) / 100;
    let Exp_Amt5 = (totalAssessableRate * Exp_Perc5) / 100;
    let Exp_Amt6 = (totalAssessableRate * Exp_Perc6) / 100;
    let Exp_Amt7 = (totalAssessableRate * Exp_Perc7) / 100;
    let Exp_Amt8 = (totalAssessableRate * Exp_Perc8) / 100;
    let totalexpenses = Exp_Amt4 + Exp_Amt5 + Exp_Amt6 + Exp_Amt7 + Exp_Amt8;
    setFormdata((prevData) => ({
      ...prevData,
      Exp_Amt4: parseFloat(Exp_Amt4).toFixed(2),
      Exp_Amt5: parseFloat(Exp_Amt5).toFixed(2),
      Exp_Amt6: parseFloat(Exp_Amt6).toFixed(2),
      Exp_Amt7: parseFloat(Exp_Amt7).toFixed(2),
      Exp_Amt8: parseFloat(Exp_Amt8).toFixed(2),
      totalinvoce: totalexpenses.toFixed(2),
    }));
  };

  useEffect(() => {
    nettotalsummry();
  }, [totalInv_Amt, formdata?.totalinvoce]);

  const nettotalsummry = () => {
    let totalinvoce = parseFloat(formdata?.totalinvoce || 0);
    let Inv_Amt = totalInv_Amt;
    let totalnetamount = totalinvoce + Inv_Amt;
    setFormdata((prevData) => ({
      ...prevData,
      net_total: totalnetamount.toFixed(2),
    }));
  };

  const fatchdata = async () => {
    if (search) {
      try {
        const result = await axios.post(
          `${process.env.NEXT_PUBLIC_URL}/Asset/EntryDataFetch`,
          {
            UTD: search,
            TRAN_TYPE: 1,
          },
          {
            headers: {
              compcode: user?.Comp_Code, name: user?.name,
            },
          }
        );
        const modifiedData = result.data.DtlData.map((item) => ({
          ...item,
          Taxable: item.Basic_Price * item.Sup_Qty,
          Assessable_Rate: item.Basic_Price * item.Sup_Qty - item.Disc_Amt,
          CategoryGst_Name:
            item.CategoryGst == "0"
              ? "Exempted"
              : item.CategoryGst == "1"
                ? "Not a Supply"
                : "Nil Rated",
          Item_TypeLabel:
            item.Item_Type == "1"
              ? "Parts"
              : item.Item_Type == "2"
                ? "Service"
                : "Capital Goods",
          CURR_STOCK: item.CURR_STOCK,
          Location1Label: item.Location1Label,
          UOM1Label: item.UOM1Label,
        }));
        setEmpExperience(modifiedData);
        setFormdata((prev) => ({
          ...prev,
          Tran_Type: result.data.MstData[0].Tran_Type,
          Seq_No: result.data.MstData[0].VOUCHER_NO,
          Bill_Date: result.data.MstData[0].VOUCHER_DATE.slice(0, 10),
          Bill_No: result.data.MstData[0].INV_NO,
          print_name: JSON.parse(result.data.MstData[0].DISP_NAME),
          LEDG_ACNT: result.data.MstData[0].LEDG_ACNT,
          Sale_Type: result.data.MstData[0].REF_NO,
          Ref_Dt: result?.data?.MstData[0]?.REF_DATE?.slice(0, 10),
          Narration: result.data.MstData[0].NARR,
          State_Code: result.data.MstData[0].State_Code,
          GST: result.data.MstData[0].SUPP_GST,
          registration_type: result.data.MstData[0].registration_type,
          Is_Rcm: result.data.MstData[0].Is_Rcm,
          DISP_ADD: result.data.MstData[0].DISP_ADD,
          Exp_Ledg4: result.data.MstData[0].Exp_Ledg41,
          Exp_Perc4: result.data.MstData[0].Exp_Perc1,
          Exp_Amt4: result.data.MstData[0].Exp_Amt1,
          Exp_Ledg5: result.data.MstData[0].Exp_Ledg5,
          Exp_Perc5: result.data.MstData[0].Exp_Perc2,
          Exp_Amt5: result.data.MstData[0].Exp_Amt2,
          Exp_Ledg6: result.data.MstData[0].Exp_Ledg6,
          Exp_Perc6: result.data.MstData[0].Exp_Perc3,
          Exp_Amt6: result.data.MstData[0].Exp_Amt3,
          Exp_Ledg7: result.data.MstData[0].Exp_Ledg7,
          Exp_Perc7: result.data.MstData[0].Exp_Perc4,
          Exp_Amt7: result.data.MstData[0].Exp_Amt4,
          Exp_Ledg8: result.data.MstData[0].Exp_Ledg8,
          Exp_Perc8: result.data.MstData[0].Tds_Perc,
          Exp_Amt8: result.data.MstData[0].Tds_Amt,
          Document: result.data.MstData[0].Document,
        }));
        await Print_api(result.data.MstData[0].UTD)
      } catch (error) {
        console.error("Error fetching data:", error);
      }
    } else {
    }
  };
  function validateTaxAmounts(formdata, EmpExperience, customerState) {
    let filteredCategoryOptions = [];
    if (formdata.registration_type === "3") {
      filteredCategoryOptions = Categoryoption1.filter((option) =>
        ["0", "1", "3"].includes(option.value)
      );
    } else {
      filteredCategoryOptions = Categoryoption1.filter((option) =>
        ["2", "4", "5"].includes(option.value)
      );
    }
    for (let i = 0; i < EmpExperience.length; i++) {
      const entry = EmpExperience[i];
      // Determine if tax should be SGST/CGST or IGST
      const taxType =
        formdata.State_Code == customerState ? "SGST_CGST" : "IGST";
      const categoryValues = filteredCategoryOptions.map(
        (option) => option.value
      );
      if (
        !categoryValues.includes(entry.Category) &&
        formData1?.TRAN_TYPE == "1"
      ) {
        showSideAlert("Invalid Category Selected", "warning");
        return { isValid: false, index: i };
      }

      // Determine the expected GST values based on registration_type and category
      let expectedGST = null;
      if (flagno == "1") {
        if (
          formdata.registration_type === "0" ||
          formdata.registration_type === "2" ||
          formdata.registration_type === "4"
        ) {
          expectedGST = 0;
        } else if (
          formdata.registration_type === "1" ||
          formdata.registration_type === "3"
        ) {
          expectedGST = entry.Category === "3" ? 0 : "non-0";
          if (formdata.registration_type === "1") {
            expectedGST = entry.Category === "5" ? 0 : "non-0";
          }
        }
      } else {
        expectedGST = "non-0";
      }
      // Validate the GST values
      if (taxType === "IGST") {
        if (
          (expectedGST == 0 && entry.IGST != 0) ||
          (expectedGST == "non-0" && entry.IGST == 0)
        ) {
          showSideAlert(
            `Please Check the entry number ${i + 1
            } have some invalid Tax amounts`,
            "warning"
          );
          return { isValid: false, index: i };
        }
      } else if (taxType == "SGST_CGST") {
        if (
          (expectedGST == 0 && (entry.CGST != 0 || entry.SGST != 0)) ||
          (expectedGST == "non-0" && (entry.CGST == 0 || entry.SGST == 0))
        ) {
          showSideAlert(
            `Please Check the entry number ${i + 1
            } have some invalid Tax amounts`,
            "warning"
          );
          return { isValid: false, index: i };
        }
      }
    }
    return { isValid: true, index: -1 };
  }

  const savedata = async () => {
    if (formdata.Ref_Dt == "" || !formdata.Ref_Dt) {
      showSideAlert("Please Enter Invoice Date", "warning");
    }
    else if (formdata.Tran_Type == "" || !formdata.Tran_Type) {
      showSideAlert("Please Select Book type", "warning");
    } else if (formdata.Bill_Date == "" || !formdata.Bill_Date) {
      showSideAlert(`Please Select Book type VCH Date`, "warning");
    } else if (formdata.LEDG_ACNT == "" || !formdata.LEDG_ACNT) {
      showSideAlert(
        `Please Select ${flagno == "1" ? "Vendor A/C" : "Party A/c"} `,
        "warning"
      );
    } else if (formdata.Narration == "" || !formdata.Narration) {
      showSideAlert("Please Fill Narration", "warning");
    } else if (formdata.State_Code == "" || !formdata.State_Code) {
      showSideAlert("Please Select State ", "warning");
    } else if (
      formdata.registration_type == "" ||
      !formdata.registration_type
    ) {
      showSideAlert("Please Selct Registration Type", "warning");
    } else if (
      (formdata.registration_type == "1" && !formdata.GST) ||
      (formdata.registration_type == "2" && !formdata.GST) ||
      (formdata.registration_type == "3" && !formdata.GST)
    ) {
      showSideAlert("Please Fill GST No.", "warning");
    } else if (EmpExperience.length == 0) {
      showSideAlert("Please Fill Table", "warning");
    } else {
      // setIsLoading(true);
      EmpExperience.forEach((arr) => {
        arr.CGST_Perc = parseFloat(arr?.CGST_Perc)
          ? parseFloat(arr?.CGST_Perc)
          : null;
        arr.SGST_Perc = parseFloat(arr?.SGST_Perc)
          ? parseFloat(arr?.SGST_Perc)
          : null;
        arr.IGST_Perc = parseFloat(arr?.IGST_Perc)
          ? parseFloat(arr?.IGST_Perc)
          : null;
        arr.Cess_Perc = parseFloat(arr?.Cess_Perc)
          ? parseFloat(arr?.Cess_Perc)
          : null;
        arr.Item_Type = parseFloat(arr?.Item_Type)
          ? parseFloat(arr?.Item_Type)
          : null;
        arr.Sale_ledg1 = parseFloat(arr?.Sale_ledg1)
          ? parseFloat(arr?.Sale_ledg1)
          : null;
        arr.UOM1 = parseFloat(arr?.UOM1) ? parseFloat(arr?.UOM1) : null;
      });
      formdata.Ref_Dt = formdata.Ref_Dt ? formdata.Ref_Dt : null;
      formdata.Exp_Perc4 = parseFloat(formdata?.Exp_Perc4)
        ? parseFloat(formdata?.Exp_Perc4)
        : null;
      formdata.Exp_Perc5 = parseFloat(formdata?.Exp_Perc5)
        ? parseFloat(formdata?.Exp_Perc5)
        : null;
      formdata.Exp_Perc6 = parseFloat(formdata?.Exp_Perc6)
        ? parseFloat(formdata?.Exp_Perc6)
        : null;
      formdata.Exp_Perc7 = parseFloat(formdata?.Exp_Perc7)
        ? parseFloat(formdata?.Exp_Perc7)
        : null;
      formdata.Exp_Perc8 = parseFloat(formdata?.Exp_Perc8)
        ? parseFloat(formdata?.Exp_Perc8)
        : null;
      formdata.Exp_Ledg4 = parseFloat(formdata?.Exp_Ledg4)
        ? parseFloat(formdata?.Exp_Ledg4)
        : null;
      formdata.Exp_Ledg5 = parseFloat(formdata?.Exp_Ledg5)
        ? parseFloat(formdata?.Exp_Ledg5)
        : null;
      formdata.Exp_Ledg6 = parseFloat(formdata?.Exp_Ledg6)
        ? parseFloat(formdata?.Exp_Ledg6)
        : null;
      formdata.Exp_Ledg7 = parseFloat(formdata?.Exp_Ledg7)
        ? parseFloat(formdata?.Exp_Ledg7)
        : null;
      formdata.Exp_Ledg8 = parseFloat(formdata?.Exp_Ledg8)
        ? parseFloat(formdata?.Exp_Ledg8)
        : null;
      formdata.net_total = parseFloat(formdata?.net_total)
        ? parseFloat(formdata?.net_total)
        : null;
      const data = {
        Created_By: user?.name,
        INTRYTYPE: Headingnameforsave,
        formdata: { ...formdata, Loc_Code: user?.branch },
        savedata: EmpExperience,
      };
      const validationResults = validateTaxAmounts(
        formdata,
        EmpExperience,
        statecode
      );
      if (!validationResults?.isValid) {
        return;
      }
      try {
        const result = await axios.post(
          `${process.env.NEXT_PUBLIC_URL}/Asset/DmsRowDataSave`,
          data,
          {
            headers: {
              compcode: user?.Comp_Code, name: user?.name,
            },
          }
        );
        setIsLoading(false);
        Swal.fire({
          icon: "success",
          title: "Data Save Successfully",
          text: "",
        });
        // console.log(result, "sksksks")
        setFormdata({
          Bill_Date: getCurrentDate(),
          Ref_Dt: "",
        });
        setEmpExperience([]);
        setErrorMassage({});
        setFormData1((prev) => ({
          ...prev,
          disablesaveupdate: false,
        }));
      } catch (error) {
        console.error("Error fetching data:", error);
      }
    }
  };

  const updatedata = async () => {
    if (formdata.Tran_Type == "" || !formdata.Tran_Type) {
      showSideAlert("Please Select Book type", "warning");
    } else if (formdata.Bill_Date == "" || !formdata.Bill_Date) {
      showSideAlert(`Please Select Book type VCH Date`, "warning");
    } else if (formdata.LEDG_ACNT == "" || !formdata.LEDG_ACNT) {
      showSideAlert(
        `Please Select ${flagno == "1" ? "Vendor A/C" : "Party A/c"} `,
        "warning"
      );
    } else if (formdata.Narration == "" || !formdata.Narration) {
      showSideAlert("Please Fill Narration", "warning");
    } else if (formdata.State_Code == "" || !formdata.State_Code) {
      showSideAlert("Please Select State ", "warning");
    } else if (Gstrequire) {
      showSideAlert("Please Selct Registration Type", "warning");
    } else if (
      (formdata.registration_type == "1" && !formdata.GST) ||
      (formdata.registration_type == "2" && !formdata.GST) ||
      (formdata.registration_type == "3" && !formdata.GST)
    ) {
      showSideAlert("Please Fill GST No.", "warning");
    } else if (EmpExperience.length == 0) {
      showSideAlert("Please Fill Table", "warning");
    } else {
      setIsLoading(true);
      EmpExperience.forEach((arr) => {
        arr.Item_Type = parseFloat(arr?.Item_Type)
          ? parseFloat(arr?.Item_Type)
          : null;
        arr.BRAND1 = parseFloat(arr?.BRAND1) ? parseFloat(arr?.BRAND1) : null;
        arr.CGST_Perc = parseFloat(arr?.CGST_Perc)
          ? parseFloat(arr?.CGST_Perc)
          : null;
        arr.SGST_Perc = parseFloat(arr?.SGST_Perc)
          ? parseFloat(arr?.SGST_Perc)
          : null;
        arr.IGST_Perc = parseFloat(arr?.IGST_Perc)
          ? parseFloat(arr?.IGST_Perc)
          : null;
        arr.Cess_Perc = parseFloat(arr?.Cess_Perc)
          ? parseFloat(arr?.Cess_Perc)
          : null;
        arr.Item_Type = parseFloat(arr?.Item_Type)
          ? parseFloat(arr?.Item_Type)
          : null;
        arr.Sale_ledg1 = parseFloat(arr?.Sale_ledg1)
          ? parseFloat(arr?.Sale_ledg1)
          : null;
        arr.UOM1 = parseFloat(arr?.UOM1) ? parseFloat(arr?.UOM1) : null;
      });
      formdata.Ref_Dt = formdata.Ref_Dt ? formdata.Ref_Dt : null;
      formdata.Exp_Perc4 = parseFloat(formdata?.Exp_Perc4)
        ? parseFloat(formdata?.Exp_Perc4)
        : null;
      formdata.Exp_Perc5 = parseFloat(formdata?.Exp_Perc5)
        ? parseFloat(formdata?.Exp_Perc5)
        : null;
      formdata.Exp_Perc6 = parseFloat(formdata?.Exp_Perc6)
        ? parseFloat(formdata?.Exp_Perc6)
        : null;
      formdata.Exp_Perc7 = parseFloat(formdata?.Exp_Perc7)
        ? parseFloat(formdata?.Exp_Perc7)
        : null;
      formdata.Exp_Perc8 = parseFloat(formdata?.Exp_Perc8)
        ? parseFloat(formdata?.Exp_Perc8)
        : null;
      formdata.Exp_Ledg4 = parseFloat(formdata?.Exp_Ledg4)
        ? parseFloat(formdata?.Exp_Ledg4)
        : null;
      formdata.Exp_Ledg5 = parseFloat(formdata?.Exp_Ledg5)
        ? parseFloat(formdata?.Exp_Ledg5)
        : null;
      formdata.Exp_Ledg6 = parseFloat(formdata?.Exp_Ledg6)
        ? parseFloat(formdata?.Exp_Ledg6)
        : null;
      formdata.Exp_Ledg7 = parseFloat(formdata?.Exp_Ledg7)
        ? parseFloat(formdata?.Exp_Ledg7)
        : null;
      formdata.Exp_Ledg8 = parseFloat(formdata?.Exp_Ledg8)
        ? parseFloat(formdata?.Exp_Ledg8)
        : null;
      formdata.net_total = parseFloat(formdata?.net_total)
        ? parseFloat(formdata?.net_total)
        : null;

      const data1 = {
        UTD: formData1?.UTD,
        TRAN_ID: formData1?.TRAN_Id,
        DRD_ID: formData1?.DRD_ID,
        Created_By: user?.name,
        INTRYTYPE: Headingnameforsave,
        formdata: { ...formdata, Loc_Code: user?.branch },
        savedata: EmpExperience,
      };
      try {
        const result = await axios.post(
          `${process.env.NEXT_PUBLIC_URL}/Accounts/DmsRowDataUpdate`,
          data1,
          {
            headers: {
              compcode: user?.Comp_Code, name: user?.name,
            },
          }
        );
        setIsLoading(false);
        Swal.fire({
          icon: "success",
          title: "Data Update Successfully",
          text: "",
        });
        setFormdata({
          Bill_Date: getCurrentDate(),
          Ref_Dt: "",
        });
        setEmpExperience([]);
        setErrorMassage({});
        setFormData1({});
      } catch (error) {
        console.error("Error fetching data:", error);
      }
    }
  };


  const [BranchData, setBranchData] = useState({});
  const [DtlData1, setDtlData1] = useState({});
  const [DtlDataTab1, setDtlDataTab1] = useState([]);
  const [DtlDataTax, setDtlDataTax] = useState({});
  const [MstData, setMstData] = useState({});



  const Print_api = async (UTD) => {
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Asset/EntryPrint`,
        {
          UTD: UTD,
          multi_loc: user?.branch,
        },
        {
          headers: { compcode: user?.Comp_Code, name: user?.name },
        }
      );
      setBranchData(result.data.BranchData);
      setDtlData1(result.data.DtlData1[0]);
      setDtlDataTab1(result.data.DtlDataTab1);
      setDtlDataTax(result.data.DtlDataTax[0]);
      setMstData(result.data.MstData);
    } catch (error) {
      console.error("Error fetching sequence number:", error);
    }
  };
  const componentRef = useRef();
  const printpage = useReactToPrint({
    content: () => componentRef.current,
  });

  const handletab = (fieldName) => (e) => {
    let allowedValues =
      fieldName == "CGST_Perc"
        ? cgstprec
        : fieldName == "IGST_Perc"
          ? igstprec
          : cessprec;
    const stringArray = allowedValues.map((value) => value.toString());
    // console.log(stringArray);
    if (e.key === "Tab") {
      const value = e.target.value.trim();
      if (value === "" || stringArray.includes(value)) {
        handleInputChange2(fieldName, value === "" ? "" : parseFloat(value));
      } else {
        e.preventDefault();
        showSideAlert("Invalid GST Value", "warning");
        setCurrentRow((prevRow) => ({
          ...prevRow,
          [fieldName]: "",
        }));
      }
    }
  };
  const checkrow = () => {


    setCurrentRow({
      CURR_STOCK: "",
      SRNO: EmpExperience.length + 1,
      Sale_ledg1: "",
      Item_Code: "",
      Location1: user?.branch,
      Cost_Center1: "",
      Category: "",
      Item_Type: "",
      Item_Name: "",
      HSN: "",
      Sup_Qty: "",
      UOM1: "",
      Basic_Price: "",
      discp: "",
      Disc_Amt: "",
      Taxable: "",
      Assessable_Rate: "",
      CGST_Perc: "",
      CGST: "",
      SGST_Perc: "",
      SGST: "",
      IGST_Perc: "",
      IGST: "",
      Cess_Perc: "",
      Cess_Amt: "",
      Inv_Amt: "",
      isMaintain: false,
    });
  };

  useEffect(() => {
    checkrow();
  }, [EmpExperience]);

  useEffect(() => {
    console.log(currentRow.isMaintain, "currentRow.isMaintain");

    // Log a stack trace to find where the change is coming from
    if (currentRow.isMaintain === undefined) {
      console.trace("currentRow.isMaintain is set to undefined");
    }
  }, [currentRow.isMaintain]);


  const ontotaltab = async (e) => {
    if (currentRow.Basic_Price <= 0) {
      showSideAlert("Unit Price cannot be less than or equal to 0", "warning");
      return
    }
    console.log(currentRow, "currentRow.isMaintain")
    if (currentRow.isMaintain || isMaintain) {
      const nonEmptySerialNumbers = currentRow.serialNumbers.filter(serial => serial.trim() !== '');
      console.log(currentRow?.serialNumbers.length, "currentRow?.serialNumbers.length == 0")
      if (nonEmptySerialNumbers.length === 0) {
        showSideAlert("Please Enter Serial Number", "warning");
        setIsDialogOpen(true);
        return;
      }
      // Check if the number of valid serial numbers matches Sup_Qty
      if (nonEmptySerialNumbers.length !== parseFloat(currentRow.Sup_Qty)) {
        showSideAlert("Please Enter Serial Number According To Quantity", "warning");
        setIsDialogOpen(true);
        return;
      }
    }

    const cgst = parseFloat(currentRow?.CGST_Perc || 0);
    const sgst = parseFloat(currentRow?.SGST_Perc || 0);
    const igst = parseFloat(currentRow?.IGST_Perc || 0);

    try {
      const result = await axios.post(`${process.env.NEXT_PUBLIC_URL}/Inventory/CheckGSTLogic`,
        {
          cgst: cgst,
          sgst: sgst,
          igst: igst,
          Vch_Date: formdata.Bill_Date,
          Item_Type: currentRow?.Item_Type,
        },
        {
          headers: {
            compcode: user?.Comp_Code,
            name: user?.name,
          },
        }
      );

      if (result.data.allowed === 0) {
        showSideAlert("This GST rate is not valid for this Vch date!", "warning");
        return;
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      showSideAlert("Failed to validate tax expiry", "error");
      return;
    }


    if (currentRow?.Sup_Qty && currentRow?.Basic_Price) {
      const existingIndex = EmpExperience.findIndex(
        (item) => item.SRNO === currentRow.SRNO
      );
      if (existingIndex !== -1) {
        const updatedEmpExperience = [...EmpExperience];
        updatedEmpExperience[existingIndex] = {
          ...currentRow,
          Loc_Code: user?.branch,
          ...selectedLabel,
        };
        setEmpExperience(updatedEmpExperience);
      } else {
        const newRow = {
          Loc_Code: user?.branch,
          ...currentRow,
          ...selectedLabel,
        };
        setEmpExperience([...EmpExperience, newRow]);
        setSelectedRowIndex(-1);
        setCurrentRow({
          CURR_STOCK: "",
          SRNO: EmpExperience.length + 1, // Ensure SRNO increments correctly
          Sale_ledg1: "",
          Item_Code: "",
          // BATCH: "",
          // BRAND1: "",
          Location1: user?.branch,
          Cost_Center1: "",
          Category: "",
          Item_Type: "",
          Product_Code: "",
          Item_Name: "",
          HSN: "",
          Sup_Qty: "",
          UOM1: "",
          Basic_Price: "",
          discp: "",
          Disc_Amt: "",
          Taxable: "",
          Assessable_Rate: "",
          CGST_Perc: "",
          CGST: "",
          SGST_Perc: "",
          SGST: "",
          IGST_Perc: "",
          IGST: "",
          Cess_Perc: "",
          Cess_Amt: "",
          Inv_Amt: "",
          isMaintain: false,
        });
      }

      if (e.key === "Tab" && !e.shiftKey) {
        // console.log(EmpExperience, "EmpExperience");
        const total = EmpExperience.map((item, key) => {
          return parseInt(item.Sup_Qty);
        });
        // console.log(total, "total");

        e.preventDefault();

        // const discpInput = document.querySelector('input[name="srno"]');
        // if (discpInput) discpInput.focus();
        setIsBRAND1Disabled(false);
        setIsCategoryDisabled(false);
        setIsUOM1Disabled(false);
        setIsHSNDisabled(false);
        setIsLocation1Disabled(false);
        setisItem_TypeDisabled(false);
        setBasic_PriceDisabled(false);
        setIsdiscpDisabled(false);
        setCURR_STOCKDisabled(false);
      }
    } else {
      // if (!currentRow?.Sale_ledg1) {
      //   showSideAlert("Please Select Posting Ledger", "warning");
      // }
      // else
      if (!currentRow?.Item_Name) {
        showSideAlert("Please Select Item Name", "warning");
      } else if (!currentRow?.Sup_Qty && Qty) {
        showSideAlert("Please Fill QTY ", "warning");
      }

      if (e.key === "Tab" && !e.shiftKey) {
        e.preventDefault();
        const discpInput = document.querySelector('input[name="srno"]');
        if (discpInput) discpInput.focus();
      }
    }
  };
  const [prefix, setPrefix] = useState(null)
  const handleTabledata = async () => {
    // setIsClicked(true)
    if (formdata?.State_Code == null || formdata?.State_Code == 'null' || formdata?.State_Code === '') {
      showSideAlert("Please Select Place of Supply ", "warning");
      return
    }
    if (formdata?.print_name == null || formdata?.print_name === '' || formdata?.print_name === 'null') {
      showSideAlert("Please Select Purchase Number", "warning");
      return
    }
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Asset/potable`,
        {
          items: formdata?.print_name,
          Loc_Code: user?.branch,
          GstsFlag: GstsFlag,
          registration_type: formdata.registration_type
        },
        {
          headers: { compcode: user?.Comp_Code, name: user?.name },
        }
      );
      setPrefix(result.data?.Po?.Prefix_Code)
      setEmpExperience(result.data.result);
    } catch (error) {
      setIsClicked(false);
      console.error("Error fetching sequence number:", error);
    }
  };

  useEffect(() => {
    const PoNumbers = async () => {
      try {
        const result = await axios.post(
          `${process.env.NEXT_PUBLIC_URL}/Asset/FindPoorder`,
          {
            LEDG_CODE: formdata?.LEDG_ACNT,
          },
          {
            headers: { compcode: user?.Comp_Code, name: user?.name },
          }
        );
        setFormdata((prevData) => ({
          ...prevData,
          print_name: null
        }));
        setPoOrders(result.data);
      } catch (error) {
        console.error("Error fetching sequence number:", error);
      }
    };
    if (formdata?.LEDG_ACNT) {
      PoNumbers();
    }
  }, [formdata?.LEDG_ACNT]);

  const IsGST1 =
    formdata.registration_type === "0" || formdata.registration_type === "4";

  useEffect(() => {
    if (formdata.registration_type == "4") {
      formdata.GST;
      setFormdata((prev) => ({
        ...prev,
        GST: null,
      }));
    }
    if (formdata.registration_type == "3") {
      setcategoryoption(
        Categoryoption1.filter((option) =>
          ["0", "1", "3"].includes(option.value)
        )
      );
    } else {
      setcategoryoption(
        Categoryoption1.filter((option) =>
          ["2", "4", "5"].includes(option.value)
        )
      );
    }
  }, [formdata?.registration_type]);

  const [dates, setDates] = useState({
    Image: null,
  });

  const handleFileChange = (event) => {
    const file = event.target.files[0];
    setDates((prevData) => ({
      ...prevData,
      Image: file,
    }));
  };

  const updatedataimage = async () => {
    if (!dates.Image) {
      toast({
        title: "Select  Image To Upload",
        variant: "destructive",
      });
      return;
    }

    try {
      const formdata1 = new FormData();
      formdata1.append("name", user?.name);
      formdata1.append("Image", dates.Image);
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Asset/uploadedImage`,
        formdata1,
        {
          headers: {
            compcode: user?.Comp_Code, name: user?.name,
            token: user?.email
          },
        }
      );
      setFormdata((prev) => ({
        ...prev,
        Document: result.data,
      }));
      toast({
        title: `Document Uploaded Successfully`,
        variant: "default",
      })

    } catch (error) {
      toast({
        title: `${error.response?.data.Message}`,
        variant: "destructive",
      });
      console.error("Error fetching data:", error);
    }
  };

  const handleInputChange = (index, value) => {
    // Create a new array to avoid direct mutation
    const newSerialNumbers = [...currentRow.serialNumbers];
    newSerialNumbers[index] = value;
    // Update the state to trigger a re-render
    setCurrentRow((prevRow) => ({
      ...prevRow,
      serialNumbers: newSerialNumbers,
    }));
  };
  const renderInputFields = () => {
    // Ensure currentRow.serialNumbers is an array and initialize it if needed
    if (!Array.isArray(currentRow.serialNumbers)) {
      currentRow.serialNumbers = new Array(parseFloat(currentRow)?.Sup_Qty).fill(''); // Initialize with empty strings
    }
    const inputFields = [];
    for (let i = 0; i < currentRow?.Sup_Qty; i++) {
      inputFields.push(
        <input
          key={i}
          type="text"
          placeholder={`Serial Number ${i + 1}`}
          value={currentRow?.serialNumbers[i] || ''} // Safely access currentRow.serialNumbers
          onChange={(e) => handleInputChange(i, e.target.value)}
          className="h-9 w-full my-0.5 rounded-md dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
        />
      );
    }

    // Return the input fields wrapped in a grid layout
    return (
      <div className="grid grid-cols-2 gap-2"> {/* 2 columns grid layout */}
        {inputFields}
      </div>
    );
  };
  useEffect(() => {
    if (formdata.registration_type == "4") {
      formdata.GST;
      setFormdata((prev) => ({
        ...prev,
        GST: null,
      }));
    }
    if (formdata.registration_type == "3") {
      setcategoryoption(
        Categoryoption1.filter((option) =>
          ["0", "1", "3"].includes(option.value)
        )
      );
    } else {
      setcategoryoption(
        Categoryoption1.filter((option) =>
          ["2", "4", "5"].includes(option.value)
        )
      );
    }
  }, [formdata?.registration_type]);


  useEffect(() => {
    if (
      statecode == undefined ||
      formdata?.State_Code == undefined ||
      statecode == "" ||
      formdata?.State_Code == ""
    ) {
      setGstsFlag(2);
    } else if (statecode == formdata?.State_Code) {
      setGstsFlag(1); // Both are equal
      // console.log("1 one");
      if (GstsFlag != 1 && !formData1.UTD) {
        // console.log("1 GstsFlag");
        setEmpExperience((EmpExperience) =>
          EmpExperience.map((row) => ({
            ...row,
            CGST_Perc: parseFloat(row.IGST_Perc) / 2,
            CGST: parseFloat(row.IGST) / 2,
            SGST_Perc: parseFloat(row.IGST_Perc) / 2,
            SGST: parseFloat(row.IGST) / 2,
            IGST_Perc: "0.00",
            IGST: "0.00",
          }))
        );
      }
    } else {
      setGstsFlag(0); // Both are not equal
      // console.log("2 one");
      if (GstsFlag != 0 && !formData1.UTD) {
        // console.log("2 GstsFlag");
        setEmpExperience((EmpExperience) =>
          EmpExperience.map((row) => ({
            ...row,
            IGST_Perc: parseFloat(row.CGST_Perc) * 2,
            IGST: parseFloat(row.CGST) * 2,
            CGST_Perc: "0.00",
            CGST: "0.00",
            SGST_Perc: "0.00",
            SGST: "0.00",
          }))
        );
      }
    }
  }, [statecode, formdata?.State_Code]);
  const handleDeleteRow = (index) => {
    // Create a new array excluding the item at the specified index
    const updatedEmpExperience = EmpExperience.filter((_, i) => i !== index);

    // Update SRNOs for the remaining rows
    const updatedEmpExperienceWithNewSRNOs = updatedEmpExperience.map((item, idx) => ({
      ...item,
      SRNO: idx + 1, // Update SRNO based on the new index
    }));

    // Set the updated list of entries
    setEmpExperience(updatedEmpExperienceWithNewSRNOs);
  };

  const doubleclicked = (Row) => {
    setCurrentRow(Row)
    setCurrentRow((prev) => ({
      ...prev,
      Location1: user?.branch
    }));
    setIsDialogOpen1(false)
  }

  useEffect(() => {
    const handleItems = async () => {
      setIsClicked(true)
      try {
        const result = await axios.post(
          `${process.env.NEXT_PUBLIC_URL}/Asset/FindItemsforPurchase`,
          {
            Location: user?.branch
          },
          {
            headers: {
              compcode: user?.Comp_Code, name: user?.name,
            },
          }
        );
        setItems(result.data)
        setIsClicked(false)
      } catch (error) {
        console.error("Error fetching data:", error);
      }
    }
    if (formdata?.Asset_Type === '1') {
      handleItems()
    }
  }, [formdata?.Asset_Type])

  return (
    <div className=" max-w-full  relative ">

      <div className="col-span-12 flex flex-col md:flex-row md:items-center md:justify-between gap-3 mt-1">
        <div className="flex gap-3 items-center">
          {/* <IoCart size={34} className="shrink-0" title="Purchase" /> */}
          <Image src="/Purchase/Purchase_Order.svg" alt="Autovyn" width={50} height={50} className="text-white" />
          <div className="flex flex-col">
            <h1 className="font-bold text-lg sm:text-xl lg:text-2xl text-header dark:text-white uppercase">
              Asset {heading} Entry
            </h1>
            <h2 className="font-semibold text-sm sm:text-base lg:text-lg text-[#757575] dark:text-white">
              Asset Purchase & Inventory Entry
            </h2>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 md:gap-3 w-full md:w-auto px-11 md:px-0">
          <Button
            className="flex-1 sm:flex-none px-0 sm:px-8  md:px-8"
            variant={"save"}
            disabled={search}
            onClick={savedata}
          >
            save
          </Button>
          {search &&
            <Button
              className="flex-1 sm:flex-none px-0 sm:px-8  md:px-8"
              variant={"print"}

              onClick={printpage}
            >
              print
            </Button>

          }
          <Button
            className="flex-1 sm:flex-none px-0 sm:px-8  md:px-8"
            variant={"print"}
            onClick={() => history.back()}
          >
            back
          </Button>
        </div>
      </div>

      <div className=" grid grid-cols-12 relative gap-x-1 mt-2">
        {/* col-span-6 */}
        <div className="lg:col-span-12 xl:col-span-5 md:col-span-12 col-span-12 rounded shadow border border-body-color dark:border-borderColor-dark bg-white dark:bg-black p-2">
          <div className="grid  grid-cols-12  pl-2 pr-2 mt-3  gap-x-2">
            <div className="col-span-12 md:col-span-12 lg:col-span-12">
              <Eselect
                title="Book Name"
                redlabel={"*"}
                name="Tran_Type"
                h={"7"}
                handleInputChange={handleInputForm}
                option={booknameoption}
                initialValue={formdata?.Tran_Type}
              />
            </div>
            <div className="col-span-12 md:col-span-6 lg:col-span-4 ">
              <Ainput
                title="voucher No."
                disabled={true}
                type="number"
                redlabel={"*"}
                name="Seq_No"
                value={formdata.Seq_No}
                handleInputChange={handleInputForm}
                className="h-[28px]"
              />
            </div>
            <div className="col-span-12 md:col-span-6 lg:col-span-4 ">
              <Ainput
                title="vch date"
                redlabel={"*"}
                type="date"
                name="Bill_Date"
                value={formdata.Bill_Date}
                handleInputChange={handleInputForm}
                className="h-[28px]"
              />
            </div>
            <div className="col-span-12 md:col-span-12 lg:col-span-4">
              <Ainput
                title="gst vch/invoice no."
                disabled={true}
                type="text"
                redlabel={"*"}
                name="Bill_No"
                value={formdata.Bill_No}
                handleInputChange={handleInputForm}
                className="h-[28px]"
              />
            </div>

            <div className="col-span-12 md:col-span-12 lg:col-span-12 flex">
              <Eselect
                title={flagno == "1" ? "Vendor A/C" : "Party A/c"}
                name={"LEDG_ACNT"}
                h={"7"}
                redlabel={"*"}
                option={partyacoption}
                handleInputChange={handleInputForm}
                initialValue={formdata?.LEDG_ACNT?.toString()}
              />
            </div>
            <div className="col-span-12 md:col-span-12 lg:col-span-11 flex mt-2">
              <Eselect
                title={"Po Number"}
                name={"print_name"}
                redlabel={"*"}
                isMulti
                h={"7"}
                option={PoOrders}
                handleInputChange={handleInputForm}
                initialValue={formdata?.print_name}
                ShotName
              />
            </div>
            <div className="col-span-3 md:col-span-2 lg:col-span-1 text-left lg:mt-5 mt-5 md:mt-5">
              <Button
                type="button"
                className="mt-3 h-[28px]"
                onClick={handleTabledata}
                variant={"save"}
              // size={"sm"}
              >
                +
              </Button>
            </div>
            <div className="col-span-12 md:col-span-12 lg:col-span-12 flex ">
              <Eselect
                title={"Asset Type"}
                name={"Asset_Type"}
                h={"7"}
                option={AssetType}
                handleInputChange={handleInputForm}
                initialValue={formdata?.Asset_Type}
              />
            </div>
            <div className="col-span-12 md:col-span-6 lg:col-span-6 mt-2">
              <Ainput
                title="Vendor Inv. No."
                type="text"
                name="Sale_Type"
                value={formdata.Sale_Type}
                handleInputChange={handleInputForm}
                maxLength={16} // Add this line
                className="h-[28px]"
              />
            </div>
            <div className="col-span-12 md:col-span-6 lg:col-span-6 mt-2">
              <Ainput
                title="Invoice Date"
                type="date"
                name="Ref_Dt"
                value={formdata.Ref_Dt}
                handleInputChange={handleInputForm}
                redlabel="*"
                className="h-[28px]"
              />
            </div>
            {/* </>
            )} */}
            <div className="col-span-12 md:col-span-12 lg:col-span-12">
              <ATextArea
                title="Narration"
                type="text"
                redlabel={"*"}
                rows={2}
                name="Narration"
                error={ErrorMassage?.narrationmassage}
                value={formdata.Narration}
                handleInputChange={handleInputForm}
                max="200"
              />
            </div>
          </div>
        </div>

        {/* col-span-4 */}
        <div className="lg:col-span-12 xl:col-span-4 pb-1 rounded   md:col-span-12 col-span-12 p-2 shadow  border border-borderColor dark:border-borderColor-dark   bg-white dark:bg-black">
          <div className="col-span-12 text-center -mt-1 font-bold text-header dark:text-white">
            taxable invoice{" "}
          </div>
          <div className="grid grid-cols-12 gap-x-2 -mt-2  pl-2 pr-2 ">
            <div className="lg:col-span-6 md:col-span-6 col-span-12 ">
              <Eselect
                title={"Place of Supply"}
                redlabel={"*"}
                initialValue={formdata?.State_Code}
                name="State_Code"
                h={"7"}
                option={state}
                handleInputChange={handleInputForm}
              />
            </div>
            <div className="lg:col-span-6 md:col-span-6 col-span-12">
              <Eselect
                title="registration type"
                redlabel={"*"}
                initialValue={formdata?.registration_type}
                name="registration_type"
                h={"7"}
                option={registrationtype}
                handleInputChange={handleInputForm}
              />
            </div>
            <div className="lg:col-span-12 md:col-span-6 col-span-7">
              <Ainput
                title="Supplire gstin"
                redlabel={
                  formdata?.registration_type == "2" ||
                    formdata?.registration_type == "3" ||
                    formdata?.registration_type == "1"
                    ? "*"
                    : ""
                }
                disabled={IsGST || IsGST1}
                type="text"
                name="GST"
                value={formdata.GST}
                handleInputChange={handleInputForm}
                className="h-[28px]"
              />
            </div>
          </div>
          {/* {Heading} */}

          <div>
            <div className="grid grid-cols-12 mt-2 ">
              <div className="col-span-7 border-separate   border-black text-xs font-bold text-center text-header dark:text-white">
                Other xp / disc. /tds / Rud. off
              </div>
              <div className="col-span-2 border-separate    text-xs font-bold text-center text-header dark:text-white">
                %
              </div>
              <div className="col-span-3 border-separate  text-xs font-bold text-center w-full text-header dark:text-white">
                Amount
              </div>
            </div>
            <div className="grid grid-cols-12  pl-2 pr-2  -mb-3 ">
              <div className="col-span-7  w-full ">
                <Eselect
                  name="Exp_Ledg4"
                  initialValue={formdata?.Exp_Ledg4}
                  className=" "
                  h={"7"}
                  option={ExpLedger}
                  handleInputChange={handleInputForm}
                />
              </div>
              <div className="col-span-2 w-full ml-1 ">
                <Ainput
                  type="number"
                  name="Exp_Perc4"
                  value={formdata.Exp_Perc4}
                  handleInputChange={handleInputForm}
                  className="h-[28px]"
                />
              </div>
              <div className="col-span-3 ml-2  ">
                <Ainput
                  type="text"
                  name="Exp_Amt4"
                  readOnly={true}
                  className="text-right h-[28px]"
                  value={formdata.Exp_Amt4}
                  handleInputChange={handleInputForm}
                />
              </div>

              <div className="col-span-7   w-full ">
                <Eselect
                  name="Exp_Ledg5"
                  initialValue={formdata?.Exp_Ledg5}
                  className=""
                  h={"7"}
                  width={"w-0"}
                  option={ExpLedger}
                  handleInputChange={handleInputForm}
                />
              </div>
              <div className="col-span-2 w-full ml-1">
                <Ainput
                  type="number"
                  name="Exp_Perc5"
                  value={formdata.Exp_Perc5}
                  handleInputChange={handleInputForm}
                  className="h-[28px]"
                />
              </div>
              <div className="col-span-3  ml-2 ">
                <Ainput
                  type="text"
                  name="Exp_Amt5"
                  readOnly={true}
                  className="text-right h-[28px]"
                  value={formdata.Exp_Amt5}
                  handleInputChange={handleInputForm}
                />
              </div>
              <div className="col-span-7  w-full  flex">
                <div className="mt-2 mr-2 font-bold text-header dark:text-white">TDS</div>
                <Eselect
                  className={" "}
                  name="Exp_Ledg8"
                  h={"7"}
                  initialValue={formdata?.Exp_Ledg8}
                  width={"w-0"}
                  option={ExpLedger}
                  handleInputChange={handleInputForm}
                />
              </div>

              <div className="col-span-2  w-full ml-1  ">
                <Ainput
                  type="number"
                  name="Exp_Perc8"
                  value={formdata.Exp_Perc8}
                  handleInputChange={handleInputForm}
                  className="h-[28px]"
                />
              </div>
              <div className="col-span-3  ml-2 ">
                <Ainput
                  type="text"
                  name="Exp_Amt8"
                  readOnly={true}
                  className="text-right h-[28px]"
                  value={formdata.Exp_Amt8}
                  handleInputChange={handleInputForm}
                />
              </div>
            </div>
            <div className="grid grid-cols-12">
              <>
                <div className="lg:col-span-6 md:col-span-6 col-span-12 mt-3">
                  <label className="flex  text-xs font-bold mb-1 text-header dark:text-white">
                    Upload Document
                  </label>
                  <input
                    type="file"
                    title="upload Document"
                    name="uploadDoc"
                    onChange={(event) => handleFileChange(event)}
                    className="border border-borderColor dark:border-borderColor-dark flex h-9 w-full  rounded-md dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                  />
                </div>
                <div className="lg:col-span-3 md:col-span-6 col-span-12 mt-3 ml-1">
                  <Button
                    variant={"outline"}
                    onClick={() => updatedataimage(1)}
                    className=" text-xs mt-5 w-full"
                  >
                    Upload
                  </Button>
                </div>
              </>
              {formdata?.Document && (
                <div className="lg:col-span-3 md:col-span-6 col-span-12 mt-3 ml-1">
                  <FileViewer
                    fileLink={`https://erp.autovyn.com/backend/fetch?filePath=${formdata?.Document}`}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
        {/* col-span-3 */}
        <div className="lg:col-span-12 xl:col-span-3 pb-1 rounded   md:col-span-12 col-span-12 p-2 shadow  border border-borderColor dark:border-borderColor-dark   bg-white dark:bg-black">
          <div className="col-span-12 text-center -mt-1 font-bold text-header dark:text-white">
            summary{" "}
          </div>
          <div
            className={`grid grid-cols-12 gap-x-2 pl-2 pr-2 overflow-y-scroll  h-[330px]  -mt-2   `}
          >
            <div className="lg:col-span-6 md:col-span-6 col-span-12">
              <Ainput
                title="item value"
                className="text-right h-[28px]"
                type="number"
                name="Taxable"
                value={totalTaxable.toFixed(2)}
                readOnly={true}
                handleInputChange={handleInputForm}
              />
            </div>
            <div className="lg:col-span-6 md:col-span-6 col-span-12">
              <Ainput
                title="IGST Amt."
                className="text-right h-[28px]"
                type="number"
                name="IGST"
                value={totalIGST.toFixed(2)}
                readOnly={true}
                handleInputChange={handleInputForm}
                ShortName
              />
            </div>
            <div className="lg:col-span-6 md:col-span-6 col-span-12  ">
              <Ainput
                title="CGST Amt."
                className="text-right h-[28px]"
                type="number"
                name="CGST"
                value={totalCGST.toFixed(2)}
                readOnly={true}
                handleInputChange={handleInputForm}
                ShortName
              />
            </div>
            <div className="lg:col-span-6 md:col-span-6 col-span-12">
              <Ainput
                title="SGST Amt."
                className="text-right h-[28px]"
                type="number"
                name="SGST"
                value={totalSGST.toFixed(2)}
                readOnly={true}
                handleInputChange={handleInputForm}
                ShortName
              />
            </div>

            <div className="lg:col-span-6 md:col-span-6 col-span-12">
              <Ainput
                title="CESS Amt."
                className="text-right h-[28px]"
                type="number"
                name="Cess_Amt"
                value={totalCess_Amt.toFixed(2)}
                readOnly={true}
                handleInputChange={handleInputForm}
                ShortName
              />
            </div>
            <div className="lg:col-span-6 md:col-span-6 col-span-12">
              <Ainput
                title="discount "
                className="text-right h-[28px]"
                type="number"
                name="Disc_Amt"
                value={totalDisc_Amt.toFixed(2)}
                readOnly={true}
                handleInputChange={handleInputForm}
              />
            </div>
            <div className="lg:col-span-6 md:col-span-6 col-span-12">
              <Ainput
                title="invoice total"
                className="text-right h-[28px]"
                type="number"
                name="Inv_Amt"
                value={totalInv_Amt.toFixed(2)}
                readOnly={true}
                handleInputChange={handleInputForm}
              />
            </div>
            <div className="lg:col-span-6 md:col-span-6 col-span-12">
              <Ainput
                title="expenses"
                className="text-right h-[28px]"
                type="number"
                name="totalinvoce"
                value={formdata?.totalinvoce}
                readOnly={true}
                handleInputChange={handleInputForm}
              />
            </div>
            {!itemnamedropdown && (
              <>
                <div className="lg:col-span-6 md:col-span-6 col-span-12">
                  <Ainput
                    title="TCS"
                    className="text-right h-[28px]"
                    type="number"
                    name="tcs"
                    value={currentRow?.tcs}
                    readOnly={true}
                    handleInputChange={handleInputForm}
                    ShortName
                  />
                </div>
                <div className="lg:col-span-6 md:col-span-6 col-span-12">
                  <Ainput
                    title="dirf amt."
                    className="text-right h-[28px]"
                    type="number"
                    name="drif_amt"
                    value={currentRow?.drif_amt}
                    readOnly={true}
                    handleInputChange={handleInputForm}
                  />
                </div>
                <div className="lg:col-span-6 md:col-span-6 col-span-12">
                  <Ainput
                    title="disc. 1 "
                    className="text-right h-[28px]"
                    type="number"
                    name="disc_1"
                    value={currentRow?.disc_1}
                    readOnly={true}
                    handleInputChange={handleInputForm}
                  />
                </div>
                <div className="lg:col-span-6 md:col-span-6 col-span-12">
                  <Ainput
                    title="disc. 2"
                    className="text-right h-[28px]"
                    type="number"
                    name="disc_2"
                    value={currentRow?.disc_2}
                    readOnly={true}
                    handleInputChange={handleInputForm}
                  />
                </div>
                <div className="lg:col-span-6 md:col-span-6 col-span-12">
                  <Ainput
                    title="disc. 3"
                    className="text-right h-[28px]"
                    type="number"
                    name="disc_3"
                    value={currentRow?.disc_3}
                    readOnly={true}
                    handleInputChange={handleInputForm}
                  />
                </div>
                <div className="lg:col-span-6 md:col-span-6 col-span-12">
                  <Ainput
                    title="disc. 4"
                    className="text-right h-[28px]"
                    type="number"
                    name="disc_4"
                    value={currentRow?.disc_4}
                    readOnly={true}
                    handleInputChange={handleInputForm}
                  />
                </div>
              </>
            )}
          </div>
          <div className="col-span-12 pl-2 pr-2 mt-5">
            <Ainput
              title="net total"
              className="text-right h-[28px]"
              type="number"
              name="net_total"
              value={formdata?.net_total}
              readOnly={true}
              handleInputChange={handleInputForm}
            />
          </div>
        </div>
      </div>

      <div className="grid overflow-x-scroll h-96 grid-cols-12 relative gap-x-1 mt-4 border border-borderColor dark:border-borderColor-dark ">
        <div className="mt-1  col-span-12 w-screen p-2">
          <table className=" text-xs font-bold shadow rounded ">
            <thead className="border-b  border-body-color h-10 bg-white dark:bg-input text-header dark:text-white">
              <tr>
                <th className="border px-2 py-.5 whitespace-nowrap text-start">Sr No</th>
                <th className="border  px-2 py-.5 whitespace-nowrap text-start">
                  Item / Serial No
                </th>
                <th className="border  px-2 py-.5  ">
                  Item Description
                </th>
                <th className="border  px-2 py-.5 whitespace-nowrap text-start">
                  Branch Location
                </th>

                <th className="border  px-2 py-.5 whitespace-nowrap text-start">
                  Asset Category
                </th>
                <th className="border  px-2 py-.5 whitespace-nowrap text-start">
                  Asset SubCategory
                </th>
                <th className="border  px-2 py-.5 whitespace-nowrap text-start">
                  Category
                </th>
                {formdata?.print_name &&
                  <th className="border  px-2 py-.5 whitespace-nowrap text-start">
                    Po Number
                  </th>
                }
                <th className="border  px-2 py-.5 whitespace-nowrap text-start">
                  Item Type{" "}
                </th>

                <th className="border  px-2 py-.5 whitespace-nowrap text-start">
                  HSN/SAC
                </th>
                {Qty && (
                  <th className="border  px-2 py-.5 whitespace-nowrap text-start">Qty </th>
                )}
                <th className="border  px-2 py-.5 whitespace-nowrap text-start">UoM</th>
                <th className="border  px-2 py-.5 whitespace-nowrap text-start">
                  Unit Rate
                </th>
                <th className="border  px-2 py-.5 whitespace-nowrap">Disc %</th>
                <th className="border  px-2 py-.5 whitespace-nowrap">
                  Disc Amt
                </th>
                <th className="border  px-2 py-.5 whitespace-nowrap">Basic</th>
                <th className="border  px-2 py-.5 whitespace-nowrap">
                  Assessable Value
                </th>
                {(formdata?.registration_type != 4 && formdata?.registration_type != 0 && formdata?.registration_type) && (
                  <>
                    {GstsFlag === 1 && (
                      <>
                        <th className="border  px-2 py-.5 whitespace-nowrap">
                          CGST %
                        </th>
                        <th className="border  px-2 py-.5 whitespace-nowrap">
                          CGST Amount
                        </th>
                        <th className="border  px-2 py-.5 whitespace-nowrap">
                          SGST %
                        </th>
                        <th className="border  px-2 py-.5 whitespace-nowrap">
                          SGST Amount
                        </th>
                      </>
                    )}
                    {GstsFlag === 0 && (
                      <>
                        <th className="border  px-2 py-.5 whitespace-nowrap">
                          IGST %
                        </th>
                        <th className="border  px-2 py-.5 whitespace-nowrap">
                          IGST Amount
                        </th>
                      </>
                    )}
                    {!flagno == "1" ||
                      (!flagno == "2" && (
                        <>
                          <th className="border  px-2 py-.5 whitespace-nowrap">
                            CESS %
                          </th>
                          <th className="border  px-2 py-.5 whitespace-nowrap">
                            CESS Amount
                          </th>
                        </>
                      ))}
                  </>
                )}
                <th className="border  px-2 py-.5 whitespace-nowrap">
                  Net Amount
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-body-color gap-x-2" id="WorkDetailsTable">
              <tr className="">
                <th className="">
                  <input
                    name="SRNO"
                    type="text"
                    className="border border-borderColor dark:border-borderColor-dark flex h-10  w-full rounded  dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                    value={currentRow.SRNO}
                    readOnly={true}
                    onChange={(e) => handleInputChange2("SRNO", e.target.value)}
                  />
                </th>
                <td className="w-68">
                  {(currentRow.serialNumbers &&
                    currentRow.serialNumbers.length > 0 &&
                    currentRow.serialNumbers.some(serial => serial.trim() !== '')) ? (
                    <Button onClick={() => setIsDialogOpen(true)} variant={"outline"}>
                      Serial Numbers
                    </Button>
                  ) : (
                    formdata?.Asset_Type === '1' ? (
                      <Button onClick={() => setIsDialogOpen1(true)} variant={"outline"}>
                        Select Item
                      </Button>
                    ) : (
                      <input
                        type="text"
                        name="Product_Code"
                        className="border border-borderColor dark:border-borderColor-dark flex h-10 rounded  dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                        disabled
                        value={currentRow?.Product_Code}
                        onChange={(e) => handleInputChange2("Product_Code", e.target.value)}
                      />
                    )
                  )}
                </td>

                <td className="w-68">
                  <input
                    type="text"
                    name="Item_Name"
                    className="border border-borderColor dark:border-borderColor-dark flex h-10  rounded  dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                    value={currentRow?.Item_Name}
                    onChange={(e) =>
                      handleInputChange2("Item_Name", e.target.value)
                    }
                  />
                </td>
                <td>
                  <Eselect
                    h={"10"}
                    width={"300px"}
                    name={"Location1"}
                    option={Branch}
                    className={
                      "flex h-10 w-full rounded  dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                    }
                    // disabled={(heading == "Invetory" ? true : false)}
                    handleInputChange={handleInputChange2}
                    initialValue={currentRow?.Location1?.toString()}
                    disabled={isLocation1Disabled}
                  />
                </td>

                <td>
                  <Eselect
                    h={"10"}
                    width={"300px"}
                    name={"Category"}
                    option={Categoryoption}
                    className={
                      "border border-borderColor dark:border-borderColor-dark flex h-10 w-full rounded dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                    }
                    handleInputChange={handleInputChange2}
                    initialValue={currentRow?.Category}
                    disabled={isCategoryDisabled}
                  />
                </td>

                <td>
                  <Eselect
                    h={"10"}
                    width={"300px"}
                    name={"SubCategory"}
                    option={SubCategoryoption}
                    className={
                      "border border-borderColor dark:border-borderColor-dark flex h-10 w-full rounded -mt-2 dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                    }
                    handleInputChange={handleInputChange2}
                    initialValue={currentRow?.SubCategory}
                  />
                </td>
                <td>
                  <Eselect
                    h={"10"}
                    width={"300px"}
                    name={"CategoryGst"}
                    option={categoryoption}
                    className={
                      "border border-borderColor dark:border-borderColor-dark flex h-10 w-full rounded -mt-2 dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                    }
                    handleInputChange={handleInputChange2}
                    initialValue={currentRow?.CategoryGst}
                  />

                </td>
                {formdata?.print_name &&
                  <div className="col-span-12 md:col-span-12 lg:col-span-11 flex">
                    <Eselect
                      name={"PO_Number"}
                      h={"10"}
                      width={"300px"}
                      option={PoOrders}
                      handleInputChange={handleInputChange2}
                      initialValue={currentRow?.PO_Number}
                    />
                  </div>
                }
                <td>
                  <Eselect
                    h={"10"}
                    width={"300px"}
                    className={
                      "flex h-10 w-full rounded -mt-2 dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                    }
                    name={"Item_Type"}
                    option={itemtype}
                    handleInputChange={handleInputChange2}
                    initialValue={currentRow?.Item_Type}
                    disabled={isItem_TypeDisabled}
                  />
                </td>
                <td>
                  <input
                    type="number"
                    name="HSN"
                    className="border border-borderColor dark:border-borderColor-dark flex h-10  w-40 rounded  dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                    value={currentRow?.HSN}
                    onChange={(e) => handleInputChange2("HSN", e.target.value)}
                    disabled={isHSNDisabled}
                    onChange={(e) => {
                      const value = e.target.value;
                      handleInputChange2("HSN", value);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === ".") {
                        e.preventDefault();
                      }
                    }}
                  />
                </td>

                {Qty && (
                  <td>
                    <input
                      type="number"
                      name="Sup_Qty"
                      className="border border-borderColor dark:border-borderColor-dark flex h-10 mt-1  w-40 rounded  dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                      value={currentRow?.Sup_Qty}
                      onChange={(e) => {
                        const value = e.target.value;
                        if (qtyflag != 1) {
                          if (/^\d*$/.test(value) || value === 1) {
                            handleInputChange2("Sup_Qty", value);
                          }
                        } else {
                          handleInputChange2("Sup_Qty", value);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (qtyflag != 1) {
                          if (e.key === ".") {
                            e.preventDefault();
                          }
                        }
                      }}
                    />
                  </td>
                )}
                <td>
                  <Eselect
                    h={"10"}
                    width={"200px"}
                    className={
                      "flex h-10 w-full rounded -mt-2 dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                    }
                    option={Uomoption}
                    name="UOM1"
                    handleInputChange={handleInputChange2}
                    initialValue={currentRow?.UOM1}
                    disabled={isUOM1Disabled}
                  />
                </td>
                <td>
                  <input
                    type="number"
                    name="Basic_Price"
                    className="border border-borderColor dark:border-borderColor-dark flex h-10  w-40 rounded  dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                    value={currentRow?.Basic_Price}
                    onChange={(e) =>
                      handleInputChange2("Basic_Price", e.target.value)
                    }
                    disabled={isBasic_PriceDisabled}
                  />
                </td>
                <td>
                  <input
                    type="number"
                    title="number"
                    name="discp"
                    className="border border-borderColor dark:border-borderColor-dark flex h-10  w-40 rounded  dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                    value={currentRow?.discp}
                    onChange={(e) =>
                      handleInputChange2("discp", e.target.value)
                    }
                    disabled={isdiscpDisabled}
                  />
                </td>
                <td>
                  <input
                    type="number"
                    name="Disc_Amt"
                    className="border border-borderColor dark:border-borderColor-dark flex h-10  w-40 rounded -mt-1 dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                    value={currentRow?.Disc_Amt}
                    readOnly={true}
                    onChange={(e) =>
                      handleInputChange2("Disc_Amt", e.target.value)
                    }
                    disabled={true}
                  />
                </td>
                <td>
                  <input
                    type="number"
                    name="Taxable"
                    className="border border-borderColor dark:border-borderColor-dark flex h-10  w-40 rounded -mt-1 dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                    value={currentRow?.Taxable}
                    readOnly={true}
                    onChange={(e) =>
                      handleInputChange2("Taxable", e.target.value)
                    }
                    disabled={true}
                  />
                </td>
                <td>
                  <input
                    type="number"
                    name="Assessable_Rate"
                    className="border border-borderColor dark:border-borderColor-dark flex h-10  w-40 rounded -mt-1 dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                    value={currentRow?.Assessable_Rate}
                    readOnly={true}
                    onChange={(e) =>
                      handleInputChange2("Assessable_Rate", e.target.value)
                    }
                    disabled={true}
                  />
                </td>
                {(formdata?.registration_type != 4 && formdata?.registration_type != 0 && formdata?.registration_type) && (
                  <>
                    {GstsFlag === 1 && (
                      <>
                        <td>
                          <input
                            type="number"
                            title=""
                            name="CGST_Perc"
                            className="border border-borderColor dark:border-borderColor-dark flex h-10  w-40 rounded-md -mt-2 dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                            value={currentRow?.CGST_Perc}
                            disabled={GstsFlag === 1 ? false : true}
                            onChange={(e) => {
                              handleInputChange2("CGST_Perc", e.target.value);
                              handleInputChange2("SGST_Perc", e.target.value);
                            }}
                            onKeyDown={handletab("CGST_Perc")}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            name="CGST"
                            readOnly={true}
                            className="border border-borderColor dark:border-borderColor-dark flex h-10  w-40  w-full text-right  rounded-md -mt-2 dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                            value={currentRow?.CGST}
                            onChange={(e) =>
                              handleInputChange2("CGST", e.target.value)
                            }
                            disabled={true}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            name="SGST_Perc"
                            disabled={true}
                            className="border border-borderColor dark:border-borderColor-dark flex h-10  w-40  rounded-md -mt-2 dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                            value={currentRow?.CGST_Perc}
                          // onChange={(e) =>
                          //   handleInputChange2("SGST_Perc", e.target.value)
                          // }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            name="SGST"
                            readOnly={true}
                            className="border border-borderColor dark:border-borderColor-dark flex h-10  w-40 text-right  rounded-md -mt-2 dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                            value={currentRow?.SGST}
                            onChange={(e) =>
                              handleInputChange2("SGST", e.target.value)
                            }
                            disabled={true}
                          />
                        </td>
                      </>
                    )}
                    {GstsFlag === 0 && (
                      <>
                        <td>
                          <input
                            type="number"
                            name="IGST_Perc"
                            disabled={GstsFlag == 0 ? false : true}
                            className="border border-borderColor dark:border-borderColor-dark flex h-10  w-40  rounded-md -mt-2 dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                            value={currentRow?.IGST_Perc}
                            onChange={(e) =>
                              handleInputChange2("IGST_Perc", e.target.value)
                            }
                            onKeyDown={handletab("IGST_Perc")}
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            name="IGST"
                            readOnly={true}
                            className="border border-borderColor dark:border-borderColor-dark flex h-10  w-40 text-right  rounded-md -mt-2 dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                            value={currentRow?.IGST}
                            onChange={(e) =>
                              handleInputChange2("IGST", e.target.value)
                            }
                            disabled={true}
                          />
                        </td>
                      </>
                    )}
                    {!flagno == "1" ||
                      (!flagno == "2" && (
                        <>
                          <td>
                            <input
                              type="number"
                              name="Cess_Perc"
                              className="border border-borderColor dark:border-borderColor-dark flex h-10  w-40  rounded-md -mt-2 dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                              value={currentRow?.Cess_Perc}
                              onChange={(e) =>
                                handleInputChange2("Cess_Perc", e.target.value)
                              }
                              onKeyDown={handletab("Cess_Perc")}
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              name="Cess_Amt"
                              readOnly={true}
                              className="border border-borderColor dark:border-borderColor-dark flex h-7  w-full text-right  rounded-md -mt-2 dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                              value={currentRow?.Cess_Amt}
                              onChange={(e) =>
                                handleInputChange2("Cess_Amt", e.target.value)
                              }
                              disabled={true}
                            />
                          </td>
                        </>
                      ))}
                  </>
                )}
                <td>
                  <input
                    type="number"
                    name="Inv_Amt"
                    className="border border-borderColor dark:border-borderColor-dark flex h-10  w-40 rounded -mt-1 dark:bg-input bg-white px-3 py-1 text-sm shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-slate-950 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:placeholder:text-slate-400 dark:focus-visible:ring-slate-300"
                    value={currentRow?.Inv_Amt}
                    onChange={(e) =>
                      handleInputChange2("Inv_Amt", e.target.value)
                    }
                    readOnly={true}
                    onKeyDown={ontotaltab}
                  />
                </td>
              </tr>
            </tbody>
            <tbody className="border-b border-body-color bg-aaa dark:bg-aaa opacity-60 text-white dark:text-white">
              {EmpExperience.map((rowData, index) => (
                <tr
                  key={index}
                  className={`hover:cursor-pointer mt-8 p-2 h-10 ${selectedRowIndex === index ? "bg-primary opacity-70" : ""
                    }`}
                  onDoubleClick={() => handleRowDoubleClick(rowData, index)}
                >
                  <td className="border-r border-b px-3">{rowData.SRNO}</td>
                  <td className="border-r border-b px-3">
                    {rowData.Product_Code}
                  </td>
                  <td className="border-r border-b px-3">
                    {rowData.Item_Name}
                  </td>

                  {showbatchDropdown && heading == "Sale" && (
                    <td className="border-r border-b px-3">
                      {rowData.CURR_STOCK}
                    </td>
                  )}
                  <td className="border-r border-b px-3">
                    {rowData.Location1Label}
                  </td>
                  <td className="border-r border-b px-3">
                    {rowData.Category_Name}
                  </td>
                  <td className="border-r border-b px-3">
                    {rowData.SubCategory_Name}
                  </td>
                  <td className="border-r border-b px-3">
                    {rowData.CategoryGst_Name}
                  </td>
                  {formdata?.print_name &&
                    <td className="border-r border-b px-3">
                      {prefix}{rowData.PO_Number}
                    </td>
                  }
                  <td className="border-r border-b px-3">
                    {rowData.Item_TypeLabel}
                  </td>
                  <td className="border-r border-b px-3">{rowData.HSN}</td>
                  {Qty && (
                    <td className="border-r border-b px-3">
                      {rowData.Sup_Qty}
                    </td>
                  )}
                  <td className="border-r border-b px-3">
                    {rowData.UOM1Label}
                  </td>
                  <td className="border-r border-b px-3">
                    {rowData.Basic_Price}
                  </td>
                  <td className="border-r border-b px-3">{rowData.discp}</td>
                  <td className="border-r border-b px-3">{rowData.Disc_Amt}</td>
                  <td className="border-r border-b px-3">{rowData.Taxable}</td>
                  <td className="border-r border-b px-3">
                    {rowData.Assessable_Rate}
                  </td>
                  {(formdata?.registration_type != 4 && formdata?.registration_type != 0 && formdata?.registration_type) && (
                    <>
                      {GstsFlag === 1 && (
                        <>
                          <td className="border-r border-b px-3">
                            {rowData.CGST_Perc}
                          </td>
                          <td className="border-r border-b px-3">
                            {rowData.CGST}
                          </td>
                          <td className="border-r border-b px-3">
                            {rowData.SGST_Perc}
                          </td>
                          <td className="border-r border-b px-3">
                            {rowData.SGST}
                          </td>
                        </>
                      )}
                      {GstsFlag === 0 && (
                        <>
                          <td className="border-r border-b px-3">
                            {rowData.IGST_Perc}
                          </td>
                          <td className="border-r border-b px-3">
                            {rowData.IGST}
                          </td>
                        </>
                      )}
                      {!flagno == "1" ||
                        (!flagno == "2" && (
                          <>
                            <td className="border-r border-b px-3">
                              {rowData.Cess_Perc}
                            </td>
                            <td className="border-r border-b px-3">
                              {rowData.Cess_Amt}
                            </td>
                          </>
                        ))}
                    </>
                  )}
                  <td className="border-r border-b px-3">{rowData.Inv_Amt}</td>
                  <td className="border-r border-b px-3">
                    <Button onClick={() => handleDeleteRow(index)} variant="outline">
                      Delete
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent
          className="w-full dark:bg-primaryop bg-off max-w-screen-md xs:h-[500px]"
        >
          <DialogHeader>
            <DialogTitle>Enter Serial Number</DialogTitle>
            <hr className="ml-2 bg-body-color" />
            <DialogDescription>
              Enter {currentRow?.Sup_Qty} Serial Numbers
            </DialogDescription>
            <div className="mt-4">
              <div
                className="max-h-96 overflow-y-auto" // Set a max height and make it scrollable
                style={{ paddingRight: '1rem' }} // Optional: Add some padding for the scrollbar
              >
                {renderInputFields()} {/* Render input fields */}
                <Button variant={"print"} onClick={() => setIsDialogOpen(false)} size={"sm"} className="p-2 mt-2">
                  Close Model
                </Button>
              </div>
            </div>
          </DialogHeader>
        </DialogContent>
      </Dialog>
      <div className="col-span-12 mt-2 items-center">
        <div className="col-span-12 mt-2 items-center">
          <Dialog open={isDialogOpen1} onOpenChange={setIsDialogOpen1}>
            <DialogContent className="w-full max-w-screen-lg  bg-off dark:bg-input ">
              <DialogHeader>
                <DialogTitle>Assets</DialogTitle>
                <hr className="bg-body-color" />
                <DialogDescription>
                  <div className="grid grid-cols-1 gap-4">
                    <DataTable
                      columns={columns1}
                      data={Items}
                      height="400px"
                      onRowDoubleClick={doubleclicked}
                    />
                  </div>
                </DialogDescription>
              </DialogHeader>
            </DialogContent>
          </Dialog>
        </div>
      </div>
      <div>
        <div className=" hidden print:block" ref={componentRef}>
          <Printpage
            MstData={MstData}
            DtlDataTax={DtlDataTax}
            DtlDataTab1={DtlDataTab1}
            DtlData1={DtlData1}
            BranchData={BranchData}
            heading={heading}
            MarutiLogo={MarutiLogo}
            compLogo={compLogo}
          ></Printpage>
        </div>
        <HashloaderComponent isLoading={isLoading} />
      </div>
    </div>
  );
};
export default Form;
