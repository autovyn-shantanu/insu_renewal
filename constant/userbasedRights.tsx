import {
  MdAccountBalance,
  MdAdminPanelSettings,
  MdAccountCircle,
} from "react-icons/md";
import { AiOutlineAudit } from "react-icons/ai";
import {
  FaUsers,
  FaCarCrash,
  FaCar,
  FaExchangeAlt,
  FaShieldAlt,
  FaMoneyCheckAlt,
  FaBoxOpen,
  FaTools,
} from "react-icons/fa";
import { RiBankFill } from "react-icons/ri";
import { GrUserAdmin } from "react-icons/gr";
import { GiReceiveMoney } from "react-icons/gi";
import { FaBalanceScale } from "react-icons/fa";
import { list } from "@/app/(Autovyn)/autovyn/admin/Master/MasterList";
export const UbR = [
  {
    title: "Employee Master",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer  hover:duration-300 hover:ease-linear ">
        <MdAccountCircle size={34} className="" title="Account" />
      </div>
    ),
    url: "#",
    key: "1",
    children: [
      {
        title: "Main",
        key: "1.1",
        url: "",
        children: [
          {
            title: "View",
            key: "1.1.1",
            url: "",
          },
          {
            title: "Save",
            key: "1.1.2",
            url: "",
          },
          {
            title: "Update",
            key: "1.1.3",
            url: "",
          },
          {
            title: "Basic Info",
            key: "1.1.4",
            url: "",
          },
          {
            title: "Personal Info",
            key: "1.1.5",
            url: "",
          },
          {
            title: "Salary Details",
            key: "1.1.12",
            url: "",
          },
          {
            title: "Education/Skills",
            key: "1.1.6",
            url: "",
          },
          {
            title: "Seperation",
            key: "1.1.7",
            url: "",
          },
          {
            title: "Others",
            key: "1.1.8",
            url: "",
          },
          {
            title: "Emp.Access",
            key: "1.1.9",
            url: "",
          },
          {
            title: "Doc Upload",
            key: "1.1.10",
            url: "",
          },
          {
            title: "Work Details",
            key: "1.1.11",
            url: "",
          },
          {
            title: "Change Salary Details",
            key: "1.1.13",
            url: "",
          },
          {
            title: "Edit Aadhaar & Pan",
            key: "1.1.14",
            url: "",
          },
          {
            title: "Salary Breakup",  // ← NEW FIELD
            key: "1.1.15",            // ← NEW KEY
            url: "",
          },
          {
            title: "Employee Change History",
            key: "1.1.16",
            url: "",
          },
          {
            title: "Salary & Bank Change History",
            key: "1.1.17",
            url: "",
          },
        ],
      },
      {
        title: "Asset Master",
        key: "1.2",
        url: "/autovyn/account",
        children: [
          {
            title: "View",
            key: "1.2.1",
            url: "",
          },
          {
            title: "Save",
            key: "1.2.2",
            url: "",
          },
          {
            title: "Update",
            key: "1.2.3",
            url: "",
          },
        ],
      },
    ],
  },
  {
    title: "Employee Asset",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer  hover:duration-300 hover:ease-linear ">
        <MdAccountCircle size={34} className="" title="Account" />
      </div>
    ),
    url: "#",
    key: "10",
    children: [
      {
        title: "Employee Asset",
        key: "10.1",
        url: "",
        children: [
          {
            title: "Save",
            key: "10.1.1",
            url: "",
          },
          {
            title: "Update",
            key: "10.1.2",
            url: "",
          },
          {
            title: "Add",
            key: "10.1.3",
            url: "",
          },
          {
            title: "Remove",
            key: "10.1.4",
            url: "",
          },
        ],
      },
    ],
  },
  {
    title: "TV COST SHEET",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer  hover:duration-300 hover:ease-linear ">
        <MdAccountCircle size={34} className="" title="TVCostSheet" />
      </div>
    ),
    url: "#",
    key: "2",
    children: [
      {
        title: "DMS",
        key: "2.1",
        url: "",
        children: [{
          title: "DMS Data Fetch in Manual Entry",
          key: "2.1.1",
          url: "",
        },],
      },
      {
        title: "Manual",
        key: "2.2",
        url: "",
        children: [
          {
            title: "Cancel Purchase Bill",
            key: "2.2.5",
            url: "",
          },
          {
            title: "Cancel Sale Bill",
            key: "2.2.1",
            url: "",
          },
          // {
          //   title: "Edit Purchase ICM",
          //   key: "2.2.2",
          //   url: "",
          // },
          {
            title: "EW & FSC Amount",
            key: "2.2.3",
            url: "",
          },
          {
            title: "Post",
            key: "2.2.4",
            url: "",
          },
          {
            title: "Purchase Financial Posting",
            key: "2.2.6",
            url: "",
          },
          {
            title: "Purchase Financial Cancel",
            key: "2.2.7",
            url: "",
          },
          {
            title: "Sale Financial Posting",
            key: "2.2.8",
            url: "",
          },
          {
            title: "Sale Financial Cancel",
            key: "2.2.9",
            url: "",
          },
        ],
      },
    ],
  },
  {
    title: "Bodyshop Claim",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer  hover:duration-300 hover:ease-linear ">
        <MdAccountCircle size={34} className="" title="BodyShopClaim" />
      </div>
    ),
    url: "#",
    key: "3",
    children: [
      {
        title: "Entry",
        key: "3.1",
        url: "",
        children: [
          {
            title: "Claim Coordinator",
            key: "3.1.3",
            url: "",
          },
          {
            title: "Gatepass Print",
            key: "3.1.1",
            url: "",
          },
          {
            title: "Verify Claim by Accounts Head",
            key: "3.1.2",
            url: "",
          },
          {
            title: "Only Gatepass",
            key: "3.1.4",
            url: "",
          },
        ],
      },
    ],
  },
  {
    title: "New Car Delivery Tracker(Docket)",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer  hover:duration-300 hover:ease-linear ">
        <MdAccountCircle size={34} className="" title="BodyShopClaim" />
      </div>
    ),
    url: "#",
    key: "4",
    children: [
      {
        title: "Entry",
        key: "4.1",
        url: "",
        children: [
          {
            title: "DSE Section",
            key: "4.1.1",
            url: "",
          },
          {
            title: "EDP Section",
            key: "4.1.2",
            url: "",
          },
          {
            title: "Old Car Exchange",
            key: "4.1.3",
            url: "",
          },
          {
            title: "Car Insurance",
            key: "4.1.4",
            url: "",
          },
          {
            title: "MGA Manager",
            key: "4.1.5",
            url: "",
          },
          {
            title: "Car Finanace",
            key: "4.1.6",
            url: "",
          },
          {
            title: "Accounts Section",
            key: "4.1.7",
            url: "",
          },
          {
            title: "RTO SECTION",
            key: "4.1.8",
            url: "",
          },
          {
            title: "Quality Manager",
            key: "4.1.9",
            url: "",
          },
          {
            title: "DELETE ENTRY",
            key: "4.1.10",
            url: "",
          },
        ],
      },
      {
        title: "Verification",
        key: "4.2",
        url: "",
        children: [
          {
            title: "Docket Verifier",
            key: "4.2.1",
            url: "",
          },
        ],
      },
    ],
  },
  {
    title: "Fuel Management",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer  hover:duration-300 hover:ease-linear ">
        <MdAccountCircle size={34} className="" title="BodyShopClaim" />
      </div>
    ),
    url: "#",
    key: "",
    children: [
      {
        title: "Re-Print Slip",
        key: "5.1",
        url: "",
        children: [
          {
            title: "OTP Reciever",
            key: "5.1.1",
            url: "",
          },
        ],
      },
    ],
  },
  {
    title: "Part Order",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer  hover:duration-300 hover:ease-linear ">
        <MdAccountCircle size={34} className="" title="BodyShopClaim" />
      </div>
    ),
    url: "#",
    key: "6",
    children: [
      {
        title: "USer Right",
        key: "6.1",
        url: "",
        children: [
          {
            title: "Maker",
            key: "6.1.1",
            url: "",
          },
          {
            title: "Manager",
            key: "6.1.2",
            url: "",
          }
        ],
      },
    ],
  },
  {
    title: "Discount",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer  hover:duration-300 hover:ease-linear ">
        <MdAccountCircle size={34} className="" title="BodyShopClaim" />
      </div>
    ),
    url: "#",
    key: "7",
    children: [
      {
        title: "Maruti Offers",
        key: "7.1",
        url: "",
        children: [
          {
            title: "Allow To Make Changes",
            key: "7.1.1",
            url: "",
          },

        ],
      },
      {
        title: "Update Approval",
        key: "7.2",
        url: "",
        children: [
          {
            title: "Update Approval",
            key: "7.2.1",
            url: "",
          },
          {
            title: "Admin Update Approval",
            key: "7.2.2",
            url: "",
          },

        ],
      },
    ],
  },
  {
    title: "Customer Deal Sheet",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer  hover:duration-300 hover:ease-linear ">
        <MdAccountCircle size={34} className="" title="Finance" />
      </div>
    ),
    url: "#",
    key: "18",
    children: [
      {
        title: "Actual Booking Buttons",
        key: "18.1",
        url: "",
        children: [
          {
            title: "Booking Deal Sheet",
            key: "18.1.9",
            url: "",
          },
          {
            title: "Allotment",
            key: "18.1.1",
            url: "",
          },
          {
            title: "Booking Cancellation",
            key: "18.1.2",
            url: "",
          },
          {
            title: "Booking Refund",
            key: "18.1.3",
            url: "",
          },
          {
            title: "Invoice",
            key: "18.1.4",
            url: "",
          },
          {
            title: "De-Allot",
            key: "18.1.5",
            url: "",
          },
          {
            title: "Reverse",
            key: "18.1.6",
            url: "",
          },
          {
            title: "Add Financial Post",
            key: "18.1.7",
            url: "",
          },
          {
            title: "Cancel Financial Post",
            key: "18.1.8",
            url: "",
          },
          {
            title: "Update Basic Info",
            key: "18.1.10",
            url: "",
          },
          {
            title: "Invoice Cancellation",
            key: "18.1.11",
            url: "",
          },
          {
            title: "Delivery",
            key: "18.1.12",
            url: "",
          },
          {
            title: "Mask Mobile & Ledger Balance",
            key: "18.1.13",
            url: "",
          },
          {
            title: "Edit Mobile",
            key: "18.1.14",
            url: "",
          },
              {
            title: "Create Receipt",
            key: "18.1.15",
            url: "",
          },
        ],
      },
    ],
  },
  {
    title: "Stock Management",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer  hover:duration-300 hover:ease-linear ">
        <MdAccountCircle size={34} className="" title="BodyShopClaim" />
      </div>
    ),
    url: "#",
    key: "8",
    children: [
      {
        title: "Live Stock View",
        key: "8.1",
        url: "",
        children: [
          {
            title: "Allow To  Change Physical Location",
            key: "8.1.1",
            url: "",
          },
          {
            title: "Allow To  Allot/DeAllot Chassis",
            key: "8.1.2",
            url: "",
          },
          {
            title: "Allow To View Stock As Per Sale",
            key: "8.1.3",
            url: "",
          },

        ],
      },
    ],
  },
  {
    title: "Demo Car Gatepass",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer  hover:duration-300 hover:ease-linear ">
        <MdAccountCircle size={34} className="" title="DemoCarGatepass" />
      </div>
    ),
    url: "#",
    key: "11",
    children: [
      {
        title: "DemoCar DashBoard",
        key: "11.1",
        url: "",
        children: [
          {
            title: "Upload Images",
            key: "11.1.1",
            url: "",
          },
        ],
      },
    ],
  },
  {
    title: "Payroll",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer  hover:duration-300 hover:ease-linear ">
        <MdAccountCircle size={34} className="" title="Masters" />
      </div>
    ),
    url: "/autovyn/payroll",
    key: "12",
    children: [
      {
        title: "REPORTS",
        key: "12.1",
        url: "",
        children: [
          {
            title: "Single Line Attendance Report",
            key: "12.1.1",
            url: "",
          },
          {
            title: "Single Line Attendance Report(PDF)",
            key: "12.1.19",
            url: "",
          },
          {
            title: "Multi Line Attendance Report",
            key: "12.1.2",
            url: "",
          },
          {
            title: "Multi Line Attendance Report(PDF)",
            key: "12.1.20",
            url: "",
          },
          {
            title: "Over Time Report",
            key: "12.1.3",
            url: "",
          },
          {
            title: "GatePass Report",
            key: "12.1.4",
            url: "",
          },
          {
            title: "Mobile Attdence Report",
            key: "12.1.5",
            url: "",
          },
          {
            title: "Salary Reports",
            key: "12.1.6",
            url: "",
          },
          {
            title: "Salary Report With All status",
            key: "12.1.7",
            url: "",
          },
          {
            title: "Daily Machine Punching Report",
            key: "12.1.8",
            url: "",
          },
          {
            title: "ATTN ConsolidDate Report Report",
            key: "12.1.9",
            url: "",
          },
          {
            title: "Multi Line Attn wtout InOutTime Report",
            key: "12.1.10",
            url: "",
          },
          {
            title: "Daily Attendance Status Report",
            key: "12.1.11",
            url: "",
          },
          {
            title: "Comp Off Balance Report",
            key: "12.1.12",
            url: "",
          },
          {
            title: "Leave Transaction Details Report",
            key: "12.1.13",
            url: "",
          },
          {
            title: "Outdoor Transaction Report",
            key: "12.1.14",
            url: "",
          },
          {
            title: "Daily OverTime Report",
            key: "12.1.15",
            url: "",
          },
          {
            title: "OLD Salary Report",
            key: "12.1.16",
            url: "",
          },
          {
            title: "Back Date Mispunch Allow",
            key: "12.1.17",
            url: "",
          },
          {
            title: "YTD Salary Report",
            key: "12.1.18",
            url: "",
          },
          {
            title: "Salary Report PDF",
            key: "12.1.21",
            url: "",
          },
          {
            title: "Salary Report With All status PDF",
            key: "12.1.22",
            url: "",
          },
          {
            title: "OLD Salary Report PDF",
            key: "12.1.23",
            url: "",
          },
          {
            title: "Pay Register Grand Summary PDF",
            key: "12.1.24",
            url: "",
          },
          {
            title: "Salary Register for the month PDF",
            key: "12.1.25",
            url: "",
          },
          {
            title: "Missing Punch Report",
            key: "12.1.26",
            url: "",
          },
          {
            title: "Attendance With Value",
            key: "12.1.27",
            url: "",
          },
        ],
      },
      {
        title: "Comp Off HR Request And Leave generate",
        key: "12.2",
        url: "",
        children: [
          {
            title: "Leave generate",
            key: "12.2.1",
            url: "",
          },

        ],
      }
    ],
  },
  {
    title: "Lead Management",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer  hover:duration-300 hover:ease-linear ">
        <MdAccountCircle size={34} className="" title="General" />
      </div>
    ),
    url: "/autovyn/preSales",
    key: "13",
    children: [
      {
        title: "All Tab",
        key: "13.1",
        url: "",
        children: [
          {
            title: "General Tab Button Right",
            key: "13.1.1",
            url: "",
          },
          {
            title: "Follwup Tab",
            key: "13.1.2",
            url: "",
          },
          {
            title: "Booking Tab",
            key: "13.1.3",
            url: "",
          },
          {
            title: "Allotment Tab",
            key: "13.1.4",
            url: "",
          },
          {
            title: "Cost&Offer Tab",
            key: "13.1.5",
            url: "",
          },
          {
            title: "Lost Sale/Cancellation Tab",
            key: "13.1.6",
            url: "",
          },
          {
            title: "Invoice Tab",
            key: "13.1.7",
            url: "",
          },
          {
            title: "Invoice Cancellation",
            key: "13.1.8",
            url: "",
          },
          {
            title: "Financial Costing Tab",
            key: "13.1.9",
            url: "",
          },
          {
            title: "Exchange Vehicle",
            key: "13.1.10",
            url: "",
          },
          {
            title: "Finance",
            key: "13.1.11",
            url: "",
          },
        ],
      },
      {
        title: "Pan And Aadhar Rights",
        key: "13.2",
        url: "",
        children: [
          {
            title: "Pan Number Rights",
            key: "13.2.1",
            url: "",
          },
          {
            title: "Aadhar Number Rights",
            key: "13.2.2",
            url: "",
          },
          {
            title: "Mobile Number Rights",
            key: "13.2.3",
            url: "",
          },
          {
            title: "Create Ledger",
            key: "13.2.4",
            url: "",
          },
        ],
      },
      {
        title: "View Rights",
        key: "13.3",
        url: "",
        children: [
          {
            title: "Manager View Rights",
            key: "13.3.1",
            url: "",
          },
        ],
      },
      {
        title: "Edit Invoice Rights",
        key: "13.4",
        url: "",
        children: [
          {
            title: "Edit Delivery Challan Rights",
            key: "13.4.1",
            url: "",
          },
          {
            title: "Edit Invoice Copy Rights",
            key: "13.4.2",
            url: "",
          },
        ],
      },
      {
        title: "Cost & Offer Deal Unfreeze",
        key: "13.5",
        url: "",
        children: [
          {
            title: "Deal Unfreeze Rights",
            key: "13.5.1",
            url: "",
          },
        ],
      },
      {
        title: "Allotment Ageing View",
        key: "13.6",
        url: "",
        children: [
          {
            title: "De-Allot Button Rights",
            key: "13.6.1",
            url: "",
          },
        ],
      },
      {
        title: "Lead Name Change and Lead Number Transfer",
        key: "13.7",
        url: "",
        children: [
          {
            title: "Name Transfer Button Rights",
            key: "13.7.1",
            url: "",
          },
          {
            title: "Lead No & Booking Recipt Transfer Button Rights",
            key: "13.7.2",
            url: "",
          },
        ],
      },
      {
        title: "Lead Transfer",
        key: "13.8",
        url: "",
        children: [
          {
            title: "Lead Owner Transfer Rights",
            key: "13.8.1",
            url: "",
          },
        ],
      },
      {
        title: "Lead Financial Posting",
        key: "13.9",
        url: "",
        children: [
          {
            title: "Post",
            key: "13.9.1",
            url: "",
          },
          {
            title: "Cancel",
            key: "13.9.2",
            url: "",
          },
        ],
      },
      {
        title: "Receipt",
        key: "13.10",
        url: "",
        children: [
          {
            title: "Create Receipt",
            key: "13.10.1",
            url: "",
          },
        ],
      },
      {
        title: "Lead Page Buttons",
        key: "13.11",
        url: "",
        children: [
          {
            title: "Print",
            key: "13.11.1",
            url: "",
          },
        ],
      },
      {
        title: "Receipt View",
        key: "13.12",
        url: "",
        children: [
          {
            title: "Receipt View",
            key: "13.12.1",
            url: "",
          },
        ],
      },
      {
        title: "Booking vs Stock View",
        key: "13.13",
        url: "",
        children: [
          {
            title: "Booking vs Stock View",
            key: "13.13.1",
            url: "",
          },
        ],
      },
      {
        title: "Booking View Remarks",
        key: "13.14",
        url: "",
        children: [
          {
            title: "GM Remarks",
            key: "13.14.1",
            url: "",
          },
          {
            title: "Finance Remarks",
            key: "13.14.2",
            url: "",
          },
        ],
      },


    ],
  },
  // {
  //   title: "Insurance",
  //   icon: (
  //     <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer  hover:duration-300 hover:ease-linear ">
  //       <MdAccountCircle size={34} className="" title="Insurance" />
  //     </div>
  //   ),
  //   url: "#",
  //   key: "14",
  //   children: [
  //     {
  //       title: "CRE Work",
  //       key: "14.1",
  //       url: "",
  //       children: [
  //         {
  //           title: "Open/Close Status",
  //           key: "14.1.1",
  //           url: "",
  //         },

  //       ],
  //     },
  //   ],
  // },
  {
    title: "Inventory Management",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer  hover:duration-300 hover:ease-linear ">
        <MdAccountCircle size={34} className="" title="Inventory Management" />
      </div>
    ),
    url: "#",
    key: "15",
    children: [
      {
        title: "Rights",
        key: "15.1",
        url: "",
        children: [
          {
            title: "Posting Ledger rights",
            key: "15.1.7",
            url: "",
            children: [],
          },
          {
            title: "HSN/SAC rights",
            key: "15.1.1",
            url: "",
            children: [],
          },
          {
            title: "CGST % rights",
            key: "15.1.2",
            url: "",
            children: [],
          },
          {
            title: "SGST % rights",
            key: "15.1.3",
            url: "",
            children: [],
          },
          {
            title: "IGST % rights",
            key: "15.1.4",
            url: "",
            children: [],
          },
          {
            title: "CESS % rights",
            key: "15.1.5",
            url: "",
            children: [],
          },
          {
            title: "Unit Rate rights",
            key: "15.1.6",
            url: "",
            children: [],
          },
          {
            title: "Delete Item rights",
            key: "15.1.8",
            url: "",
            children: [],
          },
        ],
      },
      {
        title: "Ledger Master",
        key: "15.2",
        url: "",
        children: [
          {
            title: "Ledger Master Creation",
            key: "15.2.1",
            url: "",
            children: [],
          },

        ],
      },
    ],
  },
  {
    title: "Finance Payout",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer  hover:duration-300 hover:ease-linear ">
        <MdAccountCircle size={34} className="" title="Finance" />
      </div>
    ),
    url: "#",
    key: "16",
    children: [
      {
        title: "AllInvoice View",
        key: "16.1",
        url: "",
        children: [
          {
            title: "Confirmed by A/C",
            key: "16.1.1",
            url: "",
          },

        ],
      },
      {
        title: "All Invoices ( Opt. for Convert Fin. Type )",
        key: "16.2",
        url: "",
        children: [
          {
            title: "Convert Cases",
            key: "16.2.1",
            url: "",
          },

        ],
      },
    ],
  },
  {
    title: "Recruitment Process",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer  hover:duration-300 hover:ease-linear ">
        <MdAccountCircle size={34} className="" title="Finance" />
      </div>
    ),
    url: "#",
    key: "17",
    children: [
      {
        title: "Interview Process",
        key: "17.1",
        url: "",
        children: [
          {
            title: "Create Employee Master",
            key: "17.1.1",
            url: "",
          },
          {
            title: "Remove from Employee Master",
            key: "17.1.2",
            url: "",
          },
        ],
      },
    ],
  },
  {
    title: "HR Setu",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer  hover:duration-300 hover:ease-linear ">
        <MdAccountCircle size={34} className="" title="Finance" />
      </div>
    ),
    url: "#",
    key: "19",
    children: [
      {
        title: "HR Setu",
        key: "19.1",
        url: "",
        children: [
          {
            title: "Emp_Wise_Cost",
            key: "19.1.1",
            url: "",
          },

        ],
      },
    ],
  },
  //  {
  //   title: "Sales Team Import",
  //   icon: (
  //     <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer  hover:duration-300 hover:ease-linear ">
  //       <MdAccountCircle size={34} className="" title="sales_team" />
  //     </div>
  //   ),
  //   url: "#",
  //   key: "17",
  //   children: [
  //     {
  //       title: "Import Button",
  //       key: "17.1",
  //       url: "",

  //     },
  //   ],
  // },
  {
    title: "Master Rights",
    icon: (
      <></>
    ),
    url: "#",
    key: "9",
    children: list.map((item, index) => ({
      title: item.name,
      key: `9.1.${item?.id}`,
      url: "",
    })),
  },
  {
    title: "Expense Management Rights",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer  hover:duration-300 hover:ease-linear ">
        <MdAccountCircle size={34} className="" title="Finance" />
      </div>
    ),
    url: "#",
    key: "20",
    children: [
      {
        title: "Expense",
        key: "20.1",
        url: "",
        children: [
          {
            title: "Expense Request All",
            key: "20.1.1",
            url: "",
          },

        ],
      },
    ],
  },

  {
    title: "PMS",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer  hover:duration-300 hover:ease-linear ">
        <MdAccountCircle size={34} className="" title="Finance" />
      </div>
    ),
    url: "#",
    key: "21",
    children: [
      {
        title: "PMS",
        key: "21.1",
        url: "",
        children: [
          {
            title: "Manager View ",
            key: "21.1.1",
            url: "",
          },
          {
            title: "Task Monitor By HR",
            key: "21.1.2",
            url: "",
          },

        ],
      },
      {
        title: "HR Story Post",
        key: "21.2",
        url: "",
        children: [
          {
            title: "New Entry",
            key: "21.2.1",
            url: "",
          },
          {
            title: "View Records",
            key: "21.2.2",
            url: "",
          },
          {
            title: "Penalties",
            key: "21.2.3",
            url: "",
          },
          {
            title: "Digital Team",
            key: "21.2.4",
            url: "",
          },
          {
            title: "HR Work Monitor",
            key: "21.2.5",
            url: "",
          },
          {
            title: "KRA Not Update By HOD's",
            key: "21.2.6",
            url: "",
          },
        ],
      },
    ],
  },
  {
    title: "Meta",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer hover:duration-300 hover:ease-linear">
        <MdAccountCircle size={34} className="" title="Meta" />
      </div>
    ),
    url: "#",
    key: "22",
    children: [
      {
        title: "Meta",
        key: "22.1",
        url: "",
        children: [
          {
            title: "Assignment Right",
            key: "22.1.1",
            url: "",
          },
          {
            title: "Manager Right",
            key: "22.1.2",
            url: "",
          },
        ],
      },
    ],
  },
  {
    title: "Receipts",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer hover:duration-300 hover:ease-linear">
        <MdAccountBalance size={34} className="" title="Receipts" />
      </div>
    ),
    url: "#",
    key: "23",
    children: [
      {
        title: "Receipt Entry",
        key: "23.1",
        url: "",
        children: [
          {
            title: "Cancel Receipt",
            key: "23.1.1",
            url: "",
          },
        ],
      },
    ],
  },
    {
    title: "Vendor Master",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer hover:duration-300 hover:ease-linear">
        <MdAccountCircle size={34} className="" title="Vendor Master" />
      </div>
    ),
    url: "#",
    key: "24",
    children: [
      {
        title: "Vendor Registration",
        key: "24.1",
        url: "",
        children: [
          { title: "Custom Terms & Conditions", key: "24.1.1", url: "" },
          { title: "Fill Details Myself (Add Vendor)", key: "24.1.2", url: "" },
          { title: "Open With Vendor View (Form Link)", key: "24.1.3", url: "" },
        ],
      },
    ],
  },
  {
    title: "Receipt Module",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer hover:duration-300 hover:ease-linear">
        <MdAccountBalance size={34} className="" title="Receipt Module" />
      </div>
    ),
    url: "#",
    key: "25",
    children: [
      {
        title: "Ledger Account",
        key: "25.1",
        url: "",
        children: [{ title: "Update Ledger", key: "25.1.1", url: "" }],
      },
      {
        title: "Receipt",
        key: "25.2",
        url: "",
        children: [
          { title: "Update Receipt", key: "25.2.1", url: "" },
          { title: "Cancel Receipt", key: "25.2.2", url: "" },
        ],
      },
    ],
  },
  {
    title: "Purchase",
    key: "26",
    children: [
      {
        title: "Purchase Request",
        key: "26.1",
        url: "",
        children: [
          { title: "Create Purchase Request", key: "26.1.1", url: "" },
          { title: "Edit Draft Purchase Request", key: "26.1.2", url: "" },
          { title: "Export Purchase Request", key: "26.1.3", url: "" },
        ],
      },
      {
        title: "Purchase Order",
        key: "26.2",
        url: "",
        children: [
          { title: "Create Purchase Order", key: "26.2.1", url: "" },
          { title: "Edit Draft Purchase Order", key: "26.2.2", url: "" },
          { title: "Create PO from Suggested Orders", key: "26.2.3", url: "" },
          { title: "Export / Print Purchase Order", key: "26.2.4", url: "" },
          { title: "PO - From Purchase Request", key: "26.2.5", url: "" },
          { title: "PO - From Rate Contract", key: "26.2.6", url: "" },
          { title: "PO - From Reorder List", key: "26.2.7", url: "" },
          { title: "PO - Regular (Manual)", key: "26.2.8", url: "" },
        ],
      },
      {
        title: "GRN & Stock",
        key: "26.3",
        url: "",
        children: [
          { title: "Receive Stock (Create GRN)", key: "26.3.1", url: "" },
          { title: "Return Items in GRN", key: "26.3.2", url: "" },
          { title: "Branch Transfer", key: "26.3.3", url: "" },
          { title: "Item Consumption", key: "26.3.4", url: "" },
        ],
      },
      {
        title: "Vendor & Masters",
        key: "26.4",
        url: "",
        children: [
          { title: "Create / Invite Vendor", key: "26.4.1", url: "" },
          { title: "Activate / Deactivate Vendor", key: "26.4.2", url: "" },
          { title: "Edit Active Vendor", key: "26.4.4", url: "" },
          { title: "Add Vendor - Send Form Link", key: "26.4.5", url: "" },
          { title: "Add Vendor - Fill Details Myself", key: "26.4.6", url: "" },
          { title: "Add Vendor - Quick Local Supplier", key: "26.4.7", url: "" },
          { title: "Create / Edit Item Master", key: "26.4.3", url: "" },
        ],
      },
      {
        title: "Reports",
        key: "26.5",
        url: "",
        children: [
          { title: "Export / Print Purchase Reports", key: "26.5.1", url: "" },
        ],
      },
    ],
  },
];
