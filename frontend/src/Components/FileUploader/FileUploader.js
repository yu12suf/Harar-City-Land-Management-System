import React, { useState } from "react";
import "./FileUploader.css";

// This constant is now only used for displaying the file input fields.
// It no longer makes them mandatory for submission.
const REQUIRED_FILES = [
  "የይዞታ ማረጋገጫ ፋይል",
  "ሊዝ የተከፈለበት ደረሰኝ ፋይል",
  "የንብረት ግብር ደረሰኝ ፋይል",
  "የግብር ደረሰኝ ፋይል",
];

// Maximum files allowed per upload - updated to 20
const MAX_FILES_PER_UPLOAD = 20;

export default function FileUploader({
  requiredFiles,
  setRequiredFiles,
  files,
  setFiles,
  onDeleteFile,
}) {
  // Additional file upload state
  const [step, setStep] = useState(1);
  const [newName, setNewName] = useState("");
  const [newFile, setNewFile] = useState(null);
  const [editingIndex, setEditingIndex] = useState(null);
  const [editName, setEditName] = useState("");
  const [editFile, setEditFile] = useState(null);
  const [isLoading, setIsLoading] = useState(false); // Add loading state for file operations

  // File type/size validation
  const allowedTypes = [
    "image/png",
    "image/jpeg",
    "application/pdf",
    "text/plain",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ];
  const maxSizeMB = 10;

  // New: error state for inline messages
  const [inputError, setInputError] = useState("");
  const [addFileError, setAddFileError] = useState("");
  // Toast state for duplicate name error
  const [toast, setToast] = useState({
    show: false,
    message: "",
    type: "error",
  });

  // Add confirmation modal state for remove button
  const [removeConfirmation, setRemoveConfirmation] = useState({
    show: false,
    index: null,
    fileName: "",
  });

  // Helper function to get allowed file types string
  const getAllowedFileTypesString = () => {
    return allowedTypes
      .map((type) => {
        if (type.includes("image")) return type.split("/")[1].toUpperCase();
        if (type.includes("pdf")) return "PDF";
        if (type.includes("msword")) return "DOC";
        if (type.includes("wordprocessingml")) return "DOCX";
        if (type.includes("plain")) return "TXT";
        return type;
      })
      .join(", ");
  };

  // Handle required file upload
  const handleRequiredFileChange = (idx, e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Clear previous errors
    setInputError("");

    // Check file type
    if (!allowedTypes.includes(file.type)) {
      setInputError(
        `Invalid file type. Allowed files: ${getAllowedFileTypesString()}. Max size: ${maxSizeMB}MB.`
      );
      setTimeout(() => setInputError(""), 3000); // Error disappears after 3 seconds
      return;
    }

    // Check file size
    if (file.size > maxSizeMB * 1024 * 1024) {
      setInputError(`File is too large. Maximum size is ${maxSizeMB}MB.`);
      setTimeout(() => setInputError(""), 3000); // Error disappears after 3 seconds
      return;
    }

    // Check for duplicate names across all files
    const isDuplicateName =
      requiredFiles.some(
        (f, i) => i !== idx && f.file && f.name === REQUIRED_FILES[idx]
      ) || files.some((f) => f.name === REQUIRED_FILES[idx]);

    if (isDuplicateName) {
      setInputError(
        "A file with this name already exists. Please remove the existing file first."
      );
      setTimeout(() => setInputError(""), 3000); // Error disappears after 3 seconds
      return;
    }

    const blobURL = URL.createObjectURL(file);
    const updated = [...requiredFiles];
    updated[idx] = {
      ...updated[idx],
      file,
      url: blobURL,
      type: file.type,
      date: new Date().toLocaleString(),
      originalName: file.name,
      name: REQUIRED_FILES[idx], // Ensure we store the predefined name
    };
    setRequiredFiles(updated);
    setInputError(""); // Clear any previous errors
  };

  // Remove required file with confirmation
  const handleRemoveRequiredFile = (idx) => {
    const fileName = requiredFiles[idx].name;
    setRemoveConfirmation({
      show: true,
      index: idx,
      fileName: fileName,
    });
  };

  // Confirm remove action
  const confirmRemove = () => {
    const idx = removeConfirmation.index;
    const updated = [...requiredFiles];
    if (updated[idx].url) URL.revokeObjectURL(updated[idx].url);
    updated[idx] = {
      ...updated[idx],
      file: null,
      url: null,
      type: "",
      date: "",
      originalName: "",
    };
    setRequiredFiles(updated);
    setRemoveConfirmation({
      show: false,
      index: null,
      fileName: "",
    });
  };

  // Cancel remove action
  const cancelRemove = () => {
    setRemoveConfirmation({
      show: false,
      index: null,
      fileName: "",
    });
  };

  // Additional file logic (unchanged)
  const handleNext = () => {
    if (newName.trim()) {
      setStep(2);
      setAddFileError(""); // Clear error if name is provided and moving to next step
    } else {
      setAddFileError("Please enter a file display name before proceeding.");
      setTimeout(() => setAddFileError(""), 3000); // Error disappears after 3 seconds
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    // Clear previous errors
    setInputError("");
    setAddFileError("");

    if (!allowedTypes.includes(file.type)) {
      setAddFileError(
        `Invalid file type. Allowed files: ${getAllowedFileTypesString()}. Max size: ${maxSizeMB}MB.`
      );
      setNewFile(null); // Clear the file so button stays disabled
      setTimeout(() => setAddFileError(""), 3000); // Error disappears after 3 seconds
      return;
    }
    if (file.size > maxSizeMB * 1024 * 1024) {
      setAddFileError(`File is too large. Maximum size is ${maxSizeMB}MB.`);
      setNewFile(null); // Clear the file so button stays disabled
      setTimeout(() => setAddFileError(""), 3000); // Error disappears after 3 seconds
      return;
    }

    // File is valid
    setNewFile(file);
    setAddFileError(""); // Clear any previous errors
  };

  const handleAddFile = () => {
    // Clear previous errors
    setAddFileError("");

    if (!newFile) {
      setAddFileError("Please select a file.");
      setTimeout(() => setAddFileError(""), 3000); // Error disappears after 3 seconds
      return;
    }

    if (files.length >= MAX_FILES_PER_UPLOAD) {
      setAddFileError(
        `Maximum number of files (${MAX_FILES_PER_UPLOAD}) reached.`
      );
      setTimeout(() => setAddFileError(""), 3000); // Error disappears after 3 seconds
      return;
    }

    // Double-check file validation (in case file was changed after selection)
    if (!allowedTypes.includes(newFile.type)) {
      setAddFileError(
        `Invalid file type. Allowed files: ${getAllowedFileTypesString()}. Max size: ${maxSizeMB}MB.`
      );
      setTimeout(() => setAddFileError(""), 3000); // Error disappears after 3 seconds
      return;
    }

    if (newFile.size > maxSizeMB * 1024 * 1024) {
      setAddFileError(`File is too large. Maximum size is ${maxSizeMB}MB.`);
      setTimeout(() => setAddFileError(""), 3000); // Error disappears after 3 seconds
      return;
    }

    // Check for duplicate names across all files
    const isDuplicateName =
      files.some((f) => f.name === newName) ||
      requiredFiles.some((f) => f.file && f.name === newName);

    if (isDuplicateName) {
      setAddFileError(
        "A file with this name already exists. Please choose a different name."
      );
      setTimeout(() => setAddFileError(""), 3000); // Error disappears after 3 seconds
      return;
    }

    setIsLoading(true); // Start loading

    // Simulate file processing (you can remove this if not needed)
    setTimeout(() => {
      const blobURL = URL.createObjectURL(newFile);
      const entry = {
        name: newName,
        originalName: newFile.name,
        type: newFile.type,
        date: new Date().toLocaleString(),
        file: newFile,
        url: blobURL,
      };
      setFiles((prev) => [...prev, entry]);
      setNewName("");
      setNewFile(null);
      setStep(1);
      setIsLoading(false); // Stop loading
    }, 500); // Small delay to show loading state
  };

  const startEdit = (idx) => {
    setEditingIndex(idx);
    setEditName(files[idx].name);
    setEditFile(null);
    setInputError("");
    setToast({ show: false, message: "", type: "error" });
  };

  const handleEditFileSelect = (e) => {
    const f = e.target.files[0];
    if (!f) return;

    // Clear previous errors
    setInputError("");

    if (!allowedTypes.includes(f.type)) {
      setInputError(
        `Invalid file type. Allowed files: ${getAllowedFileTypesString()}. Max size: ${maxSizeMB}MB.`
      );
      setTimeout(() => setInputError(""), 3000); // Error disappears after 3 seconds
      return;
    }
    if (f.size > maxSizeMB * 1024 * 1024) {
      setInputError(`File is too large. Maximum size is ${maxSizeMB}MB.`);
      setTimeout(() => setInputError(""), 3000); // Error disappears after 3 seconds
      return;
    }

    // File is valid
    setEditFile(f);
    setInputError(""); // Clear any previous errors
  };

  const handleSaveEdit = () => {
    if (!editName.trim()) {
      setInputError("File name cannot be empty.");
      setTimeout(() => setInputError(""), 3000); // Error disappears after 3 seconds
      return;
    }

    // Only check for duplicate if the name is changed
    if (editName !== files[editingIndex].name) {
      const isDuplicateName =
        files.some((f, i) => i !== editingIndex && f.name === editName) ||
        requiredFiles.some((f) => f.file && f.name === editName);
      if (isDuplicateName) {
        setToast({
          show: true,
          message:
            "A file with this name already exists. Please choose a different name.",
          type: "error",
        });
        setTimeout(
          () => setToast({ show: false, message: "", type: "error" }),
          2500
        ); // Toast disappears after 2.5 seconds
        return;
      }
    }

    setIsLoading(true); // Start loading

    setTimeout(() => {
      const updated = [...files];
      const newBlobURL = editFile
        ? URL.createObjectURL(editFile)
        : updated[editingIndex].url;
      updated[editingIndex] = {
        ...updated[editingIndex],
        name: editName,
        originalName: editFile
          ? editFile.name
          : updated[editingIndex].originalName,
        type: editFile ? editFile.type : updated[editingIndex].type,
        date: new Date().toLocaleString(),
        file: editFile || updated[editingIndex].file,
        url: newBlobURL,
      };
      setFiles(updated);
      setEditingIndex(null);
      setEditFile(null);
      setIsLoading(false); // Stop loading
      setInputError(""); // Clear error after successful save
    }, 500); // Simulate async save
  };

  const handleDelete = (idx) => {
    const toDelete = files[idx];
    if (toDelete.url) URL.revokeObjectURL(toDelete.url);
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  return (
    <div
      className="file-uploader-modern-container"
      style={{ position: "relative", paddingBottom: "4.5rem" }}
    >
      {/* Toast for duplicate name error */}
      {toast.show && (
        <div
          style={{
            position: "fixed",
            top: 30,
            right: 30,
            background: toast.type === "error" ? "#cc0000" : "#4BB543",
            color: "#fff",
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
      {/* Loading Overlay */}
      {isLoading && (
        <div className="file-uploader-loading-overlay">
          <div className="file-uploader-loading-spinner">
            <div className="spinner"></div>
            <p>File is being processed...</p>
          </div>
        </div>
      )}
      {/* Remove Confirmation Modal */}
      {removeConfirmation.show && (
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
              Are you sure you want to delete this file?
            </h3>
            <p style={{ color: "#444", marginBottom: "2rem" }}>
              Are you sure you want to delete "{removeConfirmation.fileName}"?
              This action cannot be undone.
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
                onClick={confirmRemove}
              >
                Delete
              </button>
              <button
                className="btn btn-gray"
                style={{ minWidth: "100px", fontSize: "1.05rem" }}
                onClick={cancelRemove}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Required Files Section */}
      <section className="file-uploader-section">
        <h3 className="file-uploader-section-title">
          Pre-defined Files{" "}
          <span className="file-uploader-section-sub">(Optional)</span>
        </h3>

        {inputError && (
          <div className="file-uploader-error-message">{inputError}</div>
        )}

        <div className="file-uploader-required-list">
          {requiredFiles.map((f, idx) => (
            <div className="file-uploader-required-card" key={f.name}>
              <label className="file-uploader-required-label">{f.name}</label>
              <input
                type="file"
                onChange={(e) => {
                  setInputError("");
                  handleRequiredFileChange(idx, e);
                }}
                disabled={!!f.file}
                aria-label={`${f.name} input`}
                className="file-uploader-input"
              />
              {f.file ? (
                <div className="file-uploader-file-info">
                  <span className="file-uploader-success">
                    {f.originalName} (Provided)
                  </span>
                  <button
                    className="btn btn-red btn-xs"
                    style={{
                      background: "#dc2626",
                      color: "white",
                      border: "none",
                      padding: "0.625rem 1.25rem",
                      fontSize: "0.875rem",
                    }}
                    onClick={() => handleRemoveRequiredFile(idx)}
                    type="button"
                    aria-label={`Remove ${f.name}`}
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <span className="file-uploader-optional">Optional</span>
              )}
            </div>
          ))}
        </div>
      </section>

      <hr className="file-uploader-divider" />

      {/* Additional Files Section */}
      <section className="file-uploader-section">
        <h3 className="file-uploader-section-title">Additional Files</h3>

        {addFileError && (
          <div className="file-uploader-error-message">{addFileError}</div>
        )}

        <div className="file-uploader-add-row">
          {step === 1 && (
            <>
              <input
                type="text"
                value={newName}
                onChange={(e) => {
                  setAddFileError(""); // Clear error when user starts typing
                  setNewName(e.target.value);
                }}
                onKeyDown={(e) => e.key === "Enter" && handleNext()}
                className="file-uploader-input"
                placeholder="File Display Name"
              />
              <button onClick={handleNext} className="btn btn-green">
                Select File
              </button>
            </>
          )}
          {step === 2 && (
            <>
              <input
                type="file"
                onChange={handleFileSelect}
                className="file-uploader-input"
              />
              {newFile && (
                <div className="file-uploader-selected-file">
                  <span>Selected File: {newFile.name}</span>
                </div>
              )}
              <button
                onClick={handleAddFile}
                className="btn btn-blue"
                style={{
                  background: newFile ? "#3b82f6" : "#9ca3af",
                  color: "white",
                  border: "none",
                  cursor: newFile ? "pointer" : "not-allowed",
                }}
                disabled={!newFile}
                title={!newFile ? "Please select a file" : ""}
              >
                Add to List
              </button>
              <button onClick={() => setStep(1)} className="btn btn-gray">
                Back
              </button>
            </>
          )}
        </div>

        {/* Modern Table for Additional Files */}
        <div className="file-uploader-table-wrapper">
          <table className="file-uploader-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Category</th>
                <th>Date</th>
                <th>Type</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {/* Pre-defined files */}
              {requiredFiles.map((f, idx) =>
                f.file ? (
                  <tr
                    key={`required-${f.name}`}
                    className="file-uploader-row-required"
                  >
                    <td>{f.name}</td>
                    <td>
                      <span className="file-uploader-badge file-uploader-badge-pre">
                        Pre-defined
                      </span>
                    </td>
                    <td className="text-sm">{f.date}</td>
                    <td className="text-sm">{f.type}</td>
                    <td>
                      <a
                        href={`http://10.10.10.168:8000${f.url}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-outline ml-2"
                      >
                        View
                      </a>
                      <button
                        className="btn btn-red btn-xs"
                        style={{
                          background: "#dc2626",
                          color: "white",
                          border: "none",
                          padding: "0.625rem 1.25rem",
                          fontSize: "0.875rem",
                        }}
                        onClick={() => handleRemoveRequiredFile(idx)}
                        type="button"
                        aria-label={`Remove ${f.name}`}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ) : null
              )}
              {/* Additional files */}
              {files.map((f, idx) => (
                <tr
                  key={`additional-${idx}`}
                  className="file-uploader-row-additional"
                >
                  <td>
                    {editingIndex === idx ? (
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="file-uploader-input"
                      />
                    ) : (
                      f.name
                    )}
                  </td>
                  <td>
                    <span className="file-uploader-badge file-uploader-badge-add">
                      Additional
                    </span>
                  </td>
                  <td className="text-sm">{f.date}</td>
                  <td className="text-sm">
                    {editingIndex === idx ? (
                      <input
                        type="file"
                        onChange={handleEditFileSelect}
                        className="file-uploader-input"
                      />
                    ) : (
                      f.type
                    )}
                  </td>
                  <td>
                    {editingIndex === idx ? (
                      <>
                        <button
                          onClick={handleSaveEdit}
                          className="btn btn-green"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => {
                            setEditingIndex(null);
                            setInputError("");
                            setToast({
                              show: false,
                              message: "",
                              type: "error",
                            });
                          }}
                          className="btn btn-gray"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => startEdit(idx)}
                          className="btn btn-yellow"
                        >
                          Edit
                        </button>
                        <button
                          className="btn btn-red ml-2"
                          style={{
                            background: "#dc2626",
                            color: "white",
                            border: "none",
                          }}
                          onClick={() =>
                            typeof onDeleteFile === "function"
                              ? onDeleteFile(idx)
                              : handleDelete(idx)
                          }
                        >
                          Delete
                        </button>
                        <a
                          href={`http://10.10.10.168:8000${f.url}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-outline ml-2"
                        >
                          View
                        </a>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
