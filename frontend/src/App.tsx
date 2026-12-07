import { lazy, Suspense, useLayoutEffect, type ComponentType, type LazyExoticComponent } from 'react'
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

// Route-level code splitting: the public landing page should not download the
// booking flow or the administrator workspace.
function page<Module, Key extends keyof Module>(
  loader: () => Promise<Module>,
  key: Key,
): LazyExoticComponent<ComponentType> {
  return lazy(() => loader().then((module) => ({ default: module[key] as ComponentType })))
}

// These two take props, so they are declared without the helper to keep typing.
const RouteGuard = lazy(() =>
  import('./app/auth/RouteGuard').then((module) => ({ default: module.RouteGuard })),
)
const AuthPage = lazy(() =>
  import('./features/auth/AuthPage').then((module) => ({ default: module.AuthPage })),
)
const ServicesPage = page(() => import('./pages/ServicesPage'), 'ServicesPage')
const ServiceDetailsPage = page(() => import('./pages/ServiceDetailsPage'), 'ServiceDetailsPage')
const BookingPage = page(() => import('./pages/BookingPage'), 'BookingPage')
const BookingConfirmationPage = page(
  () => import('./pages/BookingConfirmationPage'),
  'BookingConfirmationPage',
)
const AppointmentsPage = page(() => import('./pages/AppointmentsPage'), 'AppointmentsPage')
const AppointmentDetailsPage = page(
  () => import('./pages/AppointmentDetailsPage'),
  'AppointmentDetailsPage',
)
const ProfilePage = page(() => import('./pages/ProfilePage'), 'ProfilePage')
const AboutPage = page(() => import('./pages/AboutPage'), 'AboutPage')
const ContactPage = page(() => import('./pages/ContactPage'), 'ContactPage')

const AdminDashboardPage = page(() => import('./pages/AdminDashboardPage'), 'AdminDashboardPage')
const AdminServicesPage = page(() => import('./pages/AdminServicesPage'), 'AdminServicesPage')
const AdminServiceFormPage = page(
  () => import('./pages/AdminServiceFormPage'),
  'AdminServiceFormPage',
)
const AdminStaffPage = page(() => import('./pages/AdminStaffPage'), 'AdminStaffPage')
const AdminStaffFormPage = page(() => import('./pages/AdminStaffFormPage'), 'AdminStaffFormPage')
const AdminSchedulesPage = page(() => import('./pages/AdminSchedulesPage'), 'AdminSchedulesPage')
const AdminExceptionsPage = page(
  () => import('./pages/AdminExceptionsPage'),
  'AdminExceptionsPage',
)
const AdminAppointmentsPage = page(
  () => import('./pages/AdminAppointmentsPage'),
  'AdminAppointmentsPage',
)
const AdminAppointmentDetailPage = page(
  () => import('./pages/AdminAppointmentDetailPage'),
  'AdminAppointmentDetailPage',
)
const AdminNotificationsPage = page(
  () => import('./pages/AdminNotificationsPage'),
  'AdminNotificationsPage',
)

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
        <Route path="profile" element={<ProfilePage />} />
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
