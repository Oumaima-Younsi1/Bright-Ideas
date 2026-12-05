
import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./App.css";

import Login from "./Components/pages/Login/login.jsx";
import Register from "./Components/Register/register.jsx";
import Acceuil from "./Components/Acceuil/Acceuil.jsx";
import Profile from "./Components/Profile/profile.jsx";
import ForgotPassword from "./Components/pages/ForgotPassword/ForgotPassword.jsx";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/acceuil" element={<Acceuil />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        {/* any unknown address goes back to the login page */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
