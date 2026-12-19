import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout.jsx";
import { ProtectedRoute } from "./components/ProtectedRoute.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { Applications } from "./pages/Applications.jsx";
import { Approval } from "./pages/Approval.jsx";
import { Dashboard } from "./pages/Dashboard.jsx";
import { Jobs } from "./pages/Jobs.jsx";
import { Login } from "./pages/Login.jsx";
import { Preferences } from "./pages/Preferences.jsx";
import { Register } from "./pages/Register.jsx";
import { Resume } from "./pages/Resume.jsx";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/resume" element={<Resume />} />
              <Route path="/preferences" element={<Preferences />} />
              <Route path="/jobs" element={<Jobs />} />
              <Route path="/approval" element={<Approval />} />
              <Route path="/applications" element={<Applications />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
