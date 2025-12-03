import axiosInstance from "../utils/axiosInstance";

const departmentService = {
  /**
   * Get all departments
   * @returns {Promise<Array>} - List of departments
   */
  getDepartments: async () => {
    const response = await axiosInstance.get("/departments/");
    return response.data;
  },

  /**
   * Create a new department
   * @param {Object} departmentData - Department data
   * @returns {Promise<Object>} - Created department
   */
  createDepartment: async (departmentData) => {
    const response = await axiosInstance.post("/departments/", departmentData);
    return response.data;
  },

  /**
   * Update a department
   * @param {number} departmentId - ID of the department
   * @param {Object} departmentData - Department data
   * @returns {Promise<Object>} - Updated department
   */
  updateDepartment: async (departmentId, departmentData) => {
    const response = await axiosInstance.put(
      `/departments/${departmentId}/`,
      departmentData
    );
    return response.data;
  },

  /**
   * Delete a department
   * @param {number} departmentId - ID of the department
   * @returns {Promise<void>}
   */
  deleteDepartment: async (departmentId) => {
    await axiosInstance.delete(`/departments/${departmentId}/`);
  },

  /**
   * Get department members
   * @param {number} departmentId - ID of the department
   * @returns {Promise<Array>} - List of department members
   */
  getDepartmentMembers: async (departmentId) => {
    const response = await axiosInstance.get(
      `/departments/${departmentId}/members/`
    );
    return response.data;
  },

  /**
   * Add a member to a department
   * @param {number} departmentId - ID of the department
   * @param {number} userId - ID of the user to add
   * @returns {Promise<Object>} - Created membership
   */
  addDepartmentMember: async (departmentId, userId) => {
    const response = await axiosInstance.post(
      `/departments/${departmentId}/members/`,
      {
        user_id: userId,
      }
    );
    return response.data;
  },

  /**
   * Remove a member from a department
   * @param {number} departmentId - ID of the department
   * @param {number} userId - ID of the user to remove
   * @returns {Promise<Object>} - Response message
   */
  removeDepartmentMember: async (departmentId, userId) => {
    const response = await axiosInstance.delete(
      `/departments/${departmentId}/members/`,
      {
        data: { user_id: userId },
      }
    );
    return response.data;
  },

  /**
   * Get departments with members for file room operators
   * @returns {Promise<Array>} - List of departments with their members
   */
  getFileRoomDepartments: async () => {
    const response = await axiosInstance.get("/file-room/departments/");
    return response.data;
  },
};

export default departmentService;
