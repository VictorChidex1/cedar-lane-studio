import { lazy, Suspense, useLayoutEffect } from 'react'
import './App.css'
import './Services.css'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { AdminLayout } from './app/layouts/AdminLayout'
import { CustomerLayout } from './app/layouts/CustomerLayout'
import { PublicLayout } from './app/layouts/PublicLayout'
import { PlaceholderPage } from './components/shared/PlaceholderPage'
import { ScrollToTopButton } from './components/shared/ScrollToTopButton'
import { ProfileSync } from './components/shared/ProfileSync'
import { HomePage } from './pages/HomePage'
import { NotFoundPage } from './pages/NotFoundPage'
import { LoadingState } from './components/ui/StatusPanel'
import { ServicesPage } from './pages/ServicesPage'
import { ServiceDetailsPage } from './pages/ServiceDetailsPage'
import { BookingPage } from './pages/BookingPage'
import { BookingConfirmationPage } from './pages/BookingConfirmationPage'
import { AppointmentsPage } from './pages/AppointmentsPage'
import { AppointmentDetailsPage } from './pages/AppointmentDetailsPage'
import { AdminServicesPage } from './pages/AdminServicesPage'
import { AdminDashboardPage } from './pages/AdminDashboardPage'
import { AdminServiceFormPage } from './pages/AdminServiceFormPage'
import { AdminStaffPage } from './pages/AdminStaffPage'
import { AdminStaffFormPage } from './pages/AdminStaffFormPage'
import { AdminSchedulesPage } from './pages/AdminSchedulesPage'
import { AdminExceptionsPage } from './pages/AdminExceptionsPage'
import { AdminAppointmentsPage } from './pages/AdminAppointmentsPage'
import { AdminAppointmentDetailPage } from './pages/AdminAppointmentDetailPage'
import { AdminNotificationsPage } from './pages/AdminNotificationsPage'
import { AboutPage } from './pages/AboutPage'
import { ContactPage } from './pages/ContactPage'

const RouteGuard = lazy(() => import('./app/auth/RouteGuard').then((module) => ({ default: module.RouteGuard })))
const AuthPage = lazy(() => import('./features/auth/AuthPage').then((module) => ({ default: module.AuthPage })))

function ScrollToTop() {
  const { pathname, hash } = useLocation()

  useLayoutEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1))
      if (target) {
        target.scrollIntoView({ block: 'start' })
        return
      }
    }

    window.scrollTo(0, 0)
  }, [pathname, hash])

  return null
}

function App() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<LoadingState label="Opening Cedar Lane Studio…" />}>
      <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<HomePage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="services" element={<ServicesPage />} />
        <Route path="services/:serviceSlug" element={<ServiceDetailsPage />} />
        <Route path="booking" element={<BookingPage />} />
        <Route path="booking/confirmation/:appointmentId" element={<BookingConfirmationPage />} />
        <Route path="login" element={<AuthPage key="login" mode="login" />} />
        <Route path="register" element={<AuthPage key="register" mode="register" />} />
      </Route>

      <Route element={<RouteGuard access="customer"><CustomerLayout /></RouteGuard>}>
        <Route path="customer" element={<Navigate to="/appointments" replace />} />
        <Route path="appointments" element={<AppointmentsPage />} />
        <Route path="appointments/:appointmentId" element={<AppointmentDetailsPage />} />
        <Route path="profile" element={<PlaceholderPage eyebrow="YOUR ACCOUNT" title="Profile" description="Manage your contact details and account preferences." />} />
      </Route>

      <Route path="admin" element={<RouteGuard access="admin"><AdminLayout /></RouteGuard>}>
        <Route index element={<AdminDashboardPage />} />
        <Route path="dashboard" element={<Navigate to="/admin" replace />} />
        <Route path="services" element={<AdminServicesPage />} />
        <Route path="services/new" element={<AdminServiceFormPage />} />
        <Route path="services/:serviceId" element={<AdminServiceFormPage />} />
        <Route path="staff" element={<AdminStaffPage />} />
        <Route path="staff/new" element={<AdminStaffFormPage />} />
        <Route path="staff/:staffId" element={<AdminStaffFormPage />} />
        <Route path="schedules" element={<AdminSchedulesPage />} />
        <Route path="schedule-exceptions" element={<AdminExceptionsPage />} />
        <Route path="appointments" element={<AdminAppointmentsPage />} />
        <Route path="appointments/:appointmentId" element={<AdminAppointmentDetailPage />} />
        <Route path="notifications" element={<AdminNotificationsPage />} />
        <Route path="settings" element={<PlaceholderPage eyebrow="STUDIO SETTINGS" title="Settings" description="Studio preferences will be managed here." />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <ProfileSync />
      <ScrollToTopButton />
      </Suspense>
    </>
  )
}

export default App
