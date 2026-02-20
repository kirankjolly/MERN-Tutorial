import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import SignUp from './pages/SignUp';
import SelectSlots from './pages/SelectSlots';
import ScheduledClasses from './pages/ScheduledClasses';

const RootRedirect = () => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <div>Loading...</div>;
  return <Navigate to={isAuthenticated ? '/scheduled-classes' : '/login'} replace />;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<SignUp />} />
          <Route
            path="/select-slots"
            element={
              <ProtectedRoute>
                <SelectSlots />
              </ProtectedRoute>
            }
          />
          <Route
            path="/scheduled-classes"
            element={
              <ProtectedRoute>
                <ScheduledClasses />
              </ProtectedRoute>
            }
          />
          <Route path="/" element={<RootRedirect />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
