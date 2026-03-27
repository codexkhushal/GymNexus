import api from './api'; // Make sure this path points to your api.js file!

class AuthService {
  // 1. Send Login Request to Spring Boot using our custom api instance
  async login(email, password) {
    try {
      // The 'api' instance already knows the base URL is the Render link, 
      // so we just tell it the specific endpoint path: '/auth/login'
      const response = await api.post('/auth/login', {
        email,
        password
      });

      // 2. Response now contains { token, role }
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