import React, { useState, useEffect } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Tooltip,
  Typography,
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Chip,
  Stack,
  FormControlLabel,
  Switch,
  Alert,
  Collapse,
  DialogContentText,
  CircularProgress, // Added CircularProgress for loading indicator
} from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import SupervisorAccountIcon from "@mui/icons-material/SupervisorAccount";
import GroupIcon from "@mui/icons-material/Group";
import PersonIcon from "@mui/icons-material/Person";
import VisibilityIcon from "@mui/icons-material/Visibility";
import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import LockIcon from "@mui/icons-material/Lock";
import authService from "../../services/authService";

const roleColors = {
  Administrators: "primary",
  Editors: "secondary",
  Viewers: "info",
  "Standard Users": "success",
  "File Tracker": "warning",
};

const emptyUser = {
  username: "",
  email: "",
  password: "",
  confirmPassword: "",
  first_name: "",
  last_name: "",
  groups: [],
  is_active: true,
  is_staff: false,
  is_superuser: false,
};

const UserManagement = () => {
  const [users, setUsers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentUser, setCurrentUser] = useState({ ...emptyUser });
  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [loggedInUser, setLoggedInUser] = useState(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);

  const isAdministrator = (user) => {
    const isAdmin =
      user &&
      Array.isArray(user.groups) &&
      user.groups.some(
        (g) => (typeof g === "object" ? g.name : g) === "Administrators"
      );

    console.log(
      `User ${user?.username} groups:`,
      user?.groups,
      `isAdmin:`,
      isAdmin
    );
    return isAdmin;
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [usersData, groupsData] = await Promise.all([
        authService.getUsers(),
        authService.getGroups(),
      ]);
      console.log("Groups data:", groupsData); // Add this line
      setUsers(usersData);
      setGroups(groupsData);
    } catch (error) {
      console.error("Failed to fetch users or groups:", error);
      setErrorMessage("Could not load user data. Please try again.");
    }

    try {
      const profileData = await authService.getProfile();
      console.log("Current logged-in user profile:", profileData); // Debug log
      setLoggedInUser(profileData);
    } catch (error) {
      console.error("Could not fetch current user profile:", error);
      setLoggedInUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const clearFormState = () => {
    setFieldErrors({});
    setMessage("");
    setErrorMessage("");
  };

  const openAddModal = () => {
    setCurrentUser({ ...emptyUser });
    setEditMode(false);
    setShowModal(true);
    clearFormState();
  };

  const openEditModal = (user) => {
    const userGroups = user.groups.map((g) =>
      typeof g === "object" && g.name ? g.name : g
    );
    setCurrentUser({
      ...user,
      groups: userGroups,
      password: "",
      confirmPassword: "",
    });
    setEditMode(true);
    setShowModal(true);
    clearFormState();
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    }
    setCurrentUser((prev) => ({
      ...prev,
      [name]: type === "checkbox" || type === "switch" ? checked : value,
    }));
  };

  const handleRoleSelect = (role) => {
    const isAdministratorRole = role === "Administrators";
    // Only Administrators should be staff, not Viewers
    const isStaffRole = isAdministratorRole;

    setCurrentUser((prev) => ({
      ...prev,
      groups: [role],
      is_superuser: isAdministratorRole,
      is_staff: isStaffRole,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearFormState();
    if (currentUser.password !== currentUser.confirmPassword) {
      setFieldErrors({ confirmPassword: "Passwords do not match" });
      setErrorMessage("Passwords do not match.");
      return;
    }

    const payload = { ...currentUser };
    delete payload.confirmPassword;

    if (editMode && !payload.password) {
      delete payload.password;
    }

    try {
      if (editMode) {
        await authService.updateUser(currentUser.id, payload);
        setMessage("User updated successfully!");
      } else {
        await authService.createUser(payload);
        setMessage("User created successfully!");
      }
      setShowModal(false);
      fetchData();
    } catch (err) {
      let errorData = err.response?.data;
      if (!errorData && typeof err.message === "string") {
        try {
          errorData = JSON.parse(err.message.match(/\{(.*)\}/s)?.[0] || "{}");
        } catch {
          errorData = { detail: err.message };
        }
      }

      const newFieldErrors = {};
      if (errorData && typeof errorData === "object") {
        Object.keys(errorData).forEach((key) => {
          newFieldErrors[key] = Array.isArray(errorData[key])
            ? errorData[key].join(" ")
            : errorData[key];
        });
      }

      // Build general error message
      let generalError = newFieldErrors.detail || newFieldErrors.non_field_errors;
      if (!generalError) {
        // If no detail or non_field_errors, collect field errors
        const fieldErrorMessages = Object.keys(newFieldErrors)
          .filter(key => key !== 'detail' && key !== 'non_field_errors')
          .map(key => newFieldErrors[key])
          .join(" ");
        generalError = fieldErrorMessages || "An unexpected error occurred.";
      }
      setErrorMessage(generalError);
      setFieldErrors(newFieldErrors);
    }
  };

  const handleDeleteClick = (user) => {
    setUserToDelete(user);
    setDeleteConfirmOpen(true);
  };

  const handleCloseDeleteConfirm = () => {
    setDeleteConfirmOpen(false);
    setUserToDelete(null);
  };

  const handleDelete = async () => {
    if (!userToDelete) return;
    try {
      await authService.deleteUser(userToDelete.id);
      setMessage("User deleted successfully.");
      setUsers((prevUsers) =>
        prevUsers.filter((u) => u.id !== userToDelete.id)
      );
    } catch (error) {
      setErrorMessage(error.response?.data?.detail || "Failed to delete user.");
    } finally {
      handleCloseDeleteConfirm();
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
        <CircularProgress /> {/* Display loading spinner */}
        <Typography sx={{ ml: 2, color: "#f0f0f0" }}>
          Loading users...
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" fontWeight="bold" gutterBottom>
        User Management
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

      <Button
        variant="contained"
        startIcon={<AddIcon />}
        onClick={openAddModal}
        sx={{ mb: 2 }}
      >
        Add User
      </Button>

      {/* Applied sx prop directly to TableContainer for background color */}
      <TableContainer
        component={Paper}
        sx={{ borderRadius: 3, backgroundColor: "#282c3f", overflowX: "auto" }}
      >
        {" "}
        {/* Added overflowX auto */}
        <Table sx={{ minWidth: 650 }}>
          {" "}
          {/* Added minWidth to prevent table shrinking */}
          <TableHead>
            <TableRow>
              {/* Set color for TableHead Cell text */}
              <TableCell sx={{ color: "#bb86fc" }}>
                <b>Username</b>
              </TableCell>
              <TableCell sx={{ color: "#bb86fc" }}>
                <b>Email</b>
              </TableCell>
              <TableCell sx={{ color: "#bb86fc" }}>
                <b>Name</b>
              </TableCell>
              <TableCell align="center" sx={{ color: "#bb86fc" }}>
                <b>Active</b>
              </TableCell>
              <TableCell align="center" sx={{ color: "#bb86fc" }}>
                <b>Staff</b>
              </TableCell>
              <TableCell align="center" sx={{ color: "#bb86fc" }}>
                <b>Superuser</b>
              </TableCell>
              <TableCell sx={{ color: "#bb86fc" }}>
                <b>Roles</b>
              </TableCell>
              <TableCell align="center" sx={{ color: "#bb86fc" }}>
                <b>Actions</b>
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {users.map((user) => {
              // Get current user ID from localStorage for more reliable comparison
              const currentUserId = authService.getCurrentUserId();
              const isCurrentUserLoggedIn =
                currentUserId &&
                currentUserId.toString() === user.id.toString();
              const isAdmin = isAdministrator(user);
              const disableDelete = isCurrentUserLoggedIn || isAdmin;
              let tooltipTitle = "";

              // Debug logging
              console.log(`User ${user.username}:`, {
                userId: user.id,
                userIdType: typeof user.id,
                currentUserId: currentUserId,
                currentUserIdType: typeof currentUserId,
                loggedInUserId: loggedInUser?.id,
                loggedInUserIdType: typeof loggedInUser?.id,
                isCurrentUserLoggedIn,
                isAdmin,
                disableDelete,
                groups: user.groups,
                loggedInUserGroups: loggedInUser?.groups,
              });

              if (isCurrentUserLoggedIn)
                tooltipTitle = "You cannot delete your own account.";
              else if (isAdmin)
                tooltipTitle = "Administrator accounts cannot be deleted.";

              return (
                <TableRow key={user.id}>
                  {/* Set color for TableBody Cell text */}
                  <TableCell sx={{ color: "#e0e0e0" }}>
                    {user.username}
                  </TableCell>
                  <TableCell sx={{ color: "#e0e0e0" }}>{user.email}</TableCell>
                  <TableCell sx={{ color: "#e0e0e0" }}>
                    {user.first_name} {user.last_name}
                  </TableCell>
                  <TableCell align="center">
                    <Tooltip title={user.is_active ? "Active" : "Inactive"}>
                      <Box display="inline-flex">
                        {user.is_active ? (
                          <CheckCircleIcon color="success" />
                        ) : (
                          <CancelIcon color="error" />
                        )}
                      </Box>
                    </Tooltip>
                  </TableCell>
                  <TableCell align="center">
                    <Tooltip title={user.is_staff ? "Staff" : "Not Staff"}>
                      <Box display="inline-flex">
                        <SupervisorAccountIcon
                          color={user.is_staff ? "primary" : "disabled"}
                          sx={{ color: user.is_staff ? undefined : "#666" }} // Adjusted disabled color
                        />
                      </Box>
                    </Tooltip>
                  </TableCell>
                  <TableCell align="center">
                    <Tooltip
                      title={user.is_superuser ? "Superuser" : "Standard"}
                    >
                      <Box display="inline-flex">
                        <LockIcon
                          color={user.is_superuser ? "warning" : "disabled"}
                          sx={{ color: user.is_superuser ? undefined : "#666" }} // Adjusted disabled color
                        />
                      </Box>
                    </Tooltip>
                  </TableCell>
                  <TableCell>
                    {/* Ensure chips are always visible and styled based on their content, not a "disabled" state from outside the component */}
                    <Stack
                      direction="row"
                      spacing={1}
                      // Removed pointerEvents: "none" as it was making them unclickable for selection
                    >
                      {Array.isArray(user.groups) &&
                        user.groups.map((group) => {
                          const groupName =
                            typeof group === "object" && group !== null
                              ? group.name
                              : group;
                          // Determine the color based on the role, not a disabled state
                          const chipColor = roleColors[groupName] || "default";

                          return (
                            <Chip
                              key={groupName}
                              label={
                                groupName === "File Tracker"
                                  ? "File Room Operators"
                                  : groupName
                              }
                              color={chipColor} // Use the determined color
                              icon={
                                groupName === "Administrators" ? (
                                  <SupervisorAccountIcon />
                                ) : groupName === "Editors" ? (
                                  <GroupIcon />
                                ) : groupName === "Viewers" ? (
                                  <VisibilityIcon />
                                ) : groupName === "File Tracker" ? (
                                  <VisibilityIcon />
                                ) : (
                                  <PersonIcon />
                                )
                              }
                              // Chips in the table display are for *display* only, not interaction to change role
                              // Removed clickable and onClick properties for table display chips
                              variant="filled" // Ensure they are always filled for visibility
                              sx={{
                                mb: 1,
                                color: "#f0f0f0", // Ensure text is visible
                                // Custom background for 'default' color chips if needed
                                ...(chipColor === "default" && {
                                  backgroundColor: "#4a4e69", // Dark grey for default chips
                                }),
                              }}
                            />
                          );
                        })}
                    </Stack>
                  </TableCell>
                  <TableCell align="center">
                    <IconButton
                      color="primary"
                      onClick={() => openEditModal(user)}
                    >
                      <EditIcon />
                    </IconButton>
                    <Tooltip title={tooltipTitle}>
                      <span>
                        <IconButton
                          color="error"
                          onClick={() => handleDeleteClick(user)}
                          disabled={disableDelete}
                        >
                          <DeleteIcon />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog
        open={showModal}
        onClose={() => setShowModal(false)}
        maxWidth="sm"
        fullWidth
        // Styling for the Dialog itself
        PaperProps={{
          sx: {
            backgroundColor: "#282c3f", // Dark background for the modal paper
            color: "#f0f0f0", // Default text color for modal content
            borderRadius: "12px",
            boxShadow: "0 8px 30px rgba(0, 0, 0, 0.4)",
            // Explicitly set position fixed to prevent underlying body scroll
            position: "fixed",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            maxHeight: "90vh", // Ensure modal doesn't take full height
            overflowY: "auto", // Allow modal content to scroll if needed
          },
        }}
      >
        {/* Styling for DialogTitle, DialogContent, DialogActions */}
        <DialogTitle
          sx={{ color: "#bb86fc", borderBottom: "1px solid #5a5a5a", pb: 2 }}
        >
          {editMode ? "Edit User" : "Add New User"}
        </DialogTitle>
        <DialogContent sx={{ pt: 2, overflowY: "auto" }}>
          {" "}
          {/* Added overflowY: 'auto' for modal content */}
          <Box
            component="form"
            noValidate
            onSubmit={handleSubmit}
            sx={{ mt: 2 }}
          >
            {/* TextFields for user info */}
            <TextField
              label="Username"
              name="username"
              value={currentUser.username}
              onChange={handleChange}
              fullWidth
              margin="normal"
              required
              error={!!fieldErrors.username}
              helperText={fieldErrors.username || " "}
              InputLabelProps={{ style: { color: "#e0e0e0" } }} // Label color
              InputProps={{ style: { color: "#f0f0f0" } }} // Input text color
              sx={{
                "& .MuiOutlinedInput-root": {
                  "& fieldset": { borderColor: "#4a4e69" }, // Default border
                  "&:hover fieldset": { borderColor: "#bb86fc" }, // Hover border
                  "&.Mui-focused fieldset": { borderColor: "#03dac6" }, // Focused border
                  backgroundColor: "#3f445f", // Input background
                },
              }}
            />
            <TextField
              label="Email"
              name="email"
              value={currentUser.email}
              onChange={handleChange}
              fullWidth
              margin="normal"
              type="email"
              required
              error={!!fieldErrors.email}
              helperText={fieldErrors.email || " "}
              InputLabelProps={{ style: { color: "#e0e0e0" } }}
              InputProps={{ style: { color: "#f0f0f0" } }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  "& fieldset": { borderColor: "#4a4e69" },
                  "&:hover fieldset": { borderColor: "#bb86fc" },
                  "&.Mui-focused fieldset": { borderColor: "#03dac6" },
                  backgroundColor: "#3f445f",
                },
              }}
            />
            <TextField
              label="First Name"
              name="first_name"
              value={currentUser.first_name}
              onChange={handleChange}
              fullWidth
              margin="normal"
              InputLabelProps={{ style: { color: "#e0e0e0" } }}
              InputProps={{ style: { color: "#f0f0f0" } }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  "& fieldset": { borderColor: "#4a4e69" },
                  "&:hover fieldset": { borderColor: "#bb86fc" },
                  "&.Mui-focused fieldset": { borderColor: "#03dac6" },
                  backgroundColor: "#3f445f",
                },
              }}
            />
            <TextField
              label="Last Name"
              name="last_name"
              value={currentUser.last_name}
              onChange={handleChange}
              fullWidth
              margin="normal"
              InputLabelProps={{ style: { color: "#e0e0e0" } }}
              InputProps={{ style: { color: "#f0f0f0" } }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  "& fieldset": { borderColor: "#4a4e69" },
                  "&:hover fieldset": { borderColor: "#bb86fc" },
                  "&.Mui-focused fieldset": { borderColor: "#03dac6" },
                  backgroundColor: "#3f445f",
                },
              }}
            />
            <TextField
              label="Password"
              name="password"
              value={currentUser.password}
              onChange={handleChange}
              fullWidth
              margin="normal"
              type="password"
              required={!editMode}
              placeholder={
                editMode ? "Leave blank to keep current password" : ""
              }
              error={!!fieldErrors.password}
              helperText={fieldErrors.password || " "}
              InputLabelProps={{ style: { color: "#e0e0e0" } }}
              InputProps={{ style: { color: "#f0f0f0" } }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  "& fieldset": { borderColor: "#4a4e69" },
                  "&:hover fieldset": { borderColor: "#bb86fc" },
                  "&.Mui-focused fieldset": { borderColor: "#03dac6" },
                  backgroundColor: "#3f445f",
                },
              }}
            />
            <TextField
              label="Confirm Password"
              name="confirmPassword"
              value={currentUser.confirmPassword}
              onChange={handleChange}
              fullWidth
              margin="normal"
              type="password"
              required={!editMode || !!currentUser.password}
              error={!!fieldErrors.confirmPassword}
              helperText={fieldErrors.confirmPassword || " "}
              InputLabelProps={{ style: { color: "#e0e0e0" } }}
              InputProps={{ style: { color: "#f0f0f0" } }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  "& fieldset": { borderColor: "#4a4e69" },
                  "&:hover fieldset": { borderColor: "#bb86fc" },
                  "&.Mui-focused fieldset": { borderColor: "#03dac6" },
                  backgroundColor: "#3f445f",
                },
              }}
            />

            <Tooltip
              title={
                isAdministrator(currentUser)
                  ? "The Administrator account cannot be deactivated."
                  : ""
              }
            >
              <FormControlLabel
                control={
                  <Switch
                    checked={currentUser.is_active}
                    onChange={handleChange}
                    name="is_active"
                    disabled={isAdministrator(currentUser)}
                    sx={{
                      "& .MuiSwitch-switchBase.Mui-checked": {
                        color: "#03dac6", // Active switch color
                      },
                      "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track":
                        {
                          backgroundColor: "#03dac6", // Active track color
                        },
                      "& .MuiSwitch-switchBase": {
                        color: "#4a4e69", // Inactive switch color
                      },
                      "& .MuiSwitch-track": {
                        backgroundColor: "#4a4e69", // Inactive track color
                      },
                    }}
                  />
                }
                label="Is Active"
                sx={{ mt: 2, color: "#e0e0e0" }} // Label color for switch
              />
            </Tooltip>

            <Box sx={{ mt: 2 }}>
              <Typography
                variant="subtitle1"
                fontWeight="bold"
                sx={{ mb: 1, color: "#bb86fc" }}
              >
                {" "}
                {/* Title for roles */}
                Role:
              </Typography>
              <Stack direction="row" spacing={1} flexWrap="wrap">
                {/* Corrected logic for isDisabled and role access */}
                {groups.map((group) => {
                  const role = group.name; // 'role' is now defined here
                  const isRoleAdmin = role === "Administrators";
                  const adminExists = users.some(
                    (u) => isAdministrator(u) && u.id !== currentUser.id
                  );
                  const isEditingAdminUser =
                    editMode && isAdministrator(currentUser);
                  const disableAdminRoleCreation = isRoleAdmin && adminExists;
                  const isDisabled =
                    disableAdminRoleCreation || isEditingAdminUser; // 'isDisabled' is now defined here

                  let tooltipText = "";
                  if (disableAdminRoleCreation) {
                    tooltipText = "Only one Administrator is allowed.";
                  } else if (isEditingAdminUser) {
                    tooltipText =
                      "Administrators cannot change their own role.";
                  }

                  return (
                    <Tooltip key={role} title={tooltipText}>
                      <span>
                        <Chip
                          label={
                            role === "File Tracker"
                              ? "File Room Operators"
                              : role
                          }
                          color={roleColors[role] || "default"}
                          icon={
                            isRoleAdmin ? (
                              <SupervisorAccountIcon />
                            ) : role === "Editors" ? (
                              <GroupIcon />
                            ) : role === "Viewers" ? (
                              <VisibilityIcon />
                            ) : role === "File Tracker" ? (
                              <VisibilityIcon />
                            ) : (
                              <PersonIcon />
                            )
                          }
                          clickable={!isDisabled}
                          disabled={isDisabled}
                          variant={
                            currentUser.groups.includes(role)
                              ? "filled"
                              : "outlined"
                          }
                          onClick={() => !isDisabled && handleRoleSelect(role)}
                          sx={{ mb: 1 }}
                        />
                      </span>
                    </Tooltip>
                  );
                })}
              </Stack>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions
          sx={{
            borderTop: "1px solid #5a5a5a",
            pt: 2,
            justifyContent: "flex-end",
          }}
        >
          {" "}
          {/* Border and padding for actions */}
          <Button
            onClick={() => setShowModal(false)}
            sx={{ color: "#e0e0e0 !important" }}
          >
            Cancel
          </Button>{" "}
          {/* Changed to a light color with !important */}
          <Button onClick={handleSubmit} variant="contained">
            {editMode ? "Update User" : "Add User"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={deleteConfirmOpen} onClose={handleCloseDeleteConfirm}>
        <DialogTitle sx={{ color: "#bb86fc" }}>
          Confirm User Deletion
        </DialogTitle>{" "}
        {/* Dialog title color */}
        <DialogContent>
          <DialogContentText sx={{ color: "#e0e0e0" }}>
            {" "}
            {/* Dialog content text color */}
            Are you sure you want to delete the user{" "}
            <b>{userToDelete?.username}</b>? This action cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions
          sx={{
            borderTop: "1px solid #5a5a5a",
            pt: 2,
            justifyContent: "flex-end",
          }}
        >
          <Button
            onClick={() => handleCloseDeleteConfirm()}
            sx={{ color: "#e0e0e0 !important" }}
          >
            Cancel
          </Button>{" "}
          {/* Added sx for text color with !important */}
          <Button
            onClick={handleDelete}
            color="error"
            variant="contained"
            autoFocus
          >
            Delete
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default UserManagement;
