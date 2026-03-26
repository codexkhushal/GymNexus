import axios from 'axios';

const API_URL = `${process.env.REACT_APP_API_URL || 'http://localhost:8080/api'}/auth/`;

class AuthService {
  // 1. Send Login Request to Spring Boot
  async login(email, password) {
    try {
      const response = await axios.post(API_URL + "login", {
        email,
        password
      });

      // 2. Response now contains { token, role } thanks to Task 1
      if (response.data.token) {
        localStorage.setItem("userToken", response.data.token);
        localStorage.setItem("userRole", response.data.role);
        localStorage.setItem("userEmail", email);
      }

      return response.data;
    } catch (error) {
      console.error("Login Error:", error.response?.data || error.message);
      throw error;
    }
  }

  // 3. Clear session on Logout
  logout() {
    localStorage.removeItem("userToken");
    localStorage.removeItem("userRole");
    localStorage.removeItem("userEmail");
  }

  // 4. Helper methods for RBAC
  getCurrentRole() {
    return localStorage.getItem("userRole");
  }

  getToken() {
    return localStorage.getItem("userToken");
  }
}

// Fixes the "Assign instance to a variable" ESLint warning
const authServiceInstance = new AuthService();
export default authServiceInstance;
