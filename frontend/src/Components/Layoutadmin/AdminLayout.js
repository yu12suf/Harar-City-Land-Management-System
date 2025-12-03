// frontend/src/components/Layoutadmin/AdminLayout.js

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
  Button,
} from "@mui/material";
import {
  AccountCircle,
  Person,
  Settings,
  Logout,
  KeyboardArrowDown,
  Dashboard as DashboardIcon,
  Assessment as ReportsIcon,
  BarChart as GraphsIcon,
  People as UserManagementIcon,
  History as AuditLogsIcon,
  Business as DepartmentsIcon,
  TrendingUp as WorkflowDashboardIcon,
  Home as VisitWebsiteIcon,
  Notifications as NotificationsIcon,
} from "@mui/icons-material";
import "./AdminLayout.css";
import authService from "../../services/authService";

const AdminLayout = ({ children, onLogout, userGroups: userGroupsProp }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [profileData, setProfileData] = useState(null);
  const [anchorEl, setAnchorEl] = useState(null);
  const [loading, setLoading] = useState(true);

  const userGroups = userGroupsProp || authService.getCurrentUserGroups();
  const isAdministrator = userGroups.includes("Administrators");

  const fetchProfileData = useCallback(async () => {
    try {
      const data = await authService.getProfile();
      setProfileData(data);
    } catch (error) {
      console.error("Failed to fetch profile data:", error);
      onLogout();
    } finally {
      setLoading(false);
    }
  }, [onLogout]);

  useEffect(() => {
    fetchProfileData();
  }, [fetchProfileData]);

  const handleMenu = (event) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    handleClose();
    onLogout();
    navigate("/login");
  };

  const isActiveLink = (path) => {
    return (
      location.pathname === path ||
      (path === "/admin/dashboard" && location.pathname === "/admin")
    );
  };

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "100vh",
          backgroundColor: "#1e2439",
          color: "#e0e0e0",
        }}
      >
        <Typography variant="h5">Loading Admin Panel...</Typography>
      </Box>
    );
  }

  return (
    <Box className="admin-layout-container">
      {/* Admin Top Header Bar */}
      <Box
        className="admin-top-header-bar"
        sx={{
          width: "100%",
          height: 56,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          px: 3,
          boxSizing: "border-box",
          boxShadow: 1,
          position: "fixed",
          top: 0,
          left: 0,
          zIndex: 200,
        }}
      >
        {/* Logo and title centered */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            position: "absolute",
            left: 24,
            top: 0,
            height: 56,
          }}
        >
          <img
            src="/logo.png"
            alt="Logo"
            className="admin-logo-circle"
            style={{
              width: 40,
              height: 40,
              borderRadius: "50%",
              marginRight: 12,
            }}
          />
        </Box>
        <Typography
          variant="h6"
          className="admin-header-title"
          sx={{
            fontWeight: 700,
            letterSpacing: 1,
            textAlign: "center",
            flex: 1,
          }}
        >
          የመሬት ልማትና ማኔጅመንት ባለስልጣን
        </Typography>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 2,
            position: "absolute",
            right: 24,
            top: 0,
            height: 56,
          }}
        >
          <IconButton color="inherit" className="admin-header-notification-btn">
            <NotificationsIcon />
          </IconButton>
          <div
            className="admin-header-account-avatar-wrapper"
            onClick={handleMenu}
            tabIndex={0}
            role="button"
            aria-label="Account menu"
            onKeyPress={(e) => {
              if (e.key === "Enter" || e.key === " ") handleMenu(e);
            }}
          >
            <Avatar
              src={profileData?.profile_picture}
              className="admin-header-avatar"
              sx={{
                width: 36,
                height: 36,
                bgcolor: "#1976d2",
                border: "2px solid #fff",
                boxShadow: "0 2px 8px rgba(25, 118, 210, 0.10)",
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
                {profileData?.display_name || profileData?.username || "User"}
              </Typography>
              <Typography variant="caption" sx={{ color: "#666" }}>
                {profileData?.email || ""}
              </Typography>
            </Box>
            <MenuItem
              onClick={() => {
                handleClose();
                navigate("/profile");
              }}
            >
              <Person sx={{ mr: 2, fontSize: 20, color: "#1976d2" }} />
              <Typography variant="body2">Profile</Typography>
            </MenuItem>
            <MenuItem onClick={handleLogout}>
              <Logout sx={{ mr: 2, fontSize: 20, color: "#d32f2f" }} />
              <Typography variant="body2">Logout</Typography>
            </MenuItem>
          </Menu>
        </Box>
      </Box>
      {/* Main content area with sidebar */}
      <Box className="admin-main-content-wrapper">
        <nav
          className="admin-sidebar no-print"
          role="navigation"
          aria-label="Admin navigation"
        >
          {/* Remove the .admin-sidebar-logo div here */}
          <ul className="admin-sidebar-menu">
            <li>
              <Link
                to="/admin/dashboard"
                className={isActiveLink("/admin/dashboard") ? "active" : ""}
                tabIndex={0}
                aria-current={
                  isActiveLink("/admin/dashboard") ? "page" : undefined
                }
              >
                <DashboardIcon className="menu-icon" />
                <span>Dashboard</span>
              </Link>
            </li>
            <li>
              <Link
                to="/admin/reports"
                className={isActiveLink("/admin/reports") ? "active" : ""}
                tabIndex={0}
                aria-current={
                  isActiveLink("/admin/reports") ? "page" : undefined
                }
              >
                <ReportsIcon className="menu-icon" />
                <span>Reports</span>
              </Link>
            </li>
            <li>
              <Link
                to="/admin/graphs"
                className={isActiveLink("/admin/graphs") ? "active" : ""}
                tabIndex={0}
                aria-current={
                  isActiveLink("/admin/graphs") ? "page" : undefined
                }
              >
                <GraphsIcon className="menu-icon" />
                <span>Graphs</span>
              </Link>
            </li>
            {isAdministrator && (
              <>
                <li>
                  <Link
                    to="/admin/users"
                    className={isActiveLink("/admin/users") ? "active" : ""}
                    tabIndex={0}
                    aria-current={
                      isActiveLink("/admin/users") ? "page" : undefined
                    }
                  >
                    <UserManagementIcon className="menu-icon" />
                    <span>User Management</span>
                  </Link>
                </li>
                <li>
                  <Link
                    to="/admin/audit-logs"
                    className={
                      isActiveLink("/admin/audit-logs") ? "active" : ""
                    }
                    tabIndex={0}
                    aria-current={
                      isActiveLink("/admin/audit-logs") ? "page" : undefined
                    }
                  >
                    <AuditLogsIcon className="menu-icon" />
                    <span>Audit Logs</span>
                  </Link>
                </li>
                <li>
                  <Link
                    to="/admin/departments"
                    className={
                      isActiveLink("/admin/departments") ? "active" : ""
                    }
                    tabIndex={0}
                    aria-current={
                      isActiveLink("/admin/departments") ? "page" : undefined
                    }
                  >
                    <DepartmentsIcon className="menu-icon" />
                    <span>Department Management</span>
                  </Link>
                </li>
                <li>
                  <Link
                    to="/admin/workflow-dashboard"
                    className={
                      isActiveLink("/admin/workflow-dashboard") ? "active" : ""
                    }
                    tabIndex={0}
                    aria-current={
                      isActiveLink("/admin/workflow-dashboard")
                        ? "page"
                        : undefined
                    }
                  >
                    <WorkflowDashboardIcon className="menu-icon" />
                    <span>Workflow Dashboard</span>
                  </Link>
                </li>
              </>
            )}
          </ul>
          <Box className="admin-sidebar-footer">
            <small>
              &copy; {new Date().getFullYear()} የከተማ ቦታ እና የከተማ መሠረተ ልማት ሚኒስቴር.
              ሁሉም መብቶች የተጠበቁ ናቸው።
            </small>
          </Box>
        </nav>
        <main className="admin-content-area">{children}</main>
      </Box>
    </Box>
  );
};

export default AdminLayout;
