import React from "react";
import { Navigate } from "react-router-dom";
import { getAdminSession } from "../../services/adminService";

// Protège /admin : accessible uniquement après connexion avec le compte admin
function AdminRoute({ children }) {
  return getAdminSession() ? children : <Navigate to="/" replace />;
}

export default AdminRoute;
