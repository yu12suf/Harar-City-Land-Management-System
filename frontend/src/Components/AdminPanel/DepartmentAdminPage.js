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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  IconButton,
  Tooltip,
  Alert,
  Collapse,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Divider,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from "@mui/material";
import {
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  People as PeopleIcon,
  PersonAdd as PersonAddIcon,
  PersonRemove as PersonRemoveIcon,
} from "@mui/icons-material";
import departmentService from "../../services/departmentService";
import authService from "../../services/authService";
import "./DepartmentAdminPage.css";

const DepartmentAdminPage = () => {
  const [departments, setDepartments] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentDepartment, setCurrentDepartment] = useState({ name: "" });
  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [departmentMembers, setDepartmentMembers] = useState([]);
  const [selectedUser, setSelectedUser] = useState("");
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [departmentsData, usersData] = await Promise.all([
        departmentService.getDepartments(),
        authService.getUsers(),
      ]);
      setDepartments(departmentsData);
      setUsers(usersData);
    } catch (error) {
      console.error("Failed to fetch data:", error);
      setErrorMessage("Could not load department data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartmentMembers = async (departmentId) => {
    try {
      const members = await departmentService.getDepartmentMembers(
        departmentId
      );
      setDepartmentMembers(members);
    } catch (error) {
      console.error("Failed to fetch department members:", error);
      setErrorMessage("Could not load department members.");
    }
  };

  const handleOpenModal = (department = null) => {
    if (department) {
      setCurrentDepartment({ ...department });
      setEditMode(true);
    } else {
      setCurrentDepartment({ name: "" });
      setEditMode(false);
    }
    setShowModal(true);
    setMessage("");
    setErrorMessage("");
  };

  const handleOpenMembersModal = async (department) => {
    setSelectedDepartment(department);
    await fetchDepartmentMembers(department.id);
    setShowMembersModal(true);
    setSelectedUser("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editMode) {
        await departmentService.updateDepartment(
          currentDepartment.id,
          currentDepartment
        );
        setMessage("Department updated successfully!");
      } else {
        await departmentService.createDepartment(currentDepartment);
        setMessage("Department created successfully!");
      }
      setShowModal(false);
      fetchData();
    } catch (error) {
      setErrorMessage(error.message);
    }
  };

  const handleDelete = async (departmentId) => {
    if (window.confirm("Are you sure you want to delete this department?")) {
      try {
        await departmentService.deleteDepartment(departmentId);
        setMessage("Department deleted successfully!");
        fetchData();
      } catch (error) {
        setErrorMessage(error.message);
      }
    }
  };

  const handleAddMember = async () => {
    if (!selectedUser) return;

    try {
      await departmentService.addDepartmentMember(
        selectedDepartment.id,
        selectedUser
      );
      setMessage("Member added successfully!");
      // Update local state immediately
      const addedUser = users.find(u => u.id === selectedUser);
      if (addedUser) {
        setDepartmentMembers(prev => [...prev, {
          id: Date.now(), // temp id
          user: selectedUser,
          user_name: `${addedUser.first_name} ${addedUser.last_name}`.trim() || addedUser.username,
          user_username: addedUser.username
        }]);
        // Update member count in departments list
        setDepartments(prev => prev.map(dept =>
          dept.id === selectedDepartment.id
            ? { ...dept, member_count: dept.member_count + 1 }
            : dept
        ));
      }
      setSelectedUser("");
    } catch (error) {
      setErrorMessage(error.message);
    }
  };

  const handleRemoveMember = async (userId) => {
    if (window.confirm("Are you sure you want to remove this member?")) {
      try {
        await departmentService.removeDepartmentMember(
          selectedDepartment.id,
          userId
        );
        setMessage("Member removed successfully!");
        // Update local state immediately
        setDepartmentMembers(prev => prev.filter(m => m.user !== userId));
        // Update member count in departments list
        setDepartments(prev => prev.map(dept =>
          dept.id === selectedDepartment.id
            ? { ...dept, member_count: dept.member_count - 1 }
            : dept
        ));
      } catch (error) {
        setErrorMessage(error.message);
      }
    }
  };

  const getAvailableUsers = () => {
    const memberUserIds = departmentMembers.map((member) => member.user);
    return users.filter((user) => !memberUserIds.includes(user.id));
  };

  if (loading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="400px"
      >
        <Typography>Loading departments...</Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" fontWeight="bold" gutterBottom>
        Department Management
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
        onClick={() => handleOpenModal()}
        sx={{ mb: 2 }}
      >
        Add Department
      </Button>

      <TableContainer component={Paper} sx={{ borderRadius: 3 }}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>
                <b>Department Name</b>
              </TableCell>
              <TableCell align="center">
                <b>Members</b>
              </TableCell>
              <TableCell align="center">
                <b>Actions</b>
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {departments.map((department) => (
              <TableRow key={department.id}>
                <TableCell>{department.name}</TableCell>
                <TableCell align="center">
                  <Chip
                    label={`${department.member_count} members`}
                    color="primary"
                    variant="outlined"
                  />
                </TableCell>
                <TableCell align="center">
                  <Tooltip title="Manage Members">
                    <IconButton
                      color="primary"
                      onClick={() => handleOpenMembersModal(department)}
                    >
                      <PeopleIcon />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Edit Department">
                    <IconButton
                      color="primary"
                      onClick={() => handleOpenModal(department)}
                    >
                      <EditIcon />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Delete Department">
                    <IconButton
                      color="error"
                      onClick={() => handleDelete(department.id)}
                    >
                      <DeleteIcon />
                    </IconButton>
                  </Tooltip>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Department Modal */}
      <Dialog
        open={showModal}
        onClose={() => setShowModal(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          {editMode ? "Edit Department" : "Add New Department"}
        </DialogTitle>
        <DialogContent>
          <Box component="form" onSubmit={handleSubmit} sx={{ mt: 2 }}>
            <TextField
              label="Department Name"
              value={currentDepartment.name}
              onChange={(e) =>
                setCurrentDepartment({
                  ...currentDepartment,
                  name: e.target.value,
                })
              }
              fullWidth
              margin="normal"
              required
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowModal(false)}>Cancel</Button>
          <Button onClick={handleSubmit} variant="contained">
            {editMode ? "Update Department" : "Add Department"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Members Modal */}
      <Dialog
        open={showMembersModal}
        onClose={() => setShowMembersModal(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>Manage Members - {selectedDepartment?.name}</DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 2 }}>
            <Typography variant="h6" gutterBottom>
              Current Members
            </Typography>
            <List>
              {departmentMembers.map((member) => (
                <React.Fragment key={member.id}>
                  <ListItem>
                    <ListItemText
                      primary={member.user_name || member.user_username}
                      secondary={member.user_username}
                    />
                    <ListItemSecondaryAction>
                      <Tooltip title="Remove Member">
                        <IconButton
                          edge="end"
                          color="error"
                          onClick={() => handleRemoveMember(member.user)}
                        >
                          <PersonRemoveIcon />
                        </IconButton>
                      </Tooltip>
                    </ListItemSecondaryAction>
                  </ListItem>
                  <Divider />
                </React.Fragment>
              ))}
              {departmentMembers.length === 0 && (
                <ListItem>
                  <ListItemText primary="No members assigned" />
                </ListItem>
              )}
            </List>

            <Box sx={{ mt: 3 }}>
              <Typography variant="h6" gutterBottom>
                Add New Member
              </Typography>
              <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
                <FormControl fullWidth>
                  <InputLabel>Select User</InputLabel>
                  <Select
                    value={selectedUser}
                    onChange={(e) => setSelectedUser(e.target.value)}
                    label="Select User"
                  >
                    {getAvailableUsers().map((user) => (
                      <MenuItem key={user.id} value={user.id}>
                        {user.first_name && user.last_name
                          ? `${user.first_name} ${user.last_name} (${user.username})`
                          : user.username}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <Button
                  variant="contained"
                  startIcon={<PersonAddIcon />}
                  onClick={handleAddMember}
                  disabled={!selectedUser}
                >
                  Add
                </Button>
              </Box>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShowMembersModal(false)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default DepartmentAdminPage;
