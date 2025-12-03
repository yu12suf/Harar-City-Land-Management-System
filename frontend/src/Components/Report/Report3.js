import React, { useRef, useState, useEffect } from "react";
import axiosInstance from "../../utils/axiosInstance";
import "./Report3.css";

const Report3 = () => {
  const [selectedProof, setSelectedProof] = useState("");
  const [records, setRecords] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const printRef = useRef();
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
        "Please select a value for 'የይዞታ ማረጋገጫ' before previewing.",
        "error"
      );
      return;
    }

    try {
      const response = await axiosInstance.get(
        `records/search-by-proof/?proofOfPossession=${encodeURIComponent(
          selectedProof
        )}`
      );
      setRecords(response.data);
      setShowModal(true);
      showToast("Report data loaded successfully!");
    } catch (error) {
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
        "Please select a value for 'የይዞታ ማረጋገጫ' before printing.",
        "error"
      );
      return;
    }

    try {
      const response = await axiosInstance.get(
        `records/search-by-proof/?proofOfPossession=${encodeURIComponent(
          selectedProof
        )}`
      );
      const dataToPrint = response.data;

      const tableRows = dataToPrint
        .map(
          (record, index) => `
          <tr style="${
            index % 2 === 0
              ? "background-color: #23273a;"
              : "background-color: #2c3249;"
          }">
            <td style="border: 1px solid #4a5468; padding: 12px 16px; color: #e0e0e0;">${
              index + 1
            }</td>
            <td style="border: 1px solid #4a5468; padding: 12px 16px; color: #e0e0e0;">${
              record.PropertyOwnerName
            }</td>
            <td style="border: 1px solid #4a5468; padding: 12px 16px; color: #e0e0e0;">${
              record.UPIN
            }</td>
            <td style="border: 1px solid #4a5468; padding: 12px 16px; color: #e0e0e0;">${
              record.kebele
            }</td>
            <td style="border: 1px solid #4a5468; padding: 12px 16px; color: #e0e0e0;">${
              record.placeLevel
            }</td>
            <td style="border: 1px solid #4a5468; padding: 12px 16px; color: #e0e0e0;">${
              record.spaceSize
            }</td>
            <td style="border: 1px solid #4a5468; padding: 12px 16px; color: #e0e0e0;">${
              record.ServiceOfEstate
            }</td>
            <td style="border: 1px solid #4a5468; background-color: #4a676c; color: #fff; font-weight: bold; padding: 12px 16px;">${
              record.proofOfPossession
            }</td>
          </tr>
        `
        )
        .join("");

      const printHtml = `
        <html>
          <head>
            <title>Print Report</title>
            <style>
              @media print {
                body {
                  font-family: 'Poppins', sans-serif;
                  background: white !important;
                  color: black !important;
                  margin: 20px;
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
                  margin-top: 20px;
                  background: white !important;
                  border: 1px solid #333;
                }
                th, td {
                  border: 1px solid #333;
                  padding: 12px 16px;
                  text-align: left;
                  font-size: 1rem;
                  color: black !important;
                }
                th {
                  background-color: #f0f0f0 !important;
                  color: black !important;
                  font-weight: bold;
                }
                .last-col {
                  background-color: #e8f5e8 !important;
                  color: black !important;
                  font-weight: bold;
                }
                tr:nth-child(even) {
                  background-color: #f9f9f9 !important;
                }
                tr:nth-child(odd) {
                  background-color: white !important;
                }
              }
              @media screen {
                body {
                  font-family: 'Poppins', sans-serif;
                  background: #1e2439;
                  color: #e0e0e0;
                  margin: 20px;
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
                  margin-top: 20px;
                  background: #2c3249;
                  border-radius: 8px;
                  overflow: hidden;
                  box-shadow: 0 4px 12px rgba(0,0,0,0.4);
                }
                th, td {
                  border: 1px solid #4a5468;
                  padding: 12px 16px;
                  text-align: left;
                  font-size: 1rem;
                }
                th {
                  background-color: #4a5468;
                  color: #fff;
                  font-weight: bold;
                }
                .last-col {
                  background-color: #4a676c !important;
                  color: #fff !important;
                  font-weight: bold;
                }
              }
            </style>
          </head>
          <body>
            <div class="report-print-header">
              <img src="/logo.png" alt="Logo" />
              <h2>የመሬት ልማትና ማኔጅመንት ባለስልጣን የይዞታ ማረጋገጫ ሪፖርት</h2>
              <img src="/logo.png" alt="Logo" />
            </div>
            <table>
              <thead>
                <tr>
                  <th>ተ.ቁ</th>
                  <th>ይዞታው ባለቤት ስም</th>
                  <th>UPIN</th>
                  <th>ቀበሌ</th>
                  <th>የቦታው ደረጃ</th>
                  <th>የቦታ ስፋት</th>
                  <th>የይዞታው አገልግሎት</th>
                  <th class="last-col">የይዞታ ማረጋገጫ</th>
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
        printWindow.document.write(printHtml);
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

  return (
    <div className="report3-container">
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

      <label className="report3-label">የይዞታ ማረጋገጫ</label>
      <select
        name="proofOfPossession"
        value={selectedProof}
        onChange={(e) => setSelectedProof(e.target.value)}
        className="report3-select"
      >
        <option value="">Select</option>
        <option>ካርታ</option>
        <option>ሰነድ አልባ</option>
        <option>ህገ-ወጥ</option>
        <option>ምንም የሌለው</option>
      </select>



      <div className="report3-buttons">
        <button onClick={handlePreview}>Preview</button>
        <button onClick={handlePrint}>Print</button>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <button className="close-button" onClick={handleClose}>
              &times;
            </button>
            <div className="report3-header">
              <img
                src="/logo.png"
                alt="Logo"
                style={{
                  width: 60,
                  height: 60,
                  objectFit: "contain",
                  marginRight: 10,
                }}
              />
              የመሬት ልማትና ማኔጅመንት ባለስልጣን {/* Updated text */}
              <img
                src="/logo.png"
                alt="Logo"
                style={{
                  width: 60,
                  height: 60,
                  objectFit: "contain",
                  marginLeft: 10,
                }}
              />
            </div>
            <div className="modal-table-scroll">
              <table className="preview-table">
                <thead>
                  <tr>
                    <th>ተ.ቁ</th>
                    <th>የይዞታው ባለቤት ስም</th>
                    <th>UPIN</th>
                    <th>ቀበሌ</th>
                    <th>የቦታው ደረጃ</th>
                    <th>የቦታ ስፋት</th>
                    <th>የይዞታው አገልግሎት</th>
                    <th className="last-col">የይዞታ ማረጋገጫ</th>
                  </tr>
                </thead>
                <tbody>
                  {records.length > 0 ? (
                    records.map((record, index) => (
                      <tr key={index}>
                        <td>{index + 1}</td>
                        <td>{record.PropertyOwnerName}</td>
                        <td>{record.UPIN}</td>
                        <td>{record.kebele}</td>
                        <td>{record.placeLevel}</td>
                        <td>{record.spaceSize}</td>
                        <td>{record.ServiceOfEstate}</td>
                        <td className="last-col">{record.proofOfPossession}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={8} style={{ textAlign: "center" }}>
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
      <div style={{ display: "none" }}>
        <div ref={printRef}></div>
      </div>
    </div>
  );
};

export default Report3;
