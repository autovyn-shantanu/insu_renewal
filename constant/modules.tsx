import { MdAccountCircle, MdFileUpload } from "react-icons/md";
import { AiOutlineAudit } from "react-icons/ai";
import { IoIdCard, IoCart } from "react-icons/io5";
import { GiCarWheel } from "react-icons/gi";
import { FaFolderOpen, FaTag } from "react-icons/fa";
import {
  FaUsers,
  FaShieldAlt,
  FaBoxOpen,
  FaTools,
  FaClipboardCheck,
} from "react-icons/fa";
import { MdDashboard, MdAutoMode } from "react-icons/md";
import { GrUserAdmin } from "react-icons/gr";
import { FaBalanceScale } from "react-icons/fa";
import { Car, BadgeCheck, Wallet } from "lucide-react";
import { RiBankFill } from "react-icons/ri";
import Image from "next/image";

export const treeData = [

 {
    title: "Admin",
    url: "/autovyn/admin",
    ShortCut: "alt+u",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer hover:text-gray-800 hover:duration-300 hover:ease-linear ">
        {/* <GrUserAdmin size={30} className="" title="Admin" /> */}
        <Image src="/sidebaricon/Admin.png" alt="Autovyn" width={25} height={25} />
      </div>
    ),
    key: "8",
    children: [
      {
        title: "Admin |",
        key: "8.1",
        url: "/autovyn/admin/Admin",
        children: [
          {
            title: "Company User Rights |",
            key: "8.1.1",
            url: "/autovyn/admin/Admin/rights",
            ShortCut: "alt+a",
          },
          {
            title: "User Rights |",
            key: "8.1.11",
            url: "/autovyn/admin/Admin/UserLevelRights",
            ShortCut: "alt+b",
          },
          {
            title: "Dealer Rights |",
            key: "8.1.10",
            url: "/autovyn/admin/Admin/DealerRights",
          },
          {
            title: "Expense Template Rights |",
            key: "8.1.16",
            url: "/autovyn/admin/Admin/Expense_Template_Rights",
          },
          {
            title: "Whatsapp Rights |",
            key: "8.1.18",
            url: "/autovyn/admin/Admin/Whatsapp_Rights",
          },
          {
            title: "Employeemaster Salary Break Rights |",
            key: "8.1.19",
            url: "/autovyn/admin/Admin/Employeemaster_Salary_Break_Rights",
          },
          {
            title: "Approval Matrix |",
            key: "8.1.2",
            ShortCut: "alt+c",
            url: "/autovyn/admin/Admin/approvalrights",
          },
          {
            title: "Hierarchy Window |",
            key: "8.1.3",
            url: "/autovyn/admin/Admin/HierarchyWindow",
          },
          {
            title: "Hierarchy Window Loaction Wise |",
            key: "8.1.4",
            url: "/autovyn/admin/Admin/HierarchyByLocation",
          },
          {
            title: "Approval Matrix Excel Import |",
            key: "8.1.5",
            url: "/autovyn/admin/Admin/approvalmatrixexcel",
          },
          {
            title: "User Excel Import |",
            key: "8.1.6",
            url: "/autovyn/admin/Admin/userexcelimport",
          },
          {
            title: "User Rights Excel Import |",
            key: "8.1.7",
            url: "/autovyn/admin/Admin/userrightsexcel",
          },
          {
            title: "Message View |",
            key: "8.1.8",
            url: "/autovyn/admin/Admin/MessageView",
          },
          {
            title: "Message View For User |",
            key: "8.1.23",
            url: "/autovyn/admin/Admin/MessageViewuser",
          },
          {
            title: "Aadhaar Pan Log View |",
            key: "8.1.17",
            url: "/autovyn/admin/Admin/AadhaarPanLogsView",
          },
          {
            title: "Banking Api Log View |",
            key: "8.1.21",
            url: "/autovyn/admin/Admin/BankingApiView",
          },
          {
            title: "Terms and Condition |",
            key: "8.1.22",
            url: "/autovyn/admin/Admin/Terms_n_Condition",
          },

          {
            title: "Api Verification |",
            key: "8.1.9",
            url: "/autovyn/admin/Admin/ApiVerification",
          },
          {
            title: "Release Notes Form |",
            key: "8.1.12",
            url: "/autovyn/admin/Admin/release_notes",
          },
          {
            title: "My Shortcuts |",
            key: "8.1.13",
            url: "/autovyn/admin/Admin/My_Shortcuts",
          },
          {
            title: "Generate Api Key |",
            key: "8.1.14",
            url: "/autovyn/admin/Admin/Generate_Api_Key",
          },
          {
            title: "Employee Master With Basic Info |",
            key: "8.1.15",
            url: "/autovyn/payroll/Master/Emp_Master_Basic_Info",
          },
          {
            title: "Mandatory Fields Rights |",
            key: "8.1.20",
            url: "/autovyn/admin/Admin/Mandatory_Fields_Rights",
          },
          {
            title: "Comp Key Data Configuration |",
            key: "8.1.24",
            url: "/autovyn/admin/Admin/Compkey_Data_Configuration",
          },
          {
            title: "Monthly Salary Register Fields |",
            key: "8.1.25",
            url: "/autovyn/admin/Admin/Salary_Register_Fields",
          },
          {
            title: "Company and Branch Master |",
            key: "8.1.26",
            url: "/autovyn/admin/Admin/Company_Branch_Master",
          },
          {
            title: "QCM Branch Master |",
            key: "8.1.27",
            url: "/autovyn/admin/Admin/QCM_Branch_Master",
          },
          {
            title: " Internal Document Management |",
            key: "8.1.28",
            url: "/autovyn/admin/Admin/Internal_Document",
          },
          {
            title: " Internal Document Management View |",
            key: "8.1.29",
            url: "/autovyn/admin/Admin/Internal_Document_View",
          },

        ],
      },
      {
        title: "Daily Task Manager |",
        key: "9.5",
        url: "/autovyn/admin/Daily_chart",
        children: [
          {
            title: "Daily Task |",
            key: "9.5.1",
            url: "/autovyn/admin/Daily_chart/DailyTaskManager",
          },
          {
            title: "Manager View |",
            key: "9.5.2",
            url: "/autovyn/admin/Daily_chart/ManagerView",
          },
        ],
      },
      {
        title: "HRMS |",
        key: "8.2",
        url: "/autovyn/admin/HRMS",
        children: [
          {
            title: "Profile Update |",
            key: "8.2.1",
            ShortCut: "alt+d",
            url: "/autovyn/admin/HRMS/mandatory",
          },
          {
            title: "Attendance Status |",
            key: "8.2.2",
            url: "/autovyn/admin/HRMS/AttendanceStatus",
          },
          {
            title: "Attendance Forward |",
            key: "8.2.6",
            url: "/autovyn/admin/HRMS/AttendanceForward",
          },
          {
            title: "New Lead |",
            key: "8.2.3",
            url: "/autovyn/admin/HRMS/LeadSave",
          },
          {
            title: "Lead View |",
            key: "8.2.4",
            url: "/autovyn/admin/HRMS/LeadView",
          },
          {
            title: "Lead Dashboard |",
            key: "8.2.5",
            url: "/autovyn/admin/HRMS/LeadDashboard",
          },
          {
            title: "Lead Import |",
            key: "8.2.8",
            url: "/autovyn/admin/HRMS/LeadImport",
          },
          {
            title: "Client Intake Form |",
            key: "8.2.7",
            url: "/autovyn/admin/HRMS/ClientIntakeForm",
          },
          {
            title: "Meta Lead |",
            key: "8.2.9",
            url: "/autovyn/Meta_Lead/dashboard",
          },
          {
            title: "Meta Leads Followup | ",
            key: "8.2.10",
            url: "/autovyn/admin/HRMS/Meta_Lead/followup_lead",
          },
          {
            title: "Meta Campaign Form | ",
            key: "8.2.11",
            url: "/autovyn/admin/HRMS/Meta_Lead/meta_campaign_from",
          },
          {
            title: "Meta Lead Demo | ",
            key: "8.2.12",
            url: "/autovyn/admin/HRMS/Meta_Lead/demo",
          },
          {
            title: "Website Lead | ",
            key: "8.2.13",
            url: "/autovyn/admin/HRMS/Meta_Lead/website_lead",
          },
          {
            title: "Leave Balance Update |",
            key: "8.2.14",
            url: "/autovyn/admin/HRMS/Leave_Balance_Update",
          },
        ],
      },
      // {
      //   title: "Cost Sheet |",
      //   key: "8.3",
      //   url: "/autovyn/admin/Cost_Sheet",
      //   children: [
      //     {
      //       title: "ICM |",
      //       key: "8.3.1",
      //       ShortCut: "alt+e",
      //       url: "/autovyn/sales/icmCostSheet/mainPage",
      //     },
      //     {
      //       title: "ICM Payable Ledger Mapper |",
      //       key: "8.3.2",
      //       url: "/autovyn/sales/ICMPayableMapper",
      //     },
      //   ],
      // },
      {
        title: "TV Setup |",
        key: "8.4",
        url: "/autovyn/admin/TV_Setup",
        children: [
          {
            title: "Approval Matrix |",
            key: "8.4.1",
            ShortCut: "alt+f",
            url: "/autovyn/admin/TV_Setup/TvApproval",
          },
        ],
      },
      {
        title: "User excel |",
        key: "8.5",
        url: "/autovyn/admin/User_excel",
        children: [
          {
            title: "User Rights Report |",
            key: "8.5.1",
            ShortCut: "alt+g",
            url: "/autovyn/admin/User_excel/user",
          },
          {
            title: "User Rights Update (Excel) |",
            key: "8.5.2",
            url: "/autovyn/admin/User_excel/User_Rights_Excel_Update",
          },
        ],
      },
      {
        title: "Master |",
        key: "8.6",
        url: "/autovyn/admin/Master",
        children: [
          {
            title: "Miscellaneous Masters |",
            key: "2.1.6",
            url: "/autovyn/admin/Master/Miscellaneous_Masters",
          },
          {
            title: "Logo Upload |",
            key: "8.6.2",
            url: "/autovyn/admin/Master/Logo_Upload",
          },
          {
            title: "Signature Upload |",
            key: "8.6.6",
            url: "/autovyn/admin/Master/Signature_upload",
          },
          {
            title: "Model Master |",
            key: "8.6.3",
            url: "/autovyn/admin/Master/Model_Master",
          },
          {
            title: "Group Master |",
            key: "1.22.1",
            url: "/autovyn/admin/Master/Groupmaster",
          },
          {
            title: "Insurance Master |",
            key: "1.22.2",
            url: "/autovyn/admin/Master/InsuranceMaster",
          },
          {
            title: "Mandatory Fields Master |",
            key: "1.22.3",
            url: "/autovyn/admin/Master/MandFields_Master",
          },
          {
            title: "Login Img Video Upload |",
            key: "8.6.4",
            url: "/autovyn/admin/Master/LOGIN_IMG_VIDEO_UPLOAD",
          },
          {
            title: "Add FAQ |",
            key: "8.6.5",
            url: "/autovyn/admin/Master/AddQuestion",
          },
          {
            title: "Master User Right |",
            key: "8.6.7",
            url: "/autovyn/admin/Master/Master_User_Right",
          },
          {
            title: "User Right |",
            key: "8.6.8",
            url: "/autovyn/admin/Master/User_Right",
          },
          {
            title: "Module Information |",
            key: "8.6.9",
            url: "/autovyn/admin/Master/Module_Information",
          },
          {
            title: "Payroll Parallel DB |",
            key: "8.6.10",
            url: "/autovyn/admin/Master/payroll_parallel_DB",
          },
          {
            title: "Performance Report |",
            key: "8.6.11",
            url: "/autovyn/admin/Master/Performance_Report",
          },
          {
            title: "eicher-config |",
            key: "8.6.12",
            url: "/autovyn/admin/Master/eicher_config",
          },
          {
            title: "Dealer Scheduar Master |",
            key: "8.6.13",
            url: "/autovyn/admin/Master/Dealer_Scheduar_Master",
          },
          {
            title: "Godown To Misc Master |",
            key: "8.6.14",
            url: "/autovyn/admin/Master/Godown_To_Misc_Master",
          },
          {
            title: "image upload config |",
            key: "8.6.15",
            url: "/autovyn/admin/Master/image_upload_config",
          },
        ],
      },
      {
        title: "Query Analyzer |",
        key: "8.7",
        url: "/autovyn/admin/QueryAnalyzer",
        children: [
          {
            title: "Query Analyzer |",
            key: "8.7.1",
            url: "/autovyn/admin/QueryAnalyzer/QueryAnalyzer",
          },
        ],
      },
      {
        title: "PAN and AADHAAR |",
        key: "8.8",
        url: "/autovyn/admin/pan_and_aadhaar",
        children: [
          {
            title: "PAN And Aadhaar Verification |",
            key: "8.8.1",
            url: "/autovyn/admin/pan_and_aadhaar/pan_aadhaar_bank_verification",
          },
          {
            title: "View Leave Report |",
            key: "8.8.2",
            url: "/autovyn/admin/pan_and_aadhaar/View_Leave_Report",
          },
          {
            title: "Carry Forword Page |",
            key: "8.8.3",
            url: "/autovyn/admin/pan_and_aadhaar/Carry_Forword_Page",
          },
        ],
      },
      {
        title: "AI Assistant |",
        key: "8.9",
        url: "/autovyn/admin/Ai_Assistance",
        children: [
          {
            title: "AI Assistant Page |",
            key: "8.9.1",
            url: "/autovyn/admin/Ai_Assistance/Ai_Assistant_Page",
          },
          {
            title: "AI Assistant Description |",
            key: "8.9.2",
            url: "/autovyn/admin/Ai_Assistance/Ai_Assistant_Descr",
          },
          {
            title: "Query Logs & Audit |",
            key: "8.9.3",
            url: "/autovyn/admin/Ai_Assistance/history",
          },
          {
            title: "Robotic Process Automation |",
            key: "8.9.4",
            url: "/autovyn/admin/Ai_Assistance/rpa/attendance",
          }
        ],
      },
    ],
  },
  {
    title: "Employee Master",
    url: "/autovyn/admin",
    ShortCut: "alt+u",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer hover:text-gray-800 hover:duration-300 hover:ease-linear ">
        <Image src="/sidebaricon/Admin.png" alt="Autovyn" width={25} height={25} />
      </div>
    ),
    key: "9",
    children: [
      {
        title: "Employee master|",
        key: "9.1",
        url: "/autovyn/employee-master",
        children: [
          {
            title: "Employee Add |",
            key: "9.1.1",
            url: "/autovyn/employee-master/employee_mini",
          },
          {
            title: "Employee Detail |",
            key: "9.1.2",
            url: "/autovyn/employee-master/employee_view",
          },
          {
            title: "Wish Well |",
            key: "9.1.3",
            url: "/autovyn/employee-master/wish_well"
          },
        ],
      },
    ]
  },
  {
    title: "DEMO GATEPASS",
    url: "/autovyn/admin",
    ShortCut: "alt+u",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer hover:text-gray-800 hover:duration-300 hover:ease-linear ">
        <Image src="/sidebaricon/Admin.png" alt="Autovyn" width={25} height={25} />
      </div>
    ),
    key: "10",
    children: [
      {
        title: "Demo Gatepass|",
        key: "10.1",
        url: "/autovyn/demo-gatepass",
        children: [
          {
            title: "Test Drive Appointment |",
            key: "10.1.1",
            url: "/autovyn/demo-gatepass/test-drive-appointment",
          },
          //   {
          //     title: "Employee Detail |",
          //     key: "9.1.2",
          //     url: "/autovyn/employee-master/employee_view",
          //   },
          //   {
          //   title: "Wish Well |",
          //   key: "9.1.3",
          //   url: "/autovyn/employee-master/wish_well"
          // },
        ],
      },
    ]
  },

  {
    title: "Insurence Renewal",
    url: "/autovyn/admin",
    ShortCut: "alt+u",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer hover:text-gray-800 hover:duration-300 hover:ease-linear ">
        <Image src="/sidebaricon/Admin.png" alt="Autovyn" width={25} height={25} />
      </div>
    ),
    key: "23",
    children: [
      {
        title: "Insurance Renewal |",
        key: "23.2",
        url: "/autovyn/insurence-renewal",
        children: [
          {
            title: "Dashboard |",
            key: "23.2.9",
            url: "/autovyn/insurence-renewal/insu-dashboard",
          },
          {
            title: "Insurance Data Import |",
            key: "23.2.1",
            url: "/autovyn/insurence-renewal/excel-import",
          },
          {
            title: "Insurance Data View |",
            key: "23.2.3",
            url: "/autovyn/insurence-renewal/view-tabel",
          },
          {
            title: "Insurance Reminder |",
            key: "23.2.2",
            url: "/autovyn/insurence-renewal/reminder",
          },

          {
            title: "Insurance Payment |",
            key: "23.2.4",
            url: "/autovyn/insurence-renewal/payment",
          },
          {
            title: "Account Approval |",
            key: "23.2.5",
            url: "/autovyn/insurence-renewal/accountapproval",
          },
          {
            title: "Insurance Renewal Approved |",
            key: "23.2.6",
            url: "/autovyn/insurence-renewal/accountview",
          },
          {
            title: "Insurance Calling Config |",
            key: "23.2.7",
            url: "/autovyn/insurence-renewal/insucallingconfig",
          },
          // {
          //   title: "Insurance Calling View |",
          //   key: "23.2.8",
          //   url: "/autovyn/CRM/Insu_Renewal/insucallingview",
          // },

          {
            title: "CRE Transfer Work |",
            key: "23.2.10",
            url: "/autovyn/insurence-renewal/Transfer_work",
          },

          {
            title: "Mispunch Approval Grid |",
            key: "23.2.11",
            url: "/autovyn/insurence-renewal/Mispunch_Approval_Grid",
          },

          {
            title: "HR MASTER |",
            key: "23.3.13",
            url: "/autovyn/insurence-renewal/hr-master",
          },

          {
            title: "Edit Profile |",
            key: "23.3.14",
            url: "/autovyn/insurence-renewal/editprofile",
          },
          {
            title: "Document Approval |",
            key: "23.3.15",
            url: "/autovyn/insurence-renewal/docapproval",
          },
          {
            title: "Document Approval View |",
            key: "23.3.16",
            url: "/autovyn/insurence-renewal/docapproverview",
          },
          {
            title: "Import Item|",
            key: "23.3.17",
            url: "/autovyn/insurence-renewal/itemexcel-import"
          },
          {
            title: "MisLead Followup",
            key: "23.3.18",
            url: "/autovyn/insurence-renewal/misleadfollowup",

          }

        ],
      },
    ]
  },

   {
    title: "Meta Lead",
    url: "/autovyn/admin",
    ShortCut: "alt+u",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer hover:text-gray-800 hover:duration-300 hover:ease-linear ">
        <Image src="/sidebaricon/Admin.png" alt="Autovyn" width={25} height={25} />
      </div>
    ),
    key: "24",
    children: [
      {
        title: " Meta Lead  |",
        key: "24.2",
        url: "/autovyn/admin",
        children: [
          {
            title: "Dashboard |",
            key: "24.2.9",
            url: "/autovyn/Meta_Lead/dashboard",
          },
          {
            title: " Demo |",
            key: "24.2.1",
            url: "/autovyn/Meta_Lead/demo",
          },
          {
            title: "Followup Lead |",
            key: "24.2.3",
            url: "/autovyn/Meta_Lead/followup_lead",
          },
          {
            title: "meta campaign from Reminder |",
            key: "24.2.2",
            url: "/autovyn/Meta_Lead/meta_campaign_from",
          },

          {
            title: "website lead  |",
            key: "24.2.4",
            url: "/autovyn/Meta_Lead/website_lead",
          },
         
        ],
      },
    ]
  },


   {
    title: "Employee daily task",
    url: "/autovyn",
    ShortCut: "alt+u",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer hover:text-gray-800 hover:duration-300 hover:ease-linear ">
        <Image src="/sidebaricon/Admin.png" alt="Autovyn" width={25} height={25} />
      </div>
    ),
    key: "25",
    children: [
      {
        title: " Employee Task |",
        key: "25.2",
        url: "/autovyn/employee-daily-task",
        children: [
          {
            title: "Enter employee task  |",
            key: "24.2.9",
            url: "/autovyn/employee-daily-task/entre-daily-task",
          },

            {
            title: "Advance approval grid  |",
            key: "24.2.10",
            url: "/autovyn/employee-daily-task/travel_advance_approver",
          },
         
         
        ],
      },
    ]
  },  

    {
    title: "Device Management",
    url: "/autovyn",
    ShortCut: "alt+u",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer hover:text-gray-800 hover:duration-300 hover:ease-linear ">
        <Image src="/sidebaricon/Admin.png" alt="Autovyn" width={25} height={25} />
      </div>
    ),
    key: "26",
    children: [
      {
        title: " Device Management  |",
        key: "26.2",
        url: "/autovyn/device-management",
        children: [
          {
            title: "Entre device detail |",
            key: "26.2.9",
            url: "/autovyn/device-management/entre-device-dtl",
          },
           {
            title: "Device allocation |",
            key: "26.2.10",
            url: "/autovyn/device-management/device-allocation",
          },
            {
            title: "toyota vehical excelimport |",
            key: "26.3.11",
            url: "/autovyn/device-management/toyota_vh_excelimport",
          },
            {
            title: "toyota vehical view |",
            key: "26.4.14",
            url: "/autovyn/device-management/toyota_vh_view",
          },
         
         
        ],
      },
    ]
  },

  {
    title: "Purchase",
    url: "/autovyn/Purchase",
    ShortCut: "alt+u",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer hover:text-gray-800 hover:duration-300 hover:ease-linear ">
        {/* <IoCart size={38} className="" title="Purchase" /> */}
        <Image src="/sidebaricon/Purchase.png" alt="Autovyn" width={25} height={25} />
      </div>
    ),
    key: "12",
    children: [
      {
        title: "Masters |",
        key: "12.4",
        url: "/autovyn/Purchase/Masters",
        children: [
          {
            title: "Approval Hierarchy |",
            key: "12.4.1",
            url: "/autovyn/Purchase/Masters/Approval_Hierarchy",
          },
          {
            title: "Category Master |",
            key: "12.4.2",
            url: "/autovyn/Purchase/Masters/Category_Master",
          },
          {
            title: "Subcategory Master |",
            key: "12.4.3",
            url: "/autovyn/Purchase/Masters/Subcategory_Master",
          },
          {
            title: "Item Master |",
            key: "12.4.4",
            url: "/autovyn/Purchase/Masters/ItemMaster",
          },
          {
            title: "Item Master View |",
            key: "12.4.5",
            url: "/autovyn/Purchase/Masters/ItemMasterView",
          },
          {
            title: "Vendor Master |",
            key: "12.4.6",
            url: "/autovyn/Purchase/Masters/Vendor_Message",
          },
          {
            title: "Vendor Approver Grid |",
            key: "12.4.7",
            url: "/autovyn/Purchase/Masters/Vendor_Approver_Grid",
          },
        ],
      },
      {
        title: "Purchase Request |",
        key: "12.1",
        url: "/autovyn/Purchase/Purchase_Request",
        children: [
          {
            title: "Process Flow |",
            key: "12.1.5",
            url: "/autovyn/Purchase/Purchase_Request/PurchaseProcessFlow",
          },
          {
            title: "Purchase Request |",
            ShortCut: "alt+a",
            key: "12.1.1",
            url: "/autovyn/Purchase/Purchase_Request/PurchaseRequest",
          },
          // {
          //   title: "Purchase Request View |",
          //   key: "12.1.2",
          //   ShortCut: "alt+b",
          //   url: "/autovyn/asset/AssetRequestView",
          // },
          // {
          //   title: "Purchase Inventory Approval |",
          //   key: "12.1.3",
          //   ShortCut: "alt+c",
          //   url: "/autovyn/Purchase/Purchase_Request/PurchaseInventoryApproval",
          // },
          // {
          //   title: "Special Purchase Inventory Approval |",
          //   key: "12.1.6",
          //   url: "/autovyn/Purchase/Purchase_Request/SpecialPurchaseInventoryApproval",
          // },
          {
            title: "Purchase Req Approval View |",
            key: "12.1.7",
            url: "/autovyn/Purchase/Purchase_Request/Purchase_Req_Approval_View",
          },
          // {
          //   title: "Purchase Request To Order |",
          //   key: "12.1.4",
          //   url: "/autovyn/Purchase/Purchase_Request/PurchaseRequestToOrder",
          // },
          // {
          //   title: "All Purchase Request View |",
          //   key: "12.1.2",
          //   url: "/autovyn/Purchase/Purchase_Request/PurchaseRequestReport",
          // },
        ],
      },
      {
        title: "Purchase Order |",
        key: "12.2",
        url: "/autovyn/Purchase/Purchase_Order",
        children: [
          {
            title: "Create Purchase Order |",
            key: "12.2.1",
            ShortCut: "alt+d",
            url: "/autovyn/Purchase/Purchase_Order/purchaseorder",
          },
          // {
          //   title: "Edit Purchase Order |",
          //   key: "12.2.2",
          //   ShortCut: "alt+e",
          //   url: "/autovyn/Purchase/Purchase_Order/viewpurchaseorder",
          // },
          {
            title: "Purchase Order Approval |",
            key: "12.2.3",
            url: "/autovyn/Purchase/Purchase_Order/purchaseapproval",
          },
          // {
          //   title: "All Purchase Order View |",
          //   key: "12.2.4",
          //   url: "/autovyn/Purchase/Purchase_Order/PurchaseView",
          // },
          {
            title: "Back Order View |",
            key: "12.2.5",
            url: "/autovyn/Purchase/Purchase_Order/backOrders",
          },
          {
            title: "Goods Receipt Note |",
            key: "12.2.6",
            url: "/autovyn/Purchase/Purchase_Order/Goods_Receipt_Note",
          },
          {
            title: "PO Approval Matrix |",
            key: "12.2.7",
            url: "/autovyn/Purchase/Purchase_Order/POApproval_Matrix",
          },
          {
            title: "Stock View |",
            key: "12.2.8",
            url: "/autovyn/Purchase/Purchase_Order/Stock_View",
          },
          {
            title: "Suggested Orders|",
            key: "12.2.9",
            url: "/autovyn/Purchase/Purchase_Order/Suggested_Orders",
          },
          {
            title: "Branch Transfer|",
            key: "12.2.10",
            url: "/autovyn/Purchase/Purchase_Order/Branch_Transfer",
          },
          {
            title: "Item Consumption|",
            key: "12.2.11",
            url: "/autovyn/Purchase/Purchase_Order/Item_Consumption",
          },
        ],
      },
      {
        title: "Purchase Entry |",
        key: "12.3",
        url: "/autovyn/Purchase/Purchase_Entry",
        children: [
          {
            title: "Assets Purchase Entry |",
            key: "12.3.1",
            ShortCut: "alt+f",
            url: "/autovyn/Purchase/Purchase_Entry/PurchaseEntry",
          },
          {
            title: "Purchased Asset Entry |",
            key: "12.3.2",
            url: "/autovyn/Purchase/Purchase_Entry/purchaseassetentry",
          },
          {
            title: "Purchase View |",
            key: "12.3.3",
            url: "/autovyn/Purchase/Purchase_Entry/view",
          },
        ],
      },
      {
        title: "Reports |",
        key: "12.5",
        url: "/autovyn/Purchase/Reports",
        children: [
          {
            title: "Purchase Request Report |",
            key: "12.5.1",
            url: "/autovyn/Purchase/Reports/Purchase_Report",
          },
          {
            title: "Purchase Order Detailed Report |",
            key: "12.5.3",
            url: "/autovyn/Purchase/Reports/All_Purchase_Request_View",
          },
          {
            title: "Purchase Order Comparison |",
            key: "12.5.4",
            url: "/autovyn/Purchase/Reports/All_Purchase_Order_Report",
          },
          {
            title: "Category Wise Report |",
            key: "12.5.2",
            url: "/autovyn/Purchase/Reports/CategoryWiseReport",
          },
        ],
      },
      {
        title: "Dashboard |",
        key: "12.6",
        url: "/autovyn/Purchase/Dashboard",
        children: [
          {
            title: "Dashboard |",
            key: "12.6.1",
            url: "/autovyn/Purchase/Dashboard/Purchase_Dashboard",
          },
          {
            title: "Report |",
            key: "12.6.2",
            url: "/autovyn/Purchase/Dashboard/Report",
          },
        ],
      },
    ],
  },
  
  {
    title: "Employee Daily Task ",
    url: "/autovyn/employee-daily-task",
    ShortCut: "alt+u",
    icon: (
      <div className="h-10 w-10 flex items-center justify-center rounded-lg cursor-pointer hover:text-gray-800 hover:duration-300 hover:ease-linear ">
        {/* <IoCart size={38} className="" title="Purchase" /> */}
        <Image src="/sidebaricon/Purchase.png" alt="Autovyn" width={25} height={25} />
      </div>
    ),
    key: "13",
    children: [
      {
        title: " Employee daily task |",
        key: "13.4",
        url: "/autovyn/employee-daily-task",
        children: [
          {
            title: "Enter employee daily task|",
            key: "13.4.1",
            url: "/autovyn/employee-daily-task/entre-daily-task",
          },

          {
            title: " Travel advance approver|",
            key: "13.4.2",
            url: "/autovyn/employee-daily-task/travel_advance_approver",
          },

          {
            title: " Travel expense report|",
            key: "13.4.3",
            url: "/autovyn/employee-daily-task/expense_report",
          },

           {
            title: " Manager view|",
            key: "13.4.4",
            url: "/autovyn/employee-daily-task/manager_view",
          },

           {
            title: " PMS Dashboard|",
            key: "12.4.5",
            url: "/autovyn/employee-daily-task/pms_dashboard",
          },
        ],
      },
    ],
  },
  
];
