import React from 'react';
import { Navigate } from 'react-router-dom';
import AuthService from '../services/AuthService';

const ProtectedRoute = ({ children, allowedRoles, requiredRole }) => {
  const token = AuthService.getToken();
  const userRole = AuthService.getCurrentRole();
  const rolesToCheck = allowedRoles || (requiredRole ? [requiredRole] : null);

  // 1. If no token exists, the user isn't logged in
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // 2. If the route requires specific roles (RBAC)
  // Example: Only ADMIN can access /manage-admins
  if (rolesToCheck && !rolesToCheck.includes(userRole)) {
    return <Navigate to="/dashboard" replace />;
  }

  // 3. Otherwise, render the requested page
  return children;
};

export default ProtectedRoute;
