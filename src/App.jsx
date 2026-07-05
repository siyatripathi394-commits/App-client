import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import Login from './pages/Login.jsx';
import Signup from './pages/Signup.jsx';
import CitizenDashboard from './pages/CitizenDashboard.jsx';
import VolunteerDashboard from './pages/VolunteerDashboard.jsx';
import NgoHospitalDashboard from './pages/NgoHospitalDashboard.jsx';
import { HeartHandshake, LogOut, ShieldAlert, User as UserIcon } from 'lucide-react';

// Protected Route Wrapper
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-400 font-medium">Securing connection...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Redirect to correct dashboard for their role
    return <Navigate to={getDashboardRedirect(user.role)} replace />;
  }

  return <Layout>{children}</Layout>;
};

// Layout with Premium Navbar
const Layout = ({ children }) => {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100 selection:bg-blue-600 selection:text-white">
      {/* Premium Navbar */}
      <nav className="glass-panel border-b sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
                <ShieldAlert className="h-5 w-5 text-white" />
              </div>
              <div>
                <span className="font-bold text-xl tracking-tight bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
                  Community Connect
                </span>
                <span className="text-[10px] block font-semibold text-emerald-400 tracking-wider uppercase leading-none mt-0.5">
                  Emergency Hub
                </span>
              </div>
            </div>

            <div className="flex items-center gap-6">
              <div className="hidden sm:flex items-center gap-3 px-3 py-1.5 rounded-lg bg-slate-800/40 border border-slate-700/30">
                <UserIcon className="h-4 w-4 text-blue-400" />
                <span className="text-sm font-medium">{user.name}</span>
                <span className="text-[11px] px-2 py-0.5 rounded-full font-bold bg-slate-800 text-slate-400 border border-slate-700/60">
                  {user.role}
                </span>
              </div>

              <button
                onClick={logout}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-semibold text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition-all duration-200 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-6 text-center text-slate-600 text-xs">
        <p>© 2026 Community Connect. AI-powered Emergency Network. Keep Safe.</p>
      </footer>
    </div>
  );
};

const getDashboardRedirect = (role) => {
  switch (role) {
    case 'Citizen':
      return '/citizen';
    case 'Volunteer':
      return '/volunteer';
    case 'NGO':
    case 'Hospital':
      return '/dashboard';
    default:
      return '/login';
  }
};

const DashboardRedirector = () => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={getDashboardRedirect(user.role)} replace />;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* Public Auth Routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />

          {/* Role Protected Dashboards */}
          <Route
            path="/citizen"
            element={
              <ProtectedRoute allowedRoles={['Citizen']}>
                <CitizenDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/volunteer"
            element={
              <ProtectedRoute allowedRoles={['Volunteer']}>
                <VolunteerDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowedRoles={['NGO', 'Hospital']}>
                <NgoHospitalDashboard />
              </ProtectedRoute>
            }
          />

          {/* Fallbacks */}
          <Route path="/" element={<DashboardRedirector />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
