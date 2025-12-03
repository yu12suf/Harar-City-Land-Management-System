// frontend/src/App.js

import React, { useState, useEffect, useRef, useCallback } from "react"; // Added useCallback
import { Routes, Route, Navigate, useNavigate } from "react-router-dom";
// Existing imports for your application components
import Home from "./Components/Home/Home";
import FileUploader from "./Components/FileUploader/FileUploader";
import Layout from "./Components/Layout/Layout";
import AddFile from "./Components/AddFile/AddFile"; // Keep AddFile import
import Graph from "./Components/Graph/Graph";
import ViewFile from "./Components/ViewFile/ViewFile";
import Report from "./Components/Report/Report";
import EditFiles from "./Components/EditFile/EditFile";

// Imports for authentication and admin panel
import Login from "./Components/Login/Login";
import AdminLayout from "./Components/Layoutadmin/AdminLayout";
import UserManagement from "./Components/AdminPanel/UserManagement";
import authService from "./services/authService";
import AuditLogs from "./Components/AuditLogs/AuditLogs";
import AdminDashboard from "./Components/AdminDashboard/AdminDashboard";
import UserProfile from "./Components/UserProfile/UserProfile";

// New workflow components
import DepartmentAdminPage from "./Components/AdminPanel/DepartmentAdminPage";
import FileDispatchPage from "./Components/Workflow/FileDispatchPage";
import EditorQueuePage from "./Components/Workflow/EditorQueuePage";
import WorkflowDashboard from "./Components/Workflow/WorkflowDashboard";

const ProtectedRoute = ({
  children,
  isAuthenticated,
  isAllowed,
  redirectPath = "/",
}) => {
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (!isAllowed) {
    return <Navigate to={redirectPath} replace />;
  }
  return children;
};

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [canAccessAdminPanel, setCanAccessAdminPanel] = useState(false);
  const [isAdministrator, setIsAdministrator] = useState(false);
  const [userGroups, setUserGroups] = useState([]);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const navigate = useNavigate();
  const inactivityTimeout = useRef(null);

  const updateAuthStates = () => {
    const authenticated = authService.isAuthenticated();
    setIsAuthenticated(authenticated);

    if (authenticated) {
      const groups = authService.getCurrentUserGroups();
      const isSuperuser = authService.getIsSuperuser();
      setUserGroups(groups);

      // Only Administrators and Viewers can access the admin panel
      const canAccess =
        isSuperuser ||
        groups.includes("Administrators") ||
        groups.includes("Viewers");
      setCanAccessAdminPanel(canAccess);

      // Only Administrators can manage users/logs
      const hasAdminRights = isSuperuser || groups.includes("Administrators");
      setIsAdministrator(hasAdminRights);
    } else {
      setUserGroups([]);
      setCanAccessAdminPanel(false);
      setIsAdministrator(false);
    }
  };

  const handleLoginSuccess = () => {
    updateAuthStates();
    // Re-check right after update
    const groups = authService.getCurrentUserGroups();
    const isSuperuser = authService.getIsSuperuser();
    const canAccess =
      isSuperuser ||
      groups.includes("Administrators") ||
      groups.includes("Viewers");

    setTimeout(() => {
      if (canAccess) {
        navigate("/admin/dashboard");
      } else {
        navigate("/");
      }
    }, 50);
  };

  // Wrapped handleLogout in useCallback
  const handleLogout = useCallback(async () => {
    await authService.logout();
    setIsAuthenticated(false);
    setCanAccessAdminPanel(false);
    setIsAdministrator(false);
    setUserGroups([]);
    setTimeout(() => navigate("/login"), 50);
  }, [
    setIsAuthenticated,
    setCanAccessAdminPanel,
    setIsAdministrator,
    setUserGroups,
    navigate,
  ]); // Added dependencies

  useEffect(() => {
    const checkAuth = async () => {
      setLoadingAuth(true);
      await authService.verifyAuth();
      updateAuthStates();
      setLoadingAuth(false);
    };
    checkAuth();
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;

    const logoutAfterInactivity = () => {
      handleLogout();
      alert("You have been logged out due to inactivity.");
    };

    const resetInactivityTimer = () => {
      if (inactivityTimeout.current) clearTimeout(inactivityTimeout.current);
      inactivityTimeout.current = setTimeout(
        logoutAfterInactivity,
        15 * 60 * 1000
      );
    };

    window.addEventListener("mousemove", resetInactivityTimer);
    window.addEventListener("keydown", resetInactivityTimer);
    resetInactivityTimer();

    return () => {
      window.removeEventListener("mousemove", resetInactivityTimer);
      window.removeEventListener("keydown", resetInactivityTimer);
      if (inactivityTimeout.current) clearTimeout(inactivityTimeout.current);
    };
  }, [isAuthenticated, handleLogout]); // `handleLogout` is now a stable reference

  if (loadingAuth) {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
          fontSize: "1.5em",
        }}
      >
        Loading authentication...
      </div>
    );
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={<Login onLoginSuccess={handleLoginSuccess} />}
      />

      {/* Admin Panel Routes */}
      <Route
        path="/admin/*"
        element={
          <ProtectedRoute
            isAuthenticated={isAuthenticated}
            isAllowed={canAccessAdminPanel}
          >
            <AdminLayout onLogout={handleLogout} userGroups={userGroups}>
              <Routes>
                <Route path="dashboard" element={<AdminDashboard />} />
                <Route path="reports" element={<Report />} />
                <Route path="graphs" element={<Graph />} />
                <Route path="profile" element={<UserProfile />} />

                {/* Routes only for Administrators */}
                {isAdministrator ? (
                  <>
                    <Route path="users" element={<UserManagement />} />
                    <Route path="audit-logs" element={<AuditLogs />} />
                    <Route
                      path="departments"
                      element={<DepartmentAdminPage />}
                    />
                    <Route
                      path="workflow-dashboard"
                      element={<WorkflowDashboard />}
                    />
                  </>
                ) : (
                  <>
                    <Route
                      path="users"
                      element={<Navigate to="/admin/dashboard" replace />}
                    />
                    <Route
                      path="audit-logs"
                      element={<Navigate to="/admin/dashboard" replace />}
                    />
                    <Route
                      path="departments"
                      element={<Navigate to="/admin/dashboard" replace />}
                    />
                    <Route
                      path="workflow-dashboard"
                      element={<Navigate to="/admin/dashboard" replace />}
                    />
                  </>
                )}
                <Route path="*" element={<Navigate to="dashboard" replace />} />
              </Routes>
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      {/* Standard User Routes */}
      <Route
        path="/*"
        element={
          <ProtectedRoute isAuthenticated={isAuthenticated} isAllowed={true}>
            <Layout onLogout={handleLogout}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/upload" element={<FileUploader />} />
                <Route path="/addfile" element={<AddFile />} />
                <Route path="/graph" element={<Graph />} />
                <Route path="/files" element={<ViewFile />} />
                <Route path="/report" element={<Report />} />
                <Route path="/editfile" element={<EditFiles />} />
                <Route path="/profile" element={<UserProfile />} />
                <Route path="/file-dispatch" element={<FileDispatchPage />} />
                <Route path="/editor-queue" element={<EditorQueuePage />} />
                <Route
                  path="/workflow-dashboard"
                  element={<WorkflowDashboard />}
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Layout>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

export default App;
