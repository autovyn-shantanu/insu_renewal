// import React, { useEffect, useRef, useState } from "react";
// import {
//   useTable,
//   useGlobalFilter,
//   usePagination,
//   useSortBy,
// } from "react-table";
// import { Button } from "@/components/ui/button";
// import { Checkbox } from "antd";
// import { FaCheck } from "react-icons/fa";
// import { DownloadTableExcel } from "react-export-table-to-excel";
// import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
// import {
//   faSort,
//   faSortUp,
//   faSortDown,
// } from "@fortawesome/free-solid-svg-icons";
// import Ainput from "@/components/atoms/Input";

// const MAX_CONTENT_LENGTH = 50; // Set your desired maximum content length

// const truncateText = (text) => {
//   return text.length > MAX_CONTENT_LENGTH
//     ? text.substring(0, MAX_CONTENT_LENGTH) + "..."
//     : text;
// };

// const DataTable = ({
//   check,
//   columns,
//   data,
//   onRowDoubleClick,
//   setsellectedrowdata,
//   handleapprove,
//   handlereject,
//   selectValue,
//   height,
//   texta,
//   status,
//   handleRemark,
//   remark,
//   empCode,
// }) => {
//   const [selectedRows, setSelectedRows] = useState([]);
//   const [selectAll, setSelectAll] = useState(false);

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
//     useSortBy,
//     usePagination
//   );

//   useEffect(() => {
//     if (!check) {
//       setSelectedRows([]);
//     }
//   }, [check]);

//   const toggleRowSelection = (rowId, rowData) => {
//     if (selectedRows.some((row) => row.id === rowId)) {
//       setSelectedRows(selectedRows.filter((row) => row.id !== rowId));
//       setsellectedrowdata(selectedRows.filter((row) => row.id !== rowId));
//     } else {
//       setSelectedRows([...selectedRows, { id: rowId, rowData }]);
//       setsellectedrowdata([...selectedRows, { id: rowId, rowData }]);
//     }
//   };

//   const toggleSelectAll = () => {
//     const newSelectedRows = selectAll
//       ? []
//       : data.map((row) => ({ id: row[selectValue], rowData: row }));
//     setSelectedRows(newSelectedRows);
//     setsellectedrowdata(newSelectedRows);
//     setSelectAll(!selectAll);
//   };

//   const handleRowClick = (rowId, rowData) => {
//     toggleRowSelection(rowId, rowData);
//   };

//   const { globalFilter } = state;
//   const tableRef = useRef(null);

//   return (
//     <div className="p-1">
//       <div className="flex gap-2 mb-2 justify-end">
//         <div className="flex gap-x-2">
//           <input
//             className="border-0 px-1.5 w-52 dark:text-white py-1.5 dark:bg-input w-1/4 rounded text-sm shadow focus:outline-none focus:ring ease-linear transition-all duration-150"
//             type="text"
//             value={globalFilter || ""}
//             onChange={(e) => setGlobalFilter(e.target.value)}
//             placeholder="Search..."
//           />
//         </div>
//       </div>

//       <div
//         className="overflow-y-scroll no-visible-scrollbar"
//         style={{ height: height }}
//       >
//         <table
//           {...getTableProps()}
//           ref={tableRef}
//           className="table-auto w-full uppercase text-xs font-bold shadow rounded-lg p-2"
//         >
//           <thead
//             className="sticky top-0 z-1 border-b border-body-color h-6 bg-white dark:bg-input text-black dark:text-white"
//             style={{ borderRadius: "5px" }}
//           >
//             <tr>
//               <th className="border w-10 px-2">
//                 <FaCheck />
//               </th>
//               {headerGroups.map((headerGroup, headerIndex) => (
//                 <React.Fragment key={headerIndex}>
//                   {headerGroup.headers.map((column) => (
//                     <th
//                       key={column.id}
//                       {...column.getHeaderProps(column.getSortByToggleProps())}
//                       className="border text-xs text-left px-2 py-3 text-ellipsis whitespace-nowrap font-semibold"
//                     >
//                       <span>{column.render("Header")}</span>
//                       <span className="ml-1">
//                         {column.isSorted ? (
//                           column.isSortedDesc ? (
//                             <FontAwesomeIcon icon={faSortDown} />
//                           ) : (
//                             <FontAwesomeIcon icon={faSortUp} />
//                           )
//                         ) : (
//                           <FontAwesomeIcon icon={faSort} />
//                         )}
//                       </span>
//                     </th>
//                   ))}
//                 </React.Fragment>
//               ))}
//             </tr>
//           </thead>

