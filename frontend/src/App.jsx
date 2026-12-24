import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./App.css";

import Login from "./pages/Login/Login.jsx";
import Register from "./pages/Register/Register.jsx";
import Home from "./pages/Home/Home.jsx";
import Profile from "./pages/Profile/Profile.jsx";
import ForgotPassword from "./pages/ForgotPassword/ForgotPassword.jsx";
import FriendProfile from "./pages/Profile/FriendProfile.jsx";
import Notifications from "./pages/Notifications/Notifications.jsx";
import Dashboard from "./pages/Dashboard/Dashboard.jsx";
import AdminDashboard from "./pages/Admin/AdminDashboard.jsx";
import AdminRoute from "./pages/Admin/AdminRoute.jsx";
import AppData from "./components/AppData/AppData.jsx";
import ProtectedRoute from "./components/ProtectedRoute/ProtectedRoute.jsx";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* pages de l'application : données chargées depuis MongoDB */}
        <Route element={<AppData />}>
          {/* accueil : accessible aux visiteurs (mode visiteur) */}
          <Route path="/" element={<Home />} />
          <Route path="/acceuil" element={<Home />} />

          {/* pages réservées aux membres connectés */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile/:email"
            element={
              <ProtectedRoute>
                <FriendProfile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/notifications"
            element={
              <ProtectedRoute>
                <Notifications />
              </ProtectedRoute>
            }
          />
        </Route>

        <Route path="/forgot-password" element={<ForgotPassword />} />

        {/* tableau de bord (réservé aux membres) */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/profil"
          element={
            <ProtectedRoute>
              <Dashboard view="kpi" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/accueil"
          element={
            <ProtectedRoute>
              <Dashboard view="details" />
            </ProtectedRoute>
          }
        />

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