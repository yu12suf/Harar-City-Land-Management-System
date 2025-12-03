import React, { useState, useEffect } from "react";
import {
  Box,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Alert,
  Collapse,
  Chip,
  IconButton,
  Tooltip,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Card,
  CardContent,
  Grid,
  TextField,
  InputAdornment,
  Divider,
  Badge,
} from "@mui/material";
import {
  CheckCircle as CheckCircleIcon,
  Send as SendIcon,
  Schedule as ScheduleIcon,
  Warning as WarningIcon,
  Refresh as RefreshIcon,
  Person as PersonIcon,
  Business as BusinessIcon,
  Search as SearchIcon,
  FilterList as FilterListIcon,
  Clear as ClearIcon,
  WarningAmber as WarningAmberIcon,
  Notes as NotesIcon,
  Cancel as CancelIcon,
} from "@mui/icons-material";
import workflowService from "../../services/workflowService";
import departmentService from "../../services/departmentService";
import authService from "../../services/authService";
import "./EditorQueuePage.css";
import axiosInstance from "../../utils/axiosInstance";

// Helper to format duration in minutes as 'X minutes' or 'Yh Zm'
function formatDuration(minutes) {
  if (minutes == null || isNaN(minutes)) return "N/A";
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"}`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h${m > 0 ? ` ${m}m` : ""}`;
}