//           <tbody
//             {...getTableBodyProps()}
//             className="bg-white bg-opacity-60 dark:bg-primary dark:bg-opacity-10 rounded-lg"
//           >
//             {page.map((row) => {
//               prepareRow(row);
//               const utd = row.values[selectValue];
//               const hasReappRemark = row.original.reapp_remark !== null;
//               const hasCancelled = row.original.is_cancelled !== null;
//               return (
//                 <tr
//                   key={row.id}
//                   {...row.getRowProps()}
//                   className={`hover:bg-grey cursor-pointer ${
//                     selectedRows.some((row) => row.id === utd)
//                       ? "bg-gray-200"
//                       : ""
//                   } `}
//                   // onClick={() => handleRowClick(utd, row.original)}
//                   onDoubleClick={() => onRowDoubleClick(row.original)}
//                 >
//                   <td className="border text-left px-2 border-body-color">
//                     {(() => {

//                       const pendingCode1 = row?.original?.pending_approver_code1;
//                       const pendingCode2 = row?.original?.pending_approver_code2;
//                       const utd = row?.original?.tran_id; // if not already declared
//                       console.log("row?.original:", row?.original);
//                       console.log("Pending Approver Code1:", pendingCode1);
//                       console.log("Pending Approver Code2:", pendingCode2);
//                       console.log("Current Emp Code:", empCode);

//                       if (
//                         row?.original?.status_khud_ka == null &&
//                         (pendingCode1 == empCode || pendingCode2 == empCode) && row?.original?.status_appr === null
//                       ) {
//                         return (
//                           <Checkbox
//                             checked={selectedRows.some((row) => row.id === utd)}
//                             onChange={() =>
//                               toggleRowSelection(utd, row.original)
//                             }
//                           />
//                         );
//                       } else {
//                         return row?.original?.status_khud_ka;
//                       }
//                     })()}
//                   </td>

//                   {row.cells.map((cell) => (
//                     <td
//                       key={cell.column.id}
//                       {...cell.getCellProps()}
//                       className={`border text-left border-body-color px-2 py-2 text-ellipsis whitespace-nowrap ${
//                         cell.column.align === "right"
//                           ? "text-right"
//                           : cell.column.align === "center"
//                           ? "text-center"
//                           : "text-left"
//                       }`}
//                     >
//                       <div
//                         title={cell.render("Cell")}
//                         className="text-xs font-semibold capitalize"
//                       >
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
//       {status == 2 && (
//         <div className="p-2 flex gap-2">
//           <Checkbox
//             checked={selectAll}
//             onChange={toggleSelectAll}
//             className="mt-5"
//           ></Checkbox>
//           <Button variant={"update"} onClick={handleapprove} className="mt-5">
//             {texta}
//           </Button>

//           <Button variant={"print"} onClick={handlereject} className="mt-5">
//             Reject
//           </Button>
//           <Ainput
//             title="Remark"
//             type="text"
//             name="remark"
//             value={remark}
//             handleInputChange={handleRemark}
//           />
//         </div>
//       )}
//     </div>
//   );
// };

// export default DataTable;











import React, { useEffect, useRef, useState, useMemo } from "react";
import {
  useTable,
  useGlobalFilter,
  usePagination,
  useSortBy,
} from "react-table";
import { Button } from "@/components/ui/button";
import { Checkbox } from "antd";
import { FaCheck } from "react-icons/fa";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faSort,
  faSortUp,
  faSortDown,
  faFilter,
  faTimes,               // added for filter icons
} from "@fortawesome/free-solid-svg-icons";
import Ainput from "@/components/atoms/Input";
import useExcelDownload from "@/app/hooks/excel-download";
import SmallTitle from "@/components/atoms/smallTitle";

const MAX_CONTENT_LENGTH = 50;

const truncateText = (text) => {
  return text?.length > MAX_CONTENT_LENGTH
    ? text.substring(0, MAX_CONTENT_LENGTH) + "..."
    : text;
};

