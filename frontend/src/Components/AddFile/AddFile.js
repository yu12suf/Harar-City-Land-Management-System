//
import React, { useState, useRef, useEffect, useCallback } from "react";
import "./AddFile.css";
import axiosInstance from "../../utils/axiosInstance"; // Correctly import axiosInstance
import { useNavigate, useLocation } from "react-router-dom";
import TaxForm from "../TaxForm/TaxForm";
import FileUploader from "../FileUploader/FileUploader";
// Removed authService import as it's not used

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

// This list defines the files that appear in the "Required" section of the uploader.
// Submission is no longer blocked if these are not provided.
const PREDEFINED_FILES = [
  "የይዞታ ማረጋገጫ ፋይል",
  "ሊዝ የተከፈለበት ደረሰኝ ፋይል",
  "የንብረት ግብር ደረሰኝ ፋይል",
  "የግብር ደረሰኝ ፋይል",
];

const FORM_DATA_KEY = "addFileFormData";

function AddFile({ onRecordAdded }) {
  const navigate = useNavigate();
  const location = useLocation();
  const formRef = useRef(null);

  // State
  const [records, setRecords] = useState([]);
  const [formErrors, setFormErrors] = useState({});
  const [searchResults, setSearchResults] = useState([]); // Still needed for navigation context check
  const [currentSearchIndex, setCurrentSearchIndex] = useState(-1); // Still needed for navigation context check
  const [navigationContext] = useState("search");
  const [editIndex, setEditIndex] = useState(null);
  const [editMode, setEditMode] = useState(false);
  const [editUpin, setEditUpin] = useState(null);
  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "success",
  });
  const [upinCheckLoading, setUpinCheckLoading] = useState(false);
  const [upinExists, setUpinExists] = useState(false);
  const upinCheckTimeout = useRef(null);
  const [isLoading, setIsLoading] = useState(false); // Add loading state for form submission

  // State for files
  const [requiredFiles, setRequiredFiles] = useState(
    PREDEFINED_FILES.map((name) => ({
      name,
      file: null,
      url: null,
      type: "",
      date: "",
      originalName: "",
    }))
  );
  const [files, setFiles] = useState([]); // additional files

  // State for file uploader modal visibility
  const [showFileUploaderModal, setShowFileUploaderModal] = useState(false);

  const [formData, setFormData] = useState(() => {
    const saved = sessionStorage.getItem(FORM_DATA_KEY);
    return saved
      ? JSON.parse(saved)
      : {
          PropertyOwnerName: "",
          ExistingArchiveCode: "",
          UPIN: "",
          PhoneNumber: "",
          NationalId: "",
          ServiceOfEstate: "",
          placeLevel: "",
          possessionStatus: "",
          spaceSize: "",
          kebele: "",
          proofOfPossession: "",
          DebtRestriction: "",
          LastTaxPaymtDate: "",
          unpaidTaxDebt: "",
          InvoiceNumber: "",
          FirstAmount: "",
          lastDatePayPropTax: "",
          unpaidPropTaxDebt: "",
          InvoiceNumber2: "",
          SecondAmount: "",
          EndLeasePayPeriod: "",
          unpaidLeaseDebt: "",
          InvoiceNumber3: "",
          ThirdAmount: "",
          FolderNumber: "",
          Row: "",
          ShelfNumber: "",
          NumberOfPages: "", // Ensure it's a number
          sortingNumber: "",
        };
  });

  // Amharic field labels mapping - extended to include all relevant fields for display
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
        "sortingNumber", // Moved sortingNumber here
      ],
    },
  ];

  // Toast handler (moved up to be defined before usage)
  const showToast = useCallback((message, type = "success") => {
    setToast({ show: true, message, type });
    setTimeout(
      () => setToast({ show: false, message: "", type: "success" }),
      2500
    );
  }, []);

  // Populate form with a record
  const populateFormWithRecord = useCallback((record) => {
    if (!record) return;
    setFormData(record);
    setEditMode(true);
    setEditUpin(record.UPIN);
  }, []);

  // Fetch records from backend
  const fetchRecords = useCallback(async () => {
    try {
      // Use axiosInstance for fetching records
      const response = await axiosInstance.get("/records/");
      setRecords(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      setRecords([]);
      showToast("መዝገብ በመጨምር ላይ ስህተት ተፈጥሯል። እባክዎ እንደገና ይሞክሩ።", "error");
      console.error("Error fetching records:", error);
    }
  }, [showToast]);

  // Save formData to sessionStorage on change (not files)
  useEffect(() => {
    sessionStorage.setItem(FORM_DATA_KEY, JSON.stringify(formData));
  }, [formData]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  // Populate form when navigating records
  useEffect(() => {
    if (
      navigationContext === "edit" &&
      editIndex !== null &&
      records[editIndex]
    ) {
      populateFormWithRecord(records[editIndex]);
    }
  }, [editIndex, records, navigationContext, populateFormWithRecord]);

  useEffect(() => {
    if (
      navigationContext === "search" &&
      currentSearchIndex >= 0 &&
      searchResults[currentSearchIndex]
    ) {
      populateFormWithRecord(searchResults[currentSearchIndex]);
    }
  }, [
    currentSearchIndex,
    searchResults,
    navigationContext,
    populateFormWithRecord,
  ]);

  // Handle URL query params for edit mode
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const upinFromUrl = params.get("upin");
    const isEditMode = params.get("editMode") === "true";

    if (isEditMode && upinFromUrl) {
      const fetchRecordForEdit = async () => {
        try {
          const response = await axiosInstance.get(
            `/records/?UPIN=${upinFromUrl}`
          );
          if (response.data && response.data.length > 0) {
            setSearchResults(response.data);
            setCurrentSearchIndex(0);
            const record = response.data[0];
            setFormData({
              UPIN: record.UPIN,
              PropertyOwnerName: record.PropertyOwnerName,
              ExistingArchiveCode: record.ExistingArchiveCode,
              PhoneNumber: record.PhoneNumber,
              NationalId: record.NationalId,
              ServiceOfEstate: record.ServiceOfEstate,
              placeLevel: record.placeLevel,
              possessionStatus: record.possessionStatus,
              spaceSize: record.spaceSize,
              kebele: record.kebele,
              proofOfPossession: record.proofOfPossession,
              DebtRestriction: record.DebtRestriction,
              LastTaxPaymtDate: record.LastTaxPaymtDate,
              unpaidTaxDebt: record.unpaidTaxDebt,
              InvoiceNumber: record.InvoiceNumber,
              FirstAmount: record.FirstAmount,
              lastDatePayPropTax: record.lastDatePayPropTax,
              unpaidPropTaxDebt: record.unpaidPropTaxDebt,
              InvoiceNumber2: record.InvoiceNumber2,
              SecondAmount: record.SecondAmount,
              EndLeasePayPeriod: record.EndLeasePayPeriod,
              unpaidLeaseDebt: record.unpaidLeaseDebt,
              InvoiceNumber3: record.InvoiceNumber3,
              ThirdAmount: record.ThirdAmount,
              FolderNumber: record.FolderNumber,
              Row: record.Row,
              ShelfNumber: record.ShelfNumber,
              NumberOfPages: record.NumberOfPages,
              sortingNumber: record.sortingNumber,
            });

            // Re-initialize required files based on fetched data
            const updatedRequiredFiles = PREDEFINED_FILES.map((name) => {
              const foundFile = record.files?.find((f) => f.category === name); // Assuming 'files' is the field name from your serializer
              return {
                name,
                file: null, // Actual File object not retained from backend
                url: foundFile ? foundFile.uploaded_file : null, // URL for viewing
                type: foundFile ? foundFile.type : "",
                date: foundFile ? foundFile.uploaded_at : "",
                originalName: foundFile ? foundFile.display_name : "",
                id: foundFile ? foundFile.id : null, // Store file ID for replace/delete
              };
            });
            setRequiredFiles(updatedRequiredFiles);

            // Set additional files from fetched record
            const fetchedAdditionalFiles =
              record.files?.filter(
                (f) => !PREDEFINED_FILES.includes(f.category)
              ) || [];
            setFiles(
              fetchedAdditionalFiles.map((f) => ({
                file: null, // Not a new file object
                name: f.display_name,
                category: f.category,
                id: f.id,
                uploaded_file: f.uploaded_file, // URL for viewing
              }))
            );

            setEditMode(true);
            setEditUpin(upinFromUrl);
            showToast(`መዝገብ በመጨምር ላይ ስህተት ተፈጥሯል! ${upinFromUrl}`);
          } else {
            showToast("መዝገብ በመጨምር ላይ ስህተት ተፈጥሯል። እባክዎ እንደገና ይሞክሩ።", "error");
            setEditMode(false);
            setEditUpin(null);
            navigate("/addfile", { replace: true }); // Clear URL params
          }
        } catch (error) {
          console.error("Error fetching record for edit:", error);
          showToast("መዝገብ በመጨምር ላይ ስህተት ተፈጥሯል። እባክዎ እንደገና ይሞክሩ።", "error");
          setEditMode(false);
          setEditUpin(null);
          navigate("/addfile", { replace: true }); // Clear URL params
        }
      };
      fetchRecordForEdit();
    } else if (!isEditMode && editMode) {
      // If was in edit mode but URL params removed
      resetForm();
    }
  }, [
    location.search,
    navigate,
    editMode,
    showToast,
    setRequiredFiles,
    setFiles,
    populateFormWithRecord,
    setSearchResults,
    setCurrentSearchIndex,
  ]);

  // Validation helpers
  const validateRequiredFields = () => {
    let errors = {};
    for (const field of REQUIRED_FIELDS) {
      if (
        formData[field] === undefined ||
        formData[field] === null ||
        formData[field].toString().trim() === ""
      ) {
        errors[field] = "ይህ መስክ ያስፈልጋል።";
      }
    }
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) {
      showToast("ሁሉም የሚያስፈልጉ መስኮች ከቅርብ በፊት መሙላት አለባቸው።", "error");
      // Set a timeout for each specific error message to disappear
      Object.keys(errors).forEach((field) => {
        setTimeout(() => {
          setFormErrors((prev) => ({ ...prev, [field]: "" }));
        }, 3000); // Errors disappear after 3 seconds
      });
      return false;
    }
    return true;
  };

  // Form field change handler
  const handleChange = (event) => {
    const { name, value } = event.target;

    // Add/remove 'filled-input' class based on value
    if (value) {
      event.target.classList.add("filled-input");
    } else {
      event.target.classList.remove("filled-input");
    }

    // Required field validation (real-time)
    if (REQUIRED_FIELDS.includes(name)) {
      setFormErrors((prev) => {
        const newErrors = { ...prev };
        if (value.trim() === "") {
          newErrors[name] = "ይህ መስክ ያስፈልጋል።";
          setTimeout(() => {
            setFormErrors((prevErr) => ({ ...prevErr, [name]: "" }));
          }, 3000);
        } else {
          newErrors[name] = "";
        }
        return newErrors;
      });
    }

    // Inline validation for PropertyOwnerName
    if (name === "PropertyOwnerName") {
      const characterOnlyRegex = /^[A-Za-z\u1200-\u135A\s]*$/;
      setFormErrors((prev) => {
        const newErrors = { ...prev };
        if (!characterOnlyRegex.test(value)) {
          newErrors.PropertyOwnerName =
            "እባክዎ ትክክለኛ የአማርኛ ወይም የእንግሊዘኛ ፊደላት ብቻ ያስገቡ።";
          setTimeout(() => {
            setFormErrors((prevErr) => ({ ...prevErr, PropertyOwnerName: "" }));
          }, 3000);
        } else {
          newErrors.PropertyOwnerName = "";
        }
        return newErrors;
      });
    }

    // Fayda ID validation: must be 12 digits if not empty
    if (name === "NationalId") {
      const faydaIdRegex = /^\d{12}$/;
      setFormErrors((prev) => {
        const newErrors = { ...prev };
        if (value && !faydaIdRegex.test(value)) {
          newErrors.NationalId = "Fayda ID ከ12 አሃዞች መሆን አለበት።";
          setTimeout(() => {
            setFormErrors((prevErr) => ({ ...prevErr, NationalId: "" }));
          }, 3000);
        } else {
          newErrors.NationalId = "";
        }
        return newErrors;
      });
    }

    // Real-time UPIN duplicate check (debounced)
    if (name === "UPIN") {
      setFormErrors((prev) => {
        const newErrors = { ...prev };
        if (value.trim() === "") {
          newErrors.UPIN = "ይህ መስክ ያስፈልጋል።";
          setTimeout(() => {
            setFormErrors((prevErr) => ({ ...prevErr, UPIN: "" }));
          }, 3000);
        } else {
          newErrors[name] = "";
        }
        return newErrors;
      });
      setUpinExists(false);
      if (upinCheckTimeout.current) clearTimeout(upinCheckTimeout.current);
      upinCheckTimeout.current = setTimeout(() => {
        // Only check if UPIN is different from current editUpin
        if (editMode && value === editUpin) {
          setUpinExists(false); // It's the same UPIN, so not a duplicate
          setUpinCheckLoading(false);
          return;
        }
        checkUPINExists(value);
      }, 400);
    }

    setFormData((prev) => ({
      ...prev,
      [name]: name === "NumberOfPages" ? Number(value) : value,
    }));
  };

  // Name field blur validation
  const handleBlurName = (event) => {
    const { name, value } = event.target;
    if (name === "PropertyOwnerName") {
      const characterOnlyRegex = /^[A-Za-z\u1200-\u135A\s]*$/;
      setFormErrors((prevErrors) => {
        const newErrors = { ...prevErrors };
        if (!characterOnlyRegex.test(value)) {
          newErrors.PropertyOwnerName =
            "እባክዎ ትክክለኛ የአማርኛ ወይም የእንግሊዘኛ ፊደላት ብቻ ያስገቡ።";
          setTimeout(() => {
            setFormErrors((prevErr) => ({ ...prevErr, PropertyOwnerName: "" }));
          }, 3000);
        } else {
          newErrors.PropertyOwnerName = "";
        }
        return newErrors;
      });
    }
  };

  // Year/debt validation
  const calculateUnpaidDebt = (year) => {
    const parsed = parseInt(year, 10);
    // Ethiopian year is roughly Gregorian year - 8. Let's use current Gregorian year for calculation reference.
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

  const handleBlur = (e) => {
    const { name, value } = e.target;
    const parsed = parseInt(value, 10);
    const currentGregorianYear = new Date().getFullYear();
    const currentEthiopianYearApprox = currentGregorianYear - 8;

    if (
      !value ||
      isNaN(parsed) ||
      parsed < 1950 ||
      parsed > currentEthiopianYearApprox
    ) {
      showToast(`እባክዎ ትክክለኛ የመጨረሻ የተከፈለበት ዘመን ያስገቡ።`, "error");
      setFormData((prev) => {
        const updated = { ...prev, [name]: "" };
        if (name === "LastTaxPaymtDate") updated.unpaidTaxDebt = "";
        else if (name === "lastDatePayPropTax") updated.unpaidPropTaxDebt = "";
        else if (name === "EndLeasePayPeriod") updated.unpaidLeaseDebt = "";
        return updated;
      });
      // Ensure the 'filled-input' class is removed on blur if the value becomes invalid
      e.target.classList.remove("filled-input");
      return;
    }

    const unpaid = calculateUnpaidDebt(value);
    setFormData((prev) => {
      const updates = { [name]: value };
      if (name === "LastTaxPaymtDate") updates.unpaidTaxDebt = unpaid;
      else if (name === "lastDatePayPropTax")
        updates.unpaidPropTaxDebt = unpaid;
      else if (name === "EndLeasePayPeriod") updates.unpaidLeaseDebt = unpaid;
      return { ...prev, ...updates };
    });
    // Ensure the 'filled-input' class is added on blur if the value is valid
    e.target.classList.add("filled-input");
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      PropertyOwnerName: "",
      ExistingArchiveCode: "",
      UPIN: "",
      PhoneNumber: "",
      NationalId: "",
      ServiceOfEstate: "",
      placeLevel: "",
      possessionStatus: "",
      spaceSize: "",
      kebele: "",
      proofOfPossession: "",
      DebtRestriction: "",
      LastTaxPaymtDate: "",
      unpaidTaxDebt: "",
      InvoiceNumber: "",
      FirstAmount: "",
      lastDatePayPropTax: "",
      unpaidPropTaxDebt: "",
      InvoiceNumber2: "",
      SecondAmount: "",
      EndLeasePayPeriod: "",
      unpaidLeaseDebt: "",
      InvoiceNumber3: "",
      ThirdAmount: "",
      FolderNumber: "",
      Row: "",
      ShelfNumber: "",
      NumberOfPages: "", // Ensure it's a number
      sortingNumber: "",
    });
    setRequiredFiles(
      PREDEFINED_FILES.map((name) => ({
        name,
        file: null,
        url: null,
        type: "",
        date: "",
        originalName: "",
      }))
    );
    setFiles([]);
    setFormErrors({});
    setUpinExists(false); // Also reset UPIN exists state
    setEditMode(false);
    setEditUpin(null);
    setEditIndex(null);
    setCurrentSearchIndex(-1);
    setSearchResults([]);
    sessionStorage.removeItem(FORM_DATA_KEY);
    window.dispatchEvent(new Event("fileUploader:reset")); // Trigger reset in FileUploader

    // Manually remove 'filled-input' class from all input elements on form reset
    if (formRef.current) {
      const inputs = formRef.current.querySelectorAll("input, select");
      inputs.forEach((input) => {
        input.classList.remove("filled-input");
      });
    }
  };

  // --- Main form submission handler (Add Record) ---
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (Object.values(formErrors).some((msg) => msg) || upinExists) {
      showToast(
        upinExists
          ? "መዝገብ በመጨምር ላይ ስህተት ተፈጥሯል። እባክዎ እንደገና ይሞክሩ።"
          : "እባክዎ ሁሉንም የሚያስፈልጉ መስኮች ያስገቡ እና ስህተቶችን ያስተካክሉ።",
        "error"
      );
      // If upinExists is true, also clear it after a delay
      if (upinExists) {
        setTimeout(() => setUpinExists(false), 3000);
      }
      return;
    }

    if (!validateRequiredFields()) return;

    setIsLoading(true); // Start loading

    const updatedData = {
      ...formData,
      unpaidTaxDebt: calculateUnpaidDebt(formData.LastTaxPaymtDate),
      unpaidPropTaxDebt: calculateUnpaidDebt(formData.lastDatePayPropTax),
      unpaidLeaseDebt: calculateUnpaidDebt(formData.EndLeasePayPeriod),
    };

    // Build FormData
    const formDataToSend = new FormData();

    // Add all record fields - ensure required fields are not empty
    Object.keys(updatedData).forEach((key) => {
      const value = updatedData[key];
      if (value !== null && value !== undefined && value !== "") {
        formDataToSend.append(key, value.toString());
      } else if (REQUIRED_FIELDS.includes(key)) {
        // For required fields, send empty string if null/undefined
        formDataToSend.append(key, "");
      }
      // Skip optional fields with empty values - let backend handle defaults
    });

    // Add required files
    const requiredFilesToAdd = requiredFiles.filter((f) => f.file);
    console.log("Required files to add:", requiredFilesToAdd);

    requiredFilesToAdd.forEach((fileObj) => {
      formDataToSend.append("files", fileObj.file);
      formDataToSend.append("names[]", fileObj.name);
      formDataToSend.append("categories[]", "required");
    });

    // Add additional files
    console.log("Additional files to add:", files);
    files.forEach((fileObj) => {
      if (fileObj.file) {
        formDataToSend.append("files", fileObj.file);
        formDataToSend.append("names[]", fileObj.name);
        formDataToSend.append("categories[]", "additional");
      }
    });

    // Log FormData contents for debugging
    console.log("FormData contents:");
    for (let [key, value] of formDataToSend.entries()) {
      console.log(key, value);
    }

    console.log("Required files count:", requiredFilesToAdd.length);
    console.log("Additional files count:", files.length);
    console.log(
      "Total files to upload:",
      requiredFilesToAdd.length + files.length
    );

    try {
      const response = await axiosInstance.post(
        "/records/",
        formDataToSend,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      console.log("Response received:", response);
      if (response.status === 201) {
        showToast("መዝገብ በመጨምር ላይ ስህተት ተፈጥሯል። እባክዎ እንደገና ይሞክሩ።", "success");
        resetForm();
        if (onRecordAdded) {
          onRecordAdded(response.data);
        }
      }
    } catch (error) {
      console.error("Error submitting form:", error);
      console.error("Error response:", error.response?.data);
      console.error("Error status:", error.response?.status);
      showToast(
        error.response?.data?.error ||
          "መዝገብን በመጨምር ላይ ስህተት ተፈጥሯል። እባክዎ እንደገና ይሞክሩ።",
        "error"
      );
    } finally {
      setIsLoading(false); // Stop loading
    }
  };

  // Save (edit) handler
  const handleSaveClick = async () => {
    if (
      Object.values(formErrors).some((msg) => msg) ||
      (upinExists && formData.UPIN !== editUpin)
    ) {
      showToast(
        upinExists && formData.UPIN !== editUpin
          ? "መዝገብ በመጨምር ላይ ስህተት ተፈጥሯል። እባክዎ እንደገና ይሞክሩ።"
          : "እባክዎ ሁሉንም የሚያስፈልጉ መስኮች ያስገቡ እና ስህተቶችን ያስተካክሉ።",
        "error"
      );
      if (upinExists && formData.UPIN !== editUpin) {
        setTimeout(() => setUpinExists(false), 3000);
      }
      return;
    }

    if (!validateRequiredFields()) return;

    setIsLoading(true); // Start loading

    const updatedData = {
      ...formData,
      unpaidTaxDebt: calculateUnpaidDebt(formData.LastTaxPaymtDate),
      unpaidPropTaxDebt: calculateUnpaidDebt(formData.lastDatePayPropTax),
      unpaidLeaseDebt: calculateUnpaidDebt(formData.EndLeasePayPeriod),
    };

    try {
      const formDataToSend = new FormData();
      Object.entries(updatedData).forEach(([key, value]) => {
        if (typeof value !== "object" || value === null) {
          formDataToSend.append(key, value);
        }
      });

      requiredFiles.forEach((fileObj) => {
        if (fileObj.file) {
          formDataToSend.append("files", fileObj.file);
          formDataToSend.append("names[]", fileObj.name);
          formDataToSend.append("categories[]", "required");
        }
      });

      files.forEach((fileObj) => {
        if (fileObj.file) {
          formDataToSend.append("files", fileObj.file);
          formDataToSend.append("names[]", fileObj.name);
          formDataToSend.append("categories[]", "additional");
        }
      });

      // Use the correct endpoint for updating by UPIN
      const response = await axiosInstance.put(
        `/records/${editUpin}/`,
        formDataToSend,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      if (response.status === 200) {
        await fetchRecords();
        resetForm();
        setEditMode(false);
        setEditUpin(null);
        setSearchResults([]);
        setCurrentSearchIndex(0);
        showToast("መዝገብ በተሳካም ሁኔታ ተሻሽሏል!", "success");
        if (typeof onRecordAdded === "function") {
          onRecordAdded(response.data);
        }
        navigate("/files");
      } else {
        showToast(
          `መዝገብ በተሳካም ሁኔታ ተሻሽሏል! ${JSON.stringify(response.data)}`,
          "error"
        );
      }
    } catch (error) {
      showToast("መዝገብ በማሻሻል ላይ ስህተት ተፈጥሯል።", "error");
    } finally {
      setIsLoading(false); // Stop loading
    }
  };

  // --- Real-time UPIN duplicate check ---
  const checkUPINExists = async (upin) => {
    if (!upin || upin.trim() === "") {
      setUpinExists(false);
      return;
    }
    setUpinCheckLoading(true);
    try {
      // Use axiosInstance for UPIN existence check
      const response = await axiosInstance.get(
        `/records/check-upin/${encodeURIComponent(upin.trim())}/`
      );
      // The backend should return { exists: true/false }
      setUpinExists(response.data.exists);
      if (response.data.exists) {
        setTimeout(() => setUpinExists(false), 3000); // Clear after 3 seconds
      }
    } catch (error) {
      console.error("Error checking UPIN existence:", error);
      // If there's an error (e.g., 404 for not found, or network issue), assume it doesn't exist for now
      setUpinExists(false);
    } finally {
      setUpinCheckLoading(false);
    }
  };

  //validating Phone Number
  const validatePhoneNumber = () => {
    const phone = formData.PhoneNumber.trim();
    const ethiopianPhoneRegex = /^(?:\+251|0)(7\d{8}|9\d{8})$/;

    if (phone === "") {
      // Clear the error when the field is empty
      setFormErrors((prev) => ({
        ...prev,
        PhoneNumber: "",
      }));
    } else if (!ethiopianPhoneRegex.test(phone)) {
      setFormErrors((prev) => {
        const newErrors = { ...prev };
        newErrors.PhoneNumber = "እባክዎ ትክክለኛ የመስሪያ ወይም የመስሪያ ፊደላት ቅርጸት ይጠቀሙ።";
        setTimeout(() => {
          setFormErrors((prevErr) => ({ ...prevErr, PhoneNumber: "" }));
        }, 3000);
        return newErrors;
      });
      setFormData((prev) => ({
        ...prev,
        PhoneNumber: "", // Clear the invalid input
      }));
    } else {
      setFormErrors((prev) => ({
        ...prev,
        PhoneNumber: "",
      }));
    }
  };

  // Ensure 'filled-input' class is applied on initial render for pre-filled data
  useEffect(() => {
    const applyFilledClass = () => {
      if (formRef.current) {
        const inputs = formRef.current.querySelectorAll(
          'input[type="text"], input[type="number"], select'
        );
        inputs.forEach((input) => {
          if (input.value) {
            input.classList.add("filled-input");
          } else {
            input.classList.remove("filled-input");
          }
        });
      }
    };

    // Apply on component mount and whenever formData changes
    applyFilledClass();
  }, [formData]);

  // --- Render ---
  return (
    <div ref={formRef} className="add-file-container">
      {/* Toast Notification */}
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

      {/* Loading Overlay */}
      {isLoading && (
        <div className="add-file-loading-overlay">
          <div className="add-file-loading-spinner">
            <div className="spinner"></div>
            <p>Processing...</p>
          </div>
        </div>
      )}

      {/* The h2 element with "አዲስ መዝገብ ጨምር" is now hidden via CSS */}

      <form
        className="form"
        onSubmit={handleSubmit}
        onKeyDown={(e) => {
          if (
            e.key === "Enter" &&
            e.target.tagName !== "TEXTAREA" &&
            e.target.type !== "submit"
          ) {
            e.preventDefault();
          }
        }}
        aria-label="መዝገብ ጨምር ቅጽ"
      >
        <div className="form-columns-wrapper">
          {FORM_FIELD_GROUPS.map((group, groupIndex) => (
            <div key={groupIndex} className="form-column-group">
              <h3>{group.title}</h3>
              {group.fields.map((key) => {
                const value = formData[key];
                const isRequiredField = REQUIRED_FIELDS.includes(key);
                // Removed readOnly for UPIN and ExistingArchiveCode
                const isReadOnly = false;

                // Render based on field type or predefined options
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
                      className="form-group"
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
                        value={value || ""}
                        onChange={handleChange}
                        className={value ? "filled-input" : ""}
                        disabled={isReadOnly} // Apply disabled attribute
                      >
                        <option value="">Select</option>
                        {options.map((option, idx) => (
                          <option key={idx} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                      {formErrors[key] && (
                        <div className="error-message">{formErrors[key]}</div>
                      )}
                    </div>
                  );
                } else if (
                  [
                    "LastTaxPaymtDate",
                    "lastDatePayPropTax",
                    "EndLeasePayPeriod",
                  ].includes(key)
                ) {
                  return (
                    <div key={key} className="form-group tax-pay">
                      <label className="year-label">
                        {amharicLabels[key]}{" "}
                        {isRequiredField && (
                          <span style={{ color: "red" }}>*</span>
                        )}
                      </label>
                      <input
                        type="text"
                        name={key}
                        value={value || ""}
                        onChange={handleChange}
                        onBlur={handleBlur} // alert triggers on blur
                        placeholder="E.g. 2015"
                        className={value ? "filled-input" : ""}
                        disabled={isReadOnly} // Apply disabled attribute
                      />
                      <TaxForm
                        debt={
                          key === "LastTaxPaymtDate"
                            ? formData.unpaidTaxDebt
                            : key === "lastDatePayPropTax"
                            ? formData.unpaidPropTaxDebt
                            : formData.unpaidLeaseDebt
                        }
                      />
                      {formErrors[key] && (
                        <div className="error-message">{formErrors[key]}</div>
                      )}
                    </div>
                  );
                } else {
                  return (
                    <div
                      key={key}
                      className="form-group"
                      style={{ position: "relative" }}
                    >
                      <label>
                        {amharicLabels[key]}{" "}
                        {isRequiredField && (
                          <span style={{ color: "red" }}>*</span>
                        )}
                      </label>
                      <input
                        type={key === "NumberOfPages" ? "number" : "text"}
                        name={key}
                        value={value || ""}
                        onChange={handleChange}
                        onBlur={
                          key === "PropertyOwnerName"
                            ? handleBlurName
                            : key === "PhoneNumber"
                            ? validatePhoneNumber
                            : undefined
                        } // Re-added validatePhoneNumber on blur
                        maxLength={key === "NationalId" ? "12" : undefined}
                        className={value ? "filled-input" : ""}
                        // Read-only removed for UPIN and ExistingArchiveCode
                        disabled={isReadOnly}
                        autoComplete="off"
                      />
                      {key === "UPIN" && upinCheckLoading && (
                        <div className="upin-check-loading">
                          <div className="spinner"></div>
                          <span>UPIN በመፈተሽ ላይ...</span>
                        </div>
                      )}
                      {formErrors[key] && (
                        <div className="error-message">{formErrors[key]}</div>
                      )}
                      {key === "UPIN" && upinExists && !formErrors.UPIN && (
                        <div className="error-message">
                          ይህ UPIN ያለው መዝገብ አለ። እባክዎ ልዩ UPIN ይጠቀሙ።
                        </div>
                      )}
                    </div>
                  );
                }
              })}
            </div>
          ))}

          {/* --- "Upload Files" as a separate group --- */}
          <div className="form-column-group upload-files-group">
            <h3>File Management</h3> {/* More generic title */}
            <button
              type="button"
              className="submit-button-1 upload-files-button" /* Added unique class */
              onClick={() => setShowFileUploaderModal(true)}
            >
              Upload Files
            </button>
          </div>
        </div>

        {/* --- Action Buttons (Add Record/Save and Clear - now separate) --- */}
        <div className="button-container-1 bottom-buttons">
          {!editMode ? (
            <button type="submit" className="submit-button-1">
              Add Record
            </button>
          ) : (
            <button
              type="button"
              className="submit-button-1"
              onClick={() => {
                handleSaveClick();
                setEditMode(false);
                setEditUpin(null);
                if (navigationContext === "edit") {
                  setSearchResults([]);
                  setCurrentSearchIndex(0);
                }
              }}
            >
              Save
            </button>
          )}
          <button type="button" className="submit-button-1" onClick={resetForm}>
            Clear
          </button>
        </div>
      </form>

      {/* File summary */}
      <div></div>

      {/* File Uploader Modal */}
      {showFileUploaderModal && (
        <FileUploaderModal
          requiredFiles={requiredFiles}
          setRequiredFiles={setRequiredFiles}
          files={files}
          setFiles={setFiles}
          onClose={() => setShowFileUploaderModal(false)}
          // Pass the showToast function from AddFile to FileUploaderModal
          showMainToast={showToast}
        />
      )}
    </div>
  );
}

// FileUploaderModal component definition
function FileUploaderModal({
  requiredFiles,
  setRequiredFiles,
  files,
  setFiles,
  onClose,
  showMainToast, // Receive the showToast function
}) {
  const [showDeleteConfirm, setShowDeleteConfirm] = React.useState(false);
  const [deleteIndex, setDeleteIndex] = React.useState(null);
  const [toast, setToast] = React.useState({
    show: false,
    message: "",
    type: "info",
  });

  // Helper to show toast (local to modal for its own operations)
  const showLocalToast = (message, type = "info") => {
    setToast({ show: true, message, type });
    setTimeout(
      () => setToast({ show: false, message: "", type: "info" }),
      2500
    );
  };

  // Handle "Save" button click within the modal
  const handleSaveModal = () => {
    // Check if any required file has been selected OR if there are any additional files
    const hasRequiredFiles = requiredFiles.some((f) => f.file || f.url);
    const hasAdditionalFiles = files.length > 0;

    if (!hasRequiredFiles && !hasAdditionalFiles) {
      showLocalToast(
        "No files uploaded. Please upload at least one file or click Cancel.",
        "error"
      );
      return; // Do not close the modal if no files are uploaded
    }

    // If files are present, proceed to close and show the main toast
    if (showMainToast) {
      showMainToast("Files have been processed and saved.", "success");
    }
    onClose(); // Close the modal
  };

  // Handle "Cancel" button click within the modal
  const handleCancelModal = () => {
    if (showMainToast) {
      showMainToast("File upload cancelled.", "info");
    }
    onClose(); // Always close the modal on cancel
  };

  // Intercept delete
  const handleDeleteRequest = (idx) => {
    setDeleteIndex(idx);
    setShowDeleteConfirm(true);
  };
  const handleDeleteConfirm = () => {
    if (deleteIndex !== null) {
      setFiles((prev) => prev.filter((_, i) => i !== deleteIndex));
      setShowDeleteConfirm(false);
      setDeleteIndex(null);
      showLocalToast("File deleted successfully!", "success"); // Use local toast for deletion
    }
  };
  const handleDeleteCancel = () => {
    setShowDeleteConfirm(false);
    setDeleteIndex(null);
  };

  return (
    <div
      className="modal-overlay"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(0, 0, 0, 0.7)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        zIndex: 1000,
      }}
    >
      <div
        className="modal-content file-uploader-modal-content"
        style={{
          backgroundColor: "#fff",
          padding: "3.5rem 3.5rem 2.5rem 3.5rem",
          borderRadius: "20px",
          boxShadow: "0 8px 48px rgba(0, 0, 0, 0.28)", // Corrected from box-shadow
          position: "relative",
          width: "99%",
          maxWidth: "1400px",
          minHeight: "750px",
          minWidth: "400px",
          maxHeight: "96vh",
          display: "flex",
          flexDirection: "column",
          gap: "2rem",
          overflow: "hidden",
        }}
      >
        {/* Toast Notification (local to modal) */}
        {toast.show && (
          <div
            style={{
              position: "fixed",
              top: 30,
              right: 30,
              background:
                toast.type === "success"
                  ? "#4BB543"
                  : toast.type === "warning"
                  ? "#facc15"
                  : toast.type === "error" // Added explicit error color
                  ? "#cc0000"
                  : "#2563eb",
              color: toast.type === "warning" ? "#222" : "#fff",
              padding: "14px 28px",
              borderRadius: "8px",
              zIndex: 9999,
              boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
              fontWeight: "bold",
              fontSize: "1.1rem",
            }}
          >
            {toast.message}
          </div>
        )}
        <button
          className="close-modal-btn"
          onClick={handleCancelModal}
          style={{
            background: "#fff",
            color: "#b91c1c",
            border: "2px solid #e5e7eb",
            fontSize: "2.5rem",
            fontWeight: 800,
            position: "absolute",
            top: "22px",
            right: "22px",
            cursor: "pointer",
            zIndex: 10,
            lineHeight: 1,
            borderRadius: "50%",
            width: "56px",
            height: "56px",
            boxShadow: "0 4px 16px rgba(0,0,0,0.10)",
            transition: "background 0.2s, color 0.2s, border 0.2s",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
          aria-label="Close"
          title="Close"
          onMouseOver={(e) => {
            e.currentTarget.style.background = "#facc15";
            e.currentTarget.style.color = "#222";
            e.currentTarget.style.border = "2px solid #facc15";
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.background = "#fff";
            e.currentTarget.style.color = "#b91c1c";
            e.currentTarget.style.border = "2px solid #e5e7eb";
          }}
        >
          &times;
        </button>
        <h2
          style={{
            fontSize: "2.2rem",
            fontWeight: 700,
            color: "#234d26",
            marginBottom: "0.5rem",
            textAlign: "center",
            letterSpacing: "0.01em",
          }}
        >
          ፋይል ጫን
        </h2>
        <div
          style={{
            overflowY: "auto",
            flex: 1,
            minHeight: 0,
            padding: "0.5rem 0.5rem 0 0.5rem",
          }}
        >
          <FileUploader
            requiredFiles={requiredFiles}
            setRequiredFiles={setRequiredFiles}
            files={files}
            setFiles={setFiles}
            onDeleteFile={handleDeleteRequest}
          />
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: "1.5rem",
            marginTop: "1.5rem",
          }}
        >
          <button
            className="submit-button-1"
            style={{
              minWidth: "160px",
              fontSize: "1.18rem",
              padding: "1rem 2.5rem",
              borderRadius: "12px",
              fontWeight: 600,
              background: "linear-gradient(90deg, #234d26 0%, #2d3748 100%)",
              color: "#fff",
              border: "none",
              boxShadow: "0 2px 8px rgba(79, 140, 255, 0.08)",
              letterSpacing: "0.01em",
              cursor: "pointer",
            }}
            type="button"
            onClick={handleSaveModal}
          >
            Save
          </button>
          <button
            className="submit-button-1 btn-gray" // Using btn-gray for cancel style
            style={{
              minWidth: "160px",
              fontSize: "1.18rem",
              padding: "1rem 2.5rem",
              borderRadius: "12px",
              fontWeight: 600,
              border: "none", // Override if btn-gray has a border
              boxShadow: "0 2px 8px rgba(0, 0, 0, 0.08)",
              letterSpacing: "0.01em",
              cursor: "pointer",
              // Added specific hover styles for cancel button to match other buttons in AddFile.css
              transition: "all 0.25s ease",
            }}
            type="button"
            onClick={handleCancelModal} // New button for Cancel
          >
            Cancel
          </button>
        </div>
        {/* Delete Confirmation Dialog */}
        {showDeleteConfirm && (
          <div
            style={{
              position: "fixed",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "rgba(0,0,0,0.45)",
              zIndex: 2000,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                background: "#fff",
                borderRadius: "14px",
                padding: "2.5rem 2.5rem 2rem 2.5rem",
                boxShadow: "0 8px 32px rgba(0,0,0,0.18)",
                minWidth: "350px",
                maxWidth: "95vw",
                textAlign: "center",
              }}
            >
              <h3
                style={{
                  fontSize: "1.35rem",
                  fontWeight: 600,
                  color: "#b91c1c",
                  marginBottom: "1.2rem",
                }}
              >
                ይህ ፋይል መሰረዝ እርግጠኛ ነዎት?
              </h3>
              <p style={{ color: "#444", marginBottom: "2rem" }}>
                ይህ ድርጊት ሊመለስ አይችልም።
              </p>
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  gap: "1.5rem",
                }}
              >
                <button
                  className="btn btn-red"
                  style={{
                    minWidth: "100px",
                    fontSize: "1.05rem",
                    background: "#dc2626",
                    color: "white",
                    border: "none",
                  }}
                  onClick={handleDeleteConfirm}
                >
                  ሰርዝ
                </button>
                <button
                  className="btn btn-gray"
                  style={{ minWidth: "100px", fontSize: "1.05rem" }}
                  onClick={handleDeleteCancel}
                >
                  ይቅር
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
export default AddFile;