const EditorQueuePage = () => {
  const [assignedFiles, setAssignedFiles] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [activeTab, setActiveTab] = useState("queue");
  const [userHistory, setUserHistory] = useState([]);

  // Return modal
  const [showReturnModal, setShowReturnModal] = useState(false);
  const [returnReason, setReturnReason] = useState("");

  // Reject modal
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  // Filter state for assigned files
  const [fileFilters, setFileFilters] = useState({
    search: "",
    overdue: "ALL",
  });

  // Filter state for history
  const [historyFilters, setHistoryFilters] = useState({
    action: "ALL",
    search: "",
    dateRange: "ALL",
  });

  const [showNotesDialog, setShowNotesDialog] = useState(false);
  const [notesDialogContent, setNotesDialogContent] = useState({
    note: "",
    sender: "",
    timestamp: "",
  });
  const [notesDialogLoading, setNotesDialogLoading] = useState(false);

  // Overdue files
  const [overdueFiles, setOverdueFiles] = useState([]);
  const [overdueLoading, setOverdueLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [filesData, historyData, overdueData] = await Promise.all([
        workflowService.getMyAssignedFiles(),
        workflowService.getUserWorkflowHistory(),
        workflowService.getOverdueFiles(),
      ]);

      console.log("EditorQueuePage - Fetched data:", {
        filesData: filesData.length,
        historyData: historyData.audit_logs?.length || 0,
        overdueData: overdueData.overdue_files?.length || 0,
        overdueFiles: overdueData.overdue_files || [],
      });

      setAssignedFiles(filesData);
      setUserHistory(historyData.audit_logs || []);

      // Set overdue files
      setOverdueFiles(overdueData.overdue_files || []);

      // Create a set of overdue file IDs for quick lookup
      const overdueFileIds = new Set(
        (overdueData.overdue_files || []).map((f) => f.id)
      );

      // Update assigned files with overdue status
      const updatedFiles = filesData.map((file) => ({
        ...file,
        is_overdue: overdueFileIds.has(file.id),
      }));
      setAssignedFiles(updatedFiles);

      console.log(
        "EditorQueuePage - Current user ID:",
        authService.getCurrentUserId()
      );
      console.log(
        "EditorQueuePage - Overdue files for current user:",
        (overdueData.overdue_files || []).filter(
          (f) =>
            f.current_editor &&
            f.current_editor.toString() === authService.getCurrentUserId()
        )
      );
    } catch (error) {
      console.error("Failed to fetch data:", error);
      setErrorMessage("Could not load assigned files. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptFile = async (fileId) => {
    setProcessing(true);
    try {
      await workflowService.acceptFile(fileId);
      setMessage("File accepted successfully!");
      fetchData();
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleRejectFile = async (fileId) => {
    setSelectedFile(assignedFiles.find((f) => f.id === fileId));
    setRejectReason("");
    setShowRejectModal(true);
  };

  const handleConfirmReject = async () => {
    if (!rejectReason.trim()) {
      setErrorMessage("Reason is required for rejecting files.");
      return;
    }

    setProcessing(true);
    try {
      await workflowService.rejectFile(selectedFile.id, rejectReason);
      setMessage("File rejected successfully!");
      setShowRejectModal(false);
      setSelectedFile(null);
      setRejectReason("");
      fetchData();
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleReturnFile = async (fileId) => {
    setSelectedFile(assignedFiles.find((f) => f.id === fileId));
    setReturnReason("");
    setShowReturnModal(true);
  };

  const handleConfirmReturn = async () => {
    if (!returnReason.trim()) {
      setErrorMessage("Reason is required for returning files.");
      return;
    }

    setProcessing(true);
    try {
      await workflowService.returnFile(selectedFile.id, returnReason);
      setMessage("File returned successfully!");
      setShowReturnModal(false);
      setSelectedFile(null);
      setReturnReason("");
      fetchData();
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setProcessing(false);
    }
  };

  const getStatusChip = (status, isOverdue) => {
    const statusConfig = {
      DISPATCHED: {
        color: isOverdue ? "error" : "warning",
        icon: isOverdue ? <WarningIcon /> : <SendIcon />,
      },
      WITH_EDITOR: {
        color: isOverdue ? "error" : "info",
        icon: isOverdue ? <WarningIcon /> : <ScheduleIcon />,
      },
    };

    const config = statusConfig[status] || { color: "default", icon: null };

    return (
      <Chip
        icon={config.icon}
        label={`${status.replace("_", " ")}${isOverdue ? " (OVERDUE)" : ""}`}
        color={config.color}
        variant="outlined"
        size="small"
      />
    );
  };

  const getOverdueHours = (dispatchedAt) => {
    if (!dispatchedAt) return 0;
    const now = new Date();
    const dispatched = new Date(dispatchedAt);
    const diffMinutes = Math.floor((now - dispatched) / (1000 * 60));
    return Math.max(0, diffMinutes - 2880); // 48 hours = 2880 minutes
  };

  const getOverdueHoursForDisplay = (dispatchedAt) => {
    if (!dispatchedAt) return 0;
    const now = new Date();
    const dispatched = new Date(dispatchedAt);
    const diffMinutes = Math.floor((now - dispatched) / (1000 * 60));
    return diffMinutes; // Return total minutes since dispatch
  };

  const getOverdueSeverity = (overdueMinutes) => {
    if (overdueMinutes <= 1440) return "warning"; // 24 hours = 1440 minutes
    if (overdueMinutes <= 4320) return "error"; // 72 hours = 4320 minutes
    return "error"; // Critical for anything over 72 hours
  };

  const getOverdueLabel = (totalMinutes, overdueMinutes) => {
    if (overdueMinutes === 0) return formatDuration(totalMinutes);
    if (overdueMinutes < 1440)
      return `${formatDuration(totalMinutes)} (${formatDuration(
        overdueMinutes
      )} overdue)`;
    if (overdueMinutes < 4320)
      return `${formatDuration(totalMinutes)} (${formatDuration(
        overdueMinutes
      )} overdue)`;
    return `${formatDuration(totalMinutes)} (${formatDuration(
      overdueMinutes
    )} overdue - Critical)`;
  };

  // Filter functions
  const getFilteredFiles = () => {
    return assignedFiles.filter((file) => {
      // Only show dispatched files in queue tab
      if (file.status !== "DISPATCHED") {
        return false;
      }

      // Overdue filter
      if (fileFilters.overdue === "OVERDUE" && !file.is_overdue) {
        return false;
      }
      if (fileFilters.overdue === "ON_TIME" && file.is_overdue) {
        return false;
      }

      // Search filter
      if (fileFilters.search) {
        const searchTerm = fileFilters.search.toLowerCase();
        const searchableFields = [
          file.UPIN,
          file.PropertyOwnerName,
          file.ServiceOfEstate,
          file.current_department_name,
        ]
          .join(" ")
          .toLowerCase();

        if (!searchableFields.includes(searchTerm)) {
          return false;
        }
      }

      return true;
    });
  };

  const getFilteredAcceptedFiles = () => {
    return assignedFiles.filter((file) => {
      // Only show accepted files (WITH_EDITOR status)
      if (file.status !== "WITH_EDITOR") {
        return false;
      }

      // Overdue filter
      if (fileFilters.overdue === "OVERDUE" && !file.is_overdue) {
        return false;
      }
      if (fileFilters.overdue === "ON_TIME" && file.is_overdue) {
        return false;
      }

      // Search filter
      if (fileFilters.search) {
        const searchTerm = fileFilters.search.toLowerCase();
        const searchableFields = [
          file.UPIN,
          file.PropertyOwnerName,
          file.ServiceOfEstate,
          file.current_department_name,
        ]
          .join(" ")
          .toLowerCase();

        if (!searchableFields.includes(searchTerm)) {
          return false;
        }
      }

      return true;
    });
  };

  const getFilteredHistory = () => {
    return userHistory.filter((history) => {
      // Action filter
      if (
        historyFilters.action !== "ALL" &&
        history.action !== historyFilters.action
      ) {
        return false;
      }

      // Search filter
      if (historyFilters.search) {
        const searchTerm = historyFilters.search.toLowerCase();
        const searchableFields = [history.action, history.details]
          .join(" ")
          .toLowerCase();

        if (!searchableFields.includes(searchTerm)) {
          return false;
        }
      }

      // Date range filter
      if (historyFilters.dateRange !== "ALL") {
        const historyDate = new Date(history.timestamp);
        const now = new Date();
        const diffDays = Math.floor(
          (now - historyDate) / (1000 * 60 * 60 * 24)
        );

        switch (historyFilters.dateRange) {
          case "TODAY":
            return diffDays === 0;
          case "WEEK":
            return diffDays <= 7;
          case "MONTH":
            return diffDays <= 30;
          default:
            return true;
        }
      }

      return true;
    });
  };

  const clearFileFilters = () => {
    setFileFilters({
      search: "",
      overdue: "ALL",
    });
  };

  const clearHistoryFilters = () => {
    setHistoryFilters({
      action: "ALL",
      search: "",
      dateRange: "ALL",
    });
  };

  const getUniqueDepartments = () => {
    const departments = assignedFiles
      .map((file) => file.current_department_name)
      .filter(Boolean);
    return [...new Set(departments)];
  };

  const getUniqueActions = () => {
    const actions = userHistory
      .map((history) => history.action)
      .filter(Boolean);
    return [...new Set(actions)];
  };

  // Helper to open notes dialog
  const handleShowNotes = async (file) => {
    setNotesDialogLoading(true);
    setShowNotesDialog(true);
    try {
      const response = await axiosInstance.get(
        `/records/${file.UPIN}/holder-history/`
      );
      const holders = response.data;
      // Find the most recent checked_out holder
      const checkedOutHolder = holders.find((h) => h.status === "checked_out");
      let note = "";
      let sender = "";
      let timestamp = "";
      if (checkedOutHolder && checkedOutHolder.reason) {
        // Parse after 'CHECKOUT:' if present
        const match = checkedOutHolder.reason.match(/CHECKOUT:(.*?)(\||$)/);
        note = match ? match[1].trim() : checkedOutHolder.reason;
        sender =
          checkedOutHolder.user_full_name ||
          checkedOutHolder.user ||
          "File Operator";
        timestamp = checkedOutHolder.checked_out_at;
      }
      setNotesDialogContent({ note, sender, timestamp });
    } catch (e) {
      setNotesDialogContent({ note: "", sender: "", timestamp: "" });
    } finally {
      setNotesDialogLoading(false);
    }
  };

  if (loading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="400px"
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        p: { xs: 1, md: 3 },
        background: "linear-gradient(135deg, #181c2a 0%, #23243a 100%)",
        borderRadius: 3,
        minHeight: "100vh",
        fontFamily: "Poppins, Inter, sans-serif",
      }}
    >
      {/* Remove the 'My Assigned Files' header */}
      {/* Modern Tab Navigation in a Card */}
      <Paper
        elevation={3}
        sx={{
          mb: 4,
          p: 2,
          borderRadius: 3,
          background: "linear-gradient(90deg, #23243a 0%, #181c2a 100%)",
          boxShadow: "0 4px 24px rgba(0,0,0,0.18)",
        }}
      >
        <Box
          sx={{
            display: "flex",
            gap: 2,
            flexWrap: "wrap",
            justifyContent: "flex-start",
          }}
        >
          <Button
            variant={activeTab === "queue" ? "contained" : "outlined"}
            onClick={() => setActiveTab("queue")}
            sx={{
              fontWeight: 700,
              fontSize: "1.08rem",
              borderRadius: 2,
              px: 3,
              boxShadow: activeTab === "queue" ? 2 : 0,
            }}
          >
            <Badge
              badgeContent={
                assignedFiles.filter((f) => f.status === "DISPATCHED").length
              }
              color="info"
              max={99}
              sx={{
                "& .MuiBadge-badge": {
                  fontWeight: 700,
                  fontSize: "1em",
                  minWidth: 22,
                  height: 22,
                },
              }}
            >
              My Queue
            </Badge>
          </Button>
          <Button
            variant={activeTab === "accepted" ? "contained" : "outlined"}
            onClick={() => setActiveTab("accepted")}
            sx={{
              fontWeight: 700,
              fontSize: "1.08rem",
              borderRadius: 2,
              px: 3,
              boxShadow: activeTab === "accepted" ? 2 : 0,
            }}
          >
            <Badge
              badgeContent={
                assignedFiles.filter((f) => f.status === "WITH_EDITOR").length
              }
              color="success"
              max={99}
              sx={{
                "& .MuiBadge-badge": {
                  fontWeight: 700,
                  fontSize: "1em",
                  minWidth: 22,
                  height: 22,
                },
              }}
            >
              Accepted Files
            </Badge>
          </Button>
          <Button
            variant={activeTab === "overdue" ? "contained" : "outlined"}
            onClick={() => setActiveTab("overdue")}
            sx={{
              fontWeight: 700,
              fontSize: "1.08rem",
              borderRadius: 2,
              px: 3,
              boxShadow: activeTab === "overdue" ? 2 : 0,
            }}
          >
            <Badge
              badgeContent={assignedFiles.filter((f) => f.is_overdue).length}
              color="error"
              max={99}
              sx={{
                "& .MuiBadge-badge": {
                  fontWeight: 700,
                  fontSize: "1em",
                  minWidth: 22,
                  height: 22,
                },
              }}
            >
              Overdue
            </Badge>
          </Button>
          <Button
            variant={activeTab === "history" ? "contained" : "outlined"}
            onClick={() => setActiveTab("history")}
            sx={{
              fontWeight: 700,
              fontSize: "1.08rem",
              borderRadius: 2,
              px: 3,
              boxShadow: activeTab === "history" ? 2 : 0,
            }}
          >
            My History
          </Button>
        </Box>
      </Paper>

      {activeTab === "queue" && (
        <>
          <Collapse in={!!message}>
            <Alert
              severity="success"
              onClose={() => setMessage("")}
              sx={{ mb: 2 }}
            >
              {message}
            </Alert>
          </Collapse>
          <Collapse in={!!errorMessage}>
            <Alert
              severity="error"
              onClose={() => setErrorMessage("")}
              sx={{ mb: 2 }}
            >
              {errorMessage}
            </Alert>
          </Collapse>

          {/* Main Queue Table Header with Notification */}
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
            <ScheduleIcon sx={{ color: "#1976d2", fontSize: 24 }} />
            <Typography
              variant="h6"
              sx={{
                color: "#222",
                fontWeight: 700,
                fontSize: "1.15rem",
                mr: 1,
              }}
            >
              My Queue - Pending Acceptance
            </Typography>
            <Badge
              badgeContent={
                assignedFiles.filter((f) => f.status === "DISPATCHED").length
              }
              color="info"
              max={99}
              sx={{
                ml: 1.5,
                "& .MuiBadge-badge": {
                  fontWeight: 700,
                  fontSize: "1em",
                  minWidth: 22,
                  height: 22,
                },
              }}
            />
          </Box>

          {/* Summary Cards */}
          <Grid container spacing={3} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Pending Acceptance
                  </Typography>
                  <Typography variant="h4" color="warning.main">
                    {
                      assignedFiles.filter((f) => f.status === "DISPATCHED")
                        .length
                    }
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Overdue in Queue
                  </Typography>
                  <Typography variant="h4" color="error.main">
                    {
                      assignedFiles.filter(
                        (f) => f.status === "DISPATCHED" && f.is_overdue
                      ).length
                    }
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    On Time in Queue
                  </Typography>
                  <Typography variant="h4" color="success.main">
                    {
                      assignedFiles.filter(
                        (f) => f.status === "DISPATCHED" && !f.is_overdue
                      ).length
                    }
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Total Accepted
                  </Typography>
                  <Typography variant="h4" color="info.main">
                    {
                      assignedFiles.filter((f) => f.status === "WITH_EDITOR")
                        .length
                    }
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Filter Section */}
          <Paper sx={{ p: 2, mb: 3, borderRadius: 2 }}>
            <Box display="flex" alignItems="center" mb={2}>
              <FilterListIcon sx={{ mr: 1, color: "primary.main" }} />
              <Typography variant="h6" fontWeight="bold">
                Filters
              </Typography>
            </Box>

            <Grid container spacing={2} alignItems="center">
              {/* Search Filter */}
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search files..."
                  value={fileFilters.search}
                  onChange={(e) =>
                    setFileFilters((prev) => ({
                      ...prev,
                      search: e.target.value,
                    }))
                  }
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>

              {/* Overdue Filter */}
              <Grid item xs={12} sm={6} md={4}>
                <FormControl fullWidth size="small">
                  <InputLabel>Overdue</InputLabel>
                  <Select
                    value={fileFilters.overdue}
                    onChange={(e) =>
                      setFileFilters((prev) => ({
                        ...prev,
                        overdue: e.target.value,
                      }))
                    }
                    label="Overdue"
                  >
                    <MenuItem value="ALL">All Files</MenuItem>
                    <MenuItem value="OVERDUE">Overdue Only</MenuItem>
                    <MenuItem value="ON_TIME">On Time Only</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              {/* Clear Filters */}
              <Grid item xs={12} sm={6} md={4}>
                <Button
                  variant="outlined"
                  startIcon={<ClearIcon />}
                  onClick={clearFileFilters}
                  fullWidth
                >
                  Clear Filters
                </Button>
              </Grid>
            </Grid>

            {/* Results Count */}
            <Box
              mt={2}
              display="flex"
              justifyContent="space-between"
              alignItems="center"
            >
              <Typography variant="body2" color="text.secondary">
                Showing {getFilteredFiles().length} of{" "}
                {assignedFiles.filter((f) => f.status === "DISPATCHED").length}{" "}
                pending files
              </Typography>
            </Box>
          </Paper>

          {/* Files Table */}
          <Paper sx={{ borderRadius: 3 }}>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>
                      <b>UPIN</b>
                    </TableCell>
                    <TableCell>
                      <b>Property Owner</b>
                    </TableCell>
                    <TableCell>
                      <b>Service of Estate</b>
                    </TableCell>
                    <TableCell>
                      <b>Department</b>
                    </TableCell>
                    <TableCell align="center">
                      <b>Status</b>
                    </TableCell>
                    <TableCell>
                      <b>Dispatched Date</b>
                    </TableCell>
                    <TableCell>
                      <b>Time Since Dispatch</b>
                    </TableCell>
                    <TableCell align="center">
                      <b>Notes</b>
                    </TableCell>
                    <TableCell align="center">
                      <b>Actions</b>
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {getFilteredFiles().map((file) => {
                    const isOverdue = file.is_overdue;
                    const overdueMinutes = getOverdueHours(file.dispatched_at);

                    return (
                      <TableRow key={file.id} hover>
                        <TableCell>{file.UPIN}</TableCell>
                        <TableCell>{file.PropertyOwnerName}</TableCell>
                        <TableCell>{file.ServiceOfEstate}</TableCell>
                        <TableCell>
                          <Box
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              gap: 1,
                            }}
                          >
                            <BusinessIcon fontSize="small" color="action" />
                            {file.current_department_name || "Unknown"}
                          </Box>
                        </TableCell>
                        <TableCell align="center">
                          {getStatusChip(file.status, isOverdue)}
                        </TableCell>
                        <TableCell>
                          {file.dispatched_at
                            ? new Date(file.dispatched_at).toLocaleDateString()
                            : "N/A"}
                        </TableCell>
                        <TableCell>
                          {file.dispatched_at ? (
                            <Chip
                              label={formatDuration(
                                getOverdueHoursForDisplay(file.dispatched_at)
                              )}
                              color={isOverdue ? "error" : "success"}
                              size="small"
                              variant={isOverdue ? "filled" : "outlined"}
                            />
                          ) : (
                            <Chip
                              label="N/A"
                              color="default"
                              size="small"
                              variant="outlined"
                            />
                          )}
                        </TableCell>
                        <TableCell align="center">
                          <Tooltip title="View Notes">
                            <IconButton
                              color="primary"
                              onClick={() => handleShowNotes(file)}
                            >
                              <NotesIcon />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                        <TableCell align="center">
                          <Box
                            sx={{
                              display: "flex",
                              gap: 1,
                              justifyContent: "center",
                            }}
                          >
                            <Tooltip title="Accept File">
                              <span>
                                <Button
                                  variant="contained"
                                  color="success"
                                  size="small"
                                  startIcon={<CheckCircleIcon />}
                                  onClick={() => handleAcceptFile(file.id)}
                                  disabled={processing}
                                  sx={{ minWidth: 100 }}
                                >
                                  {processing ? (
                                    <CircularProgress
                                      size={18}
                                      color="inherit"
                                    />
                                  ) : (
                                    "Accept"
                                  )}
                                </Button>
                              </span>
                            </Tooltip>
                            <Tooltip title="Reject File">
                              <span>
                                <Button
                                  variant="contained"
                                  color="error"
                                  size="small"
                                  startIcon={<CancelIcon />}
                                  onClick={() => handleRejectFile(file.id)}
                                  disabled={processing}
                                  sx={{ minWidth: 100 }}
                                >
                                  {processing ? (
                                    <CircularProgress
                                      size={18}
                                      color="inherit"
                                    />
                                  ) : (
                                    "Reject"
                                  )}
                                </Button>
                              </span>
                            </Tooltip>
                          </Box>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {getFilteredFiles().length === 0 && (
                    <TableRow>
                      <TableCell colSpan={8} align="center">
                        <Typography variant="body2" color="textSecondary">
                          {assignedFiles.filter(
                            (f) => f.status === "DISPATCHED"
                          ).length === 0
                            ? "No files pending acceptance"
                            : "No pending files match the current filters"}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>

          {/* Refresh Button */}
          <Box sx={{ mt: 2, textAlign: "center" }}>
            <Tooltip title="Refresh Files">
              <IconButton onClick={fetchData} color="primary" size="large">
                <RefreshIcon />
              </IconButton>
            </Tooltip>
          </Box>
        </>
      )}

      {activeTab === "accepted" && (
        <>
          <Collapse in={!!message}>
            <Alert
              severity="success"
              onClose={() => setMessage("")}
              sx={{ mb: 2 }}
            >
              {message}
            </Alert>
          </Collapse>
          <Collapse in={!!errorMessage}>
            <Alert
              severity="error"
              onClose={() => setErrorMessage("")}
              sx={{ mb: 2 }}
            >
              {errorMessage}
            </Alert>
          </Collapse>

          {/* Accepted Files Header */}
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
            <CheckCircleIcon sx={{ color: "#4caf50", fontSize: 24 }} />
            <Typography
              variant="h6"
              sx={{
                color: "#222",
                fontWeight: 700,
                fontSize: "1.15rem",
                mr: 1,
              }}
            >
              Accepted Files - In Progress
            </Typography>
            <Badge
              badgeContent={
                assignedFiles.filter((f) => f.status === "WITH_EDITOR").length
              }
              color="success"
              max={99}
              sx={{
                ml: 1.5,
                "& .MuiBadge-badge": {
                  fontWeight: 700,
                  fontSize: "1em",
                  minWidth: 22,
                  height: 22,
                },
              }}
            />
          </Box>

          {/* Summary Cards for Accepted Files */}
          <Grid container spacing={3} sx={{ mb: 3 }}>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Total Accepted
                  </Typography>
                  <Typography variant="h4" color="success.main">
                    {
                      assignedFiles.filter((f) => f.status === "WITH_EDITOR")
                        .length
                    }
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Overdue Files
                  </Typography>
                  <Typography variant="h4" color="error.main">
                    {
                      assignedFiles.filter(
                        (f) => f.status === "WITH_EDITOR" && f.is_overdue
                      ).length
                    }
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    On Time Files
                  </Typography>
                  <Typography variant="h4" color="success.main">
                    {
                      assignedFiles.filter(
                        (f) => f.status === "WITH_EDITOR" && !f.is_overdue
                      ).length
                    }
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Avg Processing Time
                  </Typography>
                  <Typography variant="h4" color="info.main">
                    {(() => {
                      const acceptedFiles = assignedFiles.filter(
                        (f) => f.status === "WITH_EDITOR" && f.dispatched_at
                      );
                      if (acceptedFiles.length === 0) return "N/A";
                      const avgTime =
                        acceptedFiles.reduce((acc, file) => {
                          const dispatchedDate = new Date(file.dispatched_at);
                          const now = new Date();
                          return (
                            acc +
                            Math.floor((now - dispatchedDate) / (1000 * 60))
                          );
                        }, 0) / acceptedFiles.length;
                      return formatDuration(Math.round(avgTime));
                    })()}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Filter Section for Accepted Files */}
          <Paper sx={{ p: 2, mb: 3, borderRadius: 2 }}>
            <Box display="flex" alignItems="center" mb={2}>
              <FilterListIcon sx={{ mr: 1, color: "primary.main" }} />
              <Typography variant="h6" fontWeight="bold">
                Filters
              </Typography>
            </Box>

            <Grid container spacing={2} alignItems="center">
              {/* Search Filter */}
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search accepted files..."
                  value={fileFilters.search}
                  onChange={(e) =>
                    setFileFilters((prev) => ({
                      ...prev,
                      search: e.target.value,
                    }))
                  }
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>

              {/* Overdue Filter */}
              <Grid item xs={12} sm={6} md={4}>
                <FormControl fullWidth size="small">
                  <InputLabel>Overdue Status</InputLabel>
                  <Select
                    value={fileFilters.overdue}
                    onChange={(e) =>
                      setFileFilters((prev) => ({
                        ...prev,
                        overdue: e.target.value,
                      }))
                    }
                    label="Overdue Status"
                  >
                    <MenuItem value="ALL">All Files</MenuItem>
                    <MenuItem value="OVERDUE">Overdue Only</MenuItem>
                    <MenuItem value="ON_TIME">On Time Only</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              {/* Clear Filters */}
              <Grid item xs={12} sm={6} md={4}>
                <Button
                  variant="outlined"
                  startIcon={<ClearIcon />}
                  onClick={clearFileFilters}
                  fullWidth
                >
                  Clear Filters
                </Button>
              </Grid>
            </Grid>

            {/* Results Count */}
            <Box
              mt={2}
              display="flex"
              justifyContent="space-between"
              alignItems="center"
            >
              <Typography variant="body2" color="text.secondary">
                Showing {getFilteredAcceptedFiles().length} of{" "}
                {assignedFiles.filter((f) => f.status === "WITH_EDITOR").length}{" "}
                accepted files
              </Typography>
            </Box>
          </Paper>

          {/* Accepted Files Table */}
          <Paper sx={{ borderRadius: 3 }}>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>
                      <b>UPIN</b>
                    </TableCell>
                    <TableCell>
                      <b>Property Owner</b>
                    </TableCell>
                    <TableCell>
                      <b>Service of Estate</b>
                    </TableCell>
                    <TableCell>
                      <b>Department</b>
                    </TableCell>
                    <TableCell align="center">
                      <b>Status</b>
                    </TableCell>
                    <TableCell>
                      <b>Accepted</b>
                    </TableCell>
                    <TableCell>
                      <b>Time with Editor</b>
                    </TableCell>
                    <TableCell align="center">
                      <b>Notes</b>
                    </TableCell>
                    <TableCell align="center">
                      <b>Actions</b>
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {getFilteredAcceptedFiles().map((file) => {
                    const isOverdue = file.is_overdue;
                    const overdueMinutes = getOverdueHours(file.dispatched_at);

                    return (
                      <TableRow key={file.id} hover>
                        <TableCell>{file.UPIN}</TableCell>
                        <TableCell>{file.PropertyOwnerName}</TableCell>
                        <TableCell>{file.ServiceOfEstate}</TableCell>
                        <TableCell>
                          <Box
                            sx={{
                              display: "flex",
                              alignItems: "center",
                              gap: 1,
                            }}
                          >
                            <BusinessIcon fontSize="small" color="action" />
                            {file.current_department_name || "Unknown"}
                          </Box>
                        </TableCell>
                        <TableCell align="center">
                          {getStatusChip(file.status, isOverdue)}
                        </TableCell>
                        <TableCell>
                          {file.dispatched_at
                            ? new Date(file.dispatched_at).toLocaleDateString()
                            : "N/A"}
                        </TableCell>
                        <TableCell>
                          {file.dispatched_at ? (
                            <Chip
                              label={formatDuration(
                                getOverdueHoursForDisplay(file.dispatched_at)
                              )}
                              color={isOverdue ? "error" : "success"}
                              size="small"
                              variant={isOverdue ? "filled" : "outlined"}
                            />
                          ) : (
                            <Chip
                              label="N/A"
                              color="default"
                              size="small"
                              variant="outlined"
                            />
                          )}
                        </TableCell>
                        <TableCell align="center">
                          <Tooltip title="View Notes">
                            <IconButton
                              color="primary"
                              onClick={() => handleShowNotes(file)}
                            >
                              <NotesIcon />
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                        <TableCell align="center">
                          <Tooltip title="Return to File Room">
                            <span>
                              <Button
                                variant="contained"
                                color="warning"
                                size="small"
                                startIcon={<SendIcon />}
                                onClick={() => handleReturnFile(file.id)}
                                disabled={processing}
                                sx={{ minWidth: 110 }}
                              >
                                {processing ? (
                                  <CircularProgress size={18} color="inherit" />
                                ) : (
                                  "Return"
                                )}
                              </Button>
                            </span>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                  {getFilteredAcceptedFiles().length === 0 && (
                    <TableRow>
                      <TableCell colSpan={9} align="center">
                        <Typography variant="body2" color="textSecondary">
                          {assignedFiles.filter(
                            (f) => f.status === "WITH_EDITOR"
                          ).length === 0
                            ? "No accepted files"
                            : "No accepted files match the current filters"}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>

          {/* Refresh Button */}
          <Box sx={{ mt: 2, textAlign: "center" }}>
            <Tooltip title="Refresh Files">
              <IconButton onClick={fetchData} color="primary" size="large">
                <RefreshIcon />
              </IconButton>
            </Tooltip>
          </Box>
        </>
      )}

      {activeTab === "overdue" && (
        <>
          {/* Overdue Files Header */}
          <Card
            sx={{ mb: 3, border: "2px solid #ff9800", background: "#fff8e1" }}
          >
            <CardContent>
              <Box
                sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}
              >
                <WarningAmberIcon sx={{ color: "#ff9800", fontSize: 26 }} />
                <Typography
                  variant="h6"
                  sx={{
                    color: "#222",
                    fontWeight: 700,
                    fontSize: "1.15rem",
                    mr: 1,
                  }}
                >
                  Overdue Files
                </Typography>
                <Badge
                  badgeContent={
                    assignedFiles.filter((f) => f.is_overdue).length
                  }
                  color="error"
                  max={99}
                  sx={{
                    ml: 1.5,
                    "& .MuiBadge-badge": {
                      fontWeight: 700,
                      fontSize: "1em",
                      minWidth: 22,
                      height: 22,
                    },
                  }}
                />
              </Box>
            </CardContent>
          </Card>

          {/* Overdue Files Table */}
          <Paper sx={{ borderRadius: 3 }}>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>
                      <b>UPIN</b>
                    </TableCell>
                    <TableCell>
                      <b>Property Owner</b>
                    </TableCell>
                    <TableCell>
                      <b>Service of Estate</b>
                    </TableCell>
                    <TableCell>
                      <b>Department</b>
                    </TableCell>
                    <TableCell align="center">
                      <b>Status</b>
                    </TableCell>
                    <TableCell>
                      <b>Dispatched</b>
                    </TableCell>
                    <TableCell>
                      <b>Overdue Time</b>
                    </TableCell>
                    <TableCell align="center">
                      <b>Notes</b>
                    </TableCell>
                    <TableCell align="center">
                      <b>Actions</b>
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {assignedFiles.filter((f) => f.is_overdue).length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={9} align="center">
                        <Typography variant="body2" color="textSecondary">
                          No overdue files.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    assignedFiles
                      .filter((f) => f.is_overdue)
                      .map((file) => {
                        const overdueMinutes = getOverdueHours(
                          file.dispatched_at
                        );
                        const totalMinutes = getOverdueHoursForDisplay(
                          file.dispatched_at
                        );
                        const overdueSeverity =
                          getOverdueSeverity(overdueMinutes);
                        const overdueLabel = getOverdueLabel(
                          totalMinutes,
                          overdueMinutes
                        );

                        return (
                          <TableRow key={file.id} hover>
                            <TableCell>{file.UPIN}</TableCell>
                            <TableCell>{file.PropertyOwnerName}</TableCell>
                            <TableCell>{file.ServiceOfEstate}</TableCell>
                            <TableCell>
                              <Box
                                sx={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 1,
                                }}
                              >
                                <BusinessIcon fontSize="small" color="action" />
                                {file.current_department_name || "Unknown"}
                              </Box>
                            </TableCell>
                            <TableCell align="center">
                              {getStatusChip(file.status, true)}
                            </TableCell>
                            <TableCell>
                              {file.dispatched_at
                                ? new Date(
                                    file.dispatched_at
                                  ).toLocaleDateString()
                                : "N/A"}
                            </TableCell>
                            <TableCell>
                              <Chip
                                label={overdueLabel}
                                color={overdueSeverity}
                                size="small"
                                variant="filled"
                              />
                            </TableCell>
                            <TableCell align="center">
                              <Tooltip title="View Notes">
                                <IconButton
                                  color="primary"
                                  onClick={() => handleShowNotes(file)}
                                >
                                  <NotesIcon />
                                </IconButton>
                              </Tooltip>
                            </TableCell>
                            <TableCell align="center">
                              {file.status === "DISPATCHED" && (
                                <>
                                  <Tooltip title="Accept File">
                                    <span>
                                      <Button
                                        variant="contained"
                                        color="primary"
                                        size="small"
                                        startIcon={<CheckCircleIcon />}
                                        onClick={() =>
                                          handleAcceptFile(file.id)
                                        }
                                        disabled={processing}
                                        sx={{ minWidth: 110, mr: 1 }}
                                      >
                                        {processing ? (
                                          <CircularProgress
                                            size={18}
                                            color="inherit"
                                          />
                                        ) : (
                                          "Accept"
                                        )}
                                      </Button>
                                    </span>
                                  </Tooltip>
                                  <Tooltip title="Reject File">
                                    <span>
                                      <Button
                                        variant="contained"
                                        color="error"
                                        size="small"
                                        startIcon={<CancelIcon />}
                                        onClick={() =>
                                          handleRejectFile(file.id)
                                        }
                                        disabled={processing}
                                        sx={{ minWidth: 110 }}
                                      >
                                        {processing ? (
                                          <CircularProgress
                                            size={18}
                                            color="inherit"
                                          />
                                        ) : (
                                          "Reject"
                                        )}
                                      </Button>
                                    </span>
                                  </Tooltip>
                                </>
                              )}
                              {file.status === "WITH_EDITOR" && (
                                <Tooltip title="Return to File Room">
                                  <span>
                                    <Button
                                      variant="contained"
                                      color="warning"
                                      size="small"
                                      startIcon={<SendIcon />}
                                      onClick={() => handleReturnFile(file.id)}
                                      disabled={processing}
                                      sx={{ minWidth: 110 }}
                                    >
                                      {processing ? (
                                        <CircularProgress
                                          size={18}
                                          color="inherit"
                                        />
                                      ) : (
                                        "Return"
                                      )}
                                    </Button>
                                  </span>
                                </Tooltip>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>

          {/* Summary for Overdue Files */}
          {assignedFiles.filter((f) => f.is_overdue).length > 0 && (
            <Box
              sx={{
                mt: 3,
                p: 3,
                bgcolor: "#222f40",
                borderRadius: 2,
                border: "1px solid #3a4b5d",
              }}
            >
              <Typography
                variant="subtitle1"
                fontWeight="600"
                color="#ff9800"
                gutterBottom
              >
                ⚠️ Overdue Files Summary
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={4}>
                  <Typography variant="body2" color="#b0b8c9">
                    Total Overdue:{" "}
                    <strong style={{ color: "#ffffff" }}>
                      {assignedFiles.filter((f) => f.is_overdue).length}
                    </strong>
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <Typography variant="body2" color="#b0b8c9">
                    Critical (&gt;72h):{" "}
                    <strong style={{ color: "#f44336" }}>
                      {
                        assignedFiles.filter(
                          (f) =>
                            f.is_overdue &&
                            getOverdueHours(f.dispatched_at) > 4320
                        ).length
                      }
                    </strong>
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={4}>
                  <Typography variant="body2" color="#b0b8c9">
                    Average Overdue:{" "}
                    <strong style={{ color: "#ffffff" }}>
                      {formatDuration(
                        Math.round(
                          assignedFiles
                            .filter((f) => f.is_overdue)
                            .reduce(
                              (sum, f) =>
                                sum + getOverdueHours(f.dispatched_at),
                              0
                            ) / assignedFiles.filter((f) => f.is_overdue).length
                        )
                      )}
                    </strong>
                  </Typography>
                </Grid>
              </Grid>
            </Box>
          )}
        </>
      )}

      {activeTab === "history" && (
        <>
          {/* History Filter Section */}
          <Paper sx={{ p: 2, mb: 3, borderRadius: 2 }}>
            <Box display="flex" alignItems="center" mb={2}>
              <FilterListIcon sx={{ mr: 1, color: "primary.main" }} />
              <Typography variant="h6" fontWeight="bold">
                History Filters
              </Typography>
            </Box>

            <Grid container spacing={2} alignItems="center">
              {/* Search Filter */}
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search history..."
                  value={historyFilters.search}
                  onChange={(e) =>
                    setHistoryFilters((prev) => ({
                      ...prev,
                      search: e.target.value,
                    }))
                  }
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>

              {/* Action Filter */}
              <Grid item xs={12} sm={6} md={3}>
                <FormControl fullWidth size="small">
                  <InputLabel>Action</InputLabel>
                  <Select
                    value={historyFilters.action}
                    onChange={(e) =>
                      setHistoryFilters((prev) => ({
                        ...prev,
                        action: e.target.value,
                      }))
                    }
                    label="Action"
                  >
                    <MenuItem value="ALL">All Actions</MenuItem>
                    {getUniqueActions().map((action) => (
                      <MenuItem key={action} value={action}>
                        {action.replace("_", " ")}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              {/* Date Range Filter */}
              <Grid item xs={12} sm={6} md={3}>
                <FormControl fullWidth size="small">
                  <InputLabel>Date Range</InputLabel>
                  <Select
                    value={historyFilters.dateRange}
                    onChange={(e) =>
                      setHistoryFilters((prev) => ({
                        ...prev,
                        dateRange: e.target.value,
                      }))
                    }
                    label="Date Range"
                  >
                    <MenuItem value="ALL">All Time</MenuItem>
                    <MenuItem value="TODAY">Today</MenuItem>
                    <MenuItem value="WEEK">Last 7 Days</MenuItem>
                    <MenuItem value="MONTH">Last 30 Days</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              {/* Clear Filters */}
              <Grid item xs={12} md={2}>
                <Button
                  variant="outlined"
                  startIcon={<ClearIcon />}
                  onClick={clearHistoryFilters}
                  fullWidth
                >
                  Clear Filters
                </Button>
              </Grid>
            </Grid>

            {/* Results Count */}
            <Box
              mt={2}
              display="flex"
              justifyContent="space-between"
              alignItems="center"
            >
              <Typography variant="body2" color="text.secondary">
                Showing {getFilteredHistory().length} of {userHistory.length}{" "}
                history entries
              </Typography>
            </Box>
          </Paper>

          <Paper sx={{ mt: 3 }}>
            <Typography variant="h5" fontWeight="bold" gutterBottom>
              My History
            </Typography>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>
                      <b>Date</b>
                    </TableCell>
                    <TableCell>
                      <b>Action</b>
                    </TableCell>
                    <TableCell>
                      <b>Details</b>
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {getFilteredHistory().map((history, index) => (
                    <TableRow key={index}>
                      <TableCell>
                        {new Date(history.timestamp).toLocaleString()}
                      </TableCell>
                      <TableCell>{history.action}</TableCell>
                      <TableCell>{history.details}</TableCell>
                    </TableRow>
                  ))}
                  {getFilteredHistory().length === 0 && (
                    <TableRow>
                      <TableCell colSpan={3} align="center">
                        <Typography variant="body2" color="textSecondary">
                          {userHistory.length === 0
                            ? "No history found"
                            : "No history entries match the current filters"}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </>
      )}

      {/* Global Notes Dialog - Available for all tabs */}
      <Dialog
        open={showNotesDialog}
        onClose={() => setShowNotesDialog(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>File Note</DialogTitle>
        <DialogContent>
          {notesDialogLoading ? (
            <Box
              sx={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                p: 4,
              }}
            >
              <CircularProgress />
            </Box>
          ) : notesDialogContent.note ? (
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                gap: 2,
                mt: 1,
              }}
            >
              <Box
                sx={{
                  background: "#222f40",
                  borderRadius: 2,
                  p: 2,
                  width: "100%",
                  border: "1px solid #1976d2",
                }}
              >
                <Typography
                  variant="body2"
                  sx={{ color: "#fff", fontWeight: 500 }}
                >
                  {notesDialogContent.note}
                </Typography>
              </Box>
              <Typography variant="caption" sx={{ color: "#888", mt: 0.5 }}>
                {notesDialogContent.sender} &middot;{" "}
                {notesDialogContent.timestamp
                  ? new Date(notesDialogContent.timestamp).toLocaleString()
                  : ""}
              </Typography>
            </Box>
          ) : (
            <Typography variant="body2" color="text.secondary">
              No note available for this file.
            </Typography>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowNotesDialog(false)} color="primary">
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* Global Return Modal - Available for all tabs */}
      <Dialog
        open={showReturnModal}
        onClose={() => setShowReturnModal(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Return File to File Room</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <Typography variant="body1" gutterBottom>
              Are you sure you want to return file{" "}
              <strong>{selectedFile?.UPIN}</strong> to the file room?
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              This action will mark the file as pending return and notify file
              room operators.
            </Typography>
            <TextField
              label="Reason for Return"
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
              fullWidth
              multiline
              minRows={3}
              required
              margin="normal"
              placeholder="Please provide a reason for returning this file to the file room."
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowReturnModal(false)}>Cancel</Button>
          <Button
            onClick={handleConfirmReturn}
            variant="contained"
            color="warning"
            disabled={!returnReason.trim() || processing}
          >
            {processing ? "Returning..." : "Return File"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Global Reject Modal - Available for all tabs */}
      <Dialog
        open={showRejectModal}
        onClose={() => setShowRejectModal(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Reject File</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <Typography variant="body1" gutterBottom>
              Are you sure you want to reject file{" "}
              <strong>{selectedFile?.UPIN}</strong>?
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              This action will reject the file and return it to the file room.
              File room operators will be notified.
            </Typography>
            <TextField
              label="Reason for Rejection"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              fullWidth
              multiline
              minRows={3}
              required
              margin="normal"
              placeholder="Please provide a reason for rejecting this file."
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowRejectModal(false)}>Cancel</Button>
          <Button
            onClick={handleConfirmReject}
            variant="contained"
            color="error"
            disabled={!rejectReason.trim() || processing}
          >
            {processing ? "Rejecting..." : "Reject File"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default EditorQueuePage;
