// "use client";
// import React, { useEffect, useRef } from "react";
// import { useTable, useGlobalFilter, usePagination } from "react-table";
// import { DownloadTableExcel } from "react-export-table-to-excel";
// import SmallTitle from "@/components/atoms/smallTitle";
// import { Button } from "@/components/ui/button";
// import useExcelDownload from "@/app/hooks/excel-download";
// import { CgSpinner } from "react-icons/cg";

// const MAX_CONTENT_LENGTH = 50; // Set your desired maximum content length

// const truncateText = (text) => {
//   return text.length > MAX_CONTENT_LENGTH
//     ? text.substring(0, MAX_CONTENT_LENGTH) + "..."
//     : text;
// };
// const getStatusStyles = (Appr_1_Stat, Appr_2_Stat, Appr_3_Stat, Fin_Appr) => {
//   if ((Appr_1_Stat == null || Appr_2_Stat == null || Appr_3_Stat == null )  && Fin_Appr == null) {
//     return { backgroundColor: "rgb(255, 255, 200)", color: "black" }; // Light yellow
//   } else if (Fin_Appr == 1) {
//     return { backgroundColor: "rgb(200, 255, 200)", color: "black" }; // Light green
//   } else if (Fin_Appr == 0) {
//     return { backgroundColor: "rgb(255, 200, 200)", color: "black" }; // Light red
//   }
//   return {}; // Default styles if no condition matches
// };
// const DataTable = ({ columns, data, onRowDoubleClick, title, onRowCountChange }) => {
//   const {
//     getTableProps,
//     getTableBodyProps,
//     headerGroups,
//     prepareRow,
//     page,
//     state,
//     setGlobalFilter,
//   } = useTable(
//     { columns, data, initialState: { pageSize: data?.length || 100000 } },
//     useGlobalFilter,
//     usePagination
//   );
//   const tableRef = useRef(null);
//   const { globalFilter } = state;


//   const { handleExcelDownload, isLoading } = useExcelDownload();
//   const onclickExceldownload = () => {
//     const filteredData = page.map((row) => {
//       return row.original
//     })
//     handleExcelDownload(columns, filteredData);
//   }

//   useEffect(() => {
//     if (onRowCountChange) {
//       onRowCountChange(page.length);
//     }
//   }, [page, onRowCountChange]);

//   return (
//     <div className="p-1">
//       <div className="rounded-t dark:bg-opacity-10 px-6 ">
//         <div className="flex items-center ">
//           <SmallTitle text={title} />
//           <div className="flex gap-2">
//           <Button className="hidden md:block w-[126px]" onClick={onclickExceldownload} size={'sm'} variant={"print"}
//               disabled={isLoading}
//             >
//               {isLoading ? (
//                 <CgSpinner className="animate-spin text-xl mx-auto text-white" /> // Spinner icon
//               ) : (
//                 'Export to Excel'
//               )}
//             </Button>
//             <input
//               className="border-0 px-1.5  text-black dark:text-white py-1.5 dark:bg-input w-2/4 rounded text-sm shadow focus:outline-none focus:ring ease-linear transition-all duration-150"
//               type="text"
//               value={globalFilter || ""}
//               onChange={(e) => setGlobalFilter(e.target.value)}
//               placeholder="Search..."
//             />
//           </div>
//         </div>
//       </div>
//       <div className="flex mt-1 mb-1 rounded-xl justify-end "></div>

//       <div className={`overflow-y-scroll h-[400px] no-visible-scrollbar`}>
//         <table
//           {...getTableProps()}
//           ref={tableRef}
//           className="table-auto  w-full uppercase text-xs font-bold shadow rounded-lg p-2 "
//         >
//           <thead
//             className=" sticky top-0 z-10 border-b border-body-color h-6 bg-white dark:bg-input text-black dark:text-white"
//             style={{ borderRadius: "5px" }}
//           >
//             {headerGroups.map((headerGroup, headerIndex) => (
//               <tr key={headerIndex} {...headerGroup.getHeaderGroupProps()}>
//                 {headerGroup.headers.map((column) => (
//                   <th
//                     key={column}
//                     {...column.getHeaderProps()}
//                     className=" border text-xs text-left px-2 py-3 text-ellipsis whitespace-nowrap "
//                   >
//                     <span>{column.render("Header")}</span>
//                   </th>
//                 ))}
//               </tr>
//             ))}
//           </thead>

