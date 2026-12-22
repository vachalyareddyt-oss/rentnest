import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Spin } from 'antd';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { WishlistProvider } from './context/WishlistContext';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { InteractiveFX } from './components/common/InteractiveFX';
import { PublicLayout } from './layouts/PublicLayout';

const HomePage = lazy(() => import('./pages/public/HomePage').then((m) => ({ default: m.HomePage })));
const PropertiesPage = lazy(() =>
  import('./pages/public/PropertiesPage').then((m) => ({ default: m.PropertiesPage }))
);
const PropertyDetailsPage = lazy(() =>
  import('./pages/public/PropertyDetailsPage').then((m) => ({ default: m.PropertyDetailsPage }))
);
const AboutPage = lazy(() => import('./pages/public/AboutPage').then((m) => ({ default: m.AboutPage })));
const ContactPage = lazy(() =>
  import('./pages/public/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const LoginPage = lazy(() => import('./pages/public/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() =>
  import('./pages/public/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const TenantDashboard = lazy(() =>
  import('./pages/tenant/TenantDashboard').then((m) => ({ default: m.TenantDashboard }))
);
const OwnerDashboard = lazy(() =>
  import('./pages/owner/OwnerDashboard').then((m) => ({ default: m.OwnerDashboard }))
);
const AdminDashboard = lazy(() =>
  import('./pages/admin/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const AdminLoginPage = lazy(() =>
  import('./pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);

function PageLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <Spin size="large" tip="Loading RentNest..." />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <InteractiveFX />
      <AuthProvider>
        <SocketProvider>
          <WishlistProvider>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route element={<PublicLayout />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/properties" element={<PropertiesPage />} />
                  <Route path="/properties/:id" element={<PropertyDetailsPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                </Route>

                <Route path="/admin/login" element={<AdminLoginPage />} />

                <Route
                  path="/dashboard/tenant"
                  element={
                    <ProtectedRoute roles={['tenant', 'owner', 'admin']}>
                      <TenantDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/dashboard/owner"
                  element={
                    <ProtectedRoute roles={['owner', 'admin']}>
                      <OwnerDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/dashboard"
                  element={
                    <ProtectedRoute roles={['admin']} redirectTo="/admin/login">
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/dashboard/admin"
                  element={<Navigate to="/admin/dashboard" replace />}
                />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </WishlistProvider>
        </SocketProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
