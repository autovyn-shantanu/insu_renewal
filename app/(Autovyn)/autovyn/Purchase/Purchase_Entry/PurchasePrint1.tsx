"use client";

import { useCurrentUser } from "@/app/hooks/use-current-user";
import Image from "next/image";

const Printpage = ({
  MstData,
  DtlDataTax,
  DtlDataTab1,
  DtlData1,
  BranchData,
  heading,
  MarutiLogo,
  compLogo
}) => {
  const user = useCurrentUser();

  const getFormattedData = (MstData) => {
    try {
      // Ensure DISP_NAME is a valid JSON string representing an array
      const parsedData = MstData?.DISP_NAME ? JSON.parse(MstData.DISP_NAME) : [];
      const prefix = MstData?.Prefix || '';

      // Check if parsedData is actually an array
      if (Array.isArray(parsedData)) {
        // Create an array with the concatenated values
        const formattedData = parsedData.map(item => `${prefix}${item}`);
        // Return the joined formatted data as a single string
        return formattedData.join(' ,');
      } else {
        // If DISP_NAME is not a valid array, handle this case
        return '';
      }
    } catch (error) {
      console.error("Error parsing JSON:", error);
      return ''; // Return an empty string in case of an error
    }
  };

  const formattedData = getFormattedData(MstData);
  return (
    <div>
      <div className="min-w-full justify-between flex items-center gap-x-4 px-4">
        <div className="items-center justify-center">
          <Image src={compLogo ||"/logo.png"} alt="logo" height={50} width={50} />
        </div>
        <div className="capitalize text-xs items-center justify-center text-center mt-3">
          <span className="font-bold text-lg">{BranchData?.Comp_Name}</span>{" "}
          <br />
          {BranchData?.Godw_Add1}
          <br />
          {BranchData?.Godw_Add2}
          <br />
          {BranchData?.Godw_Add3}
          <br />
          {BranchData?.Godw_Name}
          <br />
        </div>
        <div>
          <Image src={MarutiLogo || "/maruti.png"} alt="logo" height={50} width={150} />
        </div>
      </div>
      <div className="grid grid-cols-12 justify-between ml-8 mr-8">
        <div className="col-span-3 flex align-text-bottom justify-center">
          <p className="flex  uppercase text-[10px] font-semibold -mt-1 ml-5">
            gstin:-{BranchData.GST_No}
          </p>
        </div>
        <div className="col-span-6 "></div>
        <div className="col-span-3 flex justify-center">
          <p className="flex  uppercase text-[10px] font-semibold -mt-1">
            pan:-{BranchData.PAN_No}
          </p>
        </div>
      </div>

      <div className=" lg:col-span-12 md:col-span-12 col-span-12">
        <hr className=" text-body-color my-3 mx-8" />
      </div>
      <div className="uppercase text-center   text-base font-semibold ">
        <span className="border p-2">
          <span className=" border-b">PURCHASE ENTRY</span>
        </span>
      </div>

      {/* <div className="ml-8 mr-8 mt-4 border mx-auto shadow-lg rounded-lg overflow-hidden p-4">
        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-7">
            <div className="mb-4">
              <p className="font-semibold text-sm uppercase">
                Party's Name & Billing Address
              </p>
              <p className="font-normal">{MstData.PartyName}</p>
              <p className="font-semibold uppercase mt-2">Place of Supply</p>
              <p className="font-normal">{MstData.PlaceOfSupply}</p>
            </div>
            <div>
              <p className="font-semibold uppercase">Address</p>
              <p className="font-normal">{MstData.DISP_ADD}</p>
            </div>
          </div>
          <div className="col-span-5">
            <div>
              <p className="font-semibold uppercase">Bill Details</p>
              <div className="mt-2">
                <p className="font-semibold">
                  Bill No: <span className="font-normal">{MstData.INV_NO}</span>
                </p>
                <p className="font-semibold">
                  Date:{" "}
                  <span className="font-normal">{MstData.VOUCHER_DATE}</span>
                </p>
                <p className="font-semibold">
                  Ref. No.:{" "}
                  <span className="font-normal">{MstData.REF_NO}</span>
                </p>
                <p className="font-semibold">
                  GSTIN: <span className="font-normal">{MstData.SUPP_GST}</span>
                </p>
                <p className="font-semibold">
                  PAN No: <span className="font-normal">{MstData.pan}</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div> */}

      <div className="grid grid-cols-12 mt-4 mx-8">
        <div className="col-span-8">
          <p className="flex uppercase font-semibold text-xs">
            Party's Name & Billing Address:{" "}
            <span className="font-normal ml-1">{MstData.PartyName}</span>
          </p>
          <p className="flex uppercase font-semibold text-xs">
            Place of Supply:{" "}
            <span className="font-normal ml-1">{MstData.PlaceOfSupply}</span>
          </p>
          <p className="flex uppercase font-semibold text-xs">
            PO Number:
            <span className="font-normal ml-1">{formattedData}</span>
          </p>
          <p className="flex uppercase font-semibold text-xs">
            Address:{" "}
            <span className="font-normal ml-1">{MstData.DISP_ADD}</span>
          </p>
        </div>

        <div className="col-span-4">
          <p className="flex uppercase font-semibold text-xs">
            Bill No: <span className="font-normal ml-1">{MstData.INV_NO}</span>
          </p>
          <p className="flex uppercase font-semibold text-xs">
            Date:{" "}
            <span className="font-normal ml-1">{MstData.VOUCHER_DATE}</span>
          </p>
          <p className="flex uppercase font-semibold text-xs">
            Ref. No.: <span className="font-normal ml-1">{MstData.REF_NO}</span>
          </p>
          <p className="flex uppercase font-semibold text-xs">
            GSTIN: <span className="font-normal ml-1">{MstData.SUPP_GST}</span>
          </p>
          <p className="flex uppercase font-semibold text-xs">
            PAN No.: <span className="font-normal ml-1">{MstData.pan}</span>
          </p>
        </div>
      </div>

      <div className="ml-8 mr-8 mt-3">
        <table className="table-auto w-full">
          <thead className="border">
            <tr>
              <td className="border">
                <div className="text-left text-[10px] w-2 font-semibold px-1 uppercase">
                  SrNo
                </div>
              </td>
              <td className="border">
                <div className="text-left text-[10px] font-semibold px-1 uppercase">
                  Item Code/Desc
                </div>
              </td>
              <td className="border">
                <div className="text-left text-[10px] font-semibold px-1 uppercase">
                  HSN/SAC
                </div>
              </td>
              <td className="border">
                <div className="text-left text-[10px] font-semibold px-1 uppercase">
                  QTY
                </div>
              </td>
              <td className="border">
                <div className="text-left text-[10px] w-4 font-semibold px-1 uppercase">
                  Rate
                </div>
              </td>
              <td className="border">
                <div className="text-left text-[10px] font-semibold px-1 uppercase">
                  Taxable Value
                </div>
              </td>
              {DtlData1.igstPerct && (
                <td className="border">
                  <div className="text-center font-semibold px-1 text-[10px] uppercase">
                    IGST
                  </div>
                  <table className="border-t w-full h-auto">
                    <thead>
                      <tr>
                        <td className="border-r font-semibold px-1 text-[10px] uppercase">
                          Rate
                        </td>
                        <td className="text-[10px] px-1 font-semibold uppercase">
                          Amt
                        </td>
                      </tr>
                    </thead>
                  </table>
                </td>
              )}
              {!DtlData1.igstPerct && (
                <td className="border">
                  <table className="w-full h-auto">
                    <thead>
                      <tr>
                        <td className="border-b font-semibold px-1 text-[10px] uppercase">
                          CGST
                        </td>
                        <td className="border-r font-semibold border-b text-[10px] uppercase"></td>
                        <td className="border-b font-semibold px-1 text-[10px] uppercase">
                          SGST
                        </td>
                        <td className="border-b font-semibold text-[10px] uppercase"></td>
                        <td></td>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="border-r font-semibold px-1 text-[10px] uppercase">
                          Rate
                        </td>
                        <td className="border-r font-semibold px-1 text-[10px] uppercase">
                          Amt
                        </td>
                        <td className="border-r font-semibold px-1 text-[10px] uppercase">
                          Rate
                        </td>
                        <td className="text-[10px] px-1 font-semibold uppercase">
                          Amt
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </td>
              )}
              <td className="border">
                <div className="text-left text-[10px] font-semibold px-1 uppercase">
                  Cess
                </div>
              </td>
              <td className="border">
                <div className="text-left text-[10px] font-semibold px-1 uppercase">
                  Amount
                </div>
              </td>
            </tr>
          </thead>
          <tbody className="border">
            {DtlDataTab1?.map((item, index) => (
              <tr key={index}>
                <td className="border">
                  <div className="text-left text-[9px] px-1 w-2">
                    {item.SRNO}
                  </div>
                </td>
                <td className="border">
                  <div className="text-left text-nowrap text-[9px] px-1">
                    {item.DESCRIPTION}
                  </div>
                </td>
                <td className="border">
                  <div className="text-left text-[9px] px-1">
                    {item.HSN_CODE}
                  </div>
                </td>
                <td className="border">
                  <div className="text-left text-[9px] px-1">
                    {item.QUANTITY}
                  </div>
                </td>
                <td className="border">
                  <div className="text-right text-[9px] px-1">{item.RATE}</div>
                </td>
                <td className="border">
                  <div className="text-right text-[9px] px-1">
                    {item.Taxable}
                  </div>
                </td>
                <td className="border">
                  {DtlData1.igstPerct && (
                    <table className="w-full mt-1">
                      <thead>
                        <tr>
                          <td className="text-[9px] px-1">
                            {DtlData1.igstPerct}
                          </td>
                          <td className="text-right text-[9px] px-1">
                            {DtlData1.igst}
                          </td>
                        </tr>
                      </thead>
                    </table>
                  )}
                  {!DtlData1.igstPerct && (
                    <table className="w-full mt-1">
                      <thead>
                        <tr>
                          <td className=" text-[9px] px-1">
                            {item.CGST_PERCT}
                          </td>
                          <td className="border-r text-[9px] px-1 text-right">
                            {item.CGST_VALUE}
                          </td>
                          <td className=" text-[9px] px-1">
                            {item.SGST_PERCT}
                          </td>
                          <td className="text-right text-[9px] px-1">
                            {item.SGST_VALUE}
                          </td>
                        </tr>
                      </thead>
                    </table>
                  )}
                </td>
                <td className="border">
                  <div className="text-right text-[9px] px-1">
                    {item.CESS_VALUE}
                  </div>
                </td>
                <td className="border">
                  <div className="text-right text-[9px] px-1">{item.TOTAL}</div>
                </td>
              </tr>
            ))}
          </tbody>
          <tbody>
            <tr>
              <td className="">
                <div className="text-left text-[9px] px-4 w-6"></div>
              </td>
              <td className="">
                <div className="text-left text-[9px] px-4"></div>
              </td>
              <td className="">
                <div className="text-left text-[9px] font-semibold uppercase">
                  TOTAL
                </div>
              </td>
              <td className="">
                <div className="text-left text-[9px] px-1">
                  {DtlData1.QtyTtl}
                </div>
              </td>
              <td className="">
                <div className="text-right text-[9px] px-1">
                  {DtlData1.RateTtl}
                </div>
              </td>
              <td className="">
                <div className="text-right text-[9px] px-1">
                  {DtlData1.AsseVal}
                </div>
              </td>
              <td className="">
                <div className="">
                  {DtlData1.igstPerct && (
                    <table className="w-full">
                      <thead>
                        <tr>
                          {/* <td className="text-[9px] px-1">{DtlData1.igstPerct}</td> */}
                          <td className="text-right px-1 text-[9px]">
                            {DtlData1.igst}
                          </td>
                        </tr>
                      </thead>
                    </table>
                  )}
                  {!DtlData1.igstPerct && (
                    <table className="w-full">
                      <thead>
                        <tr>
                          {/* <td className="text-left px-1 text-[9px]">{DtlData1.cgstPerct}</td> */}
                          <td className="text-right px-1 text-[9px]">
                            {DtlData1.cgst}
                          </td>
                          {/* <td className="text-left px-1 text-[9px]">{DtlData1.sgstPerct}</td> */}
                          <td className="text-right px-1 text-[9px]">
                            {DtlData1.sgst}
                          </td>
                        </tr>
                      </thead>
                    </table>
                  )}
                </div>
              </td>
              <td className="">
                <div className="text-right text-[9px] px-1">
                  {DtlData1.cess}
                </div>
              </td>
              <td className="">
                <div className="text-right text-[9px] px-1">
                  {DtlData1.TOTAL}
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <hr className="ml-8 mr-8" />
      <div className="grid grid-cols-12 ml-8 mr-8">
        <div className="col-span-5">

        </div>
        <div className="col-span-2"></div>
        <div className="col-span-5 flex justify-end">
          <div className="col-span-3 ml-auto">
            <div className="grid grid-cols-2">
              <p className="text-[10px] font-semibold uppercase">
                Assessable Value:
              </p>
              <p className="text-[10px] font-normal justify-self-end">
                {DtlData1.AsseVal}
              </p>
              {DtlData1.igstPerct && (
                <>
                  <p className="text-[10px] font-semibold uppercase">
                    IGST Amount:
                  </p>
                  <p className="text-[10px] font-normal justify-self-end">
                    {DtlData1.igst}
                  </p>
                </>
              )}
              {!DtlData1.igstPerct && (
                <>
                  <p className="text-[10px] font-semibold uppercase">
                    CGST Amount:
                  </p>
                  <p className="text-[10px] font-normal justify-self-end">
                    {DtlData1.cgst}
                  </p>
                  <p className="text-[10px] font-semibold uppercase">
                    SGST Amount:
                  </p>
                  <p className="text-[10px] font-normal justify-self-end">
                    {DtlData1.sgst}
                  </p>
                </>
              )}
              <p className="text-[10px] font-semibold uppercase">
                CESS Amount:
              </p>
              <p className="text-[10px] font-normal justify-self-end">
                {DtlData1.cess}
              </p>
              <p className="text-[10px] font-semibold uppercase">ROUND OFF:</p>
              <p className="text-[10px] font-normal justify-self-end">
                {MstData.Round_Off_Difference}
              </p>
            </div>
          </div>
        </div>
      </div>

      <hr className="ml-8 mr-8"></hr>
      <div className="grid grid-cols-12 ml-8 mr-8 mt-3 mb-3">
        <div className="col-span-12 flex items-center justify-between font-bold text-[10px]">
          <p className="text-left uppercase">
            <span className="font-semibold">NARRATION:</span>
            <span className="font-normal ml-1">{MstData.NARR}</span>
          </p>
          <p className="text-right uppercase">
            <span className="font-semibold ">Total Amount:</span>
            <span className="font-normal ml-1">{MstData.Inv_Amt_Rounded}</span>
          </p>
        </div>
      </div>

      <hr className="ml-8 mr-8 bottom-2"></hr>
      <div className="grid grid-cols-12 mt-3">
        <div className="col-span-4 p-2">
          <p className="ml-14 text-[10px] mt-6">Receiver Signature</p>
        </div>
        <div className="col-span-4">
          <p className="flex text-[10px] justify-center">{user?.name}</p>
          <div>
            <hr className="justify-center  mt-1 ml-auto mr-auto w-[18%] "></hr>
          </div>
          <div>
            <p className="flex text-[10px] justify-center">Prepared By</p>
          </div>
        </div>
        <div className="col-span-4 flex text-[10px] justify-end mr-14 mt-6 p-2">
          Authorised Signatory
        </div>
      </div>
      <hr className="border-dotted mt-3" />
    </div>
  );
};
export default Printpage;
