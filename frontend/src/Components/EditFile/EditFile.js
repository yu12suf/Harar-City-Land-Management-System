import React, { useState, useEffect } from "react"; // Removed useCallback
import axiosInstance from "../../utils/axiosInstance";
// Removed authService import as it's not used in this component
import "./EditFile.css";

// Constants for file validation
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB - must match backend
const MAX_FILES_PER_UPLOAD = 20; // Maximum files allowed per upload - changed from 10 to 20
const ALLOWED_FILE_TYPES = {
  "application/pdf": [".pdf"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".".png],
  "application/msword": [".doc"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [
    ".docx",
  ],
};

// --- Toast/Alert Modal (for consistent feedback UI) ---
const ToastAlert = ({ show, message, type, onClose }) => {
  if (!show) return null;
  return (
    <div className={`edit-file-toast ${type}`}>
      <div className="toast-content">
        <span className="toast-message">{message}</span>
        <button className="toast-close" onClick={onClose}>
          ×
        </button>
      </div>
    </div>
  );
};

export default function EditFile() {
  // Define all possible form fields based on AddFile.js formData initialization
  const ALL_FORM_FIELDS = [
    "PropertyOwnerName",
    "ExistingArchiveCode",
    "UPIN",
    "PhoneNumber",
    "NationalId",
    "ServiceOfEstate",
    "placeLevel",
    "possessionStatus",
    "spaceSize",
    "kebele",
    "proofOfPossession",
    "DebtRestriction",
    "LastTaxPaymtDate",
    "unpaidTaxDebt", // Calculated field, not a direct input
    "InvoiceNumber",
    "FirstAmount",
    "lastDatePayPropTax",
    "unpaidPropTaxDebt", // Calculated field, not a direct input
    "InvoiceNumber2",
    "SecondAmount",
    "EndLeasePayPeriod",
    "unpaidLeaseDebt", // Calculated field, not a direct input
    "InvoiceNumber3",
    "ThirdAmount",
    "FolderNumber",
    "Row",
    "ShelfNumber",
    "NumberOfPages",
    "sortingNumber",
  ];

  // Initialize formData with all possible fields set to empty strings.
  // This ensures all expected fields are always present.
  const initialFormData = ALL_FORM_FIELDS.reduce((acc, field) => {
    acc[field] = "";
    return acc;
  }, {});

  const [formData, setFormData] = useState(initialFormData);
  const [files, setFiles] = useState([]); // This state holds the existing files for the record
  const [searchUPIN, setSearchUPIN] = useState(""); // State for UPIN search input
  const [searchPropertyOwnerName, setSearchPropertyOwnerName] = useState(""); // State for Name search input
  // Removed showFiles as it's no longer used
  const [searchError, setSearchError] = useState("");
  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });
  const [additionalFiles, setAdditionalFiles] = useState([]);
  const [formErrors, setFormErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});
  const [previewFile, setPreviewFile] = useState(null);
  const [activeTab, setActiveTab] = useState("details");
  const [originalFormData, setOriginalFormData] = useState(null);
  const [confirmationModal, setConfirmationModal] = useState({
    show: false,
    title: "",
    message: "",
    onConfirm: null,
    onCancel: null,
  });

  // REQUIRED_FIELDS consistent with AddFile.js
  const REQUIRED_FIELDS = [
    "UPIN",
    "PropertyOwnerName",
    "ServiceOfEstate",
    "placeLevel",
    "possessionStatus",
    "kebele",
    "proofOfPossession",
    "DebtRestriction",
  ];
  // Amharic field labels mapping - extended to include all relevant fields for display
  const amharicLabels = {
    PropertyOwnerName: "የባለቤት ስም",
    ExistingArchiveCode: "የነባር ማህደር ኮድ", // Added for consistency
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

  // Define groups for form fields
  const FORM_FIELD_GROUPS = [
    {
      title: "General Information",
      fields: [
        "PropertyOwnerName",
        "ExistingArchiveCode",
        "UPIN",
        "PhoneNumber",
        "NationalId",
      ],
    },
    {
      title: "Property and Status Details",
      fields: [
        "ServiceOfEstate",
        "placeLevel",
        "possessionStatus",
        "spaceSize",
        "kebele",
        "proofOfPossession",
        "DebtRestriction",
      ],
    },
    {
      title: "Financial Details",
      fields: [
        "LastTaxPaymtDate",
        "InvoiceNumber",
        "FirstAmount",
        "lastDatePayPropTax",
        "InvoiceNumber2",
        "SecondAmount",
        "EndLeasePayPeriod",
        "InvoiceNumber3",
        "ThirdAmount",
      ],
    },
    {
      title: "Location Details",
      fields: [
        "FolderNumber",
        "Row",
        "ShelfNumber",
        "NumberOfPages",
        "sortingNumber",
      ],
    },
  ];

  // Toast handler
  const showToast = (message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(() => {
      setToast({ show: false, message: "", type: "success" });
    }, 2500);
  };

  const handleSearch = async () => {
    setIsLoading(true);
    setSearchError("");

    // Require both UPIN and Property Owner Name
    if (!searchUPIN.trim() || !searchPropertyOwnerName.trim()) {
      setSearchError(
        "Both UPIN and Property Owner Name are required to search."
      );
      setTimeout(() => setSearchError(""), 3000);
      setIsLoading(false);
      return;
    }

    try {
      const params = {
        UPIN: searchUPIN.trim(),
        PropertyOwnerName: searchPropertyOwnerName.trim(),
      };

      const res = await axiosInstance.get(
        `/records/search/`,
        {
          params: params,
        }
      );

      if (res.data.length) {
        const fetchedRecord = res.data[0];
        // Ensure both UPIN and PropertyOwnerName from the fetched record strictly match the search inputs
        if (
          fetchedRecord.UPIN.toLowerCase() ===
            searchUPIN.trim().toLowerCase() &&
          fetchedRecord.PropertyOwnerName.toLowerCase().includes(
            searchPropertyOwnerName.trim().toLowerCase()
          )
        ) {
          const mergedData = { ...initialFormData };
          for (const key of ALL_FORM_FIELDS) {
            if (
              fetchedRecord[key] !== undefined &&
              fetchedRecord[key] !== null
            ) {
              mergedData[key] = fetchedRecord[key];
            }
          }
          setFormData(mergedData);
          setOriginalFormData(mergedData);

          // No longer using showFiles state directly as conditional rendering relies on formData.UPIN
          setFiles([]);
          setAdditionalFiles([]);
          setSearchError("");
          fetchFiles(res.data[0].UPIN);
        } else {
          // This case should ideally be handled by backend 404, but as a fallback
          setFormData(initialFormData);
          setOriginalFormData(null);
          setFiles([]);
          setAdditionalFiles([]);
          // No longer using showFiles state directly
          setSearchError(
            "No record found matching both the provided UPIN and Property Owner Name."
          );
          setTimeout(() => setSearchError(""), 3000);
        }
      } else {
        setFormData(initialFormData);
        setOriginalFormData(null);
        setFiles([]);
        setAdditionalFiles([]);
        // No longer using showFiles state directly
        setSearchError("No record found matching your search criteria.");
        setTimeout(() => setSearchError(""), 3000);
      }
    } catch (error) {
      console.error(
        "Error searching record:",
        error.response?.status,
        error.response?.data
      );
      if (error.response?.status === 404) {
        setSearchError(
          "No record found matching both the provided UPIN and Property Owner Name."
        );
      } else {
        setSearchError("Error fetching record. Please try again.");
      }
      setTimeout(() => setSearchError(""), 3000);
      setFormData(initialFormData);
      setOriginalFormData(null);
    } finally {
      setIsLoading(false);
    }
    setSearchUPIN("");
    setSearchPropertyOwnerName("");
  };

  const fetchFiles = async (upin) => {
    try {
      const res = await axiosInstance.get(
        `/records/${upin}/files/`
      );
      setFiles(res.data);
    } catch (error) {
      console.error(
        "Error fetching files:",
        error.response?.status,
        error.response?.data
      );
      showToast("Error fetching files.", "error");
    }
  };

  // Validate file before upload
  const validateFile = (file) => {
    if (file.size > MAX_FILE_SIZE) {
      return `File size cannot exceed ${MAX_FILE_SIZE / 1024 / 1024}MB`;
    }

    const fileType = file.type;
    if (!ALLOWED_FILE_TYPES[fileType]) {
      return "File type not allowed. Allowed types: PDF, JPG, PNG, DOC, DOCX";
    }

    return null;
  };

  // Enhanced file replacement
  const handleReplaceFile = async (fileId, newFile, upin) => {
    const error = validateFile(newFile);
    if (error) {
      showToast(error, "error");
      return;
    }

    const formData = new FormData();
    formData.append("uploaded_file", newFile);

    try {
      setIsLoading(true);
      const res = await axiosInstance.put(
        `/files/${fileId}/replace/`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
          onUploadProgress: (progressEvent) => {
            const percentCompleted = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total
            );
            setUploadProgress((prev) => ({
              ...prev,
              [fileId]: percentCompleted,
            }));
          },
        }
      );

      if (res.status === 200) {
        showToast("File replaced successfully.");
        if (upin) {
          await fetchFiles(upin);
        }
      }
    } catch (error) {
      console.error("Error replacing file:", error);
      showToast(error.response?.data?.error || "Error replacing file", "error");
    } finally {
      setIsLoading(false);
      setUploadProgress((prev) => ({
        ...prev,
        [fileId]: 0,
      }));
    }
  };

  // Enhanced file deletion with proper confirmation modal
  const handleDeleteFile = async (fileId) => {
    const fileToDelete = files.find((file) => file.id === fileId);
    const fileName =
      fileToDelete?.display_name ||
      fileToDelete?.uploaded_file?.split("/").pop() ||
      "this file";

    setConfirmationModal({
      show: true,
      title: "Delete File",
      message: `Are you sure you want to delete "${fileName}"? This action cannot be undone.`,
      onConfirm: async () => {
        setConfirmationModal({
          show: false,
          title: "",
          message: "",
          onConfirm: null,
          onCancel: null,
        });
        try {
          setIsLoading(true);
          const res = await axiosInstance.delete(
            `/files/${fileId}/delete/`
          );

          if (res.status === 204) {
            showToast("File deleted successfully.");
            setFiles((prevFiles) =>
              prevFiles.filter((file) => file.id !== fileId)
            );
          }
        } catch (error) {
          console.error("Error deleting file:", error);
          showToast(
            error.response?.data?.error || "Error deleting file",
            "error"
          );
        } finally {
          setIsLoading(false);
        }
      },
      onCancel: () => {
        setConfirmationModal({
          show: false,
          title: "",
          message: "",
          onConfirm: null,
          onCancel: null,
        });
      },
    });
  };

  // Year/debt validation function (copied from AddFile.js for consistency)
  const calculateUnpaidDebt = (year) => {
    const parsed = parseInt(year, 10);
    const currentGregorianYear = new Date().getFullYear();
    const currentEthiopianYearApprox = currentGregorianYear - 8; // Approximation

    if (
      !isNaN(parsed) &&
      parsed >= 1950 &&
      parsed <= currentEthiopianYearApprox
    ) {
      return currentEthiopianYearApprox - parsed;
    }
    return null; // Return null for invalid or future years
  };

  // Check if form has unsaved changes
  const hasUnsavedChanges = () => {
    if (!originalFormData) return false;

    // Check if form data has changed
    for (const key of ALL_FORM_FIELDS) {
      if (formData[key] !== originalFormData[key]) {
        return true;
      }
    }

    // Check if additional files have been added
    if (additionalFiles.length > 0) {
      return true;
    }

    return false;
  };

  // Enhanced save record with unsaved changes check
  const handleSaveRecord = async () => {
    try {
      setIsLoading(true);

      if (!formData.UPIN) {
        setIsLoading(false);
        showToast("UPIN missing. Please find a record.", "error");
        return;
      }

      // Check for unsaved changes
      if (!hasUnsavedChanges()) {
        setIsLoading(false);
        showToast("No changes made.", "info");
        return;
      }

      // Validate required fields - matching AddFile.js format
      const validateRequiredFields = () => {
        let errors = {};
        for (const field of REQUIRED_FIELDS) {
          if (
            formData[field] === undefined ||
            formData[field] === null ||
            formData[field].toString().trim() === ""
          ) {
            errors[field] = "This field is required.";
          }
        }
        setFormErrors(errors);
        if (Object.keys(errors).length > 0) {
          showToast(
            "All required fields must be completed before submitting the form.",
            "error"
          );
          // Set timeout for each error to disappear
          Object.keys(errors).forEach((field) => {
            setTimeout(() => {
              setFormErrors((prev) => ({ ...prev, [field]: "" }));
            }, 3000);
          });
          return false;
        }
        return true;
      };

      // Check for validation errors
      if (Object.values(formErrors).some((error) => error)) {
        setIsLoading(false);
        showToast("Please correct validation errors.", "error");
        return;
      }

      // Validate required fields
      if (!validateRequiredFields()) {
        setIsLoading(false);
        return;
      }

      // Create FormData object
      const formDataToSend = new FormData();

      // Add all record fields to FormData
      Object.keys(formData).forEach((key) => {
        const value = formData[key];
        if (value !== null && value !== undefined && value !== "") {
          formDataToSend.append(key, value);
        } else if (REQUIRED_FIELDS.includes(key)) {
          // For required fields, send empty string if null/undefined
          formDataToSend.append(key, "");
        } else if (key === "NumberOfPages") {
          // Skip NumberOfPages if empty - let backend handle it
          if (value !== null && value !== undefined && value !== "") {
            formDataToSend.append(key, value);
          }
        }
      });

      // Add existing file IDs to keep
      const existingFileIds = files.map((file) => file.id);
      existingFileIds.forEach((id) => {
        formDataToSend.append("existing_file_ids[]", id);
      });

      // Add new files
      console.log("Additional files to upload:", additionalFiles); // Debug log

      // Check for duplicate names in the files being uploaded
      const newFileNames = additionalFiles.map((f) => f.name);
      const existingFileNames = files.map((f) => f.display_name || f.name);
      const allNames = [...existingFileNames, ...newFileNames];

      const duplicateNames = allNames.filter(
        (name, index) => allNames.indexOf(name) !== index
      );

      if (duplicateNames.length > 0) {
        setIsLoading(false);
        showToast(
          `Duplicate file names found: ${duplicateNames.join(
            ", "
          )}. Please use unique names for all files.`,
          "error"
        );
        return;
      }

      additionalFiles.forEach((fileObj, index) => {
        console.log("Adding file:", fileObj.name); // Debug log
        formDataToSend.append(`files`, fileObj.file);
        formDataToSend.append(`names[]`, fileObj.name);
        formDataToSend.append(`categories[]`, "additional");
      });

      // Log all form data being sent
      console.log("FormData contents:");
      for (let [key, value] of formDataToSend.entries()) {
        console.log(key, value);
      }

      // Make the API request
      const recordRes = await axiosInstance.put(
        `/records/${formData.UPIN}/`,
        formDataToSend,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      console.log("API Response:", recordRes); // Debug log

      if (recordRes.status === 200) {
        // Refresh the files list first
        await fetchFiles(formData.UPIN);
        // Then clear additional files and show success message
        setAdditionalFiles([]);
        // Update original form data to reflect saved state
        setOriginalFormData({ ...formData });
        showToast("Record and files saved successfully.");
      }
    } catch (error) {
      console.error("Error saving record and files:", error);
      showToast(
        error.response?.data?.error || "Error saving record and files",
        "error"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const [additionalFile, setAdditionalFile] = useState(null);
  const [additionalFileName, setAdditionalFileName] = useState("");
  const [fileNameError, setFileNameError] = useState("");

  // Function to check if a file name is duplicate
  const checkDuplicateFileName = (name) => {
    if (!name.trim()) {
      setFileNameError("");
      return false;
    }

    const allFileNames = [
      ...files.map((f) => f.display_name || f.name),
      ...additionalFiles.map((f) => f.name),
    ];

    const isDuplicate = allFileNames.some(
      (existingName) => existingName.toLowerCase() === name.toLowerCase()
    );

    if (isDuplicate) {
      setFileNameError("A file with this name already exists.");
      setTimeout(() => setFileNameError(""), 3000);
      return true;
    } else {
      setFileNameError("");
      return false;
    }
  };

  const addAdditionalFile = (file, name) => {
    if (!file || !name.trim()) {
      showToast("Please provide a file and a name.", "error");
      return;
    }

    // Check total number of files
    const totalFiles = additionalFiles.length + files.length;
    if (totalFiles >= MAX_FILES_PER_UPLOAD) {
      showToast(
        `You cannot upload more than ${MAX_FILES_PER_UPLOAD} files at once.`,
        "error"
      );
      return;
    }

    // Check for duplicate names using the validation function
    if (checkDuplicateFileName(name)) {
      return; // Error message is already set by checkDuplicateFileName
    }

    // Validate file
    const error = validateFile(file);
    if (error) {
      showToast(error, "error");
      return;
    }

    console.log("Adding file to additionalFiles:", { name, file }); // Debug log

    setAdditionalFiles((prevFiles) => {
      const newFiles = [...prevFiles, { file, name }];
      console.log("Updated additionalFiles:", newFiles); // Debug log
      return newFiles;
    });

    setAdditionalFile(null);
    setAdditionalFileName("");
    setFileNameError(""); // Clear any error messages
    showToast("File added to the list.");
  };

  const handleFileInputChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      console.log("Selected file:", file); // Debug log
      setAdditionalFile(file);
      // If no name is set, use the file name (without extension) as default
      if (!additionalFileName) {
        const fileName = file.name.replace(/\.[^/.]+$/, "");
        setAdditionalFileName(fileName);
      }
    }
  };

  // Removed unused resetForm function
  // const resetForm = () => {
  //   setFormData(initialFormData); // Reset to the comprehensive initial state
  //   setOriginalFormData(null);
  //   setFiles([]);
  //   setAdditionalFiles([]);
  //   setShowFiles(false);
  //   setSearchError("");
  //   setFormErrors({});
  //   setSearchUPIN(""); // Resetting UPIN search input
  //   setSearchPropertyOwnerName(""); // Resetting Name search input
  // };

  // Generic handleChange for input fields
  const handleChange = (e) => {
    const { name, value } = e.target;
    let newValue = value;

    // Type conversion for NumberOfPages if needed, consistent with AddFile.js
    if (name === "NumberOfPages") {
      newValue = Number(value);
    } else if (
      ["LastTaxPaymtDate", "lastDatePayPropTax", "EndLeasePayPeriod"].includes(
        name
      )
    ) {
      // Year input restriction (4 digits, numbers only)
      newValue = newValue.replace(/\D/g, "").slice(0, 4);
    }

    setFormData((prev) => ({ ...prev, [name]: newValue }));

    // Real-time validation - matching AddFile.js format
    let error = "";
    if (REQUIRED_FIELDS.includes(name) && newValue.toString().trim() === "") {
      error = "This field is required.";
    } else if (name === "PropertyOwnerName") {
      const characterOnlyRegex = /^[A-Za-z\u1200-\u135A\s]*$/;
      error = characterOnlyRegex.test(newValue)
        ? ""
        : "Please enter only valid Amharic or English characters.";
    } else if (name === "PhoneNumber") {
      const ethiopianPhoneRegex = /^(?:\+251|0)(7\d{8}|9\d{8})$/;
      error =
        newValue.trim() === ""
          ? ""
          : ethiopianPhoneRegex.test(newValue)
          ? ""
          : "Invalid phone number. Use +2519XXXXXXXX, +2517XXXXXXXX, 09XXXXXXXX, or 07XXXXXXXX format.";
    } else if (name === "NationalId") {
      const faydaIdRegex = /^\d{12}$/;
      error =
        newValue && !faydaIdRegex.test(newValue) && newValue.length > 0
          ? "Fayda ID must be 12 digits."
          : "";
    } else if (
      ["LastTaxPaymtDate", "lastDatePayPropTax", "EndLeasePayPeriod"].includes(
        name
      )
    ) {
      // Only validate if a value is provided
      if (newValue.trim() !== "") {
        const parsed = parseInt(newValue, 10);
        const currentGregorianYear = new Date().getFullYear();
        const currentEthiopianYearApprox = currentGregorianYear - 8;
        error =
          isNaN(parsed) || parsed < 1950 || parsed > currentEthiopianYearApprox
            ? `Please enter a year between 1950 and ${currentEthiopianYearApprox}.`
            : "";
      }
    }

    setFormErrors((prevErrors) => {
      const newErrors = { ...prevErrors, [name]: error };
      if (error) {
        setTimeout(() => {
          setFormErrors((prevErr) => ({ ...prevErr, [name]: "" }));
        }, 3000);
      }
      return newErrors;
    });
  };

  // Generic handleBlur for input fields, primarily for year fields to calculate debt
  const handleBlur = (e) => {
    const { name, value } = e.target;

    // Recalculate debt on blur for year fields
    if (
      ["LastTaxPaymtDate", "lastDatePayPropTax", "EndLeasePayPeriod"].includes(
        name
      )
    ) {
      const unpaid = calculateUnpaidDebt(value);
      setFormData((prev) => {
        const updates = { [name]: value };
        if (name === "LastTaxPaymtDate") updates.unpaidTaxDebt = unpaid;
        else if (name === "lastDatePayPropTax")
          updates.unpaidPropTaxDebt = unpaid;
        else if (name === "EndLeasePayPeriod") updates.unpaidLeaseDebt = unpaid;
        return { ...prev, ...updates };
      });
    }

    // Re-run general validation on blur for all fields
    handleChange(e); // Re-use handleChange for blur validation, ensuring consistency
  };

  // --- SECURE FILE PREVIEW MODAL (from ViewFile.js) ---
  const FilePreviewModal = ({ file, onClose }) => {
    const [fileUrl, setFileUrl] = useState(null);
    const [error, setError] = useState(null);

    // Added fileUrl to dependency array as per ESLint suggestion
    useEffect(() => {
      if (!file) return;

      const getFileExtension = (url) =>
        url ? url.split(".").pop().toLowerCase() : "";
      const extension = getFileExtension(file.uploaded_file);
      const isPdf = extension === "pdf";

      const fetchFile = async () => {
        try {
          const response = await axiosInstance.get(
            `/secure-files/${file.id}/`, // Use relative URL
            {
              responseType: "blob",
              headers: { Accept: "*/*" },
            }
          );
          if (response.status === 200) {
            const contentType = response.headers["content-type"];
            const blob = new Blob([response.data], {
              type:
                contentType ||
                (isPdf ? "application/pdf" : `image/${extension}`),
            });
            const url = URL.createObjectURL(blob);
            setFileUrl(url);
            setError(null);
          } else {
            setError("Failed to load file");
            setTimeout(() => setError(""), 3000); // Error disappears after 3 seconds
          }
        } catch (error) {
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
          setTimeout(() => setError(""), 3000); // Error disappears after 3 seconds for all cases
        }
      };
      fetchFile();
      return () => {
        if (fileUrl) URL.revokeObjectURL(fileUrl);
      };
    }, [file, fileUrl]); // Added fileUrl to dependency array

    if (!file) return null;
    const getFileExtension = (url) =>
      url ? url.split(".").pop().toLowerCase() : "";
    const extension = getFileExtension(file.uploaded_file);
    const isPdf = extension === "pdf";
    const isImage = ["png", "jpg", "jpeg", "svg"].includes(extension);

    const handleDownload = async (e) => {
      e.preventDefault();
      try {
        const response = await axiosInstance.get(
          `/secure-files/${file.id}/`, // Use relative URL
          {
            responseType: "blob",
            headers: { Accept: "*/*" }
          }
        );
        const blob = response.data;
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download =
          file.display_name || file.uploaded_file.split("/").pop();
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      } catch (error) {
        showToast("Failed to download file. Please try again.", "error"); // Use toast for download errors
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
                  title={`Preview of ${
                    file.display_name || "the selected file"
                  }`}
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
                  Live preview is not available for this file type (.{extension}
                  ).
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

  // --- Confirmation Modal Component ---
  const ConfirmationModal = ({ show, title, message, onConfirm, onCancel }) => {
    if (!show) return null;

    return (
      <div className="edit-file-modal-backdrop" onClick={onCancel}>
        <div
          className="edit-file-confirmation-modal"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="edit-file-confirmation-header">
            <h3>{title}</h3>
          </div>
          <div className="edit-file-confirmation-body">
            <p>{message}</p>
          </div>
          <div className="edit-file-confirmation-actions">
            <button
              className="edit-file-confirmation-btn edit-file-confirmation-btn-secondary"
              onClick={onCancel}
            >
              Cancel
            </button>
            <button
              className="edit-file-confirmation-btn edit-file-confirmation-btn-danger"
              onClick={onConfirm}
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    );
  };

  // --- Tab Content Renderers ---
  const renderDetailsTab = () => (
    <div className="edit-file-record-details">
      <h2>Edit Record Details</h2>
      {FORM_FIELD_GROUPS.map((group, groupIndex) => (
        <div key={groupIndex} className="form-group-section">
          <h3>{group.title}</h3>
          <div className="form-group-container">
            {group.fields.map((key) => {
              // Set readOnly for UPIN and ExistingArchiveCode
              const isReadOnly =
                key === "UPIN" || key === "ExistingArchiveCode";
              const value = formData[key] || "";
              const isRequiredField = REQUIRED_FIELDS.includes(key);

              if (
                [
                  "ServiceOfEstate",
                  "placeLevel",
                  "possessionStatus",
                  "proofOfPossession",
                  "DebtRestriction",
                  "kebele",
                ].includes(key)
              ) {
                let options = [];
                if (key === "ServiceOfEstate") {
                  options = [
                    "ለመኖሪያ",
                    "ለንግድ",
                    "የመንግስት",
                    "የሐይማኖት ተቋም",
                    "ኢንቨስትመንት",
                    "የቀበሌ",
                    "የኪይ ቤቶች",
                    "ኮንዶሚኒየም",
                    "መንገድ",
                    "የማህበር",
                    "ሌሎች",
                  ];
                } else if (key === "placeLevel") {
                  options = ["1ኛ", "2ኛ", "3ኛ", "4ኛ"];
                } else if (key === "possessionStatus") {
                  options = ["ነባር", "ሊዝ"];
                } else if (key === "proofOfPossession") {
                  options = ["ካርታ", "ሰነድ አልባ", "ህገ-ወጥ", "ምንም የሌለው"];
                } else if (key === "DebtRestriction") {
                  options = ["እዳ", "እገዳ", "ነፃ"];
                } else if (key === "kebele") {
                  options = Array.from({ length: 19 }, (_, i) =>
                    (i + 1).toString().padStart(2, "0")
                  );
                }

                return (
                  <div
                    key={key}
                    className="edit-file-form-group"
                    style={{ position: "relative" }}
                  >
                    <label>
                      {amharicLabels[key]}{" "}
                      {isRequiredField && (
                        <span style={{ color: "red" }}>*</span>
                      )}
                    </label>
                    <select
                      name={key}
                      value={value}
                      onChange={handleChange}
                      disabled={isReadOnly} // Apply disabled if readOnly
                    >
                      <option value="">Select</option>
                      {options.map((option, index) => (
                        <option key={index} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                    {formErrors[key] && (
                      <div
                        style={{
                          position: "absolute",
                          top: "100%",
                          left: 0,
                          backgroundColor: "#fff4f4",
                          color: "#cc0000",
                          padding: "4px 8px",
                          fontSize: "0.85em",
                          border: "1px solid #cc0000",
                          borderRadius: "4px",
                          marginTop: "4px",
                          whiteSpace: "nowrap",
                          boxShadow: "0px 2px 6px rgba(0,0,0,0.1)",
                          zIndex: 100,
                        }}
                      >
                        {formErrors[key]}
                      </div>
                    )}
                  </div>
                );
              }

              if (
                [
                  "LastTaxPaymtDate",
                  "lastDatePayPropTax",
                  "EndLeasePayPeriod",
                ].includes(key)
              ) {
                return (
                  <div
                    key={key}
                    className="edit-file-form-group"
                    style={{ position: "relative" }}
                  >
                    <label>
                      {amharicLabels[key]}{" "}
                      {isRequiredField && (
                        <span style={{ color: "red" }}>*</span>
                      )}
                    </label>
                    <input
                      type="text"
                      name={key}
                      value={String(value).slice(0, 4)}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      placeholder="E.g. 2015"
                      readOnly={isReadOnly} // Apply readOnly
                    />
                    {formErrors[key] && (
                      <div
                        style={{
                          position: "absolute",
                          top: "100%",
                          left: 0,
                          backgroundColor: "#fff4f4",
                          color: "#cc0000",
                          padding: "4px 8px",
                          fontSize: "0.85em",
                          border: "1px solid #cc0000",
                          borderRadius: "4px",
                          marginTop: "4px",
                          whiteSpace: "nowrap",
                          boxShadow: "0px 2px 6px rgba(0,0,0,0.1)",
                          zIndex: 100,
                        }}
                      >
                        {formErrors[key]}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <div
                  key={key}
                  className="edit-file-form-group"
                  style={{ position: "relative" }}
                >
                  <label>
                    {amharicLabels[key]}{" "}
                    {isRequiredField && <span style={{ color: "red" }}>*</span>}
                  </label>
                  <input
                    type={key === "NumberOfPages" ? "number" : "text"}
                    name={key}
                    value={value}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    readOnly={isReadOnly} // Apply readOnly
                  />
                  {formErrors[key] && (
                    <div
                      style={{
                        position: "absolute",
                        top: "100%",
                        left: 0,
                        backgroundColor: "#fff4f4",
                        color: "#cc0000",
                        padding: "4px 8px",
                        fontSize: "0.85em",
                        border: "1px solid #cc0000",
                        borderRadius: "4px",
                        marginTop: "4px",
                        whiteSpace: "nowrap",
                        boxShadow: "0px 2px 6px rgba(0,0,0,0.1)",
                        zIndex: 100,
                      }}
                    >
                      {formErrors[key]}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  const renderFilesTab = () => (
    <div className="edit-file-files-section">
      <h4>Attached Files</h4>
      {files.length === 0 ? (
        <div className="edit-file-no-files">
          No files found for this record.
        </div>
      ) : (
        <ul className="edit-file-file-list">
          {files.map((file) => (
            <li key={file.id} className="edit-file-file-item">
              <div className="edit-file-file-info">
                <span
                  className="edit-file-file-icon"
                  role="img"
                  aria-label="file"
                >
                  📄
                </span>
                <span className="edit-file-file-name">
                  {file.display_name || file.uploaded_file.split("/").pop()}
                </span>
                <span className="edit-file-file-category">{file.category}</span>
              </div>
              <div className="edit-file-file-actions">
                <button
                  className="edit-file-action-btn edit-file-action-btn-primary"
                  onClick={() => setPreviewFile(file)}
                >
                  Preview
                </button>
                <label className="edit-file-action-btn edit-file-action-btn-secondary">
                  Replace
                  <input
                    type="file"
                    onChange={(e) =>
                      handleReplaceFile(
                        file.id,
                        e.target.files[0],
                        formData.UPIN
                      )
                    }
                    style={{ display: "none" }}
                  />
                </label>
                {file.category !== "required" && (
                  <button
                    className="edit-file-action-btn edit-file-action-btn-danger"
                    onClick={() => handleDeleteFile(file.id)}
                  >
                    Delete
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="edit-file-additional-section">
        <h4>Add Additional Files</h4>
        <div className="edit-file-upload-form">
          <div style={{ flex: 1, minWidth: 200 }}>
            <input
              type="text"
              placeholder="Enter file name"
              value={additionalFileName}
              onChange={(e) => {
                setAdditionalFileName(e.target.value);
                checkDuplicateFileName(e.target.value);
              }}
            />
            {fileNameError && (
              <div
                className="edit-file-error-message"
                style={{ marginTop: "0.5rem", textAlign: "left" }}
              >
                {fileNameError}
              </div>
            )}
          </div>
          <input
            type="file"
            onChange={handleFileInputChange}
            accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
          />
          <button
            className="edit-file-add-btn"
            onClick={() =>
              addAdditionalFile(additionalFile, additionalFileName)
            }
            disabled={
              !additionalFile || !additionalFileName.trim() || fileNameError
            }
          >
            Add File
          </button>
        </div>

        <div className="edit-file-file-list">
          {additionalFiles.map((file, index) => (
            <div key={index} className="edit-file-file-item">
              <div className="edit-file-file-info">
                <span
                  className="edit-file-file-icon"
                  role="img"
                  aria-label="file"
                >
                  📄
                </span>
                <span className="edit-file-file-name">{file.name}</span>
                <span className="edit-file-file-category">Additional</span>
              </div>
              <div className="edit-file-file-actions">
                <button
                  className="edit-file-action-btn edit-file-action-btn-danger"
                  onClick={() => {
                    setAdditionalFiles((prevFiles) =>
                      prevFiles.filter((_, i) => i !== index)
                    );
                    // Revalidate file names after removal
                    setTimeout(() => {
                      checkDuplicateFileName(additionalFileName);
                    }, 100);
                    showToast("File removed from list.");
                  }}
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="edit-file-page">
      {/* Toast/Alert */}
      <ToastAlert
        show={toast.show}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ show: false, message: "", type: "success" })}
      />

      {/* Confirmation Modal */}
      <ConfirmationModal
        show={confirmationModal.show}
        title={confirmationModal.title}
        message={confirmationModal.message}
        onConfirm={confirmationModal.onConfirm}
        onCancel={confirmationModal.onCancel}
      />

      {isLoading && (
        <div className="edit-file-loading-overlay">
          <div className="edit-file-loading-spinner">
            <div className="spinner"></div>
            <p>Loading...</p>
          </div>
        </div>
      )}
      {/* Secure File Preview Modal */}
      {previewFile && (
        <FilePreviewModal
          file={previewFile}
          onClose={() => setPreviewFile(null)}
        />
      )}
      <div className="edit-file-container">
        <div className="edit-file-search-bar">
          <input
            type="text"
            placeholder="Enter UPIN"
            value={searchUPIN}
            onChange={(e) => setSearchUPIN(e.target.value)}
          />
          <input
            type="text"
            placeholder="Enter Property Owner Name"
            value={searchPropertyOwnerName}
            onChange={(e) => setSearchPropertyOwnerName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleSearch(); // Trigger search immediately on Enter
              }
            }}
          />
          <button
            className="edit-file-search-button"
            onClick={handleSearch}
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
          {searchError && (
            <div className="edit-file-error-message">{searchError}</div>
          )}
        </div>
        {formData.UPIN && (
          <>
            {/* Tabs for Details and Files */}
            <nav className="edit-file-tabs">
              <button
                className={`edit-file-tab-button${
                  activeTab === "details" ? " active" : ""
                }`}
                onClick={() => setActiveTab("details")}
              >
                Details
              </button>
              <button
                className={`edit-file-tab-button${
                  activeTab === "files" ? " active" : ""
                }`}
                onClick={() => setActiveTab("files")}
              >
                Attachments ({files.length})
              </button>
            </nav>
            <div className="edit-file-tab-content">
              {activeTab === "details" && renderDetailsTab()}
              {activeTab === "files" && renderFilesTab()}
            </div>
            <button className="edit-file-save-btn" onClick={handleSaveRecord}>
              Save Record
            </button>
          </>
        )}
      </div>
      {/* Upload Progress Bars */}
      {Object.entries(uploadProgress).map(
        ([key, progress]) =>
          progress > 0 &&
          progress < 100 && (
            <div key={key} className="edit-file-upload-progress">
              <div
                className="edit-file-upload-progress-bar"
                style={{ width: `${progress}%` }}
              />
              <span>{progress}%</span>
            </div>
          )
      )}
    </div>
  );
}
