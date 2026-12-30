"use client"
import DataTable from "@/components/Templates/reactTable";
import { useEffect, useRef, useState } from "react";
import { useFormData } from "../Context/page";
import axios from "axios";
import { useCurrentUser } from "@/app/hooks/use-current-user";
import Ainput from "@/components/atoms/Input";
import { useRouter } from "next/navigation";
import HashloaderComponent from "@/components/Templates/hashloader";
import { useReactToPrint } from "react-to-print";
import { Button } from "@/components/ui/button";
import Eselect from "@/components/atoms/Eselect";
import { useDateRange } from "@/app/hooks/use-date-range";
import {
Dialog,
DialogContent,
DialogDescription,
DialogHeader,
DialogTitle,
} from "@/components/ui/dialog";
import Swal from "sweetalert2";
import Image from "next/image";

export default function page() {
const [globalDateRange] = useDateRange();

const status = [
{ value: "0", label: "Open Enquiry" },
{ value: "6", label: "Booked Enquiry" },
{ value: "4", label: "Allotted Enquiry" },
{ value: "1", label: "Delivered Enquiry" },
{ value: "2", label: "Lost Enquiry" },
{ value: "5", label: "Cancelled Enquiry" },
{ value: "6", label: "Booked Enquiry" },
{ value: "7", label: "Invoiced Enquiry" },
];
const user = useCurrentUser();
const [tabledata, setTabledata] = useState([]);
const { formData, setFormData } = useFormData();
const formatDate = (dateString: any) => {
const date = new Date(dateString);
const day = String(date.getDate()).padStart(2, '0');
const month = String(date.getMonth() + 1).padStart(2, '0');
const year = date.getFullYear();
return `${day}-${month}-${year}`;
};
function showSideAlert(message: any, type: any) {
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
const columns = [
// { Header: "Sr No", accessor: "tran_id" },
{ Header: "Enquiry No.", accessor: "Enq_No" },
{ Header: "Plan Date", accessor: "enquiry_Newdate", Cell: ({ value }) => formatDate(value), },
{ Header: "Customer Name", accessor: "Ledg_Name" },
// { Header: "mobile no.", accessor: "Ph1" },
{ Header: "Model Group", accessor: "model_label" },
{ Header: "Email", accessor: "Email_Id" },
{ Header: "Whatsapp No.", accessor: "Ph1" },
{
Header: "Status",
accessor: "Enq_Stat",
Cell: ({ value }: { value: string }) => {
const match = status.find((s) => s.value == value);
return match ? match.label : "Unknown";
},
},
{ Header: "Created By", accessor: "create_label" },
// { Header: "PREFERRED FINANCIER", accessor: "preferred"}//not,
]

function getCurrentDate(monthsBack = 0) {
const today = new Date();
today.setMonth(today.getMonth() - monthsBack);
const year = today.getFullYear();
let month = today.getMonth() + 1;
let day = today.getDate() - 1;
if (month < 10) {
month = "0" + month;
}
if (day < 10) {
day = "0" + day;
}
return `${year}-${month}-${day}`;
}

const [isLoading, setIsLoading] = useState(false);
const [tableCount, setTableCount] = useState(0);
const [CreatedOpstion, setCreatedOpstion] = useState([])
const [Enqsourceoptions, setEnqsourceoptions] = useState([])
const [rowata, setRowdata] = useState({})
const [isDialogOpen, setIsDialogOpen] = useState(false);
const [currentDate, setCurrentDate] = useState(getCurrentDate());
const todayOneMonthBackDate = getCurrentDate(+1);
const [dates, setDates] = useState({
DATE_FROM: globalDateRange?.from||todayOneMonthBackDate,
DATE_TO: globalDateRange?.to||currentDate,
dse: "",
status: "",
Enq_Src: "",
});
const handleDateChange = (name: any, value: any) => {
setDates((prevData) => ({
...prevData,
[name]: value,
}));
};

const Dropdown = async () => {
setIsLoading(true);
try {
const result = await axios.post(
`${process.env.NEXT_PUBLIC_URL}/quotation/dropdown`,
{
loc_code: user?.branch,
Login_Empcode: user?.EMPCODE,
},
{
headers: { compcode: user?.Comp_Code, name: user?.name },
}
);
setCreatedOpstion(result.data.data.dse)
setEnqsourceoptions(result.data.data.source)
} catch (error) {
console.error("Error", error);
}
finally {
setIsLoading(false);
}
};
useEffect(() => {
Dropdown()
enquiryviewApi()
}, [])
const enquiryviewApi = async () => {
if (dates?.DATE_TO) {
const today = new Date(getCurrentDate());
const selectedToDate = new Date(dates.DATE_TO);
if (selectedToDate > today) {
showSideAlert("Future date not allowed in DATE TO.", "warning");
return;
}
setIsLoading(true);
}
console.log(dates, "date");
try {
const Data = {
loc_code: user?.branch,
dateFrom: dates?.DATE_FROM,
dateTo: dates?.DATE_TO,
dse: dates?.dse,
status: dates?.status,
Enq_Src: dates?.Enq_Src,
Login_Empcode: user?.EMPCODE,
}
console.log(Data, "Data")
// Make the API call
const result = await axios.post(
`${process.env.NEXT_PUBLIC_URL}/quotation/getMissedFollowUpApprViewData`,
{
loc_code: user?.branch,
dateFrom: dates?.DATE_FROM,
dateTo: dates?.DATE_TO,
dse: dates?.dse,
status: dates?.status,
Enq_Src: dates?.Enq_Src,
Login_Empcode: user?.EMPCODE,
},
{
headers: { compcode: user?.Comp_Code, name: user?.name },
}
);
console.log(result, "resgetMissedFollowUpApprViewDataults");
const results = result?.data?.Result?.map(item => {
if (item.flow && Array.isArray(item.flow)) {
item.flow.sort((a, b) => new Date(b.Plan_date) - new Date(a.Plan_date));
}
return item;
});

setTabledata(results);
} catch (error) {
console.error("Error", error);
} finally {
setIsLoading(false);
}
};

const onRowDoubleClick = async (row: any) => {
console.log(row, "row");
setIsDialogOpen(true)
setRowdata(row)
};
const componentRef = useRef();
const handlePrint = useReactToPrint({
content: () => componentRef.current,
});
const extractDatePart = (dateTime) => {
if (dateTime === "1900-01-01T00:00:00.000Z") {
return "";
}
const date = new Date(dateTime);
const day = String(date.getDate()).padStart(2, '0');
const month = String(date.getMonth() + 1).padStart(2, '0');
const year = date.getFullYear();
return `${day}-${month}-${year}`;
};

const handleBack = () => {
history.back();
};
useEffect(() => {
setFormData((prevData) => ({
...prevData,
enq_id: "",
}));
}, [])
return (
<div>
<div>
 <div className="md:col-span-12 gap-2">
<div className="rounded-t bg-white dark:bg-dark px-6 py-2">
<div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">


</div>
</div>
</div> 
<div className="col-span-12 rounded-t bg-header dark:bg-black px-2 md:px-6 py-2 border dark:border-borderColor-dark">
<div className="flex justify-between ">
<h1 className="font-bold sm:text-sm md:text-lg lg:text-xl text-white dark:text-[#37a9dd] flex items-center gap-x-3 uppercase">
<Image src="/preSalesIcon/qutation_view.png" alt="Autovyn" width={25} height={25} />
Missed Followup view
</h1>
<div className="flex gap-2 ">
<Button onClick={handlePrint} variant={"print"}>print</Button>
<Button className="ml-1" onClick={handleBack} variant={"print"}>back</Button>
</div>
</div>
</div>
<div className="grid grid-cols-1 md:grid-cols-12 mt-2 gap-2 md:gap-3 rounded-b p-2 md:p-4 bg-white dark:bg-black border border-borderColor dark:border-borderColor-dark shadow">
<div className="lg:col-span-2 md:col-span-6 col-span-12">
<Ainput
title="DATE FROM"
type="date"
name="DATE_FROM"
value={dates.DATE_FROM}
handleInputChange={handleDateChange}
/>
</div>
<div className="lg:col-span-2 md:col-span-6 col-span-12">
<Ainput
title="DATE TO"
type="date"
name="DATE_TO"
value={dates.DATE_TO}
handleInputChange={handleDateChange}
/>
</div>
<div className="lg:col-span-2 md:col-span-6 col-span-12">
<Eselect
h={"9"}
title="Status"
name="status"
initialValue={dates.status}
option={status}
handleInputChange={handleDateChange}
/>
</div>
<div className="lg:col-span-2 md:col-span-6 col-span-12">
<Eselect
h={"9"}
title="Created By"
name="dse"
initialValue={dates.dse}
option={CreatedOpstion}
handleInputChange={handleDateChange}
/>
</div>
<div className="lg:col-span-2 md:col-span-6 col-span-12">
<Eselect
h={"9"}
title={"Source of enquiry"}
name={"Enq_Src"}
initialValue={dates.Enq_Src?.toString()}
option={Enqsourceoptions}
handleInputChange={handleDateChange}
/>
</div>
<div className="md:col-span-2 lg:mt-5 mt-2 md:mt-5">
<Button variant={"save"} className="mt-1" color="primary" onClick={enquiryviewApi}>show</Button>
</div>
</div>
<div className="col-span-12 mt-2 gap-2 md:gap-3 rounded-b p-2 md:p-4 bg-white dark:bg-black border border-borderColor dark:border-borderColor-dark shadow">
<DataTable
columns={columns}
data={tabledata}
onRowDoubleClick={onRowDoubleClick}
filterPosition="FilterData"
numericFilterColumns={[]}
onRowCountChange={setTableCount}
title={`Total Rows :- ${tableCount}`}
/>
</div>
</div>

<div className="hidden print:block" ref={componentRef}>
<div className=" text-center mt-8 text-2xl font-bold">Enquiry followUp details</div>
<div className="flex justify-between text-xl mt-4 ml-8 mr-8">
<div className=" ">Dse Name : {dates?.dse ? tabledata[0]?.create_label : "All Dse Report"}</div>
<div className=" ">Date : {extractDatePart(currentDate)}</div>
</div>
<hr></hr>
<div className="">
{tabledata?.map((item, index) => (
<div key={index} className="grid grid-cols-12 ml-8 mr-8 mt-2 mb-2">
<div className="col-span-12 text-base font-bold ">
<span className="-ml-6 "> {index + 1}</span>
<span className="ml-3">Customer Details</span>
</div>
<div className="col-span-6 font-semibold">
<span className=" "> Name: {item.Ledg_Name}</span>
</div>
<div className="col-span-6 font-semibold">
Address: {item.Ledg_Add1}
</div>
<div className="col-span-6 font-semibold">
Mob.: {item.Ph1}
</div>
<div className="col-span-6 font-semibold">
Email: {item.Email_Id}
</div>
<div className="col-span-6 font-semibold">
Enq No: {item.Enq_No}
</div>
<div className="col-span-6 font-semibold">
Enq Date: {extractDatePart(item.enquiry_date)}
</div>
<div className="col-span-6 font-semibold">
Model Name: {item.model_label}
</div>
<div className="col-span-12">
<table className="w-full table-auto border border-gray-300">
<thead>
<tr>
<th className="whitespace-nowrap border border-gray-300 text-left px-1 py-1">Sr No</th>
<th className="whitespace-nowrap border border-gray-300 text-left px-1 py-1">Meeting Date</th>
<th className="whitespace-nowrap border border-gray-300 text-left px-1 py-1">Activity</th>
<th className="whitespace-nowrap border border-gray-300 text-left px-1 py-1">Feedback</th>
<th className="whitespace-nowrap border border-gray-300 text-left px-1 py-1">Next Plan Date</th>
</tr>
</thead>
<tbody>
{item?.flow && item.flow.map((flowItem, flowIndex) => (
<tr key={flowIndex}>
<td className="border border-gray-300 px-1 py-1">{flowIndex + 1}</td>
<td className="border border-gray-300 px-1 py-1">{extractDatePart(flowItem.Meet_Date)}</td>
<td className="border border-gray-300 px-1 py-1">{flowItem.Cont_Mod_Label}</td>
<td className="border border-gray-300 px-1 py-1"> {flowItem.Cust_Rep}</td>
<td className="border border-gray-300 px-1 py-1"> {extractDatePart(flowItem.Plan_date)} </td>
</tr>
))}
</tbody>
</table>
<hr className="mt-4 -ml-8 -mr-8 border-gray-300 border-dotted" />
</div>
</div>
))}
</div>
</div>
<Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
<DialogContent className="w-full dark:bg-primaryop bg-off max-w-screen-md ">
<DialogHeader>
<DialogTitle>Enquiry FollowUp Details</DialogTitle>
<hr className="ml-2 bg-body-color" />
</DialogHeader>
<DialogDescription className=" lg:h-[400px] md:h-[300px] h-[200px] overflow-y-scroll">
<div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4">
<div className="font-semibold uppercase">Name: {rowata.Ledg_Name}</div>
<div className="font-semibold uppercase">Address: {rowata.Ledg_Add1}</div>
<div className="font-semibold uppercase">Mobile No.: {rowata.Ph1}</div>
<div className="font-semibold uppercase">Email: {rowata.Email_Id}</div>
<div className="font-semibold uppercase">Enquiry No.: {rowata.Enq_No}</div>
<div className="font-semibold uppercase">Enquiry Date: {extractDatePart(rowata.enquiry_date)}</div>
<div className="font-semibold uppercase">Model: {rowata.model_label}</div>
<div className="font-semibold uppercase">Created By: {rowata.create_label}</div>
</div>
<div className="mt-4 "> 
<table className="min-w-full table-auto border border-gray-300">
<thead>
<tr>
<th className="whitespace-nowrap border border-gray-300 text-left px-2 py-1">Sr No</th>
<th className="whitespace-nowrap border border-gray-300 text-left px-2 py-1">Meeting Date</th>
<th className="whitespace-nowrap border border-gray-300 text-left px-2 py-1">Activity</th>
<th className="whitespace-nowrap border border-gray-300 text-left px-2 py-1">Feedback</th>
<th className="whitespace-nowrap border border-gray-300 text-left px-2 py-1">Next Plan Date</th>
</tr>
</thead>
<tbody>
{rowata?.flow && rowata?.flow.map((flowItem, flowIndex) => (
<tr key={flowIndex}>
<td className="border border-gray-300 px-2 py-1">{flowIndex + 1}</td>
<td className="border border-gray-300 px-2 py-1">{extractDatePart(flowItem.Meet_Date)}</td>
<td className="border border-gray-300 px-2 py-1">{flowItem.Cont_Mod_Label}</td>
<td className="border border-gray-300 px-2 py-1">{flowItem.Cust_Rep}</td>
<td className="border border-gray-300 px-2 py-1">{extractDatePart(flowItem.Plan_date)}</td>
</tr>
))}
</tbody>
</table>
</div>
</DialogDescription>
</DialogContent>
</Dialog>
<HashloaderComponent isLoading={isLoading} />
</div>
)
}