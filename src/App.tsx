import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { AdminRoute, StudentRoute } from './components/RouteGuards';
import { LoginPage } from './pages/LoginPage';
import { StudentDashboardPage } from './pages/student/StudentDashboardPage';
import { StudentCandidatesPage } from './pages/student/StudentCandidatesPage';
import { StudentVotePage } from './pages/student/StudentVotePage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminStudentsPage } from './pages/admin/AdminStudentsPage';
import { AdminCandidatesPage } from './pages/admin/AdminCandidatesPage';
import { AdminVotesPage } from './pages/admin/AdminVotesPage';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Entry Point: Always lands unauthenticated users on Login */}
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<LoginPage />} />

            {/* Student Portal (Strict role === 'student' guard) */}
            <Route
              path="/student/dashboard"
              element={
                <StudentRoute>
                  <StudentDashboardPage />
                </StudentRoute>
              }
            />
            <Route
              path="/student/candidates"
              element={
                <StudentRoute>
                  <StudentCandidatesPage />
                </StudentRoute>
              }
            />
            <Route
              path="/student/vote"
              element={
                <StudentRoute>
                  <StudentVotePage />
                </StudentRoute>
              }
            />
            <Route
              path="/student/*"
              element={<Navigate to="/student/dashboard" replace />}
            />

            {/* Admin Portal (Strict role === 'admin' guard) */}
            <Route
              path="/admin/dashboard"
              element={
                <AdminRoute>
                  <AdminDashboardPage />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/students"
              element={
                <AdminRoute>
                  <AdminStudentsPage />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/candidates"
              element={
                <AdminRoute>
                  <AdminCandidatesPage />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/votes"
              element={
                <AdminRoute>
                  <AdminVotesPage />
                </AdminRoute>
              }
            />
            <Route
              path="/admin/*"
              element={<Navigate to="/admin/dashboard" replace />}
            />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
