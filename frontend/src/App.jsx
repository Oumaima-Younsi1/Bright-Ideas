
import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./App.css";

import Login from "./pages/Login/Login.jsx";
import Register from "./pages/Register/Register.jsx";
import Home from "./pages/Home/Home.jsx";
import Profile from "./pages/Profile/Profile.jsx";
import ForgotPassword from "./pages/ForgotPassword/ForgotPassword.jsx";
import Notifications from "./pages/Notifications/Notifications.jsx";
import Dashboard from "./pages/Dashboard/Dashboard.jsx";
import AdminDashboard from "./pages/Admin/AdminDashboard.jsx";
import AdminRoute from "./pages/Admin/AdminRoute.jsx";
import AppData from "./components/AppData/AppData.jsx";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/register" element={<Register />} />
        {/* pages de l'application : données chargées depuis MongoDB */}
        <Route element={<AppData />}>
          <Route path="/acceuil" element={<Home />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/notifications" element={<Notifications />} />
        </Route>
        <Route path="/forgot-password" element={<ForgotPassword />} />

        {/* tableau de bord */}
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/dashboard/profil" element={<Dashboard view="kpi" />} />
        <Route path="/dashboard/accueil" element={<Dashboard view="details" />} />

        {/* espace administrateur (protégé) */}
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminDashboard />
            </AdminRoute>
          }
        />

        {/* any unknown address goes back to the login page */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
