import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";

// --- COMPONENTS ---
import LandingPage from "./components/LandingPage";
import Login from "./components/Login";
import Dashboard from "./components/Dashboard";
import Members from "./components/Members";
import Plans from "./components/Plans";
import Inventory from "./components/Inventory";
import PaymentsPage from "./components/Payments";
import AdminProfile from "./components/AdminProfile";
import RolesPermissions from "./components/RolesPermissions";
import Registration from "./components/Registration"; 
import Report from "./components/Report";
import Coaches from "./components/Coaches"; 
import Attendance from './components/Attendance'; 
import Scanner from "./components/Scanner";
import AttendanceLogs from './components/AttendanceLogs';
import Finance from "./components/Finance";
import Revenue from "./components/Revenue";
import Invoices from "./components/Invoices";
import SystemAlerts from "./components/SystemAlerts";
import Settings from "./components/Settings";
import Staff from "./components/Staff";

// --- SECURITY ---
import ProtectedRoute from "./components/ProtectedRoute";

function App() {
  return (
    <Router>
      <div className="App">
        <Routes>
          {/* --- PUBLIC ROUTES --- */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />

          {/* --- PROTECTED ROUTES (Requires any valid Login) --- */}
          <Route 
            path="/dashboard" 
            element={<ProtectedRoute><Dashboard /></ProtectedRoute>} 
          />
          <Route 
            path="/admin-profile" 
            element={<ProtectedRoute><AdminProfile /></ProtectedRoute>} 
          />
          {/* Protected Scanner Route */}
          <Route 
            path="/scanner" 
            element={
              <ProtectedRoute>
                <Scanner />
              </ProtectedRoute>
            } 
          />
          <Route 
  path="/settings" 
  element={
    <ProtectedRoute requiredRole="ADMIN">
      <Settings />
    </ProtectedRoute>
  } 
/>
<Route 
  path="/admin/staff" 
  element={
    <ProtectedRoute requiredRole="ADMIN">
      <Staff />
    </ProtectedRoute>
  } 
/>
          <Route path="/alerts" element={<ProtectedRoute><SystemAlerts /></ProtectedRoute>} />
          <Route path="/revenue" element={<ProtectedRoute><Revenue /></ProtectedRoute>} />
          <Route path="/attendance-logs" element={<ProtectedRoute><AttendanceLogs /></ProtectedRoute>} />
          <Route path="/finance" element={<ProtectedRoute><Finance /></ProtectedRoute>} />
          <Route 
            path="/registration" 
            element={<ProtectedRoute><Registration /></ProtectedRoute>} 
          />
          <Route 
            path="/report" 
            element={<ProtectedRoute><Report /></ProtectedRoute>} 
          />
          <Route 
            path="/members" 
            element={<ProtectedRoute><Members /></ProtectedRoute>} 
          />
          <Route 
            path="/plans" 
            element={<ProtectedRoute><Plans /></ProtectedRoute>} 
          />
          <Route 
            path="/invoices" 
            element={<ProtectedRoute><Invoices /></ProtectedRoute>} 
          />
          <Route 
            path="/inventory" 
            element={<ProtectedRoute><Inventory /></ProtectedRoute>} 
          />
          <Route 
            path="/payment" 
            element={<ProtectedRoute><PaymentsPage /></ProtectedRoute>} 
          />
          <Route 
            path="/coaches" 
            element={<ProtectedRoute><Coaches /></ProtectedRoute>} 
          />
          
          <Route 
            path="/attendance" 
            element={<ProtectedRoute><Attendance /></ProtectedRoute>} 
          />

          {/* --- STRICT ADMIN ROUTES (Only ADMIN role can enter) --- */}
          <Route 
            path="/roles-permissions" 
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <RolesPermissions />
              </ProtectedRoute>
            } 
          />

          {/* --- CATCH-ALL REDIRECT --- */}
          <Route path="*" element={<Navigate to="/" replace />} />
          
        </Routes>
      </div>
    </Router>
  );
}

export default App;
