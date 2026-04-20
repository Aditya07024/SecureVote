import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import AdminDashboard from './pages/AdminDashboard';
import LandingPage from './pages/LandingPage';
import Login from './pages/Login';
import PartyDashboard from './pages/PartyDashboard';
import Register from './pages/Register';
import Receipt from './pages/Receipt';
import RegisterEnhanced from './pages/RegisterEnhanced';
import ResultsPage from './pages/ResultsPage';
import UserDashboard from './pages/UserDashboard';
import VotingBooth from './pages/VotingBooth';

const ProtectedRoute = ({ children, role }) => {
  const { loading, user } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-950 text-gray-100">
        Loading...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (role && user.role !== role) {
    const roleRoutes = {
      admin: '/admin',
      party: '/party',
      voter: '/dashboard'
    };
    return <Navigate to={roleRoutes[user.role] || '/dashboard'} replace />;
  }

  return children;
};

const HomeRedirect = () => {
  const { loading, user } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-950 text-gray-100">
        Loading...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const roleRoutes = {
    admin: '/admin',
    party: '/party',
    voter: '/dashboard'
  };

  return <Navigate to={roleRoutes[user.role] || '/dashboard'} replace />;
};

const NotFound = () => (
  <div className="flex min-h-screen flex-col items-center justify-center bg-gray-950 px-6 text-center text-gray-100">
    <p className="text-sm uppercase tracking-[0.4em] text-gray-500">404</p>
    <h1 className="mt-4 text-4xl font-semibold">Page not found</h1>
  </div>
);

const App = () => (
  <Routes>
    <Route path="/" element={<LandingPage />} />
    <Route path="/login" element={<Login />} />
    <Route path="/results" element={<ResultsPage />} />
    <Route path="/register" element={<RegisterEnhanced />} />
    <Route path="/party-register" element={<Register />} />
    <Route
      path="/vote"
      element={
        <ProtectedRoute role="voter">
          <VotingBooth />
        </ProtectedRoute>
      }
    />
    <Route
      path="/dashboard"
      element={
        <ProtectedRoute role="voter">
          <UserDashboard />
        </ProtectedRoute>
      }
    />
    <Route
      path="/receipt/:receiptId"
      element={
        <ProtectedRoute>
          <Receipt />
        </ProtectedRoute>
      }
    />
    <Route
      path="/admin"
      element={
        <ProtectedRoute role="admin">
          <AdminDashboard />
        </ProtectedRoute>
      }
    />
    <Route
      path="/party"
      element={
        <ProtectedRoute role="party">
          <PartyDashboard />
        </ProtectedRoute>
      }
    />
    <Route path="*" element={<NotFound />} />
  </Routes>
);

export default App;