//           <tbody
//             {...getTableBodyProps()}
//             className=" bg-white bg-opacity-60 dark:bg-primary dark:bg-opacity-10  rounded-lg text-black dark:text-white"
//           >
//             {page.map((row) => {
//               prepareRow(row);
//               const { Appr_1_Stat, Appr_2_Stat,Appr_3_Stat , Fin_Appr } = row.original; // Assuming status1 and status2 are part of the row data
//               const { backgroundColor, color } = getStatusStyles(
//                 Appr_1_Stat,
//                 Appr_2_Stat,
//                 Appr_3_Stat,
//                 Fin_Appr,
//               );
//               return (
//                 <tr
//                   key={row.id}
//                   {...row.getRowProps()}
//                   className="hover:bg-grey cursor-pointer"
//                   onDoubleClick={() => onRowDoubleClick(row.original)}
//                   style={{ backgroundColor, color }} // Apply background and text color
//                 >
//                   {row.cells.map((cell) => (
//                     <td
//                       key={cell.column.id}
//                       {...cell.getCellProps()}
//                       className={`border  text-left px-2 border-body-color  py-2 text-ellipsis whitespace-nowrap  ${cell.column.align === "right"
//                         ? "text-right"
//                         : cell.column.align === "center"
//                           ? "text-center"
//                           : "text-left"
//                         }`}
//                     >
//                       <div title={cell.render("Cell")} className="text-xs">
//                         {truncateText(cell.render("Cell"))}
//                       </div>
//                     </td>
//                   ))}
//                 </tr>
//               );
//             })}
//           </tbody>
//         </table>
//       </div>
//     </div>
//   );
// };

// export default DataTable;

















"use client";
import React, { useEffect, useRef, useState, useMemo } from "react";
import { useTable, useGlobalFilter, usePagination } from "react-table";
import SmallTitle from "@/components/atoms/smallTitle";
import { Button } from "@/components/ui/button";
import useExcelDownload from "@/app/hooks/excel-download";
import { CgSpinner } from "react-icons/cg";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFilter, faTimes } from "@fortawesome/free-solid-svg-icons";

const MAX_CONTENT_LENGTH = 50;

const truncateText = (text) => {
  return text?.length > MAX_CONTENT_LENGTH
    ? text.substring(0, MAX_CONTENT_LENGTH) + "..."
    : text;
};

// const getStatusStyles = (Appr_1_Stat, Appr_2_Stat, Appr_3_Stat, Fin_Appr) => {
//   if ((Appr_1_Stat == null || Appr_2_Stat == null || Appr_3_Stat == null) && Fin_Appr == null) {
//     return { backgroundColor: "rgb(255, 255, 200)", color: "black" };
//   } else if (Fin_Appr == 1) {
//     return { backgroundColor: "rgb(200, 255, 200)", color: "black" };
//   } else if (Fin_Appr == 0) {
//     return { backgroundColor: "rgb(255, 200, 200)", color: "black" };
//   }
//   return {};
// };


// Status styling function from the second table
const getStatusStyles = (Appr_1_Stat, Appr_2_Stat, Appr_3_Stat, Fin_Appr) => {
  // Yellow (Pending)
  if (
    (Appr_1_Stat == null || Appr_2_Stat == null || Appr_3_Stat == null) &&
    Fin_Appr == null
  ) {
    return {
      backgroundColor: "#FFF9E6",
      color: "black",
      borderLeft: "4px solid #F4B740",
    };
  }
  // Green (Approved)
  else if (Fin_Appr == 1) {
    return {
      backgroundColor: "#ECFDF3",
      color: "black",
      borderLeft: "4px solid #28A745",
    };
  }
  // Red (Rejected)
  else if (Fin_Appr == 0) {
    return {
      backgroundColor: "#FDECEA",
      color: "black",
      borderLeft: "4px solid #E74C3C",
    };
  }
  return {};
};

