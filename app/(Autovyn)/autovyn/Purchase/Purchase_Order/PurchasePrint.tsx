"use client";

import { useCurrentUser } from "@/app/hooks/use-current-user";
import MarutiLogoSVG from "@/components/atoms/MarutiLogoSVG";
import MediumTitle from "@/components/atoms/MediumTitle";
import axios from "axios";
import Image from "next/image";
import { useEffect, useState } from "react";

const PurchasePrint = ({ data1, data2, data3, data4, UOMoption }) => {
  console.log(data1, "dataa111");
  console.log(data2, "data2");
  console.log(data3, "data3");
  console.log(data4, "data4");

  const user = useCurrentUser();
  const [Companycode, setCompanycode] = useState();
  const [companylogo, setcompanylogo] = useState();
  const [Marutilogo, setMarutilogo] = useState();
  const assetCategory = data2?.find(
    (category) => category.value === data1?.Asset_Category
  );
  const assetCategoryLabel = assetCategory
    ? assetCategory.label
    : "Unknown Category";

  const company = async () => {
    try {
      const result = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Asset/company`,
        {
          multi_loc: user?.branch,
        },
        {
          headers: {
            compcode: user?.Comp_Code,
            name: user?.name,
          },
        }
      );
      console.log(result.data.Result, "result");
      setCompanycode(result.data.Result);
      console.log(Companycode, "Company");
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  useEffect(() => {
    printapi();
  }, []);
  const printapi = async () => {
    try {
      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_URL}/Dealsheet/PreData`,
        {
          multi_loc: user?.branch,
          branch: user?.branch,
        },
        {
          headers: {
            compcode: user?.Comp_Code,
            name: user?.name,
          },
        }
      );
      console.log(response.data.BranchDatalogo,'response.data.BranchDatalogo')
      setcompanylogo(response.data.BranchDatalogo);
      setMarutilogo(response.data.MarutilogoImg);
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  };

  useEffect(() => {
    company();
  }, []);

  const itemtype = [
    { value: "1", label: "Parts" },
    { value: "2", label: "Service" },
    { value: "3", label: "Capital Goods" },
  ];
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, "0"); // Get day and pad with '0' if single digit
    const month = String(date.getMonth() + 1).padStart(2, "0"); // Get month (0-based) and pad
    const year = date.getFullYear();

    return `${day}-${month}-${year}`;
  };
  return (
    <div style={{ fontFamily: "Arial, sans-serif" }}>
      <div
        style={{
          minWidth: "100%",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "1rem",
          padding: "0 1rem",
        }}
      >
        <div style={{ width: "20%", textAlign: "center" }}>
          <img
            src={companylogo || "/logo.png"}
            alt="Company Logo"
            className="h-32 w-[400px]"
            onError={(e) => (e.target.style.display = "none")}
          />
        </div>
        <div
          style={{
            textTransform: "capitalize",
            fontSize: "0.75rem",
            textAlign: "center",
            marginTop: "0.75rem",
          }}
        >
          <span style={{ fontWeight: "bold", fontSize: "1.125rem" }}>
            {Companycode?.Comp_Name}
          </span>
          <br />
          {Companycode?.Godw_Add1}
          <br />
          {Companycode?.Godw_Add2}
          <br />
          {Companycode?.Godw_Add3}
          <br />
          {Companycode?.Godw_Name}
        </div>
        <div>
          {/* <Image src="/maruti.png" alt="logo" height={50} width={150} /> */}
          <img
            src={Marutilogo || "/maruti.png"}
            alt="Company Logo"
            className="h-10 w-[150px]"
            onError={(e) => (e.target.style.display = "none")}
          />
        </div>
      </div>

      <hr style={{ margin: "1rem 2rem" }} />

      <div
        style={{
          textTransform: "uppercase",
          textAlign: "center",
          fontSize: "1.125rem",
          fontWeight: 600,
        }}
      >
        <span style={{ border: "1px solid black", padding: "0.5rem" }}>
          PURCHASE ORDER
        </span>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(12, 1fr)",
          marginTop: "0.5rem",
          marginLeft: "2rem",
          marginRight: "2rem",
        }}
      >
        <div style={{ gridColumn: "span 6" }}>
          <p
            style={{
              textTransform: "uppercase",
              fontWeight: 600,
              fontSize: "0.75rem",
            }}
          >
            PO Number:{" "}
            <span style={{ fontWeight: 400, marginLeft: "0.25rem" }}>
              {data1?.Po}
            </span>
          </p>
          <p
            style={{
              textTransform: "uppercase",
              fontWeight: 600,
              fontSize: "0.75rem",
            }}
          >
            Contact Number:{" "}
            <span style={{ fontWeight: 400, marginLeft: "0.25rem" }}>
              {data1?.Contact_Number}
            </span>
          </p>
          <p
            style={{
              textTransform: "uppercase",
              fontWeight: 600,
              fontSize: "0.75rem",
            }}
          >
            City:{" "}
            <span style={{ fontWeight: 400, marginLeft: "0.25rem" }}>
              {data1?.City}
            </span>
          </p>
        </div>

        <div style={{ gridColumn: "span 6" }}>
          <p
            style={{
              textTransform: "uppercase",
              fontWeight: 600,
              fontSize: "0.75rem",
            }}
          >
            PO Date:{" "}
            <span style={{ fontWeight: 400, marginLeft: "0.25rem" }}>
              {data1?.Req_Date ? formatDate(data1.Req_Date) : ""}
            </span>
          </p>
          <p
            style={{
              textTransform: "uppercase",
              fontWeight: 600,
              fontSize: "0.75rem",
            }}
          >
            Address:{" "}
            <span style={{ fontWeight: 400, marginLeft: "0.25rem" }}>
              {data1?.Address}
            </span>
          </p>
          <p
            style={{
              textTransform: "uppercase",
              fontWeight: 600,
              fontSize: "0.75rem",
            }}
          >
            State:{" "}
            <span style={{ fontWeight: 400, marginLeft: "0.25rem" }}>
              {data1?.State}
            </span>
          </p>
        </div>
      </div>

      <hr style={{ margin: "1rem 2rem" }} />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(12, 1fr)",
          marginLeft: "2rem",
          marginRight: "2rem",
        }}
      >
        <div style={{ gridColumn: "span 6" }}>
          <p
            style={{
              textTransform: "uppercase",
              fontWeight: 600,
              fontSize: "0.75rem",
              marginLeft: "0.5rem",
            }}
          >
            Asset Category:{" "}
            <span style={{ fontWeight: 400, marginLeft: "0.25rem" }}>
              {assetCategoryLabel}
            </span>
          </p>
          <p
            style={{
              textTransform: "uppercase",
              fontWeight: 600,
              fontSize: "0.75rem",
              marginLeft: "0.5rem",
            }}
          >
            Vendor Name:{" "}
            <span style={{ fontWeight: 400, marginLeft: "0.25rem" }}>
              {data1?.Vendor_Name}
            </span>
          </p>
          <p
            style={{
              textTransform: "uppercase",
              fontWeight: 600,
              fontSize: "0.75rem",
              marginLeft: "0.5rem",
            }}
          >
            Vendor Mobile No.:{" "}
            <span style={{ fontWeight: 400, marginLeft: "0.25rem" }}>
              {data1?.Vendor_Phone_No}
            </span>
          </p>
        </div>
        <div style={{ gridColumn: "span 6" }}>
          <p
            style={{
              textTransform: "uppercase",
              fontWeight: 600,
              fontSize: "0.75rem",
            }}
          >
            Vendor Email:{" "}
            <span style={{ fontWeight: 400, marginLeft: "0.25rem" }}>
              {data1?.Vendor_Email}
            </span>
          </p>
          <p
            style={{
              textTransform: "uppercase",
              fontWeight: 600,
              fontSize: "0.75rem",
            }}
          >
            Contact Name:{" "}
            <span style={{ fontWeight: 400, marginLeft: "0.25rem" }}>
              {data1?.Vendor_Contact_Name}
            </span>
          </p>
          <p
            style={{
              textTransform: "uppercase",
              fontWeight: 600,
              fontSize: "0.75rem",
            }}
          >
            Vendor Address:{" "}
            <span style={{ fontWeight: 400, marginLeft: "0.25rem" }}>
              {data1?.Vendor_Address}
            </span>
          </p>
        </div>
      </div>

      <div style={{ margin: "1rem 2rem" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              {[
                "SrNo",
                "Item Code",
                "Item Description",
                "Item Type",
                "Hsn/Sac",
                "Uom",
                "Qty",
                "Unit Price",
                "Discount",
                "Total Price",
              ].map((header, i) => (
                <th
                  key={i}
                  style={{
                    border: "1px solid black",
                    padding: "0.5rem",
                    fontSize: "10px",
                    textAlign: "left",
                    fontWeight: 600,
                  }}
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data3?.map((item, index) => (
              <tr key={index}>
                <td
                  style={{
                    border: "1px solid black",
                    padding: "0.5rem",
                    fontSize: "9px",
                    textAlign: "left",
                  }}
                >
                  {item.SRNO || index + 1}
                </td>
                <td
                  style={{
                    border: "1px solid black",
                    padding: "0.5rem",
                    fontSize: "9px",
                    textAlign: "left",
                  }}
                >
                  {item.Product_Code}
                </td>
                <td
                  style={{
                    border: "1px solid black",
                    padding: "0.5rem",
                    fontSize: "9px",
                    textAlign: "left",
                  }}
                >
                  {item.Item_Description}
                </td>
                <td
                  style={{
                    border: "1px solid black",
                    padding: "0.5rem",
                    fontSize: "9px",
                    textAlign: "left",
                  }}
                >
                  {itemtype.find((items) => items.value == item.ITEM_TYPE)
                    ?.label || ""}
                </td>
                <td
                  style={{
                    border: "1px solid black",
                    padding: "0.5rem",
                    fontSize: "9px",
                    textAlign: "left",
                  }}
                >
                  {item.HSN}
                </td>
                <td
                  style={{
                    border: "1px solid black",
                    padding: "0.5rem",
                    fontSize: "9px",
                    textAlign: "left",
                  }}
                >
                  {UOMoption.find((items) => items.value == item.UOM1)?.label ||
                    ""}
                </td>
                <td
                  style={{
                    border: "1px solid black",
                    padding: "0.5rem",
                    fontSize: "9px",
                    textAlign: "left",
                  }}
                >
                  {item.Quantity}
                </td>
                <td
                  style={{
                    border: "1px solid black",
                    padding: "0.5rem",
                    fontSize: "9px",
                    textAlign: "right",
                  }}
                >
                  {item.Unit_Price}
                </td>
                <td
                  style={{
                    border: "1px solid black",
                    padding: "0.5rem",
                    fontSize: "9px",
                    textAlign: "right",
                  }}
                >
                  {item.Discount}
                </td>
                <td
                  style={{
                    border: "1px solid black",
                    padding: "0.5rem",
                    fontSize: "9px",
                    textAlign: "right",
                  }}
                >
                  {item.Total_Price}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(12, 1fr)",
          margin: "0 2rem",
        }}
      >
        <div style={{ gridColumn: "span 12" }}>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <p
              style={{
                padding: "0 1rem",
                fontWeight: 600,
                fontSize: "0.875rem",
              }}
            >
              TOTAL AMOUNT:
            </p>
            <p
              style={{
                padding: "0 1rem",
                fontWeight: 400,
                fontSize: "0.875rem",
              }}
            >
              {data4?.netAmount?.toFixed(2)}
            </p>
          </div>
        </div>
      </div>

      <hr style={{ margin: "0 2rem", marginTop: "0.5rem" }} />

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginTop: "0.75rem",
        }}
      >
        <div style={{ flex: 1, textAlign: "center", padding: "0.5rem" }}>
          <p style={{ fontSize: "10px", marginTop: "2.5rem" }}>
            Customer Signature
          </p>
        </div>
        <div style={{ flex: 1, textAlign: "center", marginTop: "2rem" }}>
          <div>
            <p style={{ fontSize: "10px", marginBottom: "0.5rem" }}>
              {data1?.Created_by}
            </p>
            <hr style={{ width: "18%", margin: "0 auto" }} />
          </div>
          <div>
            <p style={{ fontSize: "10px" }}>Prepared By</p>
          </div>
        </div>
        <div style={{ flex: 1, textAlign: "center", padding: "0.5rem" }}>
          <p style={{ fontSize: "10px", marginTop: "2.5rem" }}>
            Authorised Signatory
          </p>
        </div>
      </div>

      <hr style={{ margin: "0 2rem" }} />
    </div>
  );
};

export default PurchasePrint;
