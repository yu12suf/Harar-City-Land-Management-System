import React, { useState, useRef, useEffect } from "react";
import axiosInstance from "../../utils/axiosInstance";
import "./ViewFile.css"; // Assuming you have a ViewFile.css for styling

// --- ICONS ---
// Ensure all SVG icons use fill="currentColor" and stroke="currentColor"
// so their color can be controlled by the parent element's text color.
const IconPDF = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="currentColor" // Changed to currentColor
    stroke="currentColor" // Changed to currentColor
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" /> <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" /> <polyline points="10 9 9 9 8 9" />
  </svg>
);
const IconImage = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="currentColor" // Changed to currentColor
    stroke="currentColor" // Changed to currentColor
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
    <circle cx="8.5" cy="8.5" r="1.5" /> <polyline points="21 15 16 10 5 21" />
  </svg>
);
const IconDownload = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor" // Changed to currentColor
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 0 0 1-2-2v-4" />
    <polyline points="7 10 12 15 17 10" />
    <line x1="12" y1="15" x2="12" y2="3" />
  </svg>
);
const IconPreview = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor" // Changed to currentColor
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);
const IconPerson = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="profile-photo-svg">
    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
  </svg>
);

// --- HELPER LOGIC ---
// This function calculates unpaid debt if it's not provided by the backend.
const calculateUnpaidDebt = (year) => {
  if (!year) return 0;
  const parsedYear = parseInt(String(year).slice(0, 4), 10);
  // Assuming current Ethiopian year is Gregorian year - 8. Adjust as needed for specific Ethiopian calendar logic.
  const currentEthiopianYear = new Date().getFullYear() - 8;
  if (
    !isNaN(parsedYear) &&
    parsedYear >= 1950 && // Example lower bound, adjust if necessary
    parsedYear <= currentEthiopianYear
  ) {
    return currentEthiopianYear - parsedYear;
  }
  return 0;
};

// Amharic field labels mapping
const amharicLabels = {
  PropertyOwnerName: "የባለቤት ስም",
  ExistingArchiveCode: "የነባር ማህደር ኮድ",
  UPIN: "UPIN",
  PhoneNumber: "ስልክ ቁጥር",
  NationalId: "Fayda Number",
  ServiceOfEstate: "የንብረት አገልግሎት",
  placeLevel: "የቦታ ደረጃ",
  possessionStatus: "የይዞታ ሁኔታ",
  spaceSize: "የቦታ መጠን",
  kebele: "ቀበሌ",
  proofOfPossession: "የይዞታ ማረጋገጫ",
  DebtRestriction: "እዳና እገዳ",
  LastTaxPaymtDate: "የግብር የመጨረሻ የተከፈለበት ዘመን",
  InvoiceNumber: "የግብር ደረሰኝ ቁጥር",
  FirstAmount: "የግብር የተከፈለዉ መጠን",
  lastDatePayPropTax: "የንብረት ግብር የመጨረሻ የተከፈለበት ዘመን",
  InvoiceNumber2: "የንብረት ግብር ደረሰኝ ቁጥር",
  SecondAmount: "የንብረት የተከፈለዉ መጠን",
  EndLeasePayPeriod: "የሊዝ መጨረሻ የተከፈለበት ዘመን",
  InvoiceNumber3: "የሊዝ ደረሰኝ ቁጥር",
  ThirdAmount: "የሊዝ የተከፈለዉ መጠን",
  FolderNumber: "አቃፊ ቁጥር",
  Row: "ረድፍ",
  ShelfNumber: "የሸልፍ ቁጥር",
  NumberOfPages: "የሰነድ ገፅ ብዛት",
  sortingNumber: "መደርደሪያ ቁጥር",
};

// --- HELPER COMPONENTS ---
const FormField = ({ labelKey, value, children }) => {
  const label = amharicLabels[labelKey] || labelKey; // Use labelKey to get Amharic label
  // Add suffixes for specific fields
  const getFormattedValue = () => {
    if (!value) return "—";

    // Add "ብር" suffix for amount fields
    if (
      labelKey === "FirstAmount" ||
      labelKey === "SecondAmount" ||
      labelKey === "ThirdAmount"
    ) {
      return `${value}ብር`;
    }

    // Add "ካሬ" suffix for area field
    if (labelKey === "spaceSize") {
      return `${value}ካሬ`;
    }

    return value;
  };

  return (
    <div className="form-field">
      <label>{label}</label>
      {children || <span className="form-value">{getFormattedValue()}</span>}
    </div>
  );
};

