import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import LoginPage from './pages/LoginPage.jsx';
import Layout from './components/Layout.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import CalendarPage from './pages/CalendarPage.jsx';
import BookingsPage from './pages/BookingsPage.jsx';
import InboxPage from './pages/InboxPage.jsx';
import ServicesPage from './pages/ServicesPage.jsx';
import SpecialistsPage from './pages/SpecialistsPage.jsx';
import FaqPage from './pages/FaqPage.jsx';
import ClientsPage from './pages/ClientsPage.jsx';
import AgentTestPage from './pages/AgentTestPage.jsx';
import SuperAdminPage from './pages/SuperAdminPage.jsx';
import WidgetPage from './pages/WidgetPage.jsx';
import PayPage from './pages/PayPage.jsx';

function PrivateRoute({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-screen">Загрузка...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/widget/:businessId" element={<WidgetPage />} />
      <Route path="/pay/:paymentRef" element={<PayPage />} />

      <Route
        path="/"
        element={
          <PrivateRoute>
            <Layout />
          </PrivateRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="calendar" element={<CalendarPage />} />
        <Route path="bookings" element={<BookingsPage />} />
        <Route path="inbox" element={<InboxPage />} />
        <Route path="services" element={<ServicesPage />} />
        <Route path="specialists" element={<SpecialistsPage />} />
        <Route path="faq" element={<FaqPage />} />
        <Route path="clients" element={<ClientsPage />} />
        <Route path="agent-test" element={<AgentTestPage />} />
        <Route path="super" element={<SuperAdminPage />} />
      </Route>
    </Routes>
  );
}
