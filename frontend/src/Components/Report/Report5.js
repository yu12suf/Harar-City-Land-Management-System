import React, { useRef, useState, useEffect } from "react";
import axiosInstance from "../../utils/axiosInstance";
import "./Report5.css"; // Ensure this CSS file is correctly linked

const Report5 = () => {
  const [selectedProof, setSelectedProof] = useState("");
  const [selectedKebele, setSelectedKebele] = useState("");
  const [records, setRecords] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const printRef = useRef(); // This ref is not strictly necessary for the current print logic, but kept for consistency if needed elsewhere.
  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });

  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(
      () => setToast({ show: false, message: "", type: "success" }),
      2500
    );
  };

  const handlePreview = async () => {
    if (!selectedProof.trim()) {
      showToast(
        "Please select a value for 'የይዞታ የተገኘበት ሁኔታ' before previewing.",
        "error"
      );
      return;
    }

    try {
      const response = await axiosInstance.get(
        `records/search-by-possession/?possessionStatus=${encodeURIComponent(
          selectedProof
        )}`
      );
      setRecords(response.data);
      setShowModal(true);
      showToast("Report data loaded successfully!");
    } catch (error) {
      console.error(
        "Error fetching data for preview:",
        error.response?.status,
        error.response?.data,
        error.message
      );
      showToast(
        "Error fetching data for preview. Please check the backend.",
        "error"
      );
    }
  };

  const handleClose = () => {
    setShowModal(false);
  };

  const handlePrint = async () => {
    if (!selectedProof.trim()) {
      showToast(
        "Please select a value for 'የይዞታ የተገኘበት ሁኔታ' before printing.",
        "error"
      );
      return;
    }

    try {
      const params = {
        possessionStatus: selectedProof,
      };

      if (selectedKebele.trim()) {
        params.kebele = selectedKebele;
      }

      const response = await axiosInstance.get(
        `/records/search-by-possession/`,
        { params }
      );
      const fetchedRecords = response.data;

      const tableRows = fetchedRecords
        .map(
          (record, index) => `
          <tr style="background-color: ${
            index % 2 === 0 ? "#3a414e" : "#2c3249" // Darker alternating rows for print
          }; color: #e0e0e0;">
            <td style="border: 1px solid #4a5468; padding: 12px 16px; text-align: left;">${
              index + 1
            }</td>
            <td style="border: 1px solid #4a5468; padding: 12px 16px; text-align: left;">${
              record.PropertyOwnerName
            }</td>
            <td style="border: 1px solid #4a5468; padding: 12px 16px; text-align: left;">${
              record.UPIN
            }</td>
            <td style="border: 1px solid #4a5468; padding: 12px 16px; text-align: left;">${
              record.placeLevel
            }</td>
            <td style="border: 1px solid #4a5468; padding: 12px 16px; text-align: left;">${
              record.spaceSize
            }</td>
            <td style="border: 1px solid #4a5468; padding: 12px 16px; text-align: left;">${
              record.ServiceOfEstate
            }</td>
            <td style="border: 1px solid #4a5468; padding: 12px 16px; text-align: left;">${
              record.kebele
            }</td>
            <td style="border: 1px solid #4a5468; background-color: #69F0AE !important; color: #1e2439; font-weight: bold; padding: 12px 16px; text-align: left;">${
              record.possessionStatus
            }</td>
          </tr>
        `
        )
        .join("");

      const printContent = `
        <html>
          <head>
            <title>Print Report</title>
            <style>
              @media print {
                body {
                  font-family: 'Poppins', sans-serif;
                  padding: 20px;
                  background: white !important;
                  color: black !important;
                  -webkit-print-color-adjust: exact;
                  print-color-adjust: exact;
                }
                .report-print-header {
                  display: flex;
                  justify-content: space-between;
                  align-items: center;
                  margin-bottom: 20px;
                  border-bottom: 2px solid #333;
                  padding-bottom: 10px;
                }
                .report-print-header img {
                  width: 80px;
                  height: 80px;
                  object-fit: contain;
                }
                .report-print-header h2 {
                  flex-grow: 1;
                  text-align: center;
                  font-size: 1.5rem;
                  font-weight: bold;
                  color: black !important;
                  margin: 0 20px;
                }
                table {
                  width: 100%;
                  border-collapse: collapse;
                  background: white !important;
                  border: 1px solid #333;
                }
                th {
                  background-color: #f0f0f0 !important;
                  color: black !important;
                  font-weight: bold;
                  padding: 12px 16px;
                  text-align: left;
                  border: 1px solid #333;
                }
                td {
                  padding: 12px 16px;
                  border: 1px solid #333;
                  font-size: 1rem;
                  color: black !important;
                }
                tr:nth-child(even) {
                  background-color: #f9f9f9 !important;
                }
                tr:nth-child(odd) {
                  background-color: white !important;
                }
                .possession-status-cell-print {
                  background-color: #e8f5e8 !important;
                  color: black !important;
                  font-weight: bold;
                }
              }
              @media screen {
                body {
                  font-family: 'Poppins', sans-serif;
                  padding: 20px;
                  background-color: #1e2439;
                  color: #e0e0e0;
                }
                .report-print-header {
                  display: flex;
                  justify-content: space-between;
                  align-items: center;
                  margin-bottom: 20px;
                  border-bottom: 2px solid #4a5468;
                  padding-bottom: 10px;
                }
                .report-print-header img {
                  width: 80px;
                  height: 80px;
                  object-fit: contain;
                }
                .report-print-header h2 {
                  flex-grow: 1;
                  text-align: center;
                  font-size: 1.5rem;
                  font-weight: bold;
                  color: #e0e0e0;
                  margin: 0 20px;
                }
                table {
                  width: 100%;
                  border-collapse: collapse;
                  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
                  border-radius: 8px;
                  overflow: hidden;
                  background-color: #2c3249;
                  color: #e0e0e0;
                }
                th {
                  background-color: #4a5468;
                  color: #ffffff;
                  font-weight: bold;
                  padding: 12px 16px;
                  text-align: left;
                  border: 1px solid #4a5468;
                }
                td {
                  padding: 12px 16px;
                  border: 1px solid #4a5468;
                  font-size: 1rem;
                }
                tr:nth-child(even) {
                  background-color: #3a414e;
                }
                .possession-status-cell-print {
                  background-color: #69F0AE !important;
                  color: #1e2439;
                  font-weight: bold;
                }
              }
            </style>
          </head>
          <body>
            <div class="report-print-header">
              <img src="/logo.png" alt="Logo" />
              <h2>የመሬት ልማትና ማኔጅመንት ባለስልጣን ይዞታው የተገኘበት ሁኔታ ሪፖርት</h2>
              <img src="/logo.png" alt="Logo" />
            </div>
            <table>
              <thead>
                <tr>
                  <th>ተ.ቁ</th>
                  <th>ይዞታው ባለቤት ስም</th>
                  <th>UPIN</th>
                  <th>የቦታው ደረጃ</th>
                  <th>የቦታ ስፋት</th>
                  <th>የይዞታው አገልግሎት</th>
                  <th>ቀበሌ</th>
                  <th class="possession-status-cell-print">የይዞታ የተገኘበት ሁኔታ</th>
                </tr>
              </thead>
              <tbody>
                ${tableRows}
              </tbody>
            </table>
          </body>
        </html>
      `;

      const printWindow = window.open("", "_blank");
      if (printWindow) {
        printWindow.document.write(printContent);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => {
          printWindow.print();
          printWindow.close();
        }, 500);
      } else {
        showToast(
          "Failed to open print window. Please allow pop-ups.",
          "error"
        );
      }
    } catch (error) {
      console.error(
        "Error printing records:",
        error.response?.status,
        error.response?.data,
        error.message
      );
      showToast(
        "Error fetching data for print. Please check the backend.",
        "error"
      );
    }
  };

  // Add this effect to handle body class for modal
  useEffect(() => {
    if (showModal) {
      document.body.classList.add("modal-active");
    } else {
      document.body.classList.remove("modal-active");
    }
    return () => {
      document.body.classList.remove("modal-active");
    };
  }, [showModal]);

  const styles = {
    container: {
      fontFamily: "Poppins, sans-serif",
      backgroundColor: "#1e2439", // Body background color
      padding: "30px",
      maxWidth: "1000px", // Increased max-width
      margin: "40px auto",
      borderRadius: "12px",
      boxShadow: "0 8px 20px rgba(0, 0, 0, 0.4)", // Darker shadow for dark mode
      textAlign: "center",
      color: "#e0e0e0", // Default text color
    },
    label: {
      fontSize: "1.2rem",
      fontWeight: "600",
      color: "#e0e0e0", // Light text for labels
      marginBottom: "10px",
    },
    select: {
      padding: "10px 14px",
      border: "1px solid #4a5468", // Darker border
      borderRadius: "6px",
      fontSize: "1rem",
      backgroundColor: "#3a414e", // Darker dropdown background
      color: "#e0e0e0", // Light text for dropdown
      width: "250px", // Adjusted width for consistency
      marginBottom: "20px",
      transition: "border-color 0.3s ease",
    },
    buttonGroup: {
      display: "flex",
      justifyContent: "center",
      gap: "15px",
      marginTop: "20px",
    },
    button: {
      padding: "10px 20px",
      cursor: "pointer",
      backgroundColor: "#4a676c", // A pleasant green-blue for buttons
      border: "none",
      color: "white",
      borderRadius: "6px",
      fontSize: "1rem",
      fontFamily: "Poppins, sans-serif",
      fontWeight: "600",
      transition: "background-color 0.3s, transform 0.2s, box-shadow 0.3s",
      boxShadow: "0 4px 12px rgba(0, 0, 0, 0.3)",
    },
    buttonHover: {
      backgroundColor: "#3a5156", // Darker on hover
      transform: "translateY(-2px)",
      boxShadow: "0 6px 15px rgba(0, 0, 0, 0.4)",
    },
    modalOverlay: {
      position: "fixed",
      top: "0",
      left: "0",
      width: "100%",
      height: "100%",
      backgroundColor: "rgba(0, 0, 0, 0.8)", // Darker overlay
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      zIndex: "1000",
    },
    modalContent: {
      background: "#2c3249", // Card background color for modal
      padding: "25px",
      width: "90%",
      maxWidth: "800px",
      borderRadius: "10px",
      position: "relative",
      boxShadow: "0 8px 20px rgba(0, 0, 0, 0.6)",
      zIndex: "1001",
      color: "#e0e0e0", // Light text for modal content
    },
    closeButton: {
      position: "absolute",
      top: "15px",
      right: "20px",
      background: "#dc3545", // Red close button
      color: "white",
      border: "none",
      fontSize: "20px",
      borderRadius: "50%",
      width: "35px",
      height: "35px",
      cursor: "pointer",
      transition: "background-color 0.3s ease",
    },
    previewTable: {
      width: "100%",
      borderCollapse: "collapse",
      marginTop: "20px",
      backgroundColor: "#2c3249", // Card background for table
      borderRadius: "8px",
      overflow: "hidden",
      boxShadow: "0 4px 12px rgba(0, 0, 0, 0.4)",
    },
    tableHeader: {
      backgroundColor: "#4a5468", // Darker header for table
      color: "#ffffff",
      fontWeight: "bold",
      padding: "12px 16px",
      textAlign: "left",
      fontSize: "1rem",
      border: "1px solid #4a5468", // Match border to header background
    },
    tableCell: {
      border: "1px solid #4a5468", // Darker cell border
      padding: "12px 16px",
      textAlign: "left",
      fontSize: "1rem",
      color: "#e0e0e0", // Light text for cells
    },
    possessionStatusCell: {
      backgroundColor: "#69F0AE", // Keep green for status
      color: "#1e2439", // Dark text for bright background
      fontWeight: "bold",
      border: "1px solid #4a5468",
      padding: "12px 16px",
      textAlign: "left",
      fontSize: "1rem",
    },
    tableRowEven: {
      backgroundColor: "#3a414e", // Darker alternating row
    },
    reportHeader: {
      textAlign: "center",
      marginBottom: "20px",
      fontSize: "1.5rem",
      fontWeight: "bold",
      color: "#e0e0e0", // Light color for report header
    },
    reportPrintHeader: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: "20px",
      borderBottom: "2px solid #4a5468",
      paddingBottom: "10px",
    },
    logo: {
      width: "80px",
      height: "80px",
      objectFit: "contain",
    },
    headerTitle: {
      flexGrow: 1,
      textAlign: "center",
      fontSize: "1.5rem",
      fontWeight: "bold",
      color: "#e0e0e0",
      margin: "0 20px",
    },
  };

  return (
    <div style={styles.container}>
      {toast.show && (
        <div
          style={{
            position: "fixed",
            top: 20,
            right: 20,
            background: toast.type === "success" ? "#4BB543" : "#cc0000",
            color: "#fff",
            padding: "12px 24px",
            borderRadius: "6px",
            zIndex: 9999,
            boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
            fontWeight: "bold",
          }}
        >
          {toast.message}
        </div>
      )}

      <label style={styles.label}>ይዞታው የተገኘበት ሁኔታ</label>
      <select
        name="possessionStatus"
        value={selectedProof}
        onChange={(e) => setSelectedProof(e.target.value)}
        style={styles.select}
      >
        <option value="">Select</option>
        <option>ነባር</option>
        <option>ሊዝ</option>
      </select>



      <div style={styles.buttonGroup}>
        <button
          style={styles.button}
          onClick={handlePreview}
          onMouseOver={(e) =>
            (e.currentTarget.style.backgroundColor =
              styles.buttonHover.backgroundColor)
          }
          onMouseOut={(e) =>
            (e.currentTarget.style.backgroundColor =
              styles.button.backgroundColor)
          }
        >
          Preview
        </button>
        <button
          style={styles.button}
          onClick={handlePrint}
          onMouseOver={(e) =>
            (e.currentTarget.style.backgroundColor =
              styles.buttonHover.backgroundColor)
          }
          onMouseOut={(e) =>
            (e.currentTarget.style.backgroundColor =
              styles.button.backgroundColor)
          }
        >
          Print
        </button>
      </div>

      {showModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalContent}>
            <button style={styles.closeButton} onClick={handleClose}>
              &times;
            </button>
            <div style={{ ...styles.reportPrintHeader, marginBottom: "20px" }}>
              <img src="/logo.png" alt="Logo" style={styles.logo} />
              <h2 style={styles.headerTitle}>
                የመሬት ልማትና ማኔጅመንት ባለስልጣን ይዞታው የተገኘበት ሁኔታ ሪፖርት{" "}
                {/* Updated text */}
              </h2>
              <img src="/logo.png" alt="Logo" style={styles.logo} />
            </div>

            <div className="modal-table-scroll">
              <table style={styles.previewTable}>
                <thead>
                  <tr>
                    <th style={styles.tableHeader}>ተ.ቁ</th>
                    <th style={styles.tableHeader}>ይዞታው ባለቤት ስም</th>
                    <th style={styles.tableHeader}>UPIN</th>
                    <th style={styles.tableHeader}>የቦታው ደረጃ</th>
                    <th style={styles.tableHeader}>የቦታ ስፋት</th>
                    <th style={styles.tableHeader}>የይዞታው አገልግሎት</th>
                    <th style={styles.tableHeader}>ቀበሌ</th>
                    <th style={styles.tableHeader}>ይዞታው የተገኘበት ሁኔታ</th>
                  </tr>
                </thead>
                <tbody>
                  {records.length > 0 ? (
                    records.map((record, index) => (
                      <tr
                        key={index}
                        style={
                          index % 2 === 0
                            ? styles.tableRowEven
                            : { backgroundColor: "#2c3249", color: "#e0e0e0" } // Ensure white for odd rows in dark mode
                        }
                      >
                        <td style={styles.tableCell}>{index + 1}</td>
                        <td style={styles.tableCell}>
                          {record.PropertyOwnerName}
                        </td>
                        <td style={styles.tableCell}>{record.UPIN}</td>
                        <td style={styles.tableCell}>{record.placeLevel}</td>
                        <td style={styles.tableCell}>{record.spaceSize}</td>
                        <td style={styles.tableCell}>
                          {record.ServiceOfEstate}
                        </td>
                        <td style={styles.tableCell}>{record.kebele}</td>
                        <td style={styles.possessionStatusCell}>
                          {record.possessionStatus}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        style={{ ...styles.tableCell, textAlign: "center" }}
                        colSpan={8}
                      >
                        መረጃ አልተገኘም
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: "none" }}></div>
    </div>
  );
};

export default Report5;
