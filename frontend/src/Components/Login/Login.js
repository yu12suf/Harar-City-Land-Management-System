// frontend/src/components/Login/Login.js

import React, { useState } from "react";
import authService from "../../services/authService"; // Adjust path if needed
import logo from "../../Images/logo.png"; // Adjust path if needed
import "./Login.css"; // Import your CSS file

const Login = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState(""); // For success or other messages

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(""); // Clear previous errors
    setMessage(""); // Clear previous messages

    try {
      const userData = await authService.login(username, password);
      setMessage("Login successful!");
      // Call the success callback, which will typically handle redirection
      onLoginSuccess(userData);
    } catch (err) {
      setError(err.message || "An unexpected error occurred during login.");
      console.error("Login error:", err);
    }
  };

  return (
    <div className="login-page">
      <header className="header login-header">
        <img src="/logo.png" alt="Logo" className="logo" />
        <h1 className="project-title">
          <div> የመሬት ልማትና ማኔጅመንት ባለስልጣን</div>
        </h1>
        <img src="/logo.png" alt="Logo" className="logo" />
      </header>
      <div className="login-container">
        <div
          className="login-card"
          style={{ backgroundColor: "#FFFFFF", color: "#222222" }}
        >
          {" "}
          {/* Inline style for white background and dark text */}
          <h2 style={{ color: "#6200EE" }}>LogIn</h2>{" "}
          {/* Inline style for purple heading */}
          <form onSubmit={handleSubmit}>
            {/* Changed className for form group */}
            <div className="login-form-group">
              <label htmlFor="username" className="login-form-label">
                Username:
              </label>{" "}
              <input
                type="text"
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                style={{
                  backgroundColor: "#F5F5F5", // Light input background
                  color: "#222222", // Dark text color for input
                  border: "1px solid #BBBBBB", // Lighter border
                  borderRadius: "10px",
                  padding: "14px 18px",
                  width: "100%",
                  boxSizing: "border-box",
                }}
              />
            </div>
            {/* Changed className for form group */}
            <div className="login-form-group">
              <label htmlFor="password" className="login-form-label">
                Password:
              </label>{" "}
              <input
                type="password"
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                style={{
                  backgroundColor: "#F5F5F5", // Light input background
                  color: "#222222", // Dark text color for input
                  border: "1px solid #BBBBBB", // Lighter border
                  borderRadius: "10px",
                  padding: "14px 18px",
                  width: "100%",
                  boxSizing: "border-box",
                }}
              />
            </div>
            {error && <p className="error-message">{error}</p>}
            {message && <p className="success-message">{message}</p>}
            <button type="submit" className="login-button">
              Login
            </button>
          </form>
        </div>
      </div>
      <footer className="footer">
        <p>© {new Date().getFullYear()} የመሬት ልማትና ማኔጅመንት ባለስልጣን</p>
      </footer>
    </div>
  );
};
export default Login;
