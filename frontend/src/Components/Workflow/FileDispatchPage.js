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
  Checkbox,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  Collapse,
  Chip,
  IconButton,
  Tooltip,
  CircularProgress,
  Card,
  CardContent,
  Tabs,
  Tab,
  TextField,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField as MuiTextField,
  InputAdornment,
  Grid,
} from "@mui/material";
import {
  Send as SendIcon,
  Refresh as RefreshIcon,
  CheckCircle as CheckCircleIcon,
  Schedule as ScheduleIcon,
  History as HistoryIcon,
  Search as SearchIcon,
  FilterList as FilterListIcon,
  Clear as ClearIcon,
  Notifications as NotificationsIcon,
  WarningAmber as WarningAmberIcon,
  Notes as NotesIcon,
  Info as InfoIcon,
  Timeline as TimelineIcon,
  LocationOn as LocationIcon,
  Person as PersonIcon,
  Business as BusinessIcon,
  AccessTime as TimeIcon,
  Error as ErrorIcon,
  PlayArrow as PlayIcon,
  Pause as PauseIcon,
  Stop as StopIcon,
  Cancel as CancelIcon,
} from "@mui/icons-material";
import workflowService from "../../services/workflowService";
import departmentService from "../../services/departmentService";
import authService from "../../services/authService";
import "./FileDispatchPage.css";
import Badge from '@mui/material/Badge';
import axiosInstance from '../../utils/axiosInstance';

// Helper to format duration in minutes as 'X minutes' or 'Yh Zm'
function formatDuration(minutes) {
  if (minutes == null || isNaN(minutes)) return 'N/A';
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'}`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h${m > 0 ? ` ${m}m` : ''}`;
}

const FileDispatchPage = () => {
  // Tabs: 0=Dispatch, 1=Pending Return, 2=Overdue, 3=History
  const [tab, setTab] = useState(0);

  // Search state
  const [search, setSearch] = useState({ upin: "", archive: "", owner: "" });
  const [searchLoading, setSearchLoading] = useState(false);

  // File room files (for dispatch)
  const [fileRoomFiles, setFileRoomFiles] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [users, setUsers] = useState([]);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState("");
  const [selectedEditor, setSelectedEditor] = useState("");
  const [loading, setLoading] = useState(true);
  const [dispatching, setDispatching] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Pending return
  const [pendingReturnFiles, setPendingReturnFiles] = useState([]);
  const [pendingLoading, setPendingLoading] = useState(false);

  // History
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Status filter
  const [statusFilter, setStatusFilter] = useState("ALL");
  const statusOptions = [
    { value: "ALL", label: "All" },
    { value: "IN_FILE_ROOM", label: "In File Room" },
    { value: "DISPATCHED", label: "Dispatched" },
    { value: "WITH_EDITOR", label: "With Editor" },
    { value: "PENDING_RETURN", label: "Pending Return" },
    { value: "REJECTED", label: "Rejected" },
  ];

  // Dispatch reason
  const [dispatchReason, setDispatchReason] = useState("");
  const [showDispatchModal, setShowDispatchModal] = useState(false);

  // History filters
  const [historyFilters, setHistoryFilters] = useState({
    action: "ALL",
    search: "",
    user: "ALL",
    dateRange: "ALL",
  });

  // Notes dialog
  const [showNotesDialog, setShowNotesDialog] = useState(false);
  const [notesDialogContent, setNotesDialogContent] = useState({ note: '', sender: '', timestamp: '', actionType: 'return' });
  const [arrivalProcessingId, setArrivalProcessingId] = useState(null);
  const [notesDialogLoading, setNotesDialogLoading] = useState(false);

  // File details dialog
  const [showFileDetailsDialog, setShowFileDetailsDialog] = useState(false);
  const [selectedFileDetails, setSelectedFileDetails] = useState(null);
  const [fileDetailsLoading, setFileDetailsLoading] = useState(false);

  // Workflow chart dialog
  const [showWorkflowChartDialog, setShowWorkflowChartDialog] = useState(false);
  const [selectedFileWorkflow, setSelectedFileWorkflow] = useState(null);
  const [workflowChartLoading, setWorkflowChartLoading] = useState(false);

  // Overdue files
  const [overdueFiles, setOverdueFiles] = useState([]);
  const [overdueLoading, setOverdueLoading] = useState(false);

  // Fetch initial data
  useEffect(() => {
    fetchAll();
  }, []);

  // Fetch department users when department changes
  useEffect(() => {
    if (selectedDepartment) {
      fetchDepartmentUsers(selectedDepartment);
    } else {
      setUsers([]);
      setSelectedEditor("");
    }
  }, [selectedDepartment, departments]);

  // Fetch all data (dispatch, pending, history, overdue)
  const fetchAll = async () => {
    setLoading(true);
    setPendingLoading(true);
    setHistoryLoading(true);
    setOverdueLoading(true);
    try {
      // Fetch file room files (IN_FILE_ROOM)
      const files = await workflowService.getFileRoomFiles({
        status: "IN_FILE_ROOM",
      });
      setFileRoomFiles(files);
      // Fetch departments
      const depts = await departmentService.getFileRoomDepartments();
      setDepartments(depts);
      // Fetch pending return files
      const pending = await workflowService.getFileRoomFiles({
        status: "PENDING_RETURN",
      });
      // Fetch rejected files
      const rejected = await workflowService.getFileRoomFiles({
        status: "REJECTED",
      });
      // Combine pending returns and rejected files
      setPendingReturnFiles([...pending, ...rejected]);
      // Fetch history
      const hist = await workflowService.getWorkflowHistory();
      setHistory(hist.audit_logs || []);
      // Fetch overdue files
      const overdueData = await workflowService.getOverdueFiles();
      setOverdueFiles(overdueData.overdue_files || []);
    } catch (error) {
      setErrorMessage("Could not load file room data. Please try again.");
    } finally {
      setLoading(false);
      setPendingLoading(false);
      setHistoryLoading(false);
      setOverdueLoading(false);
    }
  };

  // Search handler
  const handleSearch = async (e) => {
    e.preventDefault();
    setSearchLoading(true);
    try {
      const params = {};
      if (search.upin) params.upin = search.upin;
      if (search.archive) params.ExistingArchiveCode = search.archive;
      if (search.owner) params.PropertyOwnerName = search.owner;
      if (statusFilter !== "ALL") params.status = statusFilter;
      const files = await workflowService.getFileRoomFiles(params);
      setFileRoomFiles(files);
      setSelectedFiles([]);
    } catch (error) {
      setErrorMessage("Search failed. Please try again.");
    } finally {
      setSearchLoading(false);
    }
  };

  // Department users
  const fetchDepartmentUsers = async (departmentId) => {
    try {
      const selectedDept = departments.find(
        (dept) => dept.id === parseInt(departmentId)
      );
      setUsers(selectedDept ? selectedDept.members || [] : []);
    } catch (error) {
      setErrorMessage("Could not load department users.");
    }
  };

  // File selection
  const handleFileSelect = (fileId) => {
    setSelectedFiles((prev) =>
      prev.includes(fileId)
        ? prev.filter((id) => id !== fileId)
        : [...prev, fileId]
    );
  };
  const handleSelectAll = () => {
    if (selectedFiles.length === fileRoomFiles.length) {
      setSelectedFiles([]);
    } else {
      setSelectedFiles(fileRoomFiles.map((file) => file.id));
    }
  };

  // Dispatch
  const handleOpenDispatchModal = () => {
    if (!selectedFiles.length || !selectedDepartment || !selectedEditor) {
      setErrorMessage("Please select files, department, and editor.");
      return;
    }
    setDispatchReason("");
    setShowDispatchModal(true);
  };
  const handleCloseDispatchModal = () => {
    setShowDispatchModal(false);
  };
  const handleDispatch = async () => {
    if (!dispatchReason.trim()) {
      setErrorMessage("Reason is required for dispatch.");
      return;
    }
    setDispatching(true);
    try {
      const result = await workflowService.dispatchFiles(
        selectedFiles,
        selectedDepartment,
        selectedEditor,
        dispatchReason
      );
      setMessage(`Successfully dispatched ${result.dispatched_count} files!`);
      setSelectedFiles([]);
      setSelectedDepartment("");
      setSelectedEditor("");
      setShowDispatchModal(false);
      fetchAll();
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setDispatching(false);
    }
  };

  // Confirm arrival
  const handleConfirmArrival = async (record) => {
    try {
      await workflowService.confirmFileArrival(record.id);
      setMessage("File arrival confirmed successfully!");
      setPendingReturnFiles((prev) => prev.filter((f) => f.id !== record.id));
      fetchAll();
    } catch (error) {
      setErrorMessage("Failed to confirm file arrival. Please try again.");
    }
  };

  // Status chip
  const getStatusChip = (status) => {
    const statusConfig = {
      IN_FILE_ROOM: { color: "success", icon: <CheckCircleIcon /> },
      DISPATCHED: { color: "warning", icon: <SendIcon /> },
      WITH_EDITOR: { color: "info", icon: <ScheduleIcon /> },
      PENDING_RETURN: { color: "error", icon: <ScheduleIcon /> },
      REJECTED: { color: "error", icon: <CancelIcon /> },
    };
    const config = statusConfig[status] || { color: "default", icon: null };
    return (
      <Chip
        icon={config.icon}
        label={status.replace("_", " ")}
        color={config.color}
        variant="outlined"
        size="small"
      />
    );
  };

  // Filter functions for history
  const getFilteredHistory = () => {
    return history.filter((log) => {
      // Action filter
      if (
        historyFilters.action !== "ALL" &&
        log.action !== historyFilters.action
      ) {
        return false;
      }

      // User filter
      if (historyFilters.user !== "ALL" && log.user !== historyFilters.user) {
        return false;
      }

      // Search filter
      if (historyFilters.search) {
        const searchTerm = historyFilters.search.toLowerCase();
        const searchableFields = [log.action, log.details, log.user]
          .join(" ")
          .toLowerCase();

        if (!searchableFields.includes(searchTerm)) {
          return false;
        }
      }

      // Date range filter
      if (historyFilters.dateRange !== "ALL") {
        const logDate = new Date(log.timestamp);
        const now = new Date();
        const diffDays = Math.floor((now - logDate) / (1000 * 60 * 60 * 24));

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

  const clearHistoryFilters = () => {
    setHistoryFilters({
      action: "ALL",
      search: "",
      user: "ALL",
      dateRange: "ALL",
    });
  };

  const getUniqueActions = () => {
    const actions = history.map((log) => log.action).filter(Boolean);
    return [...new Set(actions)];
  };

  const getUniqueUsers = () => {
    const users = history.map((log) => log.user).filter(Boolean);
    return [...new Set(users)];
  };

  // Helper to open notes dialog
  const handleShowNotes = async (file) => {
    setNotesDialogLoading(true);
    setShowNotesDialog(true);
    try {
      const response = await axiosInstance.get(`/records/${file.UPIN}/holder-history/`);
      const holders = response.data;
      // Find the most recent returned holder
      const returnedHolder = holders.find(h => h.status === 'returned');
      let note = '';
      let sender = '';
      let timestamp = '';
      let actionType = file.status === 'REJECTED' ? 'reject' : 'return'; // Use file status to determine action type
      
      if (returnedHolder && returnedHolder.reason) {
        // Check if it's a reject or return
        const rejectMatch = returnedHolder.reason.match(/REJECT:(.*)$/);
        const returnMatch = returnedHolder.reason.match(/RETURN:(.*)$/);
        
        if (rejectMatch) {
          note = rejectMatch[1].trim();
          actionType = 'reject';
        } else if (returnMatch) {
          note = returnMatch[1].trim();
          actionType = 'return';
        } else {
          // Fallback to full reason if no specific marker found
          note = returnedHolder.reason.trim();
          actionType = file.status === 'REJECTED' ? 'reject' : 'return'; // Use file status as fallback
        }
        
        sender = returnedHolder.user_full_name || returnedHolder.user || 'Editor';
        timestamp = returnedHolder.checked_in_at;
      }
      setNotesDialogContent({ note, sender, timestamp, actionType });
    } catch (e) {
      setNotesDialogContent({ note: '', sender: '', timestamp: '', actionType: file.status === 'REJECTED' ? 'reject' : 'return' });
    } finally {
      setNotesDialogLoading(false);
    }
  };

  // Helper to open file details dialog
  const handleShowFileDetails = async (file) => {
    setFileDetailsLoading(true);
    setSelectedFileDetails(file);
    setShowFileDetailsDialog(true);
    
    // Fetch holder history to get editor details and notes
    try {
      const response = await axiosInstance.get(`/records/${file.UPIN}/holder-history/`);
      const holders = response.data;
      // Find the most recent returned holder (the editor who just returned it)
      const returnedHolder = holders.find(h => h.status === 'returned');
      if (returnedHolder) {
        setSelectedFileDetails(prev => ({
          ...prev,
          editorDetails: {
            name: returnedHolder.user || 'Unknown Editor',
            department: returnedHolder.department || 'Unknown Department',
            checkedOutAt: returnedHolder.checked_out_at,
            checkedInAt: returnedHolder.checked_in_at,
            timeWithEditor: returnedHolder.checked_out_at && returnedHolder.checked_in_at ? 
              Math.floor((new Date(returnedHolder.checked_in_at) - new Date(returnedHolder.checked_out_at)) / (1000 * 60)) : null,
            notes: returnedHolder.reason ? 
              (() => {
                // Check if it's a reject or return
                const rejectMatch = returnedHolder.reason.match(/REJECT:(.*)$/);
                const returnMatch = returnedHolder.reason.match(/RETURN:(.*)$/);
                
                if (rejectMatch) {
                  return rejectMatch[1].trim();
                } else if (returnMatch) {
                  return returnMatch[1].trim();
                } else {
                  // Fallback to full reason if no specific marker found
                  return returnedHolder.reason.trim();
                }
              })() : '',
            actionType: returnedHolder.reason ? 
              (() => {
                // Check if it's a reject or return
                const rejectMatch = returnedHolder.reason.match(/REJECT:(.*)$/);
                const returnMatch = returnedHolder.reason.match(/RETURN:(.*)$/);
                
                if (rejectMatch) {
                  return 'reject';
                } else if (returnMatch) {
                  return 'return';
                } else {
                  // Fallback based on file status
                  return file.status === 'REJECTED' ? 'reject' : 'return';
                }
              })() : 'return'
          }
        }));
      }
    } catch (error) {
      console.error('Error fetching holder history:', error);
    } finally {
      setFileDetailsLoading(false);
    }
  };

  // Helper to open workflow chart dialog
  const handleShowWorkflowChart = async (file) => {
    setWorkflowChartLoading(true);
    setSelectedFileWorkflow(file);
    setShowWorkflowChartDialog(true);
    
    try {
      // Fetch holder history for the file
      const holderResponse = await axiosInstance.get(`/records/${file.UPIN}/holder-history/`);
      const holders = holderResponse.data || [];
      
      console.log('File workflow history:', { holders, file });
      
      // Build comprehensive workflow steps based on file status
      const workflowSteps = [];
      
      // Find the most recent holder (who currently has the file or last had it)
      const currentHolder = holders.find(h => h.status === 'active') || holders[holders.length - 1];
      
      // File creation step (always present)
      workflowSteps.push({
        id: 'created',
        title: 'File Created',
        description: `File created in the system`,
        status: 'completed',
        timestamp: file.created_at,
        icon: <CheckCircleIcon />,
        color: '#4caf50',
        details: {
          location: 'File Room',
          person: 'System',
          duration: null,
          notes: 'File was initially created and stored in the file room'
        }
      });
      
      // File dispatch information (if dispatched)
      if (file.dispatched_at) {
        workflowSteps.push({
          id: 'dispatched',
          title: 'File Dispatched',
          description: `Sent to ${file.current_department_name || 'Unknown Department'}`,
          status: 'completed',
          timestamp: file.dispatched_at,
          icon: <SendIcon />,
          color: '#2196f3',
          details: {
            location: file.current_department_name || 'Unknown Department',
            person: 'File Room Operator',
            duration: null,
            notes: 'File was dispatched from file room to assigned department'
          }
        });
      }
      
      // Editor acceptance status - only show as accepted if status is WITH_EDITOR
      const hasAccepted = file.status === 'WITH_EDITOR';
      const acceptedAt = currentHolder?.checked_out_at || file.accepted_at;
      
      if (hasAccepted && acceptedAt) {
        workflowSteps.push({
          id: 'accepted',
          title: 'File Accepted by Editor',
          description: `Accepted by ${currentHolder?.user || file.current_editor_name || 'Unknown Editor'}`,
          status: 'completed',
          timestamp: acceptedAt,
          icon: <CheckCircleIcon />,
          color: '#4caf50',
          details: {
            location: currentHolder?.department || file.current_department_name || 'Unknown Department',
            person: currentHolder?.user || file.current_editor_name || 'Unknown Editor',
            duration: null,
            notes: 'Editor has accepted and is working on the file'
          }
        });
      } else if (file.status === 'DISPATCHED') {
        workflowSteps.push({
          id: 'pending-acceptance',
          title: 'Pending Editor Acceptance',
          description: `Waiting for ${file.current_editor_name || 'assigned editor'} to accept`,
          status: 'active',
          timestamp: file.dispatched_at || new Date().toISOString(),
          icon: <ScheduleIcon />,
          color: '#ff9800',
          details: {
            location: file.current_department_name || 'Unknown Department',
            person: file.current_editor_name || 'Unassigned',
            duration: file.dispatched_at ? 
              Math.floor((new Date() - new Date(file.dispatched_at)) / (1000 * 60)) : null,
            notes: 'File is dispatched but editor has not accepted yet'
          }
        });
      }
      
      // Current status based on file status
      if (file.status === 'IN_FILE_ROOM') {
        workflowSteps.push({
          id: 'current-status',
          title: 'Currently In File Room',
          description: 'File is available for dispatch',
          status: 'active',
          timestamp: file.created_at || new Date().toISOString(),
          icon: <LocationIcon />,
          color: '#4caf50',
          details: {
            location: 'File Room',
            person: 'File Room Operator',
            duration: null,
            notes: 'File is currently stored in the file room and ready for dispatch'
          }
        });
      } else if (file.status === 'WITH_EDITOR') {
        const isCurrentlyWithEditor = currentHolder && currentHolder.status === 'active' && !currentHolder.checked_in_at;
        
        workflowSteps.push({
          id: 'current-holder',
          title: isCurrentlyWithEditor ? 'Currently With Editor' : 'Last Known Location',
          description: isCurrentlyWithEditor ? 
            `File is currently with ${currentHolder.user || 'Unknown Editor'}` : 
            `File was last with ${currentHolder.user || 'Unknown Editor'}`,
          status: 'active',
          timestamp: currentHolder?.checked_out_at || currentHolder?.checked_in_at || new Date().toISOString(),
          icon: <PersonIcon />,
          color: '#ff9800',
          details: {
            location: currentHolder?.department || file.current_department_name || 'Unknown Department',
            person: currentHolder?.user || file.current_editor_name || 'Unknown Editor',
            duration: currentHolder?.checked_out_at && currentHolder?.checked_in_at ? 
              Math.floor((new Date(currentHolder.checked_in_at) - new Date(currentHolder.checked_out_at)) / (1000 * 60)) : null,
            notes: 'Editor has accepted and is working on the file'
          }
        });
      } else if (file.status === 'DISPATCHED') {
        workflowSteps.push({
          id: 'current-status',
          title: 'Dispatched - Awaiting Acceptance',
          description: `File dispatched to ${file.current_department_name || 'Unknown Department'}`,
          status: 'active',
          timestamp: file.dispatched_at || new Date().toISOString(),
          icon: <SendIcon />,
          color: '#2196f3',
          details: {
            location: file.current_department_name || 'Unknown Department',
            person: file.current_editor_name || 'Unassigned',
            duration: file.dispatched_at ? 
              Math.floor((new Date() - new Date(file.dispatched_at)) / (1000 * 60)) : null,
            notes: 'File is dispatched and waiting for editor to accept'
          }
        });
      } else if (file.status === 'REJECTED') {
        workflowSteps.push({
          id: 'rejected',
          title: 'File Rejected by Editor',
          description: `Rejected by ${file.current_editor_name || 'Unknown Editor'}`,
          status: 'completed',
          timestamp: file.returned_at || new Date().toISOString(),
          icon: <CancelIcon />,
          color: '#f44336',
          details: {
            location: file.current_department_name || 'Unknown Department',
            person: file.current_editor_name || 'Unknown Editor',
            duration: file.dispatched_at && file.returned_at ? 
              Math.floor((new Date(file.returned_at) - new Date(file.dispatched_at)) / (1000 * 60)) : null,
            notes: 'File was rejected by the editor and sent back to file room'
          }
        });
        
        // Add current status as pending return
        workflowSteps.push({
          id: 'current-status',
          title: 'Pending Return Confirmation',
          description: 'File rejected and awaiting file room confirmation',
          status: 'active',
          timestamp: file.returned_at || new Date().toISOString(),
          icon: <ScheduleIcon />,
          color: '#9c27b0',
          details: {
            location: 'File Room',
            person: 'File Room Operator',
            duration: file.returned_at ? 
              Math.floor((new Date() - new Date(file.returned_at)) / (1000 * 60)) : null,
            notes: 'File has been rejected and is waiting for file room operator to confirm arrival'
          }
        });
      }
      
      setSelectedFileWorkflow(prev => ({
        ...prev,
        workflowSteps,
        auditLogs: [],
        totalSteps: workflowSteps.length,
        activeStep: workflowSteps.findIndex(step => step.status === 'active'),
        overdueHours: file.dispatched_at ? 
          Math.floor((new Date() - new Date(file.dispatched_at)) / (1000 * 60)) : 0
      }));
      
    } catch (error) {
      console.error('Error fetching current file history:', error);
      
      // Create simplified fallback data if API fails
      const fallbackSteps = [];
      
      // File creation step (always present)
      fallbackSteps.push({
        id: 'created',
        title: 'File Created',
        description: `File created in the system`,
        status: 'completed',
        timestamp: file.created_at,
        icon: <CheckCircleIcon />,
        color: '#4caf50',
        details: {
          location: 'File Room',
          person: 'System',
          duration: null,
          notes: 'File was initially created and stored in the file room'
        }
      });
      
      // File dispatch information (if available)
      if (file.dispatched_at) {
        fallbackSteps.push({
          id: 'dispatched',
          title: 'File Dispatched',
          description: `Sent to ${file.current_department_name || 'Unknown Department'}`,
          status: 'completed',
          timestamp: file.dispatched_at,
          icon: <SendIcon />,
          color: '#2196f3',
          details: {
            location: file.current_department_name || 'Unknown Department',
            person: 'File Room Operator',
            duration: null,
            notes: 'File was dispatched from file room to assigned department'
          }
        });
      }
      
      // Editor acceptance status (fallback)
      const hasAccepted = file.status === 'WITH_EDITOR';
      
      if (hasAccepted) {
        fallbackSteps.push({
          id: 'accepted',
          title: 'File Accepted by Editor',
          description: `Accepted by ${file.current_editor_name || 'Unknown Editor'}`,
          status: 'completed',
          timestamp: file.dispatched_at || new Date().toISOString(),
          icon: <CheckCircleIcon />,
          color: '#4caf50',
          details: {
            location: file.current_department_name || 'Unknown Department',
            person: file.current_editor_name || 'Unknown Editor',
            duration: null,
            notes: 'Editor has accepted and is working on the file'
          }
        });
      } else if (file.status === 'DISPATCHED') {
        fallbackSteps.push({
          id: 'pending-acceptance',
          title: 'Pending Editor Acceptance',
          description: `Waiting for ${file.current_editor_name || 'assigned editor'} to accept`,
          status: 'active',
          timestamp: file.dispatched_at || new Date().toISOString(),
          icon: <ScheduleIcon />,
          color: '#ff9800',
          details: {
            location: file.current_department_name || 'Unknown Department',
            person: file.current_editor_name || 'Unassigned',
            duration: file.dispatched_at ? 
              Math.floor((new Date() - new Date(file.dispatched_at)) / (1000 * 60)) : null,
            notes: 'File is dispatched but editor has not accepted yet'
          }
        });
      }
      
      // Current status fallback based on file status
      if (file.status === 'IN_FILE_ROOM') {
        fallbackSteps.push({
          id: 'current-status',
          title: 'Currently In File Room',
          description: 'File is available for dispatch',
          status: 'active',
          timestamp: file.created_at || new Date().toISOString(),
          icon: <LocationIcon />,
          color: '#4caf50',
          details: {
            location: 'File Room',
            person: 'File Room Operator',
            duration: null,
            notes: 'File is currently stored in the file room and ready for dispatch'
          }
        });
      } else if (file.status === 'WITH_EDITOR') {
        fallbackSteps.push({
          id: 'current-status',
          title: 'Currently With Editor',
          description: `File is with ${file.current_editor_name || 'Unknown Editor'}`,
          status: 'active',
          timestamp: file.dispatched_at || file.created_at || new Date().toISOString(),
          icon: <PersonIcon />,
          color: '#ff9800',
          details: {
            location: file.current_department_name || 'Unknown Department',
            person: file.current_editor_name || 'Unknown Editor',
            duration: file.dispatched_at ? 
              Math.floor((new Date() - new Date(file.dispatched_at)) / (1000 * 60)) : null,
            notes: 'Editor has accepted and is working on the file'
          }
        });
      } else if (file.status === 'DISPATCHED') {
        fallbackSteps.push({
          id: 'current-status',
          title: 'Dispatched - Awaiting Acceptance',
          description: `File dispatched to ${file.current_department_name || 'Unknown Department'}`,
          status: 'active',
          timestamp: file.dispatched_at || new Date().toISOString(),
          icon: <SendIcon />,
          color: '#2196f3',
          details: {
            location: file.current_department_name || 'Unknown Department',
            person: file.current_editor_name || 'Unassigned',
            duration: file.dispatched_at ? 
              Math.floor((new Date() - new Date(file.dispatched_at)) / (1000 * 60)) : null,
            notes: 'File is dispatched and waiting for editor to accept'
          }
        });
      } else if (file.status === 'REJECTED') {
        fallbackSteps.push({
          id: 'rejected',
          title: 'File Rejected by Editor',
          description: `Rejected by ${file.current_editor_name || 'Unknown Editor'}`,
          status: 'completed',
          timestamp: file.returned_at || new Date().toISOString(),
          icon: <CancelIcon />,
          color: '#f44336',
          details: {
            location: file.current_department_name || 'Unknown Department',
            person: file.current_editor_name || 'Unknown Editor',
            duration: file.dispatched_at && file.returned_at ? 
              Math.floor((new Date(file.returned_at) - new Date(file.dispatched_at)) / (1000 * 60)) : null,
            notes: 'File was rejected by the editor and sent back to file room'
          }
        });
        
        // Add current status as pending return
        fallbackSteps.push({
          id: 'current-status',
          title: 'Pending Return Confirmation',
          description: 'File rejected and awaiting file room confirmation',
          status: 'active',
          timestamp: file.returned_at || new Date().toISOString(),
          icon: <ScheduleIcon />,
          color: '#9c27b0',
          details: {
            location: 'File Room',
            person: 'File Room Operator',
            duration: file.returned_at ? 
              Math.floor((new Date() - new Date(file.returned_at)) / (1000 * 60)) : null,
            notes: 'File has been rejected and is waiting for file room operator to confirm arrival'
          }
        });
      }
      
      setSelectedFileWorkflow(prev => ({
        ...prev,
        workflowSteps: fallbackSteps,
        auditLogs: [],
        totalSteps: fallbackSteps.length,
        activeStep: fallbackSteps.findIndex(step => step.status === 'active'),
        overdueHours: file.dispatched_at ? 
          Math.floor((new Date() - new Date(file.dispatched_at)) / (1000 * 60)) : 0
      }));
    } finally {
      setWorkflowChartLoading(false);
    }
  };

  // Helper functions for workflow chart
  const getCurrentStatusDescription = (file) => {
    switch (file.status) {
      case 'IN_FILE_ROOM':
        return 'File is currently in the file room';
      case 'DISPATCHED':
        return 'File has been dispatched and is in transit';
      case 'WITH_EDITOR':
        return 'File is currently with the assigned editor';
      case 'PENDING_RETURN':
        return 'File has been returned and is awaiting confirmation';
      case 'REJECTED':
        return 'File has been rejected by the editor and is awaiting file room confirmation';
      default:
        return 'File status is unknown';
    }
  };

  const getCurrentStatusIcon = (status) => {
    switch (status) {
      case 'IN_FILE_ROOM':
        return <LocationIcon />;
      case 'DISPATCHED':
        return <SendIcon />;
      case 'WITH_EDITOR':
        return <PersonIcon />;
      case 'PENDING_RETURN':
        return <ScheduleIcon />;
      case 'REJECTED':
        return <CancelIcon />;
      default:
        return <InfoIcon />;
    }
  };

  const getCurrentStatusColor = (status) => {
    switch (status) {
      case 'IN_FILE_ROOM':
        return '#4caf50';
      case 'DISPATCHED':
        return '#2196f3';
      case 'WITH_EDITOR':
        return '#ff9800';
      case 'PENDING_RETURN':
        return '#9c27b0';
      case 'REJECTED':
        return '#f44336';
      default:
        return '#757575';
    }
  };

  // Tab content
  const renderOverdueTab = () => (
    <>
      <Card sx={{ mb: 3, border: '2px solid #ff9800', background: '#222f40' }}>
        <CardContent>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
            <WarningAmberIcon sx={{ color: '#ff9800', fontSize: 32 }} />
            <Box>
              <Typography variant="h5" color="#ffffff" fontWeight={700}>
                Overdue Files ({overdueFiles.length})
              </Typography>
              <Typography variant="body2" color="#b0b8c9">
                Files that have exceeded processing time limits
              </Typography>
            </Box>
          </Box>
          
          {/* Summary Statistics */}
          {overdueFiles.length > 0 && (
            <Grid container spacing={2} sx={{ mt: 2 }}>
              <Grid item xs={12} sm={6} md={3}>
                <Box sx={{ 
                  p: 2, 
                  bgcolor: 'rgba(255, 152, 0, 0.1)', 
                  borderRadius: 2, 
                  border: '1px solid rgba(255, 152, 0, 0.2)',
                  textAlign: 'center'
                }}>
                  <Typography variant="h4" color="#ff9800" fontWeight={700}>
                    {overdueFiles.length}
                  </Typography>
                  <Typography variant="body2" color="#b0b8c9">
                    Total Overdue
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Box sx={{ 
                  p: 2, 
                  bgcolor: 'rgba(244, 67, 54, 0.1)', 
                  borderRadius: 2, 
                  border: '1px solid rgba(244, 67, 54, 0.2)',
                  textAlign: 'center'
                }}>
                  <Typography variant="h4" color="#f44336" fontWeight={700}>
                    {(() => {
                      const avgOverdueHours = overdueFiles.reduce((acc, file) => {
                        if (file.dispatched_at) {
                          const hours = Math.floor((new Date() - new Date(file.dispatched_at)) / (1000 * 60 * 60));
                          return acc + Math.max(0, hours - 48); // Overdue hours (beyond 48h limit)
                        }
                        return acc;
                      }, 0) / overdueFiles.length;
                      return Math.round(avgOverdueHours) || 0;
                    })()}h
                  </Typography>
                  <Typography variant="body2" color="#b0b8c9">
                    Avg Overdue
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Box sx={{ 
                  p: 2, 
                  bgcolor: 'rgba(156, 39, 176, 0.1)', 
                  borderRadius: 2, 
                  border: '1px solid rgba(156, 39, 176, 0.2)',
                  textAlign: 'center'
                }}>
                  <Typography variant="h4" color="#9c27b0" fontWeight={700}>
                    {new Set(overdueFiles.map(f => f.current_department_name).filter(Boolean)).size}
                  </Typography>
                  <Typography variant="body2" color="#b0b8c9">
                    Departments
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Box sx={{ 
                  p: 2, 
                  bgcolor: 'rgba(33, 150, 243, 0.1)', 
                  borderRadius: 2, 
                  border: '1px solid rgba(33, 150, 243, 0.2)',
                  textAlign: 'center'
                }}>
                  <Typography variant="h4" color="#2196f3" fontWeight={700}>
                    {overdueFiles.filter(f => f.status === 'WITH_EDITOR').length}
                  </Typography>
                  <Typography variant="body2" color="#b0b8c9">
                    With Editors
                  </Typography>
                </Box>
              </Grid>
            </Grid>
          )}
        </CardContent>
      </Card>
      
      {overdueLoading ? (
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="100px">
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell><b>UPIN</b></TableCell>
                <TableCell><b>Owner</b></TableCell>
                <TableCell><b>Department</b></TableCell>
                <TableCell><b>Editor</b></TableCell>
                <TableCell><b>Dispatched</b></TableCell>
                <TableCell><b>Overdue Hours</b></TableCell>
                <TableCell><b>Status</b></TableCell>
                <TableCell align="center"><b>Workflow</b></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {overdueFiles.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} align="center">
                    <Box sx={{ py: 4, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                      <CheckCircleIcon sx={{ fontSize: 48, color: '#4caf50' }} />
                      <Typography variant="h6" color="success.main" fontWeight={600}>
                        No Overdue Files
                      </Typography>
                      <Typography variant="body2" color="textSecondary">
                        All files are being processed on time.
                      </Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              ) : (
                overdueFiles.map(file => {
                  const dispatchedDate = file.dispatched_at ? new Date(file.dispatched_at) : null;
                  const overdueHours = dispatchedDate ? 
                    Math.max(0, Math.floor((new Date() - dispatchedDate) / (1000 * 60 * 60)) - 48) : 0;
                  
                  return (
                    <TableRow key={file.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600} color="primary">
                          {file.UPIN}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" fontWeight={500}>
                          {file.PropertyOwnerName}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip 
                          label={file.current_department_name || 'Unknown'} 
                          size="small" 
                          variant="outlined" 
                          color="primary"
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" color="textSecondary">
                          {file.current_editor_name || 'Unassigned'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2" color="textSecondary">
                          {dispatchedDate ? dispatchedDate.toLocaleDateString() : 'N/A'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={`${overdueHours}h overdue`}
                          size="small"
                          color={overdueHours > 72 ? "error" : "warning"}
                          variant="filled"
                        />
                      </TableCell>
                      <TableCell>{getStatusChip(file.status)}</TableCell>
                      <TableCell align="center">
                        <Tooltip title="View Complete Workflow">
                          <IconButton 
                            color="info" 
                            onClick={() => handleShowWorkflowChart(file)}
                            sx={{ 
                              backgroundColor: 'rgba(33, 150, 243, 0.1)',
                              '&:hover': { backgroundColor: 'rgba(33, 150, 243, 0.2)' }
                            }}
                          >
                            <TimelineIcon />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </>
  );

  const renderDispatchTab = () => (
    <>
      {/* Search Bar */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <form
          onSubmit={handleSearch}
          style={{ display: "flex", gap: 16, flexWrap: "wrap" }}
        >
          <TextField
            label="UPIN"
            value={search.upin}
            onChange={(e) => setSearch((s) => ({ ...s, upin: e.target.value }))}
            size="small"
          />
          <TextField
            label="Archive Code"
            value={search.archive}
            onChange={(e) =>
              setSearch((s) => ({ ...s, archive: e.target.value }))
            }
            size="small"
          />
          <TextField
            label="Owner Name"
            value={search.owner}
            onChange={(e) =>
              setSearch((s) => ({ ...s, owner: e.target.value }))
            }
            size="small"
          />
          <FormControl size="small">
            <InputLabel>Status</InputLabel>
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              label="Status"
              style={{ minWidth: 140 }}
            >
              {statusOptions.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>
                  {opt.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Button
            type="submit"
            variant="outlined"
            startIcon={<SearchIcon />}
            disabled={searchLoading}
          >
            {searchLoading ? "Searching..." : "Search"}
          </Button>
          <Button
            variant="text"
            onClick={() => {
              setSearch({ upin: "", archive: "", owner: "" });
              setStatusFilter("ALL");
              fetchAll();
            }}
          >
            Reset
          </Button>
        </form>
      </Paper>
      {/* Dispatch Controls */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Dispatch Controls
        </Typography>
        <Box
          sx={{
            display: "flex",
            gap: 2,
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          <FormControl sx={{ minWidth: 200 }}>
            <InputLabel>Destination Department</InputLabel>
            <Select
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              label="Destination Department"
            >
              {departments.map((dept) => (
                <MenuItem key={dept.id} value={dept.id}>
                  {dept.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl sx={{ minWidth: 200 }}>
            <InputLabel>Assigned Editor</InputLabel>
            <Select
              value={selectedEditor}
              onChange={(e) => setSelectedEditor(e.target.value)}
              label="Assigned Editor"
              disabled={!selectedDepartment}
            >
              {users.map((user) => (
                <MenuItem key={user.id} value={user.id}>
                  {user.full_name || user.username}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Button
            variant="contained"
            startIcon={
              dispatching ? <CircularProgress size={20} /> : <SendIcon />
            }
            onClick={handleOpenDispatchModal}
            disabled={
              !selectedFiles.length ||
              !selectedDepartment ||
              !selectedEditor ||
              dispatching
            }
            sx={{ minWidth: 150 }}
          >
            {dispatching
              ? "Dispatching..."
              : `Dispatch (${selectedFiles.length})`}
          </Button>
          <Tooltip title="Refresh Files">
            <IconButton onClick={fetchAll} color="primary">
              <RefreshIcon />
            </IconButton>
          </Tooltip>
        </Box>
      </Paper>
      {/* Files Table */}
      <Paper sx={{ borderRadius: 3 }}>
        <TableContainer>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox">
                  <Checkbox
                    checked={
                      selectedFiles.length === fileRoomFiles.length &&
                      fileRoomFiles.length > 0
                    }
                    indeterminate={
                      selectedFiles.length > 0 &&
                      selectedFiles.length < fileRoomFiles.length
                    }
                    onChange={handleSelectAll}
                  />
                </TableCell>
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
                  <b>Kebele</b>
                </TableCell>
                <TableCell align="center">
                  <b>Status</b>
                </TableCell>
                <TableCell>
                  <b>Created</b>
                </TableCell>
                <TableCell align="center">
                  <b>Workflow</b>
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {fileRoomFiles.map((file) => (
                <TableRow key={file.id} hover>
                  <TableCell padding="checkbox">
                    <Checkbox
                      checked={selectedFiles.includes(file.id)}
                      onChange={() => handleFileSelect(file.id)}
                    />
                  </TableCell>
                  <TableCell>{file.UPIN}</TableCell>
                  <TableCell>{file.PropertyOwnerName}</TableCell>
                  <TableCell>{file.ServiceOfEstate}</TableCell>
                  <TableCell>{file.kebele}</TableCell>
                  <TableCell align="center">
                    {getStatusChip(file.status)}
                  </TableCell>
                  <TableCell>
                    {new Date(file.created_at).toLocaleDateString()}
                  </TableCell>
                  <TableCell align="center">
                    {file.status !== 'IN_FILE_ROOM' && file.status !== 'PENDING_RETURN' && (
                      <Tooltip title="View File Workflow">
                        <IconButton 
                          color="info" 
                          onClick={() => handleShowWorkflowChart(file)}
                          sx={{ 
                            backgroundColor: 'rgba(33, 150, 243, 0.1)',
                            '&:hover': { backgroundColor: 'rgba(33, 150, 243, 0.2)' }
                          }}
                        >
                          <TimelineIcon />
                        </IconButton>
                      </Tooltip>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {fileRoomFiles.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} align="center">
                    <Typography variant="body2" color="textSecondary">
                      No files available for dispatch
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
      {/* Summary */}
      {selectedFiles.length > 0 && (
        <Box sx={{ mt: 2, p: 2, bgcolor: "#222f40", borderRadius: 2 }}>
          <Typography variant="subtitle1" fontWeight="600">
            Selected Files: {selectedFiles.length}
          </Typography>
          {selectedDepartment && (
            <Typography variant="body2" color="textSecondary">
              Department:{" "}
              {departments.find((d) => d.id === selectedDepartment)?.name}
            </Typography>
          )}
          {selectedEditor && (
            <Typography variant="body2" color="textSecondary">
              Editor:{" "}
              {users.find((u) => u.id === selectedEditor)?.full_name ||
                users.find((u) => u.id === selectedEditor)?.username}
            </Typography>
          )}
        </Box>
      )}
    </>
  );

  const renderPendingTab = () => (
    <>
      <Card sx={{ mb: 3, border: '2px solid #1976d2', background: '#222f40' }}>
        <CardContent>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <NotificationsIcon sx={{ color: '#03dac6', fontSize: 32 }} />
              <Box>
                              <Typography variant="h5" color="#ffffff" fontWeight={700}>
                Pending Return/Reject Files ({pendingReturnFiles.length})
              </Typography>
              <Typography variant="body2" color="#b0b8c9">
                Files returned or rejected by editors awaiting confirmation
              </Typography>
              </Box>
            </Box>
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
              {(() => {
                const now = new Date();
                const overdueCount = pendingReturnFiles.filter(file => {
                  if (!file.returned_at) return false;
                  const returnedDate = new Date(file.returned_at);
                  const hoursSinceReturn = (now - returnedDate) / (1000 * 60 * 60);
                  return hoursSinceReturn > 24; // Overdue if returned more than 24 hours ago
                }).length;
                
                return overdueCount > 0 ? (
                  <Chip 
                    label={`${overdueCount} Overdue`} 
                    color="error" 
                    variant="filled"
                    icon={<WarningAmberIcon />}
                  />
                ) : null;
              })()}
              <Button
                variant="outlined"
                startIcon={<RefreshIcon />}
                onClick={fetchAll}
                size="small"
              >
                Refresh
              </Button>
            </Box>
          </Box>
          
          {/* Summary Statistics */}
          {pendingReturnFiles.length > 0 && (
            <Grid container spacing={2} sx={{ mt: 2 }}>
              <Grid item xs={12} sm={6} md={3}>
                <Box sx={{ 
                  p: 2, 
                  bgcolor: 'rgba(25, 118, 210, 0.1)', 
                  borderRadius: 2, 
                  border: '1px solid rgba(25, 118, 210, 0.2)',
                  textAlign: 'center'
                }}>
                  <Typography variant="h4" color="primary" fontWeight={700}>
                    {pendingReturnFiles.length}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Total Pending
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Box sx={{ 
                  p: 2, 
                  bgcolor: 'rgba(76, 175, 80, 0.1)', 
                  borderRadius: 2, 
                  border: '1px solid rgba(76, 175, 80, 0.2)',
                  textAlign: 'center'
                }}>
                  <Typography variant="h4" color="success.main" fontWeight={700}>
                    {pendingReturnFiles.filter(file => file.status === 'PENDING_RETURN').length}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Returned Files
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Box sx={{ 
                  p: 2, 
                  bgcolor: 'rgba(244, 67, 54, 0.1)', 
                  borderRadius: 2, 
                  border: '1px solid rgba(244, 67, 54, 0.2)',
                  textAlign: 'center'
                }}>
                  <Typography variant="h4" color="error.main" fontWeight={700}>
                    {pendingReturnFiles.filter(file => file.status === 'REJECTED').length}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Rejected Files
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Box sx={{ 
                  p: 2, 
                  bgcolor: 'rgba(156, 39, 176, 0.1)', 
                  borderRadius: 2, 
                  border: '1px solid rgba(156, 39, 176, 0.2)',
                  textAlign: 'center'
                }}>
                  <Typography variant="h4" color="secondary.main" fontWeight={700}>
                    {new Set(pendingReturnFiles.map(f => f.current_department_name).filter(Boolean)).size}
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Departments
                  </Typography>
                </Box>
              </Grid>
            </Grid>
          )}
        </CardContent>
      </Card>
      {pendingLoading ? (
        <Box
          display="flex"
          justifyContent="center"
          alignItems="center"
          minHeight="100px"
        >
          <CircularProgress />
        </Box>
      ) : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell><b>UPIN</b></TableCell>
                <TableCell><b>Property Owner</b></TableCell>
                <TableCell><b>Service of Estate</b></TableCell>
                <TableCell><b>Department</b></TableCell>
                <TableCell><b>Editor</b></TableCell>
                <TableCell><b>Dispatched</b></TableCell>
                <TableCell><b>Returned/Rejected</b></TableCell>
                <TableCell><b>Processing Time</b></TableCell>
                <TableCell align="center"><b>Details</b></TableCell>
                <TableCell align="center"><b>Notes</b></TableCell>
                <TableCell><b>Actions</b></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {pendingReturnFiles.map((file) => {
                const dispatchedDate = file.dispatched_at ? new Date(file.dispatched_at) : null;
                const returnedDate = file.returned_at ? new Date(file.returned_at) : null;
                const processingTime = dispatchedDate && returnedDate ? 
                  Math.floor((returnedDate - dispatchedDate) / (1000 * 60)) : null;

                return (
                  <TableRow key={file.id} hover>
                    <TableCell>
                      <Typography variant="body2" fontWeight={600} color="primary">
                        {file.UPIN}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" fontWeight={500}>
                        {file.PropertyOwnerName}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {file.ServiceOfEstate || 'N/A'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip 
                        label={file.current_department_name || 'Unknown'} 
                        size="small" 
                        variant="outlined" 
                        color="primary"
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="textSecondary">
                        {file.current_editor_name || 'Unknown'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="textSecondary">
                        {dispatchedDate ? dispatchedDate.toLocaleDateString() : 'N/A'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography variant="body2" fontWeight={500} color={file.status === 'REJECTED' ? 'error.main' : 'success.main'}>
                          {returnedDate ? returnedDate.toLocaleDateString() : 'N/A'}
                        </Typography>
                        {file.status === 'REJECTED' && (
                          <Chip 
                            label="Rejected" 
                            size="small" 
                            color="error" 
                            variant="filled"
                            icon={<CancelIcon />}
                          />
                        )}
                      </Box>
                    </TableCell>
                    <TableCell>
                      {processingTime !== null ? (
                        <Chip
                          label={formatDuration(processingTime)}
                          size="small"
                          color={processingTime > 2880 ? "error" : "success"}
                          variant="filled"
                        />
                      ) : (
                        <Typography variant="body2" color="textSecondary">N/A</Typography>
                      )}
                    </TableCell>
                    <TableCell align="center">
                      <Tooltip title="View File Details">
                        <IconButton 
                          color="info" 
                          onClick={() => handleShowFileDetails(file)}
                          sx={{ 
                            backgroundColor: 'rgba(25, 118, 210, 0.1)',
                            '&:hover': { backgroundColor: 'rgba(25, 118, 210, 0.2)' }
                          }}
                        >
                          <InfoIcon />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                    <TableCell align="center">
                      <Tooltip title="View Note">
                        <IconButton 
                          color="primary" 
                          onClick={() => handleShowNotes(file)}
                          sx={{ 
                            backgroundColor: 'rgba(156, 39, 176, 0.1)',
                            '&:hover': { backgroundColor: 'rgba(156, 39, 176, 0.2)' }
                          }}
                        >
                          <NotesIcon />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                    <TableCell>
                      <Tooltip title="Confirm File Arrival">
                        <span>
                          <Button
                            variant="contained"
                            color="success"
                            size="small"
                            startIcon={<CheckCircleIcon />}
                            onClick={async () => {
                              setArrivalProcessingId(file.id);
                              await handleConfirmArrival(file);
                              setArrivalProcessingId(null);
                            }}
                            disabled={arrivalProcessingId === file.id}
                            sx={{ minWidth: 140 }}
                          >
                            {arrivalProcessingId === file.id ? <CircularProgress size={18} color="inherit" /> : "Approve"}
                          </Button>
                        </span>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                );
              })}
              {pendingReturnFiles.length === 0 && (
                <TableRow>
                  <TableCell colSpan={11} align="center">
                    <Box sx={{ py: 4, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                      <CheckCircleIcon sx={{ fontSize: 48, color: '#4caf50' }} />
                      <Typography variant="h6" color="success.main" fontWeight={600}>
                        No Pending Returns/Rejects
                      </Typography>
                      <Typography variant="body2" color="textSecondary">
                        All returned and rejected files have been processed.
                      </Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      {/* Notes Dialog */}
      <Dialog open={showNotesDialog} onClose={() => setShowNotesDialog(false)} maxWidth="xs" fullWidth>
        <DialogTitle>
          {notesDialogContent.actionType === 'reject' ? 'Rejection Note' : 'Return Note'}
        </DialogTitle>
        <DialogContent>
          {notesDialogLoading ? (
            <Box
              display="flex"
              justifyContent="center"
              alignItems="center"
              minHeight="100px"
            >
              <CircularProgress />
            </Box>
          ) : notesDialogContent.note ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2, mt: 1 }}>
              <Box sx={{ 
                background: notesDialogContent.actionType === 'reject' ? '#2d1b1b' : '#222f40', 
                borderRadius: 2, 
                p: 2, 
                width: '100%', 
                border: notesDialogContent.actionType === 'reject' ? '1px solid #f44336' : '1px solid #1976d2' 
              }}>
                <Typography variant="body2" sx={{ color: '#fff', fontWeight: 500 }}>
                  {notesDialogContent.note}
                </Typography>
              </Box>
              <Typography variant="caption" sx={{ color: '#888', mt: 0.5 }}>
                {notesDialogContent.sender} &middot; {notesDialogContent.timestamp ? new Date(notesDialogContent.timestamp).toLocaleString() : ''}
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

      {/* File Details Dialog */}
      <Dialog 
        open={showFileDetailsDialog} 
        onClose={() => setShowFileDetailsDialog(false)} 
        maxWidth="sm" 
        fullWidth
      >
        <DialogTitle sx={{ 
          display: 'flex', 
          alignItems: 'center', 
          gap: 2,
          borderBottom: '2px solid #1976d2',
          pb: 2,
          background: '#222f40'
        }}>
          <InfoIcon color="primary" />
          <Box>
            <Typography variant="h6" fontWeight={700} color="#ffffff">
              File Return Details
            </Typography>
            <Typography variant="body2" color="#b0b8c9">
              Information about the returned file
            </Typography>
          </Box>
        </DialogTitle>
        <DialogContent sx={{ pt: 3, background: '#222f40' }}>
          {fileDetailsLoading ? (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight="200px">
              <CircularProgress />
            </Box>
          ) : selectedFileDetails ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {/* File Basic Info */}
              <Card sx={{ background: '#2a344d', border: '1px solid #3a4b5d' }}>
                <CardContent>
                  <Typography variant="h6" gutterBottom fontWeight={700} color="#ffffff" sx={{ mb: 2 }}>
                    File Information
                  </Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <Typography variant="body2" fontWeight={600} color="#b0b8c9">UPIN:</Typography>
                      <Typography variant="body1" fontWeight={700} color="#03dac6">
                        {selectedFileDetails.UPIN}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" fontWeight={600} color="#b0b8c9">Owner:</Typography>
                      <Typography variant="body1" color="#ffffff">
                        {selectedFileDetails.PropertyOwnerName}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" fontWeight={600} color="#b0b8c9">Service:</Typography>
                      <Typography variant="body1" color="#ffffff">
                        {selectedFileDetails.ServiceOfEstate || 'N/A'}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" fontWeight={600} color="#b0b8c9">Kebele:</Typography>
                      <Typography variant="body1" color="#ffffff">
                        {selectedFileDetails.kebele || 'N/A'}
                      </Typography>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>

              {/* Editor Information */}
              <Card sx={{ background: '#2a344d', border: '1px solid #3a4b5d' }}>
                <CardContent>
                  <Typography variant="h6" gutterBottom fontWeight={700} color="#03dac6" sx={{ mb: 2 }}>
                    Editor Information
                  </Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={6}>
                      <Typography variant="body2" fontWeight={600} color="#b0b8c9">Editor Name:</Typography>
                      <Typography variant="body1" fontWeight={600} color="#ffffff">
                        {selectedFileDetails.editorDetails?.name || 'Unknown'}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" fontWeight={600} color="#b0b8c9">Department:</Typography>
                      <Typography variant="body1" color="#ffffff">
                        {selectedFileDetails.editorDetails?.department || 'Unknown'}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" fontWeight={600} color="#b0b8c9">Checked Out:</Typography>
                      <Typography variant="body1" color="#ffffff">
                        {selectedFileDetails.editorDetails?.checkedOutAt ? 
                          new Date(selectedFileDetails.editorDetails.checkedOutAt).toLocaleString() : 'N/A'}
                      </Typography>
                    </Grid>
                    <Grid item xs={6}>
                      <Typography variant="body2" fontWeight={600} color="#b0b8c9">Checked In:</Typography>
                      <Typography variant="body1" color="#ffffff">
                        {selectedFileDetails.editorDetails?.checkedInAt ? 
                          new Date(selectedFileDetails.editorDetails.checkedInAt).toLocaleString() : 'N/A'}
                      </Typography>
                    </Grid>
                    <Grid item xs={12}>
                      <Typography variant="body2" fontWeight={600} color="#b0b8c9">Time with Editor:</Typography>
                      {selectedFileDetails.editorDetails?.timeWithEditor !== null ? (
                        <Chip
                          label={formatDuration(selectedFileDetails.editorDetails.timeWithEditor)}
                          size="medium"
                          color={selectedFileDetails.editorDetails.timeWithEditor > 2880 ? "error" : "success"}
                          variant="filled"
                          sx={{ mt: 1 }}
                        />
                      ) : (
                        <Typography variant="body1" color="#b0b8c9">N/A</Typography>
                      )}
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>

              {/* Return/Reject Notes */}
              <Card sx={{ background: '#2a344d', border: '1px solid #3a4b5d' }}>
                <CardContent>
                  <Typography variant="h6" gutterBottom fontWeight={700} color="#bb86fc" sx={{ mb: 2 }}>
                    {selectedFileDetails.editorDetails?.actionType === 'reject' ? 'Rejection Notes' : 'Return Notes'}
                  </Typography>
                  {selectedFileDetails.editorDetails?.notes ? (
                    <Box sx={{ 
                      background: '#1a1a2e', 
                      borderRadius: 2, 
                      p: 2, 
                      border: '1px solid #3a4b5d',
                      minHeight: 80
                    }}>
                      <Typography variant="body1" color="#ffffff" sx={{ lineHeight: 1.6 }}>
                        {selectedFileDetails.editorDetails.notes}
                      </Typography>
                    </Box>
                  ) : (
                    <Box sx={{ 
                      background: '#1a1a2e', 
                      borderRadius: 2, 
                      p: 2, 
                      border: '1px solid #3a4b5d',
                      minHeight: 80,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}>
                      <Typography variant="body1" color="#b0b8c9" fontStyle="italic">
                        No notes provided by the editor
                      </Typography>
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Box>
          ) : (
            <Typography variant="body2" color="#b0b8c9">
              No file details available.
            </Typography>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 0, background: '#222f40', borderTop: '1px solid #3a4b5d' }}>
          <Button 
            onClick={() => setShowFileDetailsDialog(false)} 
            variant="outlined"
            sx={{ color: '#b0b8c9', borderColor: '#b0b8c9' }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );

  const renderHistoryTab = () => (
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
          <Grid item xs={12} md={3}>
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
          <Grid item xs={12} sm={6} md={2}>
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

          {/* User Filter */}
          <Grid item xs={12} sm={6} md={2}>
            <FormControl fullWidth size="small">
              <InputLabel>User</InputLabel>
              <Select
                value={historyFilters.user}
                onChange={(e) =>
                  setHistoryFilters((prev) => ({
                    ...prev,
                    user: e.target.value,
                  }))
                }
                label="User"
              >
                <MenuItem value="ALL">All Users</MenuItem>
                {getUniqueUsers().map((user) => (
                  <MenuItem key={user} value={user}>
                    {user}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* Date Range Filter */}
          <Grid item xs={12} sm={6} md={2}>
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
          <Grid item xs={12} sm={6} md={3}>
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
            Showing {getFilteredHistory().length} of {history.length} history
            entries
          </Typography>
        </Box>
      </Paper>

      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom color="info.main">
            <HistoryIcon sx={{ mr: 1 }} /> File Room History
          </Typography>
          {historyLoading ? (
            <Box
              display="flex"
              justifyContent="center"
              alignItems="center"
              minHeight="100px"
            >
              <CircularProgress />
            </Box>
          ) : (
            <TableContainer component={Paper}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Action</TableCell>
                    <TableCell>Details</TableCell>
                    <TableCell>User</TableCell>
                    <TableCell>Timestamp</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {getFilteredHistory().map((log, idx) => (
                    <TableRow key={idx}>
                      <TableCell>{log.action.replace("_", " ")}</TableCell>
                      <TableCell>{log.details}</TableCell>
                      <TableCell>{log.user}</TableCell>
                      <TableCell>
                        {new Date(log.timestamp).toLocaleString()}
                      </TableCell>
                    </TableRow>
                  ))}
                  {getFilteredHistory().length === 0 && (
                    <TableRow>
                      <TableCell colSpan={4} align="center">
                        <Typography variant="body2" color="textSecondary">
                          {history.length === 0
                            ? "No history available"
                            : "No history entries match the current filters"}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>
    </>
  );

  // Dispatch Reason Modal
  const renderDispatchReasonModal = () => (
    <Dialog
      open={showDispatchModal}
      onClose={handleCloseDispatchModal}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle>Dispatch Files - Reason Required</DialogTitle>
      <DialogContent>
        <MuiTextField
          label="Reason for Dispatch"
          value={dispatchReason}
          onChange={(e) => setDispatchReason(e.target.value)}
          fullWidth
          multiline
          minRows={3}
          required
          autoFocus
          margin="normal"
          placeholder="Please provide a reason for dispatching these files."
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={handleCloseDispatchModal}>Cancel</Button>
        <Button
          onClick={handleDispatch}
          variant="contained"
          disabled={!dispatchReason.trim() || dispatching}
        >
          {dispatching ? "Dispatching..." : "Dispatch"}
        </Button>
      </DialogActions>
    </Dialog>
  );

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
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" fontWeight="bold" gutterBottom>
        File Dispatch - File Room
      </Typography>
      <Collapse in={!!message}>
        <Alert severity="success" onClose={() => setMessage("")} sx={{ mb: 2 }}>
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
      <Tabs 
        value={tab} 
        onChange={(_, v) => setTab(v)} 
        sx={{ mb: 3, minHeight: 48, gap: 4 }}
        TabIndicatorProps={{ style: { height: 4, borderRadius: 2 } }}
      >
        <Tab label="Dispatch" sx={{ minWidth: 120, mx: 2, px: 3, fontWeight: 600, fontSize: '1.05rem' }} />
        <Tab 
          label={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <NotificationsIcon sx={{ color: '#1976d2', fontSize: 20 }} />
              <span style={{ fontWeight: 600, fontSize: '1.05rem' }}>Pending Return</span>
              <Badge badgeContent={pendingReturnFiles.length} color="info" max={99} sx={{ ml: 1.5, '& .MuiBadge-badge': { fontWeight: 700, fontSize: '1em', minWidth: 22, height: 22 } }} />
            </Box>
          }
          sx={{ minWidth: 180, mx: 2, px: 3, fontWeight: 600, fontSize: '1.05rem' }}
        />
        <Tab 
          label={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <WarningAmberIcon sx={{ color: '#ff9800', fontSize: 20 }} />
              <span style={{ fontWeight: 600, fontSize: '1.05rem' }}>Overdue</span>
              <Badge badgeContent={overdueFiles.length} color="error" max={99} sx={{ ml: 1.5, '& .MuiBadge-badge': { fontWeight: 700, fontSize: '1em', minWidth: 22, height: 22 } }} />
            </Box>
          }
          sx={{ minWidth: 160, mx: 2, px: 3, fontWeight: 600, fontSize: '1.05rem' }}
        />
        <Tab label="History" sx={{ minWidth: 120, mx: 2, px: 3, fontWeight: 600, fontSize: '1.05rem' }} />
      </Tabs>
      <Divider sx={{ mb: 2 }} />
      {tab === 0 && renderDispatchTab()}
      {tab === 1 && renderPendingTab()}
      {tab === 2 && renderOverdueTab()}
      {tab === 3 && renderHistoryTab()}
      {renderDispatchReasonModal()}

      {/* Workflow Chart Dialog */}
      <Dialog 
        open={showWorkflowChartDialog} 
        onClose={() => setShowWorkflowChartDialog(false)} 
        maxWidth="lg" 
        fullWidth
        className="workflow-dialog"
        disableEscapeKeyDown={false}
        onEscapeKeyDown={() => setShowWorkflowChartDialog(false)}
        onBackdropClick={() => setShowWorkflowChartDialog(false)}
      >
        <DialogTitle sx={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between',
          borderBottom: '2px solid #ff9800',
          pb: 2,
          background: '#222f40'
        }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <TimelineIcon color="warning" />
            <Box>
              <Typography variant="h6" fontWeight={700} color="#ffffff">
                File Workflow History
              </Typography>
              <Typography variant="body2" color="#b0b8c9">
                Complete workflow timeline for file {selectedFileWorkflow?.UPIN}
              </Typography>
            </Box>
          </Box>
          <IconButton
            onClick={() => setShowWorkflowChartDialog(false)}
            sx={{ 
              color: '#b0b8c9',
              '&:hover': { 
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
                color: '#ffffff'
              }
            }}
          >
            <ClearIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: 3, background: '#222f40', minHeight: '600px' }}>
          {workflowChartLoading ? (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
              <CircularProgress />
            </Box>
          ) : selectedFileWorkflow?.workflowSteps && selectedFileWorkflow.workflowSteps.length > 0 ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {/* File Summary */}
              <Card sx={{ background: '#2a344d', border: '1px solid #3a4b5d' }}>
                <CardContent>
                  <Grid container spacing={2} alignItems="center">
                    <Grid item xs={12} md={6}>
                      <Typography variant="h6" color="#ffffff" fontWeight={700} gutterBottom>
                        File Information
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 4 }}>
                        <Box>
                          <Typography variant="body2" color="#b0b8c9">UPIN:</Typography>
                          <Typography variant="body1" color="#03dac6" fontWeight={600}>
                            {selectedFileWorkflow.UPIN}
                          </Typography>
                        </Box>
                        <Box>
                          <Typography variant="body2" color="#b0b8c9">Owner:</Typography>
                          <Typography variant="body1" color="#ffffff">
                            {selectedFileWorkflow.PropertyOwnerName}
                          </Typography>
                        </Box>
                      </Box>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <Box sx={{ display: 'flex', gap: 4 }}>
                        <Box>
                          <Typography variant="body2" color="#b0b8c9">Current Status:</Typography>
                          <Chip 
                            label={selectedFileWorkflow.status?.replace('_', ' ')} 
                            color="warning" 
                            variant="filled"
                            size="small"
                          />
                        </Box>
                        <Box>
                          <Typography variant="body2" color="#b0b8c9">Overdue Time:</Typography>
                          <Typography variant="body1" color="#ff9800" fontWeight={600}>
                            {formatDuration(selectedFileWorkflow.overdueHours)}
                          </Typography>
                        </Box>
                      </Box>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>

              {/* Workflow Timeline */}
              <Card sx={{ background: '#2a344d', border: '1px solid #3a4b5d' }}>
                <CardContent>
                  <Typography variant="h6" color="#ffffff" fontWeight={700} gutterBottom sx={{ mb: 3 }}>
                    File Location History ({selectedFileWorkflow.totalSteps} entries)
                  </Typography>
                  
                  <Box sx={{ position: 'relative' }}>
                    {/* Timeline Line */}
                    <Box sx={{
                      position: 'absolute',
                      left: 24,
                      top: 0,
                      bottom: 0,
                      width: 2,
                      borderRadius: 1
                    }} className="timeline-line" />
                    
                    {/* Timeline Steps */}
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                      {selectedFileWorkflow.workflowSteps.map((step, index) => (
                        <Box key={step.id} sx={{ display: 'flex', alignItems: 'flex-start', gap: 3 }} className="workflow-timeline-step">
                          {/* Step Icon */}
                          <Box sx={{
                            width: 48,
                            height: 48,
                            borderRadius: '50%',
                            background: step.status === 'active' ? 
                              `linear-gradient(135deg, ${step.color} 0%, ${step.color}dd 100%)` : 
                              step.color,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxShadow: step.status === 'active' ? 
                              `0 0 20px ${step.color}40` : '0 4px 8px rgba(0,0,0,0.2)',
                            border: step.status === 'active' ? `3px solid ${step.color}` : 'none',
                            zIndex: 2,
                            position: 'relative'
                          }} className={`workflow-step-icon ${step.status === 'active' ? 'active' : ''}`}>
                            <Box sx={{ color: '#ffffff', fontSize: 20 }}>
                              {step.icon}
                            </Box>
                          </Box>
                          
                          {/* Step Content */}
                          <Box sx={{ flex: 1, background: '#1a1a2e', borderRadius: 2, p: 3, border: '1px solid #3a4b5d' }} className="workflow-step-content">
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                              <Box>
                                <Typography variant="h6" color="#ffffff" fontWeight={700}>
                                  {step.title}
                                </Typography>
                                <Typography variant="body2" color="#b0b8c9" sx={{ mt: 0.5 }}>
                                  {step.description}
                                </Typography>
                              </Box>
                              <Chip 
                                label={step.status === 'active' ? 'Current' : 'Completed'} 
                                color={step.status === 'active' ? 'warning' : 'success'}
                                size="small"
                                variant="filled"
                                className={`status-chip ${step.status === 'active' ? 'active' : ''}`}
                              />
                            </Box>
                            
                            {/* Step Details */}
                            <Grid container spacing={2} sx={{ mt: 2 }}>
                              <Grid item xs={12} sm={6} md={3}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                  <LocationIcon sx={{ color: '#b0b8c9', fontSize: 16 }} />
                                  <Box>
                                    <Typography variant="caption" color="#b0b8c9">Location</Typography>
                                    <Typography variant="body2" color="#ffffff">
                                      {step.details.location}
                                    </Typography>
                                  </Box>
                                </Box>
                              </Grid>
                              <Grid item xs={12} sm={6} md={3}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                  <PersonIcon sx={{ color: '#b0b8c9', fontSize: 16 }} />
                                  <Box>
                                    <Typography variant="caption" color="#b0b8c9">Person</Typography>
                                    <Typography variant="body2" color="#ffffff">
                                      {step.details.person}
                                    </Typography>
                                  </Box>
                                </Box>
                              </Grid>
                              <Grid item xs={12} sm={6} md={3}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                  <TimeIcon sx={{ color: '#b0b8c9', fontSize: 16 }} />
                                  <Box>
                                    <Typography variant="caption" color="#b0b8c9">Time</Typography>
                                    <Typography variant="body2" color="#ffffff">
                                      {new Date(step.timestamp).toLocaleString()}
                                    </Typography>
                                  </Box>
                                </Box>
                              </Grid>
                              {step.details.duration !== null && (
                                <Grid item xs={12} sm={6} md={3}>
                                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                    <TimeIcon sx={{ color: '#b0b8c9', fontSize: 16 }} />
                                    <Box>
                                      <Typography variant="caption" color="#b0b8c9">Duration</Typography>
                                      <Typography variant="body2" color="#ffffff">
                                        {formatDuration(step.details.duration)}
                                      </Typography>
                                    </Box>
                                  </Box>
                                </Grid>
                              )}
                            </Grid>
                            
                            {/* Notes */}
                            {step.details.notes && (
                              <Box sx={{ mt: 2, p: 2, background: '#2a344d', borderRadius: 1, border: '1px solid #3a4b5d' }}>
                                <Typography variant="caption" color="#b0b8c9" fontWeight={600}>
                                  Notes:
                                </Typography>
                                <Typography variant="body2" color="#ffffff" sx={{ mt: 0.5 }}>
                                  {step.details.notes}
                                </Typography>
                              </Box>
                            )}
                          </Box>
                        </Box>
                      ))}
                    </Box>
                  </Box>
                </CardContent>
              </Card>

              {/* File Status Summary */}
              <Card sx={{ background: '#2a344d', border: '1px solid #3a4b5d' }}>
                <CardContent>
                  <Typography variant="h6" color="#ffffff" fontWeight={700} gutterBottom>
                    File Status Summary
                  </Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={12} md={6}>
                      <Box sx={{ 
                        p: 2, 
                        background: (() => {
                          if (selectedFileWorkflow.status === 'IN_FILE_ROOM') return 'rgba(76, 175, 80, 0.1)';
                          if (selectedFileWorkflow.status === 'WITH_EDITOR') return 'rgba(255, 152, 0, 0.1)';
                          if (selectedFileWorkflow.status === 'DISPATCHED') return 'rgba(33, 150, 243, 0.1)';
                          return 'rgba(156, 39, 176, 0.1)';
                        })(), 
                        borderRadius: 2, 
                        border: `1px solid ${(() => {
                          if (selectedFileWorkflow.status === 'IN_FILE_ROOM') return 'rgba(76, 175, 80, 0.3)';
                          if (selectedFileWorkflow.status === 'WITH_EDITOR') return 'rgba(255, 152, 0, 0.3)';
                          if (selectedFileWorkflow.status === 'DISPATCHED') return 'rgba(33, 150, 243, 0.3)';
                          return 'rgba(156, 39, 176, 0.3)';
                        })()}`,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 2
                      }} className="risk-card">
                        <Box sx={{ 
                          color: (() => {
                            if (selectedFileWorkflow.status === 'IN_FILE_ROOM') return '#4caf50';
                            if (selectedFileWorkflow.status === 'WITH_EDITOR') return '#ff9800';
                            if (selectedFileWorkflow.status === 'DISPATCHED') return '#2196f3';
                            return '#9c27b0';
                          })(),
                          fontSize: 32 
                        }}>
                          {(() => {
                            if (selectedFileWorkflow.status === 'IN_FILE_ROOM') return <LocationIcon />;
                            if (selectedFileWorkflow.status === 'WITH_EDITOR') return <PersonIcon />;
                            if (selectedFileWorkflow.status === 'DISPATCHED') return <SendIcon />;
                            return <InfoIcon />;
                          })()}
                        </Box>
                        <Box>
                          <Typography variant="h6" color={(() => {
                            if (selectedFileWorkflow.status === 'IN_FILE_ROOM') return '#4caf50';
                            if (selectedFileWorkflow.status === 'WITH_EDITOR') return '#ff9800';
                            if (selectedFileWorkflow.status === 'DISPATCHED') return '#2196f3';
                            return '#9c27b0';
                          })()} fontWeight={700}>
                            {selectedFileWorkflow.status?.replace('_', ' ')}
                          </Typography>
                          <Typography variant="body2" color="#b0b8c9">
                            {(() => {
                              if (selectedFileWorkflow.status === 'IN_FILE_ROOM') return 'File is available for dispatch';
                              if (selectedFileWorkflow.status === 'WITH_EDITOR') return 'File is being processed by editor';
                              if (selectedFileWorkflow.status === 'DISPATCHED') return 'File is dispatched and awaiting acceptance';
                              return 'Current file status';
                            })()}
                          </Typography>
                        </Box>
                      </Box>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <Box sx={{ 
                        p: 2, 
                        background: 'rgba(33, 150, 243, 0.1)', 
                        borderRadius: 2, 
                        border: '1px solid rgba(33, 150, 243, 0.3)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 2
                      }} className="risk-card">
                        <InfoIcon sx={{ color: '#2196f3', fontSize: 32 }} />
                        <Box>
                          <Typography variant="h6" color="#2196f3" fontWeight={700}>
                            Next Action
                          </Typography>
                          <Typography variant="body2" color="#b0b8c9">
                            {(() => {
                              if (selectedFileWorkflow.status === 'IN_FILE_ROOM') return 'Ready to dispatch to department';
                              if (selectedFileWorkflow.status === 'WITH_EDITOR') return `Contact ${selectedFileWorkflow.current_editor_name || 'editor'} for updates`;
                              if (selectedFileWorkflow.status === 'DISPATCHED') return `Wait for ${selectedFileWorkflow.current_editor_name || 'editor'} to accept`;
                              return 'Monitor file status';
                            })()}
                          </Typography>
                        </Box>
                      </Box>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Box>
          ) : (
            <Box sx={{ 
              display: 'flex', 
              flexDirection: 'column', 
              alignItems: 'center', 
              justifyContent: 'center', 
              minHeight: '400px',
              gap: 2
            }}>
              <TimelineIcon sx={{ fontSize: 64, color: '#b0b8c9' }} />
              <Typography variant="h6" color="#b0b8c9" fontWeight={600}>
                No Workflow Data Available
              </Typography>
              <Typography variant="body2" color="#b0b8c9" textAlign="center">
                Unable to fetch workflow history for this file. This may be due to network issues or the file may not have any workflow activity yet.
              </Typography>
              <Button
                variant="outlined"
                onClick={() => setShowWorkflowChartDialog(false)}
                sx={{ mt: 2, color: '#b0b8c9', borderColor: '#b0b8c9' }}
              >
                Close
              </Button>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 3, pt: 0, background: '#222f40', borderTop: '1px solid #3a4b5d' }}>
          <Button 
            onClick={() => setShowWorkflowChartDialog(false)} 
            variant="outlined"
            sx={{ color: '#b0b8c9', borderColor: '#b0b8c9' }}
          >
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default FileDispatchPage;
