import React, { useState, useEffect } from "react";
import {
  Box,
  Typography,
  Card,
  CardContent,
  Grid,
  Alert,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  IconButton,
  Tooltip,
} from "@mui/material";
import {
  TrendingUp,
  Warning,
  History,
  CheckCircle,
  Schedule,
  Visibility,
  Cancel,
} from "@mui/icons-material";
import workflowService from "../../services/workflowService";
import authService from "../../services/authService";
import "./WorkflowDashboard.css";

const WorkflowDashboard = () => {
  const [metrics, setMetrics] = useState(null);
  const [overdueFiles, setOverdueFiles] = useState([]);
  const [workflowHistory, setWorkflowHistory] = useState([]);
  const [userHistory, setUserHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const userGroups = authService.getCurrentUserGroups();
  const isFileRoomOperator = userGroups.includes("File Tracker");
  const isEditor = userGroups.includes("Editors");
  const isAdministrator = userGroups.includes("Administrators");

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [metricsData, overdueData, historyData, userHistoryData] =
        await Promise.all([
          workflowService.getDailyEditCount(),
          workflowService.getOverdueFiles(),
          workflowService.getWorkflowHistory(),
          workflowService.getUserWorkflowHistory(),
        ]);

      setMetrics(metricsData);
      setOverdueFiles(overdueData.overdue_files || []);
      setWorkflowHistory(historyData.audit_logs || []);
      setUserHistory(userHistoryData.audit_logs || []);
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
      setError("Failed to load dashboard data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmArrival = async (log) => {
    try {
      // Extract UPIN from the audit log details
      const details = log.details;
      const upinMatch = details.match(/record ([A-Z0-9]+)/);
      if (!upinMatch) {
        setErrorMessage("Could not identify the record from the audit log.");
        return;
      }

      const upin = upinMatch[1];

      // Find the record by UPIN from the workflow history records
      let record = workflowHistory.records?.find((file) => file.UPIN === upin);

      // If not found in workflow history, try to get it from pending return files
      if (!record) {
        try {
          const pendingReturns = await workflowService.getPendingReturnFiles();
          record = pendingReturns.find((file) => file.UPIN === upin);
        } catch (error) {
          console.error("Failed to fetch pending return files:", error);
        }
      }

      if (!record) {
        setErrorMessage(
          "Record not found in workflow history or pending returns."
        );
        return;
      }

      await workflowService.confirmFileArrival(record.id);
      setMessage("File arrival confirmed successfully!");
      fetchDashboardData(); // Refresh data
    } catch (error) {
      console.error("Failed to confirm arrival:", error);
      setErrorMessage("Failed to confirm file arrival. Please try again.");
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "IN_FILE_ROOM":
        return "success";
      case "DISPATCHED":
        return "warning";
      case "WITH_EDITOR":
        return "info";
      case "PENDING_RETURN":
        return "error";
      default:
        return "default";
    }
  };

  const getActionIcon = (action) => {
    switch (action) {
      case "ACCEPTED":
        return <CheckCircle color="success" />;
      case "RETURNED":
        return <Schedule color="warning" />;
      case "REJECTED":
        return <Cancel color="error" />;
      case "CONFIRMED_ARRIVAL":
        return <CheckCircle color="success" />;
      default:
        return <Visibility />;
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
        <Typography>Loading dashboard...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ display: "flex", justifyContent: "center", width: "100%" }}>
      <Box
        className="workflow-dashboard-container"
        sx={{
          width: "100%",
          maxWidth: 1200,
          mt: 3,
          mb: 5,
          p: { xs: 2, md: 4 },
        }}
      >
        {error && (
          <Alert severity="error" onClose={() => setError("")} sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {message && (
          <Alert
            severity="success"
            onClose={() => setMessage("")}
            sx={{ mb: 2 }}
          >
            {message}
          </Alert>
        )}

        {errorMessage && (
          <Alert
            severity="error"
            onClose={() => setErrorMessage("")}
            sx={{ mb: 2 }}
          >
            {errorMessage}
          </Alert>
        )}

        {/* Tab Navigation */}
        <Box sx={{ display: "flex", justifyContent: "center", gap: 2, mb: 4 }}>
          <Button
            variant={activeTab === "overview" ? "contained" : "outlined"}
            onClick={() => setActiveTab("overview")}
            sx={{
              minWidth: 120,
              fontWeight: 700,
              fontSize: "1.05rem",
              borderRadius: 2,
            }}
          >
            Overview
          </Button>
          <Button
            variant={activeTab === "history" ? "contained" : "outlined"}
            onClick={() => setActiveTab("history")}
            sx={{
              minWidth: 160,
              fontWeight: 700,
              fontSize: "1.05rem",
              borderRadius: 2,
            }}
          >
            Workflow History
          </Button>
          <Button
            variant={activeTab === "user-history" ? "contained" : "outlined"}
            onClick={() => setActiveTab("user-history")}
            sx={{
              minWidth: 140,
              fontWeight: 700,
              fontSize: "1.05rem",
              borderRadius: 2,
            }}
          >
            My History
          </Button>
        </Box>

        {activeTab === "overview" && (
          <>
            {/* Metrics Cards */}
            <Grid
              container
              spacing={3}
              sx={{ mb: 4, justifyContent: "center" }}
            >
              <Grid item xs={12} sm={6} md={3}>
                <Card className="metric-card">
                  <CardContent>
                    <Box display="flex" alignItems="center">
                      <TrendingUp color="primary" className="metric-icon" />
                      <Box>
                        <Typography className="metric-value info">
                          {metrics?.total_edits_today || 0}
                        </Typography>
                        <Typography className="metric-title">
                          Edits Today
                        </Typography>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Card className="metric-card">
                  <CardContent>
                    <Box display="flex" alignItems="center">
                      <CheckCircle color="success" className="metric-icon" />
                      <Box>
                        <Typography className="metric-value success">
                          {metrics?.accepted_today || 0}
                        </Typography>
                        <Typography className="metric-title">
                          Accepted Today
                        </Typography>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Card className="metric-card">
                  <CardContent>
                    <Box display="flex" alignItems="center">
                      <Schedule color="warning" className="metric-icon" />
                      <Box>
                        <Typography className="metric-value warning">
                          {metrics?.returned_today || 0}
                        </Typography>
                        <Typography className="metric-title">
                          Returned Today
                        </Typography>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Card className="metric-card">
                  <CardContent>
                    <Box display="flex" alignItems="center">
                      <Warning color="error" className="metric-icon" />
                      <Box>
                        <Typography className="metric-value error">
                          {overdueFiles.length}
                        </Typography>
                        <Typography className="metric-title">
                          Overdue Files
                        </Typography>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>

            {/* Overdue Files Alert */}
            {overdueFiles.length > 0 && (
              <Alert
                severity="warning"
                sx={{
                  mb: 4,
                  fontSize: "1.1rem",
                  borderRadius: 2,
                  boxShadow: "0 2px 8px rgba(255,193,7,0.10)",
                }}
              >
                <Typography
                  variant="h6"
                  gutterBottom
                  sx={{ fontWeight: 700, color: "#856404" }}
                >
                  ⚠️ Overdue Files Alert
                </Typography>
                <Typography variant="body2" sx={{ color: "#856404" }}>
                  {overdueFiles.length} file(s) have been dispatched for more
                  than 48 hours and may be overdue.
                </Typography>
              </Alert>
            )}

            {/* Pending Return Files (for File Room Operators) */}
            {isFileRoomOperator && (
              <Card sx={{ mb: 3 }}>
                <CardContent>
                  <Typography variant="h6" gutterBottom>
                    Files Pending Return Confirmation
                  </Typography>
                  <TableContainer component={Paper}>
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableCell>UPIN</TableCell>
                          <TableCell>Property Owner</TableCell>
                          <TableCell>Returned By</TableCell>
                          <TableCell>Returned At</TableCell>
                          <TableCell>Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {workflowHistory
                          .filter((log) => log.action === "RETURNED")
                          .map((log, index) => (
                            <TableRow key={index}>
                              <TableCell>
                                {log.details.split("record ")[1]?.split(" ")[0]}
                              </TableCell>
                              <TableCell>-</TableCell>
                              <TableCell>{log.user}</TableCell>
                              <TableCell>
                                {new Date(log.timestamp).toLocaleString()}
                              </TableCell>
                              <TableCell>
                                <Tooltip title="Confirm Arrival">
                                  <IconButton
                                    color="success"
                                    onClick={() => handleConfirmArrival(log)}
                                  >
                                    <CheckCircle />
                                  </IconButton>
                                </Tooltip>
                              </TableCell>
                            </TableRow>
                          ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </CardContent>
              </Card>
            )}
          </>
        )}

        {activeTab === "history" && (
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Recent Workflow Activity
              </Typography>
              <TableContainer component={Paper}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Action</TableCell>
                      <TableCell>User</TableCell>
                      <TableCell>Details</TableCell>
                      <TableCell>Timestamp</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {workflowHistory.map((log, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <Box display="flex" alignItems="center">
                            {getActionIcon(log.action)}
                            <Typography sx={{ ml: 1 }}>{log.action}</Typography>
                          </Box>
                        </TableCell>
                        <TableCell>{log.user}</TableCell>
                        <TableCell>{log.details}</TableCell>
                        <TableCell>
                          {new Date(log.timestamp).toLocaleString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        )}

        {activeTab === "user-history" && (
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                My Workflow Activity
              </Typography>
              <TableContainer component={Paper}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Action</TableCell>
                      <TableCell>Details</TableCell>
                      <TableCell>Timestamp</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {userHistory.map((log, index) => (
                      <TableRow key={index}>
                        <TableCell>
                          <Box display="flex" alignItems="center">
                            {getActionIcon(log.action)}
                            <Typography sx={{ ml: 1 }}>{log.action}</Typography>
                          </Box>
                        </TableCell>
                        <TableCell>{log.details}</TableCell>
                        <TableCell>
                          {new Date(log.timestamp).toLocaleString()}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        )}
      </Box>
    </Box>
  );
};

export default WorkflowDashboard;
