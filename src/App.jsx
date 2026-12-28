import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import {
  HomePage,
  CatalogPage,
  CarDetailBookingPage,
  LoginPage,
  RegisterPage,
} from './pages/PublicPages';
import { CustomerDashboardPage } from './pages/CustomerPages';
import { StaffDashboardPage, PickupFormPage, ReturnFormPage } from './pages/StaffPages';
import {
  AdminDashboardPage,
  AdminCarsPage,
  AdminCategoriesPage,
  AdminCustomersPage,
  AdminStaffPage,
  AdminBookingsPage,
  AdminPaymentsPage,
  AdminReportsPage,
} from './pages/AdminPages';
import { NotificationsPage, ProfilePage } from './pages/SharedPages';

// Guard RBAC sesuai Subbab 2.4 & FR-AUTH-05
function ProtectedRoute({ allowedRoles, children }) {
  const { user, role } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!allowedRoles.includes(role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Publik & Auth (Halaman 01 - 05) */}
          <Route path="/" element={<HomePage />} />
          <Route path="/cars" element={<CatalogPage />} />
          <Route path="/cars/:id" element={<CarDetailBookingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Customer (Halaman 08) */}
          <Route
            path="/customer/dashboard"
            element={
              <ProtectedRoute allowedRoles={['CUSTOMER']}>
                <CustomerDashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Staff & Admin Operasional (Halaman 07, 15, 16) */}
          <Route
            path="/staff/dashboard"
            element={
              <ProtectedRoute allowedRoles={['STAFF', 'ADMIN']}>
                <StaffDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff/pickup"
            element={
              <ProtectedRoute allowedRoles={['STAFF', 'ADMIN']}>
                <PickupFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff/return"
            element={
              <ProtectedRoute allowedRoles={['STAFF', 'ADMIN']}>
                <ReturnFormPage />
              </ProtectedRoute>
            }
          />

          {/* Admin (Halaman 06, 09, 10, 11, 12, 13, 14, 17) */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/cars"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminCarsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/categories"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminCategoriesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/customers"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminCustomersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/staff"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminStaffPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/bookings"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminBookingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/payments"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminPaymentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/reports"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminReportsPage />
              </ProtectedRoute>
            }
          />

          {/* Shared Login Pages (Halaman 18 & 19) */}
          <Route
            path="/notifications"
            element={
              <ProtectedRoute allowedRoles={['CUSTOMER', 'STAFF', 'ADMIN']}>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute allowedRoles={['CUSTOMER', 'STAFF', 'ADMIN']}>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}