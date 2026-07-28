import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './AuthContext';
import Layout from './components/Layout';
import Login, { Signup } from './pages/Login';
import Today from './pages/Today';
import Important from './pages/Important';
import CalendarPage from './pages/Calendar';
import Collaborators from './pages/Collaborators';

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen">Loading…</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route
        path="/"
        element={
          <Protected>
            <Layout />
          </Protected>
        }
      >
        <Route index element={<Today />} />
        <Route path="important" element={<Important />} />
        <Route path="calendar" element={<CalendarPage />} />
        <Route path="collaborators" element={<Collaborators />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
