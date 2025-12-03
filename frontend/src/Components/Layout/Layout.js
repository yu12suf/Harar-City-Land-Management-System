// src/Components/Layout/Layout.js
import React, { useState, useEffect, useCallback } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Avatar,
  Menu,
  MenuItem,
  IconButton,
  Box,
  Typography,
  Divider,
  ListItemIcon,
  ListItemText,
  CssBaseline,
  Badge,
} from "@mui/material";
import {
  AccountCircle,
  Person,
  Logout,
  KeyboardArrowDown,
  ChevronLeft as ChevronLeftIcon, // Left arrow for sidebar toggle
  ChevronRight as ChevronRightIcon, // Right arrow for sidebar toggle
  Dashboard as DashboardIcon, // For Workflow Dashboard
  FolderOpen as FolderOpenIcon, // For ማውጫ (Files)
  AddCircleOutline as AddCircleOutlineIcon, // For Add New File
  EditOutlined as EditOutlinedIcon, // For Edit File
  Storage as StorageIcon, // For ፋይል ቆጠራ (File Count)
  Work as WorkIcon, // For File Dispatch
  Queue as QueueIcon, // For My Queue
  Settings as SettingsGearIcon, // For Department Management
  BarChart as BarChartIcon, // For Graphs
  Security as SecurityIcon, // For Audit Logs
  Description as DescriptionIcon,
  // Removed unused icons based on ESLint warnings
  // People as PeopleIcon,
  // Business as BusinessIcon,
  // TrendingUp as TrendingUpIcon,
  // LocalShipping as LocalShippingIcon,
  // PlaylistAddCheck as PlaylistAddCheckIcon,
} from "@mui/icons-material";
import authService from "../../services/authService";
import "./Layout.css";

