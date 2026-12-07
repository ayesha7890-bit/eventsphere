import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Expos from './pages/Expos';
import ProtectedRoute from './components/ProtectedRoute';
import ExhibitorApply from './pages/ExhibitorApply';
import Profile from './pages/Profile';
import MyRegistrations from './pages/MyRegistrations';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Notifications from './pages/Notifications';
import Account from './pages/Account';
import AdminLayout from './pages/admin/AdminLayout';
import Dashboard from './pages/admin/Dashboard';
import ManageExpos from './pages/admin/ManageExpos';
import Applications from './pages/admin/Applications';
import Booths from './pages/admin/Booths';
import Schedule from './pages/admin/Schedule';
import AdminFeedback from './pages/admin/Feedback';
import ChooseBooth from './pages/ChooseBooth';
import ExpoDetails from './pages/ExpoDetails';
import ExhibitorDirectory from './pages/ExhibitorDirectory';
import MySchedule from './pages/MySchedule';
import Messages from './pages/Messages';
import Support from './pages/Support';
import AdminSupport from './pages/admin/Support';
import Neighbours from './pages/Neighbours';
import { Privacy, Terms } from './pages/Legal';

export default function App() {
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">Skip to content</a>
      <Navbar />

      <main className="app-main" id="main" tabIndex={-1}>
        <Routes>
          {/* Public */}
          <Route path="/" element={<Home />} />
          <Route path="/expos" element={<Expos />} />
          <Route path="/expos/:id" element={<ExpoDetails />} />
          <Route path="/exhibitors" element={<ExhibitorDirectory />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/terms" element={<Terms />} />

          {/* Har logged-in user */}
          <Route
            path="/account"
            element={
              <ProtectedRoute>
                <Account />
              </ProtectedRoute>
            }
          />

          {/* Attendee + Exhibitor */}
          <Route
            path="/messages"
            element={
              <ProtectedRoute roles={['attendee', 'exhibitor']}>
                <Messages />
              </ProtectedRoute>
            }
          />
          <Route
            path="/notifications"
            element={
              <ProtectedRoute roles={['exhibitor', 'attendee']}>
                <Notifications />
              </ProtectedRoute>
            }
          />

          {/* Attendee */}
          <Route
            path="/my-schedule"
            element={
              <ProtectedRoute roles={['attendee']}>
                <MySchedule />
              </ProtectedRoute>
            }
          />

          {/* Exhibitor */}
          <Route
            path="/expos/:id/apply"
            element={
              <ProtectedRoute roles={['exhibitor']}>
                <ExhibitorApply />
              </ProtectedRoute>
            }
          />
          <Route
            path="/expos/:expoId/booth"
            element={
              <ProtectedRoute roles={['exhibitor']}>
                <ChooseBooth />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-applications"
            element={
              <ProtectedRoute roles={['exhibitor']}>
                <MyRegistrations />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute roles={['exhibitor']}>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route
            path="/neighbours"
            element={
              <ProtectedRoute roles={['exhibitor']}>
                <Neighbours />
              </ProtectedRoute>
            }
          />
          <Route
            path="/support"
            element={
              <ProtectedRoute roles={['exhibitor']}>
                <Support />
              </ProtectedRoute>
            }
          />

          {/* Admin panel */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="expos" element={<ManageExpos />} />
            <Route path="applications" element={<Applications />} />
            <Route path="booths" element={<Booths />} />
            <Route path="schedule" element={<Schedule />} />
            <Route path="feedback" element={<AdminFeedback />} />
            <Route path="support" element={<AdminSupport />} />
          </Route>
        </Routes>
      </main>

      <Footer />
    </div>
  );
}