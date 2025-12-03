import React, { useEffect, useState, useCallback } from "react"; // Added useCallback
import axiosInstance from "../../utils/axiosInstance";
import "./AuditLogs.css";
import {
  Box,
  TextField,
  Select,
  MenuItem,
  InputAdornment,
  Button as MuiButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Fade,
} from "@mui/material";
import {
  Search as SearchIcon,
  CalendarToday as CalendarIcon,
  Close as CloseIcon,
  Login as LoginIcon,
  Logout as LogoutIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  FileCopy as FileIcon,
  Visibility as ViewIcon,
  ListAlt as ListIcon,
  CloudUpload as UploadIcon,
  SwapHoriz as ReplaceIcon,
  ArrowBack as ArrowBackIcon,
  ArrowForward as ArrowForwardIcon,
} from "@mui/icons-material";

const AuditLogs = () => {
  // State Management
  const [logs, setLogs] = useState([]);
  const [filteredLogs, setFilteredLogs] = useState([]);
  const [filters, setFilters] = useState({
    startDate: "",
    endDate: "",
    user: "",
    action: "",
    search: "",
  });
  const [sortBy, setSortBy] = useState("timestamp");
  const [sortOrder, setSortOrder] = useState("desc");
  const [page, setPage] = useState(1);
  const [selectedLog, setSelectedLog] = useState(null);
  const PAGE_SIZE = 10;

  // Action Types from Backend
  const ACTION_TYPES = [
    "LOGIN",
    "LOGOUT",
    "RECORD_CREATED",
    "RECORD_UPDATED",
    "RECORD_DELETED",
    "RECORD_SEARCHED",
    "RECORD_LIST_VIEW",
    "FILE_CREATED",
    "FILE_UPDATED",
    "FILE_DELETED",
    "FILE_UPLOADED_SINGLE",
    "FILE_UPLOADED",
    "FILE_REPLACED",
    "FILE_VIEWED",
  ];

  // Fetch logs on component mount
  useEffect(() => {
    fetchLogs();
  }, []);

  // Use useCallback for handleFilter to make it a stable dependency
  const handleFilter = useCallback(() => {
    let filtered = logs;

    // Date range filter
    if (filters.startDate) {
      filtered = filtered.filter(
        (log) => new Date(log.timestamp) >= new Date(filters.startDate)
      );
    }
    if (filters.endDate) {
      filtered = filtered.filter(
        (log) => new Date(log.timestamp) <= new Date(filters.endDate)
      );
    }

    // User filter
    if (filters.user) {
      filtered = filtered.filter((log) =>
        log.user?.toLowerCase().includes(filters.user.toLowerCase())
      );
    }

    // Action type filter
    if (filters.action) {
      filtered = filtered.filter((log) => log.action === filters.action);
    }

    // Global search
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      filtered = filtered.filter(
        (log) =>
          log.user?.toLowerCase().includes(searchTerm) ||
          log.action?.toLowerCase().includes(searchTerm) ||
          log.details?.toLowerCase().includes(searchTerm) ||
          log.ip_address?.toLowerCase().includes(searchTerm) ||
          log.role?.toLowerCase().includes(searchTerm)
      );
    }

    setFilteredLogs(filtered);
    setPage(1); // Reset to first page when filters change
  }, [logs, filters]); // Dependencies for useCallback

  // Apply filters when filters or logs change
  useEffect(() => {
    handleFilter();
  }, [handleFilter]); // Now handleFilter is a stable dependency

  const fetchLogs = async () => {
    try {
      const res = await axiosInstance.get("/api/audit-logs/");
      setLogs(res.data || []);
    } catch (error) {
      console.error("Failed to fetch audit logs:", error);
      setLogs([]);
    }
  };

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("asc");
    }
  };

  // Format UTC timestamp
  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    const options = {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
      timeZone: "Africa/Addis_Ababa", // Ethiopian timezone
    };
    return new Intl.DateTimeFormat("en-US", options).format(date);
  };

  // Get action badge color
  const getActionBadgeProps = (action) => {
    const props = {
      LOGIN: { color: "bg-green" },
      LOGOUT: { color: "bg-gray" },
      RECORD_CREATED: { color: "bg-blue" },
      RECORD_UPDATED: { color: "bg-yellow" },
      RECORD_DELETED: { color: "bg-red" },
      RECORD_SEARCHED: { color: "bg-purple" },
      RECORD_LIST_VIEW: { color: "bg-teal" },
      FILE_CREATED: { color: "bg-blue" },
      FILE_UPDATED: { color: "bg-yellow" },
      FILE_DELETED: { color: "bg-red" },
      FILE_UPLOADED_SINGLE: { color: "bg-green" },
      FILE_UPLOADED: { color: "bg-green" },
      FILE_REPLACED: { color: "bg-orange" },
      FILE_VIEWED: { color: "bg-teal" },
    };
    return props[action] || { color: "bg-gray" };
  };

  // Format action display name
  const formatActionName = (action) => {
    return action
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(" ");
  };

  // Format details for record updates
  const formatDetails = (log) => {
    if (log.action === "RECORD_UPDATED" && log.details) {
      try {
        // Try to parse the details if it's a JSON string
        const changes = JSON.parse(log.details);
        const formattedChanges = Object.entries(changes)
          .map(([field, values]) => {
            const [oldValue, newValue] = values;
            return `${field}: "${oldValue}" → "${newValue}"`;
          })
          .join(", ");
        return `Updated record with UPIN ${
          log.upin || "N/A"
        }: ${formattedChanges}`;
      } catch (e) {
        // If parsing fails, return the original details
        return log.details;
      }
    }
    return log.details;
  };

  // Sort and paginate logs
  const sortedLogs = [...filteredLogs].sort((a, b) => {
    let valA = a[sortBy] || "";
    let valB = b[sortBy] || "";
    if (sortBy === "timestamp") {
      valA = new Date(valA);
      valB = new Date(valB);
    }
    if (valA < valB) return sortOrder === "asc" ? -1 : 1;
    if (valA > valB) return sortOrder === "asc" ? 1 : -1;
    return 0;
  });

  const paginatedLogs = sortedLogs.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  // Export logs as CSV
  const exportCSV = () => {
    const headers = [
      "Timestamp (UTC)",
      "User",
      "Action",
      "Details",
      "IP Address",
      "Role",
    ];
    const csvContent = [
      headers.join(","),
      ...filteredLogs.map((log) =>
        [
          formatTimestamp(log.timestamp),
          log.user || "System",
          formatActionName(log.action),
          `"${log.details.replace(/"/g, '""')}"`,
          log.ip_address,
          log.role || "User",
        ].join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `audit_logs_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
  };

  return (
    <div className="audit-logs-container">
      {/* Filter Panel */}
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          gap: 2,
          mb: 2,
          alignItems: "flex-end",
        }}
      >
        <TextField
          label="Start Date"
          type="datetime-local"
          value={filters.startDate}
          onChange={(e) =>
            setFilters({ ...filters, startDate: e.target.value })
          }
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <CalendarIcon />
              </InputAdornment>
            ),
          }}
          sx={{ minWidth: 200, flex: 1 }}
        />
        <TextField
          label="End Date"
          type="datetime-local"
          value={filters.endDate}
          onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <CalendarIcon />
              </InputAdornment>
            ),
          }}
          sx={{ minWidth: 200, flex: 1 }}
        />
        <Select
          value={filters.action}
          onChange={(e) => setFilters({ ...filters, action: e.target.value })}
          label="Action"
          displayEmpty
          fullWidth
          sx={{
            minWidth: 220,
            flex: 2,
            background: "#23243a",
            borderRadius: 1,
          }}
          inputProps={{ "aria-label": "Action" }}
        >
          <MenuItem value="">All Actions</MenuItem>
          {ACTION_TYPES.map((action) => (
            <MenuItem key={action} value={action}>
              {formatActionName(action)}
            </MenuItem>
          ))}
        </Select>
        <TextField
          label="Search"
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          fullWidth
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon />
              </InputAdornment>
            ),
          }}
          sx={{ minWidth: 220, flex: 2 }}
        />
        <IconButton
          onClick={exportCSV}
          color="primary"
          sx={{
            ml: { xs: 0, md: 1 },
            mb: { xs: 1, md: 0 },
            alignSelf: { xs: "flex-end", md: "center" },
            background: "#03dac6",
            borderRadius: 2,
            p: 1.2,
            boxShadow: 2,
            "&:hover": { background: "#01a299" },
          }}
          title="Export as CSV"
          aria-label="Export as CSV"
        >
          <FileIcon sx={{ color: "#1a1a2e" }} />
        </IconButton>
      </Box>

      {/* Audit Logs Table */}
      <Box sx={{ overflowX: "auto", mb: 2 }}>
        <table className="audit-logs-table">
          <thead>
            <tr>
              <th
                onClick={() => handleSort("timestamp")}
                sx={{ position: "sticky", top: 0, zIndex: 1, boxShadow: 1 }}
              >
                Timestamp (UTC){" "}
                {sortBy === "timestamp"
                  ? sortOrder === "asc"
                    ? "▲"
                    : "▼"
                  : ""}
              </th>
              <th
                onClick={() => handleSort("user")}
                sx={{ position: "sticky", top: 0, zIndex: 1, boxShadow: 1 }}
              >
                User{" "}
                {sortBy === "user" ? (sortOrder === "asc" ? "▲" : "▼") : ""}
              </th>
              <th
                onClick={() => handleSort("action")}
                sx={{ position: "sticky", top: 0, zIndex: 1, boxShadow: 1 }}
              >
                Action{" "}
                {sortBy === "action" ? (sortOrder === "asc" ? "▲" : "▼") : ""}
              </th>
              <th sx={{ position: "sticky", top: 0, zIndex: 1, boxShadow: 1 }}>
                Details
              </th>
              <th
                onClick={() => handleSort("ip_address")}
                sx={{ position: "sticky", top: 0, zIndex: 1, boxShadow: 1 }}
              >
                IP Address{" "}
                {sortBy === "ip_address"
                  ? sortOrder === "asc"
                    ? "▲"
                    : "▼"
                  : ""}
              </th>
              <th sx={{ position: "sticky", top: 0, zIndex: 1, boxShadow: 1 }}>
                Role
              </th>
            </tr>
          </thead>
          <tbody>
            {paginatedLogs.length === 0 ? (
              <tr>
                <td colSpan={6} className="no-data">
                  No audit logs found matching current criteria.
                </td>
              </tr>
            ) : (
              paginatedLogs.map((log) => {
                const { color } = getActionBadgeProps(log.action);
                return (
                  <Fade in timeout={500} key={log.id}>
                    <tr
                      onClick={() => setSelectedLog(log)}
                      className="log-row"
                      sx={{
                        "&:hover": {
                          backgroundColor: "rgba(0, 0, 0, 0.04)",
                          boxShadow: 2,
                        },
                      }}
                    >
                      <td className="timestamp">
                        {formatTimestamp(log.timestamp)}
                      </td>
                      <td>{log.user || "System"}</td>
                      <td>
                        <span className={`action-badge ${color}`}>
                          {log.action === "LOGIN" && (
                            <LoginIcon sx={{ mr: 0.5 }} />
                          )}
                          {log.action === "LOGOUT" && (
                            <LogoutIcon sx={{ mr: 0.5 }} />
                          )}
                          {formatActionName(log.action)}
                        </span>
                      </td>
                      <td>{formatDetails(log)}</td>
                      <td>{log.ip_address}</td>
                      <td>{log.role || "User"}</td>
                    </tr>
                  </Fade>
                );
              })
            )}
          </tbody>
        </table>
      </Box>

      {/* Pagination */}
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          mt: 4,
          gap: 2,
        }}
      >
        <MuiButton
          variant="outlined"
          color="primary"
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          disabled={page === 1}
          startIcon={<ArrowBackIcon />}
          sx={{ borderRadius: 3, fontWeight: 700, px: 2, minWidth: 110 }}
        >
          Previous
        </MuiButton>
        <Box
          sx={{
            mx: 2,
            fontWeight: 600,
            color: "#fff",
            fontSize: "1.1rem",
            letterSpacing: 0.5,
          }}
        >
          Page {page} of {Math.ceil(filteredLogs.length / PAGE_SIZE) || 1}
        </Box>
        <MuiButton
          variant="outlined"
          color="primary"
          onClick={() =>
            setPage((p) =>
              p < Math.ceil(filteredLogs.length / PAGE_SIZE) ? p + 1 : p
            )
          }
          disabled={page >= Math.ceil(filteredLogs.length / PAGE_SIZE)}
          endIcon={<ArrowForwardIcon />}
          sx={{ borderRadius: 3, fontWeight: 700, px: 2, minWidth: 90 }}
        >
          Next
        </MuiButton>
      </Box>

      {/* Detail Modal */}
      {selectedLog && (
        <Dialog
          open={!!selectedLog}
          onClose={() => setSelectedLog(null)}
          PaperProps={{ sx: { borderRadius: 2, boxShadow: 6 } }}
          TransitionComponent={Fade}
        >
          <DialogTitle
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <h3>Log Details</h3>
            <IconButton
              onClick={() => setSelectedLog(null)}
              sx={{ color: "gray" }}
            >
              <CloseIcon />
            </IconButton>
          </DialogTitle>
          <DialogContent dividers>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
              <p>
                <strong>Timestamp:</strong>{" "}
                {formatTimestamp(selectedLog.timestamp)}
              </p>
              <p>
                <strong>User:</strong> {selectedLog.user || "System"}
              </p>
              <p>
                <strong>Action:</strong> {formatActionName(selectedLog.action)}
              </p>
              <p>
                <strong>Details:</strong> {selectedLog.details}
              </p>
              <p>
                <strong>IP Address:</strong> {selectedLog.ip_address}
              </p>
              <p>
                <strong>Role:</strong> {selectedLog.role || "User"}
              </p>
            </Box>
          </DialogContent>
          <DialogActions>
            <MuiButton onClick={() => setSelectedLog(null)} color="primary">
              Close
            </MuiButton>
          </DialogActions>
        </Dialog>
      )}
    </div>
  );
};

export default AuditLogs;