// Accept onLogout as a prop
const Layout = ({ children, onLogout }) => {
  const navigate = useNavigate();
  const location = useLocation(); // Get current location
  const [profileData, setProfileData] = useState(null);
  const [anchorEl, setAnchorEl] = useState(null);
  const [userGroups, setUserGroups] = useState([]);
  // Removed isSidebarOpen state as the sidebar will no longer hide
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false); // State for desktop sidebar collapse
  const [queueCount, setQueueCount] = useState(0);

  const currentPath = location.pathname; // Get current path for active link

  useEffect(() => {
    fetchProfileData();
    setUserGroups(authService.getCurrentUserGroups());
    // Fetch My Queue count for editors
    if (authService.getCurrentUserGroups().includes("Editors")) {
      fetchQueueCount();
    }
  }, []);

  const fetchProfileData = async () => {
    try {
      const data = await authService.getProfile();
      setProfileData(data);
    } catch (error) {
      console.error("Error fetching profile data:", error);
    }
  };

  const fetchQueueCount = async () => {
    try {
      // You may need to adjust this endpoint to match your backend
      const files = await import("../../services/workflowService").then((m) =>
        m.default.getMyAssignedFiles()
      );
      setQueueCount(files.filter((f) => f.status === "DISPATCHED").length);
    } catch (error) {
      setQueueCount(0);
    }
  };

  const handleProfileClick = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleProfilePage = () => {
    handleClose();
    navigate("/profile");
  };

  const handleLogout = useCallback(() => {
    handleClose();
    onLogout();
  }, [onLogout]); // Added onLogout to dependencies

  // Removed toggleSidebar function as it's no longer needed for a hidden mobile sidebar
  // const toggleSidebar = () => { setIsSidebarOpen(!isSidebarOpen); };

  const toggleDesktopSidebarCollapse = () => {
    setIsSidebarCollapsed(!isSidebarCollapsed);
  };

  const open = Boolean(anchorEl);

  // Check user permissions for workflow features
  const isFileRoomOperator = userGroups.includes("File Tracker");
  const isEditor = userGroups.includes("Editors");
  const isAdministrator = userGroups.includes("Administrators");
  const isSuperuser = authService.getIsSuperuser();

  const handleNavLinkClick = (path) => {
    navigate(path);
    // Removed conditional closing of sidebar on mobile, as sidebar is now always visible
  };

  return (
    <Box sx={{ display: "flex", minHeight: "100vh", flexDirection: "column" }}>
      <CssBaseline /> {/* Apply global CSS resets */}
      {/* Main content with sidebar */}
      <Box sx={{ display: "flex", flexGrow: 1 }}>
        {/* Sidebar */}
        <nav
          className={`sidebar no-print ${
            isSidebarCollapsed ? "collapsed" : ""
          }`}
          role="navigation"
          aria-label="Main navigation"
        >
          {/* Logo removed */}
          <div className="sidebar-header">
            <IconButton
              onClick={toggleDesktopSidebarCollapse}
              className="sidebar-toggle-btn"
            >
              {isSidebarCollapsed ? <ChevronRightIcon /> : <ChevronLeftIcon />}
            </IconButton>
          </div>
          <ul>
            <li>
              <Link
                to="/"
                className={currentPath === "/" ? "active" : ""}
                tabIndex={0}
                aria-current={currentPath === "/" ? "page" : undefined}
                onClick={() => handleNavLinkClick("/")}
              >
                <StorageIcon className="menu-icon" />
                <span>ቤተ ፋይል ቁጥር</span>
              </Link>
            </li>
            <li>
              <Link
                to="/files"
                className={currentPath === "/files" ? "active" : ""}
                tabIndex={0}
                aria-current={currentPath === "/files" ? "page" : undefined}
                onClick={() => handleNavLinkClick("/files")}
              >
                <FolderOpenIcon className="menu-icon" />
                <span>ማውጫ</span>
              </Link>
            </li>

            {/* Admin/Editor/FileTracker Specific Buttons (moved from Home.js) */}
            {(isAdministrator || isSuperuser || isEditor) && ( // Assuming only these roles can add/edit files
              <>
                <li>
                  <Link
                    to="/addfile"
                    className={currentPath === "/addfile" ? "active" : ""}
                    tabIndex={0}
                    aria-current={
                      currentPath === "/addfile" ? "page" : undefined
                    }
                    onClick={() => handleNavLinkClick("/addfile")}
                  >
                    <AddCircleOutlineIcon className="menu-icon" />
                    <span>Add New File</span>
                  </Link>
                </li>
                <li>
                  <Link
                    to="/editfile"
                    className={currentPath === "/editfile" ? "active" : ""}
                    tabIndex={0}
                    aria-current={
                      currentPath === "/editfile" ? "page" : undefined
                    }
                    onClick={() => handleNavLinkClick("/editfile")}
                  >
                    <EditOutlinedIcon className="menu-icon" />
                    <span>Edit File</span>
                  </Link>
                </li>
              </>
            )}

            {/* Workflow Navigation - File Room Operators */}
            {isFileRoomOperator && (
              <li>
                <Link
                  to="/file-dispatch"
                  className={currentPath === "/file-dispatch" ? "active" : ""}
                  tabIndex={0}
                  aria-current={
                    currentPath === "/file-dispatch" ? "page" : undefined
                  }
                  onClick={() => handleNavLinkClick("/file-dispatch")}
                >
                  <WorkIcon className="menu-icon" />
                  <span>File Dispatch</span>
                </Link>
              </li>
            )}

            {/* Workflow Navigation - Editors */}
            {isEditor && (
              <li>
                <Link
                  to="/editor-queue"
                  className={currentPath === "/editor-queue" ? "active" : ""}
                  tabIndex={0}
                  aria-current={
                    currentPath === "/editor-queue" ? "page" : undefined
                  }
                  onClick={() => handleNavLinkClick("/editor-queue")}
                >
                  <QueueIcon className="menu-icon" />
                  <span
                    style={{ display: "flex", alignItems: "center", gap: 6 }}
                  >
                    My Queue
                    {queueCount > 0 && (
                      <Badge
                        badgeContent={queueCount}
                        color="info"
                        max={99}
                        sx={{
                          ml: 1,
                          "& .MuiBadge-badge": {
                            fontWeight: 700,
                            fontSize: "0.95em",
                            minWidth: 20,
                            height: 20,
                          },
                        }}
                      />
                    )}
                  </span>
                </Link>
              </li>
            )}

            {/* Workflow Navigation - Administrators and Superusers */}
            {(isAdministrator || isSuperuser) && (
              <>
                <li>
                  <Link
                    to="/workflow-dashboard"
                    className={
                      currentPath === "/workflow-dashboard" ? "active" : ""
                    }
                    tabIndex={0}
                    aria-current={
                      currentPath === "/workflow-dashboard" ? "page" : undefined
                    }
                    onClick={() => handleNavLinkClick("/workflow-dashboard")}
                  >
                    <DashboardIcon className="menu-icon" />
                    <span>Workflow Dashboard</span>
                  </Link>
                </li>
                <li>
                  <Link
                    to="/departments"
                    className={currentPath === "/departments" ? "active" : ""}
                    tabIndex={0}
                    aria-current={
                      currentPath === "/departments" ? "page" : undefined
                    }
                    onClick={() => handleNavLinkClick("/departments")}
                  >
                    <SettingsGearIcon className="menu-icon" />
                    <span>Department Management</span>
                  </Link>
                </li>
                <li>
                  <Link
                    to="/report"
                    className={currentPath === "/report" ? "active" : ""}
                    tabIndex={0}
                    aria-current={
                      currentPath === "/report" ? "page" : undefined
                    }
                    onClick={() => handleNavLinkClick("/report")}
                  >
                    <DescriptionIcon className="menu-icon" />
                    <span>ሪፖርት</span>
                  </Link>
                </li>
                <li>
                  <Link
                    to="/graph"
                    className={currentPath === "/graph" ? "active" : ""}
                    tabIndex={0}
                    aria-current={currentPath === "/graph" ? "page" : undefined}
                    onClick={() => handleNavLinkClick("/graph")}
                  >
                    <BarChartIcon className="menu-icon" />
                    <span>Graphs</span>
                  </Link>
                </li>
                <li>
                  <Link
                    to="/audit-logs"
                    className={currentPath === "/audit-logs" ? "active" : ""}
                    tabIndex={0}
                    aria-current={
                      currentPath === "/audit-logs" ? "page" : undefined
                    }
                    onClick={() => handleNavLinkClick("/audit-logs")}
                  >
                    <SecurityIcon className="menu-icon" />
                    <span>Audit Logs</span>
                  </Link>
                </li>
              </>
            )}
          </ul>
          {/* Move profile/account section to the bottom, above the footer */}
          <div style={{ marginTop: "auto", width: "100%" }}>
            <div className="sidebar-account-badge">
              <div
                className="sidebar-account-badge-avatar-wrapper"
                onClick={handleProfileClick}
                tabIndex={0}
                role="button"
                aria-label="Account menu"
                onKeyPress={(e) => {
                  if (e.key === "Enter" || e.key === " ") handleProfileClick(e);
                }}
              >
                <Avatar
                  src={profileData?.profile_picture}
                  sx={{
                    width: 56,
                    height: 56,
                    bgcolor: "#1976d2",
                    border: "3px solid #fff",
                    boxShadow: "0 4px 16px rgba(25, 118, 210, 0.15)",
                    mb: 1,
                  }}
                >
                  {profileData?.display_name?.charAt(0)?.toUpperCase() ||
                    profileData?.username?.charAt(0)?.toUpperCase() || (
                      <AccountCircle />
                    )}
                </Avatar>
              </div>
              <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={handleClose}
                PaperProps={{
                  elevation: 3,
                  sx: {
                    minWidth: 220,
                    mt: 1,
                    borderRadius: 2,
                    backgroundColor: "#fff",
                    color: "#222",
                    p: 0,
                  },
                }}
                transformOrigin={{ horizontal: "right", vertical: "top" }}
                anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
              >
                <Box sx={{ px: 2, py: 1.5, borderBottom: "1px solid #e0e0e0" }}>
                  <Typography
                    variant="subtitle2"
                    fontWeight={700}
                    sx={{ color: "#1976d2", mb: 0.2 }}
                  >
                    {profileData?.display_name ||
                      profileData?.username ||
                      "User"}
                  </Typography>
                  <Typography variant="caption" sx={{ color: "#666" }}>
                    {profileData?.email || ""}
                  </Typography>
                </Box>
                <MenuItem onClick={handleProfilePage}>
                  <Person sx={{ mr: 2, fontSize: 20, color: "#1976d2" }} />
                  <Typography variant="body2">Profile</Typography>
                </MenuItem>
                <Divider sx={{ my: 0.5, borderColor: "#e0e0e0" }} />
                <MenuItem onClick={handleLogout}>
                  <Logout sx={{ mr: 2, fontSize: 20, color: "#d32f2f" }} />
                  <Typography variant="body2">Logout</Typography>
                </MenuItem>
              </Menu>
              <Typography
                variant="body2"
                sx={{
                  color: "#b0b8c9",
                  mt: 1,
                  fontWeight: 600,
                  fontSize: "0.95rem",
                }}
              >
                {profileData?.display_name || profileData?.username || "User"}
              </Typography>
            </div>
          </div>
        </nav>
        {/* Main Content Area */}
        <main className="content-area">{children}</main>
      </Box>
      {/* Footer moved into sidebar */}
    </Box>
  );
};

export default Layout;
