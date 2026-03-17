import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import HomePage from './pages/HomePage';
import ExercisePage from './pages/ExercisePage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import GoogleCallback from './pages/GoogleCallback';
import WorkoutCreatorPage from './pages/WorkoutCreatorPage';
import ActiveWorkoutPage from './pages/ActiveWorkoutPage';

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { token, loading } = useAuth();
  if (loading) return <div className="h-screen flex items-center justify-center font-bold">Loading...</div>;
  if (!token) return <Navigate to="/login" />;
  return <>{children}</>;
};

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/auth/callback" element={<GoogleCallback />} />
      <Route path="/" element={<ProtectedRoute><HomePage /></ProtectedRoute>} />
      <Route path="/exercise/:id" element={<ProtectedRoute><ExercisePage /></ProtectedRoute>} />
      <Route path="/create-workout" element={<ProtectedRoute><WorkoutCreatorPage /></ProtectedRoute>} />
      <Route path="/workout/:id" element={<ProtectedRoute><ActiveWorkoutPage /></ProtectedRoute>} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 selection:bg-blue-100 selection:text-blue-600">
          <AppRoutes />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