const DataTable = ({
  columns,
  data,
  onRowDoubleClick,
  title,
  onRowCountChange,
  filterPosition = "header",
  enableColumnFilters = true,
  numericFilterColumns = [],
  columnsDownload
}) => {
  const [columnFilters, setColumnFilters] = useState({});
  const [activeFilter, setActiveFilter] = useState(null);
  const [filterSearchTerms, setFilterSearchTerms] = useState({});
  const tableRef = useRef(null);
  const { handleExcelDownload, isLoading } = useExcelDownload();

  const filteredData = useMemo(() => {
    if (!data) return [];
    if (Object.keys(columnFilters).length === 0) return data;

    return data.filter((row) =>
      Object.entries(columnFilters).every(([key, value]) => {
        if (!value || value === "ALL") return true;
        if (key.endsWith('_operator')) return true;

        const operator = columnFilters[`${key}_operator`] || "=";
        const rowValue = row[key];
        const filterValue = value;

        if (numericFilterColumns.includes(key) && !isNaN(filterValue)) {
          const numRowValue = parseFloat(rowValue);
          const numFilterValue = parseFloat(filterValue);

          if (isNaN(numRowValue)) return false;

          switch (operator) {
            case ">": return numRowValue > numFilterValue;
            case "<": return numRowValue < numFilterValue;
            case ">=": return numRowValue >= numFilterValue;
            case "<=": return numRowValue <= numFilterValue;
            default: return numRowValue === numFilterValue;
          }
        }

        return String(rowValue).toLowerCase().includes(String(value).toLowerCase());
      })
    );
  }, [data, columnFilters, numericFilterColumns]);

  const {
    getTableProps,
    getTableBodyProps,
    headerGroups,
    prepareRow,
    page,
    state,
    setGlobalFilter,
    nextPage,
    previousPage,
    canNextPage,
    canPreviousPage,
    pageOptions,
    rows,
  } = useTable(
    {
      columns,
      data: filterPosition === "FilterData" ? filteredData : data,
      initialState: { pageSize: 20 },
    },
    useGlobalFilter,
    usePagination
  );

  const { globalFilter } = state;
  const { pageIndex } = state;

  useEffect(() => {
    if (onRowCountChange) {
      onRowCountChange(page.length);
    }
  }, [page, onRowCountChange]);

  const getUniqueValues = (accessor) => {
    const sourceData = data.filter((row) =>
      Object.entries(columnFilters).every(([key, value]) => {
        if (!value || key === accessor || key.endsWith("_operator"))
          return true;

        return String(row[key])
          .toLowerCase()
          .includes(String(value).toLowerCase());
      })
    );

    const uniqueValues = new Set();

    sourceData.forEach((row) => {
      const value = row[accessor];
      if (value) uniqueValues.add(value);
    });

    return Array.from(uniqueValues).sort();
  };

  const handleFilterChange = (accessor, value) => {
    setColumnFilters((prev) => ({
      ...prev,
      [accessor]: value === "ALL" ? null : value,
    }));
  };

  const clearFilter = (accessor) => {
    setColumnFilters((prev) => {
      const newFilters = { ...prev };
      delete newFilters[accessor];
      delete newFilters[`${accessor}_operator`];
      return newFilters;
    });
    setActiveFilter(null);
  };

  const toggleFilterDropdown = (accessor) => {
    setActiveFilter(activeFilter === accessor ? null : accessor);
  };

  const resetAllFilters = () => {
    setGlobalFilter("");
    setColumnFilters({});
    setActiveFilter(null);
    setFilterSearchTerms({});
  };

  const onclickExceldownload = () => {
    const exportData = page.map((row) => row.original);
    handleExcelDownload(columnsDownload || columns, exportData);
  };

  return (
    <div className="p-0">
      <div className="rounded-t dark:bg-opacity-10 px-4 h-11">
        <div className="flex items-center justify-between">
          <SmallTitle text={title} />
          <div className="flex gap-2">
            {filterPosition === "FilterData" && (
              <Button
                onClick={resetAllFilters}
                className="hidden md:block w-[126px] font-bold border-2 border-header text-header dark:text-white text-[14px]"
                size={"sm"}
              >
                Reset Filters
              </Button>
            )}
            <Button
              className="hidden md:block w-[126px] font-bold bg-[#ecfdf3] text-[#28a745] border-2 border-[#28a745] text-[14px]"
              onClick={onclickExceldownload}
              size={'sm'}
              disabled={isLoading}
            >
              {isLoading ? (
                <CgSpinner className="animate-spin text-xl mx-auto" />
              ) : (
                'Export to Excel'
              )}
            </Button>
            <input
              className="border border-borderColor dark:border-borderColor-dark h-[30px] px-1.5 w-52 text-black dark:text-white py-1.5 dark:bg-input rounded text-sm shadow focus:outline-none focus:ring ease-linear transition-all duration-150"
              type="text"
              value={globalFilter || ""}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder="Search..."
            />
          </div>
        </div>
      </div>

      <div className="overflow-y-scroll h-[400px] no-visible-scrollbar">
        <table
          {...getTableProps()}
          ref={tableRef}
          className="table-auto w-full uppercase text-xs font-bold shadow rounded-lg p-2"
        >
          {/* Filter row - only when filterPosition="FilterData" */}
          {filterPosition === "FilterData" && enableColumnFilters && (
            <thead className="sticky top-0 border border-borderColor dark:border-borderColor-dark bg-white dark:bg-aaa shadow-md rounded-md">
              <tr>
                {headerGroups[0]?.headers.map((column) => {
                  const accessor = column.id;
                  const isNumericFilter = numericFilterColumns.includes(accessor);
                  const uniqueValues = getUniqueValues(accessor);
                  return (
                    <th key={accessor} className="border border-borderColor dark:border-borderColor-dark px-2 py-2 text-xs">
                      <div className="relative">
                        {isNumericFilter ? (
                          <div className="flex gap-1">
                            <select
                              className="w-[50px] text-xs border rounded bg-white dark:bg-input px-1 py-1"
                              value={columnFilters[`${accessor}_operator`] || "="}
                              onChange={(e) => handleFilterChange(`${accessor}_operator`, e.target.value)}
                            >
                              <option value="=">=</option>
                              <option value=">">{">"}</option>
                              <option value="<">{"<"}</option>
                              <option value=">=">{">="}</option>
                              <option value="<=">{"<="}</option>
                            </select>
                            <input
                              type="number"
                              className="w-[100px] text-xs border rounded bg-white dark:bg-input px-1 py-1"
                              value={columnFilters[accessor] || ""}
                              onChange={(e) => handleFilterChange(accessor, e.target.value)}
                              placeholder="Value"
                            />
                          </div>
                        ) : (
                          <select
                            onChange={(e) => handleFilterChange(accessor, e.target.value)}
                            value={columnFilters[accessor] || "ALL"}
                            className="w-full text-xs font-semibold text-[#1f2125] dark:text-white border border-borderColor dark:border-borderColor-dark rounded bg-white dark:bg-input px-1 py-2"
                            style={{ lineHeight: '20px' }}
                          >
                            <option value="ALL">{`${column.render("Header")}`}</option>
                            {uniqueValues.map((value, i) => (
                              <option key={i} value={value} style={{ height: '20px', lineHeight: '20px' }}>
                                {String(value)}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
          )}

          {/* Main table header */}
          <thead
            className={`sticky ${filterPosition === "FilterData" && enableColumnFilters ? "top-[38px]" : "top-0"}  z-1 border-t-0  border border-borderColor dark:border-borderColor-dark h-6 bg-off dark:bg-input text-header dark:text-white`}
            style={{ borderRadius: "5px" }}
          >
            {headerGroups.map((headerGroup, headerIndex) => (
              <tr key={headerIndex} {...headerGroup.getHeaderGroupProps()}>
                {headerGroup.headers.map((column) => {
                  const accessor = column.id;
                  const hasFilter = columnFilters[accessor];
                  const isNumericFilter = numericFilterColumns.includes(accessor);

                  return (
                    <th
                      key={column.id}
                      {...column.getHeaderProps()}
                      className="border border-borderColor dark:border-borderColor-dark text-xs text-left px-2 py-3 text-ellipsis whitespace-nowrap font-bold"
                    >
                      <div className="flex items-center justify-between">
                        <span>{column.render("Header")}</span>
                        {enableColumnFilters && filterPosition === "header" && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFilterDropdown(accessor);
                            }}
                            className={`ml-1 ${hasFilter ? "text-blue-500" : "text-gray-400"}`}
                          >
                            <FontAwesomeIcon icon={faFilter} size="xs" />
                          </button>
                        )}
                      </div>

                      {enableColumnFilters &&
                        filterPosition === "header" &&
                        activeFilter === accessor && (
                          <div className="relative mt-1">
                            <div className="absolute z-20 w-full bg-white dark:bg-dark-200 shadow-lg rounded border border-gray-200 p-2">
                              <div className="flex justify-between items-center mb-1">
                                <span className="text-xs font-semibold">
                                  Filter by {column.render("Header")}
                                </span>
                                <button
                                  onClick={() => clearFilter(accessor)}
                                  className="text-xs text-red-500"
                                >
                                  <FontAwesomeIcon icon={faTimes} />
                                </button>
                              </div>
                              {isNumericFilter ? (
                                <div className="flex gap-1">
                                  <select
                                    className="w-[50px] text-xs border rounded bg-white dark:bg-dark-300 px-1 py-1"
                                    value={columnFilters[`${accessor}_operator`] || "="}
                                    onChange={(e) => handleFilterChange(`${accessor}_operator`, e.target.value)}
                                  >
                                    <option value="=">=</option>
                                    <option value=">">{">"}</option>
                                    <option value="<">{"<"}</option>
                                    <option value=">=">{">="}</option>
                                    <option value="<=">{"<="}</option>
                                  </select>
                                  <input
                                    type="number"
                                    className="w-[100px] text-xs border rounded bg-white dark:bg-dark-300 px-1 py-1"
                                    value={columnFilters[accessor] || ""}
                                    onChange={(e) => handleFilterChange(accessor, e.target.value)}
                                    placeholder="Value"
                                  />
                                </div>
                              ) : (
                                <div className="flex flex-col gap-1">
                                  <input
                                    type="text"
                                    placeholder="Search options..."
                                    value={filterSearchTerms[accessor] || ""}
                                    onChange={(e) =>
                                      setFilterSearchTerms((prev) => ({
                                        ...prev,
                                        [accessor]: e.target.value,
                                      }))
                                    }
                                    className="w-full text-xs border rounded bg-white dark:bg-dark-300 px-1 py-0.5"
                                  />
                                  <select
                                    onChange={(e) => handleFilterChange(accessor, e.target.value)}
                                    value={columnFilters[accessor] || "ALL"}
                                    className="w-full text-xs border rounded bg-white dark:bg-dark-300 px-1 py-1"
                                  >
                                    <option value="ALL">All</option>
                                    {getUniqueValues(accessor).map((value, i) => (
                                      <option key={i} value={value}>
                                        {String(value)}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>

          <tbody
            {...getTableBodyProps()}
            className="bg-white dark:bg-primary dark:bg-opacity-10 rounded-lg text-black dark:text-white"
          >
            {page.map((row) => {
              prepareRow(row);
              const { Appr_1_Stat, Appr_2_Stat, Appr_3_Stat, Fin_Appr } = row.original;
              const { backgroundColor, color, borderLeft} = getStatusStyles(
                Appr_1_Stat,
                Appr_2_Stat,
                Appr_3_Stat,
                Fin_Appr,
              );
              return (
                <tr
                  key={row.id}
                  {...row.getRowProps()}
                  className="hover:bg-[#8190a8] dark:hover:bg-[#9CA3AF] cursor-pointer"
                  onDoubleClick={() => onRowDoubleClick(row.original)}
                  style={{ backgroundColor, color, borderLeft}}
                >
                  {row.cells.map((cell) => (
                    <td
                      key={cell.column.id}
                      {...cell.getCellProps()}
                      className={`border border-borderColor dark:border-borderColor-dark px-2 py-[12px] text-ellipsis whitespace-nowrap ${cell.column.align === "right"
                          ? "text-right"
                          : cell.column.align === "center"
                            ? "text-center"
                            : "text-left"
                        } dark:text-white `}
                    >
                      <div title={cell.render("Cell")} className="text-xs font-semibold capitalize">
                        {truncateText(cell.render("Cell"))}
                      </div>
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>

        {page.length === 0 && (
          <div className="w-full text-center py-4 text-gray-500 dark:text-gray-400">
            No data available
          </div>
        )}
      </div>

      {/* Pagination controls */}
      <div className="flex justify-between items-center mt-4 px-3">
        <button
          onClick={() => previousPage()}
          disabled={!canPreviousPage}
          className="px-4 py-2 bg-[#3b82f6] text-white rounded disabled:opacity-50 hover:bg-[#2563eb] transition-colors"
        >
          Previous
        </button>

        <span className="text-sm font-semibold">
          Page{" "}
          <strong>
            {pageIndex + 1} of {pageOptions.length}
          </strong>{" "}
          ({rows?.length || 0} items)
        </span>

        <button
          onClick={() => nextPage()}
          disabled={!canNextPage}
          className="px-4 py-2 bg-[#3b82f6] text-white rounded disabled:opacity-50 hover:bg-[#2563eb] transition-colors"
        >
          Next
        </button>
      </div>
    </div>
  );
};

export default DataTable;