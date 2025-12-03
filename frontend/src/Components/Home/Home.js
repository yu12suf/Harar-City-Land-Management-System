import React, { useState, useRef, useEffect } from "react";
import "./Home.css";
import axiosInstance from "../../utils/axiosInstance";
// Removed useLocation and currentPage state as they are no longer needed
// for conditional rendering of other components inside Home.

import { Button, TextField, Box, TableSortLabel } from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";

const Home = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState(null);
  const [sortOrder, setSortOrder] = useState("asc");
  const formRef = useRef(null);

  const [allRecords, setAllRecords] = useState([]); // Stores all fetched records
  const [displayedRecords, setDisplayedRecords] = useState([]); // Stores records after search/filter
  const [loadingRecords, setLoadingRecords] = useState(true); // Loading state for records
  // Removed: const location = useLocation();

  // Initial fetch of records (using /records/recent/ as it seems to be working based on logs)
  useEffect(() => {
    const fetchInitialRecords = async () => {
      setLoadingRecords(true);
      try {
        const response = await axiosInstance.get(`/records/recent/?limit=100`);
        setAllRecords(response.data);
      } catch (error) {
        console.error("Error fetching initial records:", error);
        console.warn(
          "Please ensure your backend endpoint `/records/recent/` (or your intended full record list endpoint) supports GET requests and returns data."
        );
        setAllRecords([]);
      } finally {
        setLoadingRecords(false);
      }
    };

    fetchInitialRecords();
  }, []);

  // Effect to apply search and sort whenever allRecords, searchQuery, sortBy, or sortOrder changes
  useEffect(() => {
    let currentRecords = [...allRecords];

    if (searchQuery) {
      const lowerCaseQuery = searchQuery.toLowerCase();
      const isLikelyUPIN = /^\d+$/.test(searchQuery.trim());

      currentRecords = currentRecords.filter((record) => {
        let matches = false;
        if (isLikelyUPIN) {
          const upinValue = String(record.UPIN || "").toLowerCase();
          if (upinValue.includes(lowerCaseQuery)) {
            matches = true;
          }
        }

        const nameValue = String(record.PropertyOwnerName || "").toLowerCase();
        if (nameValue.includes(lowerCaseQuery)) {
          matches = true;
        }

        if (!isLikelyUPIN) {
          const upinValue = String(record.UPIN || "").toLowerCase();
          if (upinValue.includes(lowerCaseQuery)) {
            matches = true;
          }
        }

        return matches;
      });
    }

    if (sortBy) {
      currentRecords = currentRecords.sort((a, b) => {
        const aValue = a[sortBy];
        const bValue = b[sortBy];

        if (aValue === null || aValue === undefined)
          return sortOrder === "asc" ? 1 : -1;
        if (bValue === null || bValue === undefined)
          return sortOrder === "asc" ? -1 : 1;

        if (typeof aValue === "string" && typeof bValue === "string") {
          return sortOrder === "asc"
            ? aValue.localeCompare(bValue)
            : bValue.localeCompare(aValue);
        } else {
          if (aValue < bValue) return sortOrder === "asc" ? -1 : 1;
          if (aValue > bValue) return sortOrder === "asc" ? 1 : -1;
          return 0;
        }
      });
    }
    setDisplayedRecords(currentRecords);
  }, [allRecords, searchQuery, sortBy, sortOrder]);

  const handleSearchTrigger = () => {
    // No specific action needed here as onChange already updates searchQuery and triggers the useEffect.
  };

  const handleSort = (column) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(column);
      setSortOrder("asc");
    }
  };

  // The Home component now only renders its table and search.
  // AddFile, EditFile, ViewFile are handled by App.js routing directly.

  return (
    <div ref={formRef} className="home-container">
      {/* Search Section */}
      <Box
        className="search-section"
        sx={{ display: "flex", justifyContent: "center", mb: 3 }}
      >
        <TextField
          label="Search by Name or UPIN"
          variant="outlined"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyPress={(e) => {
            if (e.key === "Enter") {
              handleSearchTrigger();
            }
          }}
          sx={{
            mr: 2,
            "& .MuiOutlinedInput-root": {
              "& fieldset": { borderColor: "#4a4e69" },
              "&:hover fieldset": { borderColor: "#bb86fc" },
              "&.Mui-focused fieldset": { borderColor: "#03dac6" },
              backgroundColor: "#3f445f",
              color: "#f0f0f0",
            },
            "& .MuiInputLabel-root": { color: "#e0e0e0" },
            input: { color: "#f0f0f0" },
          }}
        />
        <Button
          variant="contained"
          startIcon={<SearchIcon />}
          onClick={handleSearchTrigger}
          sx={{
            background: "linear-gradient(90deg, #bb86fc 0%, #03dac6 100%)",
            color: "#1a1a2e",
            fontWeight: "bold",
            "&:hover": {
              background: "linear-gradient(90deg, #9c6ad6 0%, #01a299 100%)",
            },
          }}
        >
          Search
        </Button>
      </Box>

      {/* Table Wrapper */}
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th onClick={() => handleSort("PropertyOwnerName")}>
                <TableSortLabel
                  active={sortBy === "PropertyOwnerName"}
                  direction={sortBy === "PropertyOwnerName" ? sortOrder : "asc"}
                  IconComponent={
                    sortBy === "PropertyOwnerName"
                      ? sortOrder === "asc"
                        ? ArrowUpwardIcon
                        : ArrowDownwardIcon
                      : undefined
                  }
                  sx={{
                    "& .MuiTableSortLabel-icon": {
                      color: "inherit !important",
                    },
                    color: "inherit",
                  }}
                >
                  የባለቤት ስም
                </TableSortLabel>
              </th>
              <th>የነባር የማህደር ኮድ</th>
              <th onClick={() => handleSort("UPIN")}>
                <TableSortLabel
                  active={sortBy === "UPIN"}
                  direction={sortBy === "UPIN" ? sortOrder : "asc"}
                  IconComponent={
                    sortBy === "UPIN"
                      ? sortOrder === "asc"
                        ? ArrowUpwardIcon
                        : ArrowDownwardIcon
                      : undefined
                  }
                  sx={{
                    "& .MuiTableSortLabel-icon": {
                      color: "inherit !important",
                    },
                    color: "inherit",
                  }}
                >
                  UPIN
                </TableSortLabel>
              </th>
              <th onClick={() => handleSort("ServiceOfEstate")}>
                <TableSortLabel
                  active={sortBy === "ServiceOfEstate"}
                  direction={sortBy === "ServiceOfEstate" ? sortOrder : "asc"}
                  IconComponent={
                    sortBy === "ServiceOfEstate"
                      ? sortOrder === "asc"
                        ? ArrowUpwardIcon
                        : ArrowDownwardIcon
                      : undefined
                  }
                  sx={{
                    "& .MuiTableSortLabel-icon": {
                      color: "inherit !important",
                    },
                    color: "inherit",
                  }}
                >
                  የይዞታው አገልግሎት
                </TableSortLabel>
              </th>
              <th onClick={() => handleSort("placeLevel")}>
                <TableSortLabel
                  active={sortBy === "placeLevel"}
                  direction={sortBy === "placeLevel" ? sortOrder : "asc"}
                  IconComponent={
                    sortBy === "placeLevel"
                      ? sortOrder === "asc"
                        ? ArrowUpwardIcon
                        : ArrowDownwardIcon
                      : undefined
                  }
                  sx={{
                    "& .MuiTableSortLabel-icon": {
                      color: "inherit !important",
                    },
                    color: "inherit",
                  }}
                >
                  የቦታው ደረጃ
                </TableSortLabel>
              </th>
              <th onClick={() => handleSort("possessionStatus")}>
                <TableSortLabel
                  active={sortBy === "possessionStatus"}
                  direction={sortBy === "possessionStatus" ? sortOrder : "asc"}
                  IconComponent={
                    sortBy === "possessionStatus"
                      ? sortOrder === "asc"
                        ? ArrowUpwardIcon
                        : ArrowDownwardIcon
                      : undefined
                  }
                  sx={{
                    "& .MuiTableSortLabel-icon": {
                      color: "inherit !important",
                    },
                    color: "inherit",
                  }}
                >
                  ይዞታው የተገኘበት ሁኔታ
                </TableSortLabel>
              </th>
              <th onClick={() => handleSort("kebele")}>
                <TableSortLabel
                  active={sortBy === "kebele"}
                  direction={sortBy === "kebele" ? sortOrder : "asc"}
                  IconComponent={
                    sortBy === "kebele"
                      ? sortOrder === "asc"
                        ? ArrowUpwardIcon
                        : ArrowDownwardIcon
                      : undefined
                  }
                  sx={{
                    "& .MuiTableSortLabel-icon": {
                      color: "inherit !important",
                    },
                    color: "inherit",
                  }}
                >
                  ቀበሌ
                </TableSortLabel>
              </th>
              <th onClick={() => handleSort("proofOfPossession")}>
                <TableSortLabel
                  active={sortBy === "proofOfPossession"}
                  direction={sortBy === "proofOfPossession" ? sortOrder : "asc"}
                  IconComponent={
                    sortBy === "proofOfPossession"
                      ? sortOrder === "asc"
                        ? ArrowUpwardIcon
                        : ArrowDownwardIcon
                      : undefined
                  }
                  sx={{
                    "& .MuiTableSortLabel-icon": {
                      color: "inherit !important",
                    },
                    color: "inherit",
                  }}
                >
                  የይዞታ ማረጋገጫ
                </TableSortLabel>
              </th>
              <th onClick={() => handleSort("DebtRestriction")}>
                <TableSortLabel
                  active={sortBy === "DebtRestriction"}
                  direction={sortBy === "DebtRestriction" ? sortOrder : "asc"}
                  IconComponent={
                    sortBy === "DebtRestriction"
                      ? sortOrder === "asc"
                        ? ArrowUpwardIcon
                        : ArrowDownwardIcon
                      : undefined
                  }
                  sx={{
                    "& .MuiTableSortLabel-icon": {
                      color: "inherit !important",
                    },
                    color: "inherit",
                  }}
                >
                  እዳና እገዳ
                </TableSortLabel>
              </th>
              <th onClick={() => handleSort("FolderNumber")}>
                <TableSortLabel
                  active={sortBy === "FolderNumber"}
                  direction={sortBy === "FolderNumber" ? sortOrder : "asc"}
                  IconComponent={
                    sortBy === "FolderNumber"
                      ? sortOrder === "asc"
                        ? ArrowUpwardIcon
                        : ArrowDownwardIcon
                      : undefined
                  }
                  sx={{
                    "& .MuiTableSortLabel-icon": {
                      color: "inherit !important",
                    },
                    color: "inherit",
                  }}
                >
                  አቃፊ ቁጥር
                </TableSortLabel>
              </th>
              <th onClick={() => handleSort("Row")}>
                <TableSortLabel
                  active={sortBy === "Row"}
                  direction={sortBy === "Row" ? sortOrder : "asc"}
                  IconComponent={
                    sortBy === "Row"
                      ? sortOrder === "asc"
                        ? ArrowUpwardIcon
                        : ArrowDownwardIcon
                      : undefined
                  }
                  sx={{
                    "& .MuiTableSortLabel-icon": {
                      color: "inherit !important",
                    },
                    color: "inherit",
                  }}
                >
                  Row
                </TableSortLabel>
              </th>
              <th onClick={() => handleSort("ShelfNumber")}>
                <TableSortLabel
                  active={sortBy === "ShelfNumber"}
                  direction={sortBy === "ShelfNumber" ? sortOrder : "asc"}
                  IconComponent={
                    sortBy === "ShelfNumber"
                      ? sortOrder === "asc"
                        ? ArrowUpwardIcon
                        : ArrowDownwardIcon
                      : undefined
                  }
                  sx={{
                    "& .MuiTableSortLabel-icon": {
                      color: "inherit !important",
                    },
                    color: "inherit",
                  }}
                >
                  የሼልፍ ቁጥር
                </TableSortLabel>
              </th>
              <th onClick={() => handleSort("sortingNumber")}>
                <TableSortLabel
                  active={sortBy === "sortingNumber"}
                  direction={sortBy === "sortingNumber" ? sortOrder : "asc"}
                  IconComponent={
                    sortBy === "sortingNumber"
                      ? sortOrder === "asc"
                        ? ArrowUpwardIcon
                        : ArrowDownwardIcon
                      : undefined
                  }
                  sx={{
                    "& .MuiTableSortLabel-icon": {
                      color: "inherit !important",
                    },
                    color: "inherit",
                  }}
                >
                  መደርደሪያ ቁጥር
                </TableSortLabel>
              </th>
            </tr>
          </thead>
          <tbody>
            {loadingRecords ? (
              <tr>
                <td
                  colSpan="13"
                  style={{
                    textAlign: "center",
                    color: "#f0f0f0",
                    padding: "20px",
                  }}
                >
                  Loading records...
                </td>
              </tr>
            ) : displayedRecords.length > 0 ? (
              displayedRecords.map((record, index) => (
                <tr key={`record-${record.UPIN || index}`}>
                  <td>{record.PropertyOwnerName}</td>
                  <td>{record.ExistingArchiveCode}</td>
                  <td>{record.UPIN}</td>
                  <td>{record.ServiceOfEstate}</td>
                  <td>{record.placeLevel}</td>
                  <td>{record.possessionStatus}</td>
                  <td>{record.kebele}</td>
                  <td>{record.proofOfPossession}</td>
                  <td>{record.DebtRestriction}</td>
                  <td>{record.FolderNumber}</td>
                  <td>{record.Row}</td>
                  <td>{record.ShelfNumber}</td>
                  <td>{record.sortingNumber}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td
                  colSpan="13"
                  style={{
                    textAlign: "center",
                    color: "#b0b0b0",
                    padding: "20px",
                  }}
                >
                  No records found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Home;