const DataTable = ({
  check,
  columns,
  data,
  title,
  onRowDoubleClick,
  setsellectedrowdata,
  handleapprove,
  handlereject,
  selectValue,
  height,
  texta,
  status,
  handleRemark,
  remark,
  empCode,
  // NEW PROPS for FilterData
  filterPosition = "header",        // "header" or "FilterData"
  enableColumnFilters = true,
  numericFilterColumns = [],
  columnsDownload,                  // kept for consistency, not used here
  onRowCountChange,
}) => {
  const [selectedRows, setSelectedRows] = useState([]);
  const [selectAll, setSelectAll] = useState(false);
  // New state for column filters
  const [columnFilters, setColumnFilters] = useState({});
  const [activeFilter, setActiveFilter] = useState(null);
  const [filterSearchTerms, setFilterSearchTerms] = useState({});
  const { handleExcelDownload, isLoading } = useExcelDownload();

   

  // Helper to decide if a row is selectable (exactly as in the original)
  const canSelectRow = (rowData) => {
    const pendingCode1 = rowData?.pending_approver_code1;
    const pendingCode2 = rowData?.pending_approver_code2;
    return (
      rowData?.status_khud_ka == null &&
      (pendingCode1 == empCode || pendingCode2 == empCode) &&
      rowData?.status_appr === null
    );
  };

  // Filtered data – only applied when filterPosition === "FilterData"
  const filteredData = useMemo(() => {
    if (!data) return [];
    if (filterPosition !== "FilterData") return data;
    if (Object.keys(columnFilters).length === 0) return data;

    return data.filter((row) =>
      Object.entries(columnFilters).every(([key, value]) => {
        if (!value || value === "ALL") return true;
        if (key.endsWith("_operator")) return true;

        const operator = columnFilters[`${key}_operator`] || "=";
        const rowValue = row[key];
        const filterValue = value;

        if (numericFilterColumns.includes(key) && !isNaN(filterValue)) {
          const numRowValue = parseFloat(rowValue);
          const numFilterValue = parseFloat(filterValue);
          if (isNaN(numRowValue)) return false;
          switch (operator) {
            case ">":
              return numRowValue > numFilterValue;
            case "<":
              return numRowValue < numFilterValue;
            case ">=":
              return numRowValue >= numFilterValue;
            case "<=":
              return numRowValue <= numFilterValue;
            default:
              return numRowValue === numFilterValue;
          }
        }
        return String(rowValue).toLowerCase().includes(String(value).toLowerCase());
      })
    );
  }, [data, columnFilters, numericFilterColumns, filterPosition]);

  const {
    getTableProps,
    getTableBodyProps,
    headerGroups,
    prepareRow,
    page,
    state,
    setGlobalFilter,
    rows,
    nextPage,
    previousPage,
    canNextPage,
    canPreviousPage,
    pageOptions,                         // added rows for onRowCountChange
  } = useTable(
    {
      columns,
      data: filterPosition === "FilterData" ? filteredData : data,
      initialState: { pageSize: 20},
    },
    useGlobalFilter,
    useSortBy,
    usePagination
  );

  const { globalFilter } = state;
  const { pageIndex } = state;

  useEffect(() => {
    if (!check) {
      setSelectedRows([]);
    }
  }, [check]);

  // New effect for row count callback
  useEffect(() => {
    if (onRowCountChange) {
      onRowCountChange(page.length);
    }
  }, [page, onRowCountChange]);

  // Original selection functions – untouched
  const toggleRowSelection = (rowId, rowData) => {
    if (selectedRows.some((row) => row.id === rowId)) {
      setSelectedRows(selectedRows.filter((row) => row.id !== rowId));
      setsellectedrowdata(selectedRows.filter((row) => row.id !== rowId));
    } else {
      setSelectedRows([...selectedRows, { id: rowId, rowData }]);
      setsellectedrowdata([...selectedRows, { id: rowId, rowData }]);
    }
  };

  const toggleSelectAll = () => {
    const newSelectedRows = selectAll
      ? []
      : data.map((row) => ({ id: row[selectValue], rowData: row }));
    setSelectedRows(newSelectedRows);
    setsellectedrowdata(newSelectedRows);
    setSelectAll(!selectAll);
  };

  const handleRowClick = (rowId, rowData) => {
    toggleRowSelection(rowId, rowData);
  };

  const tableRef = useRef(null);

  // --- Helper functions for filters ---
  const getUniqueValues = (accessor) => {
    const uniqueValues = new Set();
    data?.forEach((row) => {
      const value = row[accessor];
      if (
        value !== undefined &&
        value !== null &&
        String(value).trim() !== ""
      ) {
        uniqueValues.add(value);
      }
    });
    return Array.from(uniqueValues).sort();
  };

  const onclickExceldownload = () => {
    const exportData = rows.map((row) => row.original);
    handleExcelDownload(columnsDownload || columns, exportData);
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

  return (
    <div className="p-1">
      {/* Top bar with search (and optional reset button) */}
      <div className="h-12 ">
        <div className="flex items-center ">
          <SmallTitle text={title} />
          <div className="flex gap-3 mt-0">
            <Button className="hidden md:block w-[126px] font-bold bg-[#ecfdf3] text-[#28a745] border-2 border-[#28a745] text-[14px]"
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
            {filterPosition === "FilterData" && (
              <Button
                onClick={resetAllFilters}
                className="hidden md:block w-[126px] font-bold border-2 border-header text-header dark:text-white text-[14px]"
                size={"sm"}

              >
                Reset Filters
              </Button>
            )}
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

      {/* Scrollable table */}
      <div
        className="overflow-y-scroll no-visible-scrollbar"
        style={{ height: height }}
      >
        <table
          {...getTableProps()}
          ref={tableRef}
          className="table-auto w-full uppercase text-xs  shadow rounded-lg p-2"
        >
          {/* --- FILTER ROW (only when filterPosition === "FilterData") --- */}
          {filterPosition === "FilterData" && enableColumnFilters && (
            <thead className="sticky top-0 border border-borderColor dark:border-borderColor-dark bg-white dark:bg-aaa shadow-md rounded-md">
              <tr>
                {/* Empty cell for checkbox column */}
                <th className="border border-borderColor dark:border-borderColor-dark w-10 px-2"></th>
                {headerGroups[0]?.headers.map((column) => {
                  const accessor = column.id;
                  const isNumericFilter = numericFilterColumns.includes(accessor);
                  const uniqueValues = getUniqueValues(accessor);

                  return (
                    <th key={accessor} className="border border-borderColor dark:border-borderColor-dark px-2 py-2 text-sm">
                      <div className="relative">
                        {isNumericFilter ? (
                          <div className="flex gap-1">
                            <select
                              className="w-[50px] text-xs border rounded bg-white dark:bg-input px-1 py-1"
                              value={columnFilters[`${accessor}_operator`] || "="}
                              onChange={(e) =>
                                handleFilterChange(`${accessor}_operator`, e.target.value)
                              }
                            >
                              <option value="=">=</option>
                              <option value=">">{">"}</option>
                              <option value="<">{"<"}</option>
                              <option value=">=">{">="}</option>
                              <option value="<=">{"<="}</option>
                            </select>
                            <input
                              type="number"
                              className="w-[100px] text-xs border border-borderColor dark:border-borderColor-dark rounded bg-white dark:bg-input px-1 py-1"
                              value={columnFilters[accessor] || ""}
                              onChange={(e) => handleFilterChange(accessor, e.target.value)}
                              placeholder="Value"
                            />
                          </div>
                        ) : (
                          <select
                            onChange={(e) => handleFilterChange(accessor, e.target.value)}
                            value={columnFilters[accessor] || "ALL"}
                            className="w-full font-normal  text-[#1f2125] dark:text-white border border-borderColor dark:border-borderColor-dark rounded bg-white dark:bg-input px-1 py-1"
                            style={{ lineHeight: "20px" }}
                          >
                            <option value="ALL">{` ${column.render("Header")}`}</option>
                            {uniqueValues.map((value, i) => (
                              <option key={i} value={value} style={{ height: "20px", lineHeight: "20px" }}>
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
            className={`sticky ${filterPosition === "FilterData" && enableColumnFilters ? "top-[38px]" : "top-0"
              } z-1  border border-borderColor dark:border-borderColor-dark h-6 bg-off dark:bg-input text-header dark:text-white `}
            style={{ borderRadius: "5px" }}
          >
            <tr>
              <th className="w-10 px-2  border-b border-body-color">
                <FaCheck />
              </th>
              {headerGroups.map((headerGroup, headerIndex) => (
                <React.Fragment key={headerIndex}>
                  {headerGroup.headers.map((column) => {
                    const accessor = column.id;
                    const hasFilter = columnFilters[accessor];
                    const isNumericFilter = numericFilterColumns.includes(accessor);

                    return (
                      <th
                        key={column.id}
                        {...column.getHeaderProps(column.getSortByToggleProps())}
                        className="border border-borderColor dark:border-borderColor-dark text-xs text-left px-2 py-3 text-ellipsis whitespace-nowrap font-semibold"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center">
                            <span>{column.render("Header")}</span>
                            <span className="ml-1">
                              {column.isSorted ? (
                                column.isSortedDesc ? (
                                  <FontAwesomeIcon icon={faSortDown} />
                                ) : (
                                  <FontAwesomeIcon icon={faSortUp} />
                                )
                              ) : (
                                <FontAwesomeIcon icon={faSort} />
                              )}
                            </span>
                          </div>
                          {/* Filter icon in header mode */}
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

                        {/* Dropdown filter for header mode */}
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
                                      onChange={(e) =>
                                        handleFilterChange(`${accessor}_operator`, e.target.value)
                                      }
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
                </React.Fragment>
              ))}
            </tr>
          </thead>

          {/* Table body – completely unchanged from original */}
          <tbody
            {...getTableBodyProps()}
            className="bg-white bg-opacity-60 dark:bg-primary dark:bg-opacity-10 rounded-lg"
          >
            {page.map((row) => {
              prepareRow(row);
              const utd = row.values[selectValue];
              return (
                <tr
                  key={row.id}
                  {...row.getRowProps()}
                  className={`hover:bg-grey cursor-pointer ${selectedRows.some((r) => r.id === utd) ? "bg-gray-200" : ""
                    }`}
                  // onClick commented out – kept as original
                  onDoubleClick={() => onRowDoubleClick(row.original)}
                >
                  <td className="border text-left px-2 border-body-color">
                    {(() => {
                      const pendingCode1 = row?.original?.pending_approver_code1;
                      const pendingCode2 = row?.original?.pending_approver_code2;
                      // utd already defined above; avoid redeclaring
                      if (
                        row?.original?.status_khud_ka == null &&
                        (pendingCode1 == empCode || pendingCode2 == empCode) &&
                        row?.original?.status_appr === null
                      ) {
                        return (
                          <Checkbox
                            checked={selectedRows.some((r) => r.id === utd)}
                            onChange={() => toggleRowSelection(utd, row.original)}
                          />
                        );
                      } else {
                        return row?.original?.status_khud_ka;
                      }
                    })()}
                  </td>
                  {row.cells.map((cell) => (
                    <td
                      key={cell.column.id}
                      {...cell.getCellProps()}
                      className={`border text-left border-body-color px-2 py-2 text-ellipsis whitespace-nowrap ${cell.column.align === "right"
                        ? "text-right"
                        : cell.column.align === "center"
                          ? "text-center"
                          : "text-left"
                        }`}
                    >
                      <div
                        title={cell.render("Cell")}
                        className="text-xs font-semibold capitalize"
                      >
                        {truncateText(cell.render("Cell"))}
                      </div>
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Status section – completely unchanged */}
      {status == 2 && (
        <div className="p-2 flex gap-2">
          <Checkbox
            checked={selectAll}
            onChange={toggleSelectAll}
            className="mt-5"
          ></Checkbox>
          <Button variant={"update"} onClick={handleapprove} className="mt-5">
            {texta}
          </Button>

          <Button variant={"print"} onClick={handlereject} className="mt-5">
            Reject
          </Button>
          <Ainput
            title="Remark"
            type="text"
            name="remark"
            value={remark}
            handleInputChange={handleRemark}
          />
        </div>
      )}


      <div className="flex justify-between items-center mt-4 px-3">
        <button
          onClick={() => previousPage()}
          disabled={!canPreviousPage}
          className="px-4 py-2 bg-[#3b82f6] text-white rounded disabled:opacity-50"
        >
          Previous
        </button>

        <span className="text-sm font-semibold">
          Page{" "}
          <strong>
            {pageIndex + 1} of {pageOptions.length}
          </strong>{" "}
          ({rows.length} items)
        </span>

        <button
          onClick={() => nextPage()}
          disabled={!canNextPage}
          className="px-4 py-2 bg-[#3b82f6] text-white rounded disabled:opacity-50"
        >
          Next
        </button>
      </div>
    </div>
  );
};

export default DataTable;