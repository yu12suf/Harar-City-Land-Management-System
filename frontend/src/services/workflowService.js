import axiosInstance from "../utils/axiosInstance";

const API_BASE_URL = "http://localhost:8000/api";

const workflowService = {
  /**
   * Dispatch files to departments and editors
   * @param {Array} recordIds - Array of record IDs to dispatch
   * @param {number} departmentId - ID of the destination department
   * @param {number} editorId - ID of the assigned editor
   * @param {string} reason - Reason for dispatching the files
   * @returns {Promise<Object>} - Response with dispatch results
   */
  dispatchFiles: async (recordIds, departmentId, editorId, reason) => {
    const response = await axiosInstance.post('/records/dispatch/', {
      record_ids: recordIds,
      department_id: departmentId,
      editor_id: editorId,
      reason: reason,
    });
    return response.data;
  },

  /**
   * Accept a file by an editor
   * @param {number} recordId - ID of the record to accept
   * @returns {Promise<Object>} - Updated record data
   */
  acceptFile: async (recordId) => {
    const response = await axiosInstance.post(`/records/${recordId}/accept/`);
    return response.data;
  },

  /**
   * Reject a file by an editor
   * @param {number} recordId - ID of the record to reject
   * @param {string} reason - Reason for rejecting the file
   * @returns {Promise<Object>} - Updated record data
   */
  rejectFile: async (recordId, reason) => {
    const response = await axiosInstance.post(`/records/${recordId}/reject/`, {
      reason: reason,
    });
    return response.data;
  },

  /**
   * Return a file to the file room with a reason
   * @param {number} recordId
   * @param {string} reason
   * @returns {Promise<Object>}
   */
  returnFile: async (recordId, reason) => {
    const response = await axiosInstance.post(`/records/${recordId}/return/`, {
      reason
    });
    return response.data;
  },

  /**
   * Confirm file arrival in file room
   * @param {number} recordId - ID of the record to confirm arrival
   * @returns {Promise<Object>} - Updated record data
   */
  confirmArrival: async (recordId) => {
    const response = await axiosInstance.post(
      `/records/${recordId}/confirm-arrival/`
    );
    return response.data;
  },

  /**
   * Get daily edit count for dashboard
   * @returns {Promise<Object>} - Daily edit statistics
   */
  getDailyEditCount: async () => {
    const response = await axiosInstance.get("/dashboard/daily-edits/");
    return response.data;
  },

  /**
   * Get list of overdue files
   * @returns {Promise<Object>} - Overdue files data
   */
  getOverdueFiles: async () => {
    const response = await axiosInstance.get("/dashboard/overdue-files/");
    return response.data;
  },

  /**
   * Get files by status for current user
   * @param {string} status - Status to filter by
   * @returns {Promise<Array>} - List of records with specified status
   */
  getFilesByStatus: async (status) => {
    const response = await axiosInstance.get(`/records/?status=${status}`);
    return response.data;
  },

  /**
   * Get files assigned to current user
   * @returns {Promise<Array>} - List of records assigned to current user
   */
  getMyAssignedFiles: async () => {
    const response = await axiosInstance.get("/records/?current_editor=me");
    return response.data;
  },

  /**
   * Fetch files in the file room, with optional filters (status, upin, archive, owner, etc.)
   * @param {Object} params - Query params (status, upin, ExistingArchiveCode, PropertyOwnerName, etc.)
   * @returns {Promise<Array>} - List of files
   */
  getFileRoomFiles: async (params = {}) => {
    const queryParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value) queryParams.append(key, value);
    });
    const queryString = queryParams.toString();
    const url = queryString ? `/records/?${queryString}` : '/records/';
    const response = await axiosInstance.get(url);
    return response.data;
  },

  /**
   * Get files pending return confirmation (for file room operators)
   * @returns {Promise<Array>} - List of records pending return confirmation
   */
  getPendingReturnFiles: async () => {
    const response = await axiosInstance.get("/records/?status=PENDING_RETURN");
    return response.data;
  },

  /**
   * Get workflow history based on user role
   * @returns {Promise<Object>} - Workflow history data
   */
  getWorkflowHistory: async () => {
    const response = await axiosInstance.get('/workflow/history/');
    return response.data;
  },

  /**
   * Get current user's workflow history
   * @returns {Promise<Object>} - User's workflow history
   */
  getUserWorkflowHistory: async () => {
    const response = await axiosInstance.get("/workflow/user-history/");
    return response.data;
  },

  /**
   * Get complete workflow history for a specific file
   * @param {number} recordId - ID of the record
   * @returns {Promise<Object>} - File workflow history
   */
  getFileWorkflowHistory: async (recordId) => {
    const response = await axiosInstance.get(
      `/workflow/file-history/${recordId}/`
    );
    return response.data;
  },

  /**
   * Confirm file arrival (POST to /api/records/<id>/confirm-arrival/)
   * @param {number} recordId
   * @returns {Promise<Object>}
   */
  confirmFileArrival: async (recordId) => {
    const response = await axiosInstance.post(`/records/${recordId}/confirm-arrival/`);
    return response.data;
  },
};

export default workflowService;
