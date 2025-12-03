import React, { useState, useEffect } from "react";
import {
  Box,
  Card,
  CardContent,
  Typography,
  TextField,
  Button,
  Avatar,
  IconButton,
  Alert,
  CircularProgress,
  Paper,
  Divider,
  Grid,
  Chip,
  Stack,
  Collapse,
} from "@mui/material";
import {
  PhotoCamera,
  Save,
  Cancel,
  Delete,
  Person,
  Email,
  Badge,
} from "@mui/icons-material";
import authService from "../../services/authService";
import "./UserProfile.css";

const UserProfile = () => {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [editMode, setEditMode] = useState(false);
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
  });
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const profileData = await authService.getProfile();
      console.log("Fetched profile data:", profileData);
      setProfile(profileData);
      setFormData({
        first_name: profileData.first_name || "",
        last_name: profileData.last_name || "",
      });
      if (profileData.profile_picture) {
        console.log("Setting preview URL to:", profileData.profile_picture);
        setPreviewUrl(profileData.profile_picture);
      } else {
        console.log("No profile picture, setting preview URL to null");
        setPreviewUrl(null);
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
      setErrorMessage("Failed to load profile data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      const allowedTypes = [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/gif",
      ];
      if (!allowedTypes.includes(file.type)) {
        setErrorMessage("Please select a valid image file (JPG, PNG, or GIF).");
        return;
      }

      // Validate file size (5MB)
      if (file.size > 5 * 1024 * 1024) {
        setErrorMessage("File size must be less than 5MB.");
        return;
      }

      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setErrorMessage("");
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setMessage("");
      setErrorMessage("");

      const updateData = new FormData();
      updateData.append("first_name", formData.first_name);
      updateData.append("last_name", formData.last_name);

      if (selectedFile) {
        updateData.append("profile_picture", selectedFile);
      } else if (profile?.profile_picture && !previewUrl) {
        // If there was a picture but it's now removed by user action (previewUrl is null)
        updateData.append("profile_picture", ""); // Send empty string to clear it on backend
      }

      // Directly use the response to update state to avoid unused variable warning
      const response = await authService.updateProfile(updateData);
      setProfile(response);
      setEditMode(false);
      setSelectedFile(null);
      setMessage("Profile updated successfully!");

      if (response.profile_picture) {
        setPreviewUrl(response.profile_picture);
      } else {
        setPreviewUrl(null);
      }
    } catch (error) {
      console.error("Error updating profile:", error);
      setErrorMessage(
        error.message || "Failed to update profile. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditMode(false);
    setSelectedFile(null);
    setFormData({
      first_name: profile?.first_name || "",
      last_name: profile?.last_name || "",
    });
    if (profile?.profile_picture) {
      setPreviewUrl(profile.profile_picture);
    } else {
      setPreviewUrl(null);
    }
    setErrorMessage("");
  };

  const handleRemovePicture = async () => {
    try {
      setSaving(true);
      // Pass a specific flag or empty file to indicate removal to the backend
      const updateData = new FormData();
      updateData.append("profile_picture", ""); // Indicate picture removal
      updateData.append("first_name", profile.first_name || ""); // Keep existing data
      updateData.append("last_name", profile.last_name || ""); // Keep existing data

      const response = await authService.updateProfile(updateData); // Directly use response

      setProfile((prev) => ({ ...prev, profile_picture: null }));
      setPreviewUrl(null);
      setSelectedFile(null);
      setMessage("Profile picture removed successfully!");
    } catch (error) {
      console.error("Error removing profile picture:", error);
      setErrorMessage(error.message || "Failed to remove profile picture.");
    } finally {
      setSaving(false);
    }
  };

  const getUserGroups = () => {
    const groups = authService.getCurrentUserGroups();
    // Assuming 'Administrators' is the primary role and should be highlighted
    return groups.sort((a, b) => {
      if (a === "Administrators") return -1;
      if (b === "Administrators") return 1;
      return 0;
    });
  };

  const isAdmin = () => {
    return authService.isAdmin();
  };

  if (loading) {
    return (
      <Box
        display="flex"
        justifyContent="center"
        alignItems="center"
        minHeight="400px"
        className="profile-loading"
      >
        <CircularProgress />
        <Typography sx={{ ml: 2, color: "#f0f0f0" }}>
          Loading profile...
        </Typography>
      </Box>
    );
  }

  return (
    <Box
      sx={{ p: 3, maxWidth: 800, mx: "auto" }}
      className="user-profile-container"
    >
      <Typography variant="h4" fontWeight="bold" gutterBottom>
        User Profile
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

      <Card
        sx={{
          mb: 3,
          backgroundColor: "#282c3f",
          color: "#e0e0e0",
          borderRadius: "12px",
          boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
          border: "1px solid #3a3f57",
        }}
      >
        <CardContent>
          <Grid container spacing={3}>
            {/* Profile Picture Section */}
            <Grid item xs={12} md={4}>
              <Box display="flex" flexDirection="column" alignItems="center">
                <Box
                  position="relative"
                  sx={{ mb: 2 }}
                  className="profile-picture-upload"
                >
                  <Avatar
                    src={previewUrl}
                    sx={{
                      width: 120,
                      height: 120,
                      fontSize: "3rem",
                      bgcolor: "#bb86fc",
                    }}
                    className="profile-avatar"
                  >
                    {profile?.display_name?.charAt(0)?.toUpperCase() || "U"}
                  </Avatar>
                  {editMode && (
                    <IconButton
                      sx={{
                        position: "absolute",
                        bottom: 0,
                        right: 0,
                        bgcolor: "#03dac6",
                        color: "#1a1a2e",
                        "&:hover": { bgcolor: "#01a299" },
                      }}
                      component="label"
                      className="upload-overlay"
                    >
                      <input
                        hidden
                        accept="image/*"
                        type="file"
                        onChange={handleFileSelect}
                      />
                      <PhotoCamera />
                    </IconButton>
                  )}
                </Box>
                {editMode && (
                  <Stack direction="row" spacing={1}>
                    <Button
                      size="small"
                      variant="outlined"
                      component="label"
                      startIcon={<PhotoCamera />}
                      sx={{
                        borderColor: "#bb86fc",
                        color: "#bb86fc",
                        "&:hover": {
                          backgroundColor: "rgba(187, 134, 252, 0.1)",
                          borderColor: "#9c6ad6",
                        },
                      }}
                    >
                      Change Picture
                      <input
                        hidden
                        accept="image/*"
                        type="file"
                        onChange={handleFileSelect}
                      />
                    </Button>
                    {profile?.profile_picture && (
                      <Button
                        size="small"
                        variant="outlined"
                        color="error"
                        onClick={handleRemovePicture}
                        disabled={saving}
                        startIcon={<Delete />}
                        sx={{
                          borderColor: "#cf6679",
                          color: "#cf6679",
                          "&:hover": {
                            backgroundColor: "rgba(207, 102, 121, 0.1)",
                            borderColor: "#b04e60",
                          },
                        }}
                      >
                        Remove
                      </Button>
                    )}
                  </Stack>
                )}
              </Box>
            </Grid>

            {/* Profile Information Section */}
            <Grid item xs={12} md={8}>
              <Stack spacing={3}>
                {/* Read-only Information */}
                <Paper className="read-only-section">
                  <Typography variant="h6" gutterBottom>
                    Account Information (Read-only)
                  </Typography>
                  <Stack spacing={2}>
                    <Box display="flex" alignItems="center" gap={2}>
                      <Person sx={{ color: "#bb86fc" }} />
                      <Box>
                        <Typography variant="caption" className="field-label">
                          Username
                        </Typography>
                        <Typography
                          variant="body1"
                          fontWeight="medium"
                          className="field-value"
                        >
                          {profile?.username}
                        </Typography>
                      </Box>
                    </Box>
                    <Box display="flex" alignItems="center" gap={2}>
                      <Email sx={{ color: "#bb86fc" }} />
                      <Box>
                        <Typography variant="caption" className="field-label">
                          Email
                        </Typography>
                        <Typography
                          variant="body1"
                          fontWeight="medium"
                          className="field-value"
                        >
                          {profile?.email}
                        </Typography>
                      </Box>
                    </Box>
                    <Box display="flex" alignItems="center" gap={2}>
                      <Badge sx={{ color: "#bb86fc" }} />
                      <Box>
                        <Typography variant="caption" className="field-label">
                          User Groups
                        </Typography>
                        <Stack
                          direction="row"
                          spacing={1}
                          flexWrap="wrap"
                          className="user-groups"
                        >
                          {getUserGroups().map((group) => (
                            <Chip
                              key={group}
                              label={group}
                              size="small"
                              color={
                                group === "Administrators"
                                  ? "primary"
                                  : "default"
                              }
                              sx={{
                                background:
                                  group === "Administrators"
                                    ? "linear-gradient(135deg, #bb86fc 0%, #03dac6 100%)"
                                    : "#4a4e69",
                                color:
                                  group === "Administrators"
                                    ? "#1a1a2e"
                                    : "#f0f0f0",
                                fontWeight: "bold",
                                borderRadius: "16px",
                              }}
                            />
                          ))}
                        </Stack>
                      </Box>
                    </Box>
                  </Stack>
                </Paper>

                <Divider sx={{ borderColor: "#5a5a5a" }} />

                {/* Editable Information */}
                <Box className="editable-section">
                  <Typography variant="h6" gutterBottom>
                    Display Information
                  </Typography>
                  <Stack spacing={2}>
                    <TextField
                      label="First Name"
                      name="first_name"
                      value={formData.first_name}
                      onChange={handleInputChange}
                      fullWidth
                      disabled={!editMode}
                      placeholder="Enter your first name"
                      InputLabelProps={{ style: { color: "#e0e0e0" } }}
                      InputProps={{ style: { color: "#f0f0f0" } }}
                      sx={{
                        "& .MuiOutlinedInput-root": {
                          "& fieldset": { borderColor: "#4a4e69" },
                          "&:hover fieldset": { borderColor: "#bb86fc" },
                          "&.Mui-focused fieldset": { borderColor: "#03dac6" },
                          backgroundColor: "#3f445f",
                        },
                        "& .Mui-disabled": {
                          color: "#b0b0b0",
                          "& .MuiOutlinedInput-notchedOutline": {
                            borderColor: "#4a4e69",
                          },
                        },
                      }}
                    />
                    <TextField
                      label="Last Name"
                      name="last_name"
                      value={formData.last_name}
                      onChange={handleInputChange}
                      fullWidth
                      disabled={!editMode}
                      placeholder="Enter your last name"
                      InputLabelProps={{ style: { color: "#e0e0e0" } }}
                      InputProps={{ style: { color: "#f0f0f0" } }}
                      sx={{
                        "& .MuiOutlinedInput-root": {
                          "& fieldset": { borderColor: "#4a4e69" },
                          "&:hover fieldset": { borderColor: "#bb86fc" },
                          "&.Mui-focused fieldset": { borderColor: "#03dac6" },
                          backgroundColor: "#3f445f",
                        },
                        "& .Mui-disabled": {
                          color: "#b0b0b0",
                          "& .MuiOutlinedInput-notchedOutline": {
                            borderColor: "#4a4e69",
                          },
                        },
                      }}
                    />
                    {!editMode && (
                      <Box className="display-name-preview">
                        <Typography variant="caption" className="preview-label">
                          Display Name
                        </Typography>
                        <Typography
                          variant="body1"
                          fontWeight="medium"
                          className="preview-value"
                        >
                          {profile?.display_name || "Not set"}
                        </Typography>
                      </Box>
                    )}
                  </Stack>
                </Box>

                {/* Action Buttons */}
                <Box display="flex" gap={2} className="action-buttons">
                  {!editMode ? (
                    <Button
                      variant="contained"
                      onClick={() => setEditMode(true)}
                      startIcon={<PhotoCamera />}
                      sx={{
                        background: "#bb86fc",
                        color: "#1a1a2e",
                        "&:hover": {
                          backgroundColor: "#9c6ad6",
                        },
                      }}
                    >
                      Edit Profile
                    </Button>
                  ) : (
                    <>
                      <Button
                        variant="contained"
                        onClick={handleSave}
                        disabled={saving}
                        startIcon={
                          saving ? (
                            <CircularProgress
                              size={20}
                              sx={{ color: "inherit" }}
                            />
                          ) : (
                            <Save />
                          )
                        }
                        sx={{
                          background: "#03dac6",
                          color: "#1a1a2e",
                          "&:hover": {
                            backgroundColor: "#01a299",
                          },
                          "&.Mui-disabled": {
                            backgroundColor: "#3f445f",
                            color: "#b0b0b0",
                          },
                        }}
                      >
                        {saving ? "Saving..." : "Save Changes"}
                      </Button>
                      <Button
                        variant="outlined"
                        onClick={handleCancel}
                        disabled={saving}
                        startIcon={<Cancel />}
                        sx={{
                          borderColor: "#cf6679",
                          color: "#cf6679",
                          "&:hover": {
                            backgroundColor: "rgba(207, 102, 121, 0.1)",
                            borderColor: "#b04e60",
                          },
                          "&.Mui-disabled": {
                            borderColor: "#4a4e69",
                            color: "#4a4e69",
                          },
                        }}
                      >
                        Cancel
                      </Button>
                    </>
                  )}
                </Box>
              </Stack>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Profile Statistics */}
      <Card className="profile-stats">
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Profile Statistics
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={6} md={3}>
              <Box textAlign="center" className="stat-item">
                <Typography variant="h4" className="stat-value">
                  {profile?.created_at
                    ? new Date(profile.created_at).toLocaleDateString()
                    : "N/A"}
                </Typography>
                <Typography variant="caption" className="stat-label">
                  Profile Created
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={6} md={3}>
              <Box textAlign="center" className="stat-item">
                <Typography variant="h4" className="stat-value">
                  {profile?.updated_at
                    ? new Date(profile.updated_at).toLocaleDateString()
                    : "N/A"}
                </Typography>
                <Typography variant="caption" className="stat-label">
                  Last Updated
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={6} md={3}>
              <Box textAlign="center" className="stat-item">
                <Typography variant="h4" className="stat-value">
                  {profile?.profile_picture ? "✓" : "✗"}
                </Typography>
                <Typography variant="caption" className="stat-label">
                  Profile Picture
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={6} md={3}>
              <Box textAlign="center" className="stat-item">
                <Typography variant="h4" className="stat-value">
                  {isAdmin() ? "Admin" : "User"}
                </Typography>
                <Typography variant="caption" className="stat-label">
                  Account Type
                </Typography>
              </Box>
            </Grid>
          </Grid>
        </CardContent>
      </Card>
    </Box>
  );
};

export default UserProfile;
