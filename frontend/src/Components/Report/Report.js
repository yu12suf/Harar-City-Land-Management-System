import React, { useState, useEffect } from "react";
// IMPORTANT: Ensure all these files are in the same directory as this Report.js file.
import "./Report.css";
import Report1 from "./Report1";
import Report2 from "./Report2";
import Report3 from "./Report3";
import Report4 from "./Report4";
import Report5 from "./Report5";
import Report6 from "./Report6";

// Define a single building icon to be used for all reports
const buildingIcon = (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="lucide lucide-building"
  >
    <rect width="16" height="20" x="4" y="2" rx="2" ry="2"></rect>
    <path d="M9.5 16h5"></path>
    <path d="M9.5 12h5"></path>
    <path d="M9.5 8h5"></path>
    <path d="M9.5 4h5"></path>
  </svg>
);

// Report component displays a single report item with a title, optional kebele, and expandable content.
const Report = ({ title, kebele, content, icon }) => {
  const [isOpen, setIsOpen] = useState(false);

  const toggleOpen = () => {
    setIsOpen(!isOpen);
  };

  return (
    <div className={`report-item ${isOpen ? "open" : ""}`}>
      <div className="report-header" onClick={toggleOpen}>
        <div className="report-title-group">
          <div className="report-icon">{icon}</div>
          <h2 className="report-title">{title}</h2>
        </div>
        {kebele && <span className="report-kebele">{kebele}</span>}
        <span className="toggle-icon">{isOpen ? "▲" : "▼"}</span>
      </div>
      <div className={`report-content ${isOpen ? "open" : ""}`}>
        {isOpen && content}
      </div>
    </div>
  );
};

const ReportsPage = () => {
  // Define all reports with their titles, content components, and icons.
  const reports = [
    {
      title: "የይዞታው አገልግሎት",
      content: <Report1 />,
      icon: buildingIcon, // All reports use the same building icon
    },
    {
      title: "የነባር ይዞታ ግብር ያልከፈሉ ባለይዞታዎች",
      kebele: "19 kebele",
      content: <Report2 />,
      icon: buildingIcon, // All reports use the same building icon
    },
    {
      title: "የይዞታ ማረጋገጫ",
      content: <Report3 />,
      icon: buildingIcon, // All reports use the same building icon
    },
    {
      title: "የሊዝ ይዞታ ግብር ያልከፈሉ ባለይዞታዎች",
      kebele: "19 kebele",
      content: <Report4 />,
      icon: buildingIcon, // All reports use the same building icon
    },
    {
      title: "ይዞታው የተገኝበት ሁኔታ",
      content: <Report5 />,
      icon: buildingIcon, // All reports use the same building icon
    },
    {
      title: "የቋሚ ንብረት ግብር ያልከፈሉ ባልይዞታዎች",
      kebele: "19 kebele",
      content: <Report6 />,
      icon: buildingIcon, // All reports use the same building icon
    },
  ];

  // Add this effect to handle body class for modal
  useEffect(() => {
    const modalOpen = document.querySelector(".modal-overlay");
    if (modalOpen) {
      document.body.classList.add("modal-active");
    } else {
      document.body.classList.remove("modal-active");
    }
    // Cleanup on unmount
    return () => {
      document.body.classList.remove("modal-active");
    };
  }, []);

  return (
    <div className="app">
      {/* The report-container now always uses 'column-layout' class for default column view */}
      <div className="report-container column-layout">
        {reports.map((report, index) => (
          <Report
            key={index}
            title={report.title}
            kebele={report.kebele}
            content={report.content}
            icon={report.icon}
          />
        ))}
      </div>
    </div>
  );
};

export default ReportsPage;