const TaxDisplay = ({ debt, paymentDate }) => {
  // Prioritize debt value from backend, but calculate if not present.
  const debtYears =
    debt !== null && debt !== undefined
      ? Number(debt)
      : calculateUnpaidDebt(paymentDate);

  if (isNaN(debtYears) || debtYears <= 0) {
    return <span className="tax-debt-value tax-debt-paid">Paid</span>;
  }
  return (
    <span className="tax-debt-value tax-debt-unpaid">
      {`${debtYears} ${debtYears > 1 ? "years" : "year"}`} Unpaid
    </span>
  );
};

const getFileUrl = (file) => {
  // Instead of directly using the file URL, we'll use a secure endpoint
  return `/api/secure-files/${file.id}/`;
};

const FilePreviewModal = ({ file, onClose }) => {
  // Create a blob URL for the file
  const [fileUrl, setFileUrl] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!file) return;

    const getFileExtension = (url) =>
      url ? url.split(".").pop().toLowerCase() : "";
    const extension = getFileExtension(file.uploaded_file);
    const isPdf = extension === "pdf";

    const fetchFile = async () => {
      try {
        // Use the secure file access endpoint
        const response = await axiosInstance.get(`secure-files/${file.id}/`, {
          responseType: "blob",
          headers: {
            Accept: "*/*", // Accept any content type
          },
        });

        if (response.status === 200) {
          const contentType = response.headers["content-type"];
          const blob = new Blob([response.data], {
            type:
              contentType || (isPdf ? "application/pdf" : `image/${extension}`),
          });
          const url = URL.createObjectURL(blob);
          setFileUrl(url);
          setError(null);
        } else {
          setError("Failed to load file");
        }
      } catch (error) {
        console.error("Error fetching file:", error);
        if (error.response?.status === 401) {
          setError("Your session has expired. Please log in again.");
        } else if (error.response?.status === 403) {
          setError("You don't have permission to access this file.");
        } else if (error.response?.status === 404) {
          setError("File not found. It may have been deleted or moved.");
        } else if (error.response?.status === 406) {
          setError(
            "This file type cannot be previewed. Please download it instead."
          );
        } else {
          setError("Error loading file. Please try downloading instead.");
        }
      }
    };

    fetchFile();

    // Cleanup function to revoke the blob URL
    return () => {
      if (fileUrl) {
        URL.revokeObjectURL(fileUrl);
      }
    };
  }, [file, fileUrl]); // Added fileUrl to dependency array to fix warning

  if (!file) return null;

  const getFileExtension = (url) =>
    url ? url.split(".").pop().toLowerCase() : "";
  const extension = getFileExtension(file.uploaded_file);
  const isPdf = extension === "pdf";
  const isImage = ["png", "jpg", "jpeg", "svg"].includes(extension);

  const handleDownload = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        // Using custom modal/toast instead of alert()
        console.error("Authentication required. Please log in again."); // Log instead of alert
        return;
      }

      const response = await fetch(
        `http://localhost:1000/api/secure-files/${file.id}/`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "*/*",
          },
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.display_name || file.uploaded_file.split("/").pop();
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Download error:", error); // Log instead of alert
      // Consider adding a toast/message display for download errors here too
    }
  };

  return (
    <div className="view-file-modal-backdrop" onClick={onClose}>
      <div
        className="view-file-modal-content"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="view-file-modal-header">
          <h3 className="view-file-modal-title">
            Preview: {file.display_name || "File"}
          </h3>
          <button
            className="view-file-modal-close-btn"
            onClick={onClose}
            aria-label="Close preview"
          >
            &times;
          </button>
        </header>
        <div className="view-file-modal-body">
          {error ? (
            <div className="view-file-error-preview">
              <p>{error}</p>
              <button
                className="button button-primary"
                onClick={handleDownload}
              >
                Download to view file
              </button>
            </div>
          ) : isPdf || isImage ? (
            fileUrl ? (
              <iframe
                src={fileUrl}
                width="100%"
                height="100%"
                title={`Preview of ${file.display_name || "the selected file"}`}
                style={{ border: "none" }}
              />
            ) : (
              <div className="view-file-loading-preview">
                <p>Loading file...</p>
              </div>
            )
          ) : (
            <div className="view-file-unsupported-preview">
              <p>
                Live preview is not available for this file type (.{extension}).
              </p>
              <button
                className="button button-primary"
                onClick={handleDownload}
              >
                Download to view file
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Custom Alert Modal for CSV Export
const CustomAlertModal = ({ message, onClose }) => {
  return (
    <div className="modal-backdrop">
      <div className="custom-alert-modal">
        <p>{message}</p>
        <button className="button button-primary" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
};

// --- MAIN COMPONENT ---
export default function ViewFile() {
  const [selectedRecord, setSelectedRecord] = useState(null); // Single record for detailed view
  const [searchResults, setSearchResults] = useState([]); // Array of records for search results table
  const [selectedSearchResultRow, setSelectedSearchResultRow] = useState(null); // New state to track selected row from search results
  const [attachments, setAttachments] = useState([]);
  const [searchFields, setSearchFields] = useState({
    upin: "",
    ownerName: "",
    kebele: "",
  });
  const [searchError, setSearchError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("details");
  const [previewFile, setPreviewFile] = useState(null);
  const [showCsvAlert, setShowCsvAlert] = useState(false);

  const handleDownload = async (file) => {
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        // Using console.error instead of alert()
        console.error("Authentication required. Please log in again.");
        return;
      }

      const response = await fetch(
        `http://localhost:1000/api/secure-files/${file.id}/`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "*/*",
          },
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = file.display_name || file.uploaded_file.split("/").pop();
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Download error:", error); // Log instead of alert
      // Consider adding a toast/message display for download errors here too
    }
  };

  const handleSearchChange = (e) => {
    const { name, value } = e.target;
    setSearchFields((prev) => ({ ...prev, [name]: value }));
    setSelectedSearchResultRow(null); // Clear selected row if search fields change
  };

  // Function to handle clicking on a table row
  const handleRowClick = (record) => {
    setSelectedSearchResultRow(record); // Set the clicked record as the selected row
  };

  // Function to handle viewing a specific record from the search results table
  const handleViewDetail = () => {
    if (selectedSearchResultRow) {
      setSelectedRecord(selectedSearchResultRow); // Set the selected record for detailed view
      fetchAttachments(selectedSearchResultRow.UPIN); // Fetch attachments for the selected record
      setSearchResults([]); // Clear search results when viewing a single record
      setSelectedSearchResultRow(null); // Clear the selected row state
      setActiveTab("details"); // Ensure details tab is active
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    setSearchError("");
    setSelectedRecord(null); // Clear selected record on new search
    setAttachments([]); // Clear attachments on new search
    setSelectedSearchResultRow(null); // Clear any previously selected row

    const { upin, ownerName, kebele } = searchFields;

    // Validation: Kebele cannot be searched alone
    if (kebele && !upin && !ownerName) {
      setSearchError(
        "Cannot search by Kebele alone. Please combine with UPIN or Owner Name."
      );
      return;
    }

    // Validation: At least one field (UPIN, Owner Name, or Kebele with another) must be filled
    if (!upin && !ownerName && !kebele) {
      setSearchError("Please enter UPIN, Owner Name, or Kebele to search.");
      return;
    }

    setIsLoading(true);
    setSearchResults([]); // Clear previous search results

    try {
      const params = {};
      if (upin) params.upin = upin;
      if (ownerName) params.PropertyOwnerName = ownerName;
      if (kebele) params.kebele = kebele;

      const res = await axiosInstance.get("/records/", { params });

      if (res.data && res.data.length > 0) {
        setSearchResults(res.data); // Store all found records
        // If only one result, automatically select it
        if (res.data.length === 1) {
          setSelectedSearchResultRow(res.data[0]);
        }
      } else {
        setSearchError("No record found matching your criteria.");
      }
    } catch (err) {
      console.error("Error during search:", err);
      const errorMsg =
        err.response?.data?.detail ||
        "Error fetching record. Please try again.";
      setSearchError(errorMsg);
      setSearchResults([]);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAttachments = async (upin) => {
    try {
      // Use the correct endpoint for fetching files related to a record
      const res = await axiosInstance.get(`/records/${upin}/files/`);
      setAttachments(res.data);
    } catch (err) {
      console.error("Error fetching attachments:", err);
      setAttachments([]);
    }
  };

  const handleExportCSV = () => {
    setShowCsvAlert(true);
  };

  const getFileIcon = (fileName) => {
    if (!fileName) return <IconPDF />; // Default to PDF if no file name
    const extension = fileName.split(".").pop().toLowerCase();
    if (extension === "pdf") return <IconPDF />;
    if (["png", "jpg", "jpeg", "svg"].includes(extension)) return <IconImage />;
    return <IconPDF />; // Default icon for unknown types
  };

  const renderDetailsTab = () => (
    <div className="details-grid">
      <fieldset className="info-group">
        <legend className="info-group-legend">Personal Information</legend>
        <FormField
          labelKey="PropertyOwnerName"
          value={selectedRecord.PropertyOwnerName}
        />
        <FormField labelKey="UPIN" value={selectedRecord.UPIN} />
        <FormField labelKey="PhoneNumber" value={selectedRecord.PhoneNumber} />
        <FormField labelKey="NationalId" value={selectedRecord.NationalId} />
      </fieldset>

      <fieldset className="info-group">
        <legend className="info-group-legend">Property Details</legend>
        <FormField
          labelKey="ExistingArchiveCode"
          value={selectedRecord.ExistingArchiveCode}
        />
        <FormField
          labelKey="ServiceOfEstate"
          value={selectedRecord.ServiceOfEstate}
        />
        <FormField labelKey="placeLevel" value={selectedRecord.placeLevel} />
        <FormField
          labelKey="possessionStatus"
          value={selectedRecord.possessionStatus}
        />
        <FormField labelKey="spaceSize" value={selectedRecord.spaceSize} />
        <FormField labelKey="kebele" value={selectedRecord.kebele} />
        <FormField
          labelKey="proofOfPossession"
          value={selectedRecord.proofOfPossession}
        />
        <FormField
          labelKey="DebtRestriction"
          value={selectedRecord.DebtRestriction}
        />
      </fieldset>

      <fieldset className="info-group">
        <legend className="info-group-legend">Tax and Lease Information</legend>
        <FormField labelKey="LastTaxPaymtDate">
          <div className="tax-field-wrapper">
            <span className="form-value">
              {selectedRecord.LastTaxPaymtDate
                ? selectedRecord.LastTaxPaymtDate.split("-")[0]
                : "—"}
            </span>
            <TaxDisplay
              debt={selectedRecord.unpaidTaxDebt}
              paymentDate={selectedRecord.LastTaxPaymtDate}
            />
          </div>
        </FormField>
        <FormField
          labelKey="InvoiceNumber"
          value={selectedRecord.InvoiceNumber}
        />
        <FormField labelKey="FirstAmount" value={selectedRecord.FirstAmount} />

        <FormField labelKey="lastDatePayPropTax">
          <div className="tax-field-wrapper">
            <span className="form-value">
              {selectedRecord.lastDatePayPropTax
                ? selectedRecord.lastDatePayPropTax.split("-")[0]
                : "—"}
            </span>
            <TaxDisplay
              debt={selectedRecord.unpaidPropTaxDebt}
              paymentDate={selectedRecord.lastDatePayPropTax}
            />
          </div>
        </FormField>
        <FormField
          labelKey="InvoiceNumber2"
          value={selectedRecord.InvoiceNumber2}
        />
        <FormField
          labelKey="SecondAmount"
          value={selectedRecord.SecondAmount}
        />

        <FormField labelKey="EndLeasePayPeriod">
          <div className="tax-field-wrapper">
            <span className="form-value">
              {selectedRecord.EndLeasePayPeriod
                ? selectedRecord.EndLeasePayPeriod.split("-")[0]
                : "—"}
            </span>
            <TaxDisplay
              debt={selectedRecord.unpaidLeaseDebt}
              paymentDate={selectedRecord.EndLeasePayPeriod}
            />
          </div>
        </FormField>
        <FormField
          labelKey="InvoiceNumber3"
          value={selectedRecord.InvoiceNumber3}
        />
        <FormField labelKey="ThirdAmount" value={selectedRecord.ThirdAmount} />
      </fieldset>

      <fieldset className="info-group">
        <legend className="info-group-legend">Archive Information</legend>
        <FormField
          labelKey="FolderNumber"
          value={selectedRecord.FolderNumber}
        />
        <FormField labelKey="Row" value={selectedRecord.Row} />
        <FormField labelKey="ShelfNumber" value={selectedRecord.ShelfNumber} />
        <FormField
          labelKey="NumberOfPages"
          value={selectedRecord.NumberOfPages}
        />
        <FormField
          labelKey="sortingNumber"
          value={selectedRecord.sortingNumber}
        />
      </fieldset>
    </div>
  );

  const renderAttachmentsTab = () => (
    <div className="attachments-section">
      {attachments.length === 0 ? (
        <p>No attachments found for this record.</p>
      ) : (
        <div className="attachments-table-container">
          <table className="attachments-table">
            <thead>
              <tr>
                <th scope="col">Type</th>
                <th scope="col">File Name / Description</th>
                <th scope="col">Category</th>
                <th scope="col" className="text-center">
                  Signature
                </th>
                <th scope="col" className="text-center">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {attachments.map((file) => (
                <tr key={file.id}>
                  <td className="file-icon-cell">
                    {/* Ensure getFileIcon returns a React component that renders an SVG */}
                    <span className="file-type-icon-wrapper">
                      {getFileIcon(file.uploaded_file)}
                    </span>
                  </td>
                  <td>
                    {file.display_name || file.uploaded_file.split("/").pop()}
                  </td>
                  <td>
                    <span className="file-category-badge">{file.category}</span>
                  </td>
                  <td className="text-center">
                    <span className="signature-status pending">Pending</span>
                  </td>
                  <td className="actions-cell">
                    <button
                      className="action-button preview-button"
                      aria-label={`Preview ${file.display_name || "file"}`}
                      onClick={() => setPreviewFile(file)}
                    >
                      <IconPreview /> <span>Preview</span>
                    </button>
                    <button
                      className="action-button download-button"
                      aria-label={`Download ${file.display_name || "file"}`}
                      onClick={() => handleDownload(file)}
                    >
                      <IconDownload /> <span>Download</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  const renderHistoryTab = () => (
    <div className="history-section">
      <p>
        This section will display a timeline of activities related to the
        record.
      </p>
      <button className="button" onClick={handleExportCSV}>
        Export History as CSV
      </button>
    </div>
  );

  // New function to render search results in a table
  const renderSearchResultsTable = () => (
    <div className="search-results-container">
      <h2>Search Results</h2>
      <div className="results-table-wrapper">
        <table className="results-table">
          <thead>
            <tr>
              <th>UPIN</th>
              <th>Owner Name</th>
              <th>Service</th>
              <th>Place Level</th>
              <th>Possession Status</th>
              <th>Kebele</th>
              <th>Proof Type</th>
              <th>Debt/Restriction</th>
              <th>Folder No.</th>
              <th>Row</th>
              <th>Shelf No.</th>
              <th>Sorting No.</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {searchResults.map((record) => (
              <tr
                key={record.UPIN}
                className={
                  selectedSearchResultRow &&
                  selectedSearchResultRow.UPIN === record.UPIN
                    ? "selected-row"
                    : ""
                } // Add class for selected row
              >
                <td>{record.UPIN}</td>
                <td>{record.PropertyOwnerName}</td>
                <td>{record.ServiceOfEstate}</td>
                <td>{record.placeLevel}</td>
                <td>{record.possessionStatus}</td>
                <td>{record.kebele}</td>
                <td>{record.proofOfPossession}</td>
                <td>{record.DebtRestriction}</td>
                <td>{record.FolderNumber}</td>
                <td>{record.Row}</td>
                <td>{record.ShelfNumber}</td>
                <td>{record.sortingNumber}</td>
                <td>
                  <button
                    className="button button-secondary view-button"
                    onClick={(e) => {
                      e.stopPropagation(); // Prevent row click event
                      handleRowClick(record);
                      handleViewDetail();
                    }}
                    title="View Details"
                  >
                    View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <main className="view-file-container" id="main-content">
      <header className="page-header">
        <h1>View Individual Record</h1>
        <form className="search-bar" onSubmit={handleSearch}>
          <div className="search-field">
            <label htmlFor="upin">Search by UPIN</label>
            <input
              id="upin"
              name="upin"
              type="text"
              placeholder="e.g., 12345"
              value={searchFields.upin}
              onChange={handleSearchChange}
            />
          </div>
          <div className="search-field">
            <label htmlFor="ownerName">Search by Owner Name</label>
            <input
              id="ownerName"
              name="ownerName"
              type="text"
              placeholder="e.g., Abebe Kebede"
              value={searchFields.ownerName}
              onChange={handleSearchChange}
            />
          </div>
          <div className="search-field">
            <label htmlFor="kebele">Search by Kebele</label>
            <select
              id="kebele"
              name="kebele"
              value={searchFields.kebele}
              onChange={handleSearchChange}
            >
              <option value="">Select</option>
              <option value="01">01</option> <option value="02">02</option>
              <option value="03">03</option> <option value="04">04</option>
              <option value="05">05</option> <option value="06">06</option>
              <option value="07">07</option> <option value="08">08</option>
              <option value="09">09</option> <option value="10">10</option>
              <option value="11">11</option> <option value="12">12</option>
              <option value="13">13</option> <option value="14">14</option>
              <option value="15">15</option> <option value="16">16</option>
              <option value="17">17</option> <option value="18">18</option>
              <option value="19">19</option>
            </select>
          </div>
          <button
            type="submit"
            className="button button-primary"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <div
                  className="spinner"
                  style={{
                    width: "16px",
                    height: "16px",
                    border: "2px solid #ffffff",
                    borderTop: "2px solid transparent",
                    borderRadius: "50%",
                    animation: "spin 1s linear infinite",
                    marginRight: "8px",
                    display: "inline-block",
                  }}
                ></div>
                Searching...
              </>
            ) : (
              "Search"
            )}
          </button>
        </form>
        {searchError && (
          <p className="search-error-message" role="alert">
            {searchError}
          </p>
        )}
      </header>

      {/* Render search results table if available */}
      {searchResults.length > 0 &&
        !selectedRecord &&
        renderSearchResultsTable()}

      {/* Render detailed record view if a record is selected */}
      {selectedRecord && (
        <div className="person-profile">
          <section className="person-profile-overview">
            <div className="profile-photo">
              <IconPerson />
            </div>
            <div className="profile-summary">
              <h2>{selectedRecord.PropertyOwnerName}</h2>
              <p>
                <strong>UPIN:</strong> {selectedRecord.UPIN} |{" "}
                <strong>Kebele:</strong> {selectedRecord.kebele}
              </p>
            </div>
          </section>

          <nav className="person-profile-tabs">
            <button
              role="tab"
              aria-selected={activeTab === "details"}
              className={`tab-button ${
                activeTab === "details" ? "active" : ""
              }`}
              onClick={() => setActiveTab("details")}
            >
              Details
            </button>
            <button
              role="tab"
              aria-selected={activeTab === "attachments"}
              className={`tab-button ${
                activeTab === "attachments" ? "active" : ""
              }`}
              onClick={() => setActiveTab("attachments")}
            >
              Attachments ({attachments.length})
            </button>
            <button
              role="tab"
              aria-selected={activeTab === "history"}
              className={`tab-button ${
                activeTab === "history" ? "active" : ""
              }`}
              onClick={() => setActiveTab("history")}
            >
              History
            </button>
          </nav>

          <div className="person-profile-content">
            {activeTab === "details" && renderDetailsTab()}
            {activeTab === "attachments" && renderAttachmentsTab()}
            {activeTab === "history" && renderHistoryTab()}
          </div>
        </div>
      )}

      {showCsvAlert && (
        <CustomAlertModal
          message="This CSV export feature will be implemented in the future."
          onClose={() => setShowCsvAlert(false)}
        />
      )}
      {previewFile && (
        <FilePreviewModal
          file={previewFile}
          onClose={() => setPreviewFile(null)}
        />
      )}
    </main>
  );
}
