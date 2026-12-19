import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { PublicLayout } from './components/layout/PublicLayout';
import { StaffLayout } from './components/layout/StaffLayout';
import { AuthProvider } from './features/auth/AuthContext';
import { AboutPage, EducationPage } from './pages/EducationAboutPage';
import { FullScreeningPage } from './pages/FullScreeningPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { QuickScreeningPage } from './pages/QuickScreeningPage';
import { AdminUsersPage } from './pages/staff/AdminUsersPage';
import { DashboardPage } from './pages/staff/DashboardPage';
import { ModelInfoPage } from './pages/staff/ModelInfoPage';
import { PatientDetailPage } from './pages/staff/PatientDetailPage';
import { PatientsPage } from './pages/staff/PatientsPage';
import { ScreeningHistoryPage } from './pages/staff/ScreeningHistoryPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/screening/quick" element={<QuickScreeningPage />} />
            <Route path="/screening/full" element={<FullScreeningPage />} />
            <Route path="/education" element={<EducationPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/login" element={<LoginPage />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['staff', 'admin']} />}>
            <Route path="/staff" element={<StaffLayout />}>
              <Route index element={<Navigate to="/staff/dashboard" replace />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="patients" element={<PatientsPage />} />
              <Route path="patients/:patientId" element={<PatientDetailPage />} />
              <Route path="patients/:patientId/screen/quick" element={<QuickScreeningPage />} />
              <Route path="patients/:patientId/screen/full" element={<FullScreeningPage />} />
              <Route path="screenings" element={<ScreeningHistoryPage />} />
              <Route path="model-info" element={<ModelInfoPage />} />

              <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                <Route path="admin/users" element={<AdminUsersPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
