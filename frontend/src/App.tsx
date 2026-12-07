import { lazy, Suspense, useLayoutEffect } from 'react'
import './App.css'
import './Services.css'
import { Navigate, Route, Routes, useLocation } from 'react-router'
import { AdminLayout } from './app/layouts/AdminLayout'
import { CustomerLayout } from './app/layouts/CustomerLayout'
import { PublicLayout } from './app/layouts/PublicLayout'
import { PlaceholderPage } from './components/shared/PlaceholderPage'
import { ScrollToTopButton } from './components/shared/ScrollToTopButton'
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
        <Route index element={<PlaceholderPage eyebrow="STUDIO OVERVIEW" title="Good to see you" description="Your studio overview and today’s activity will appear here." />} />
        <Route path="dashboard" element={<Navigate to="/admin" replace />} />
        <Route path="services" element={<AdminServicesPage />} />
        <Route path="services/new" element={<PlaceholderPage eyebrow="STUDIO MENU" title="Add a service" description="Create a service for the Cedar Lane menu." />} />
        <Route path="services/:serviceId" element={<PlaceholderPage eyebrow="STUDIO MENU" title="Edit service" description="Review and update this service." />} />
        <Route path="staff" element={<PlaceholderPage eyebrow="YOUR TEAM" title="Staff" description="Manage the people who care for Cedar Lane clients." empty />} />
        <Route path="staff/new" element={<PlaceholderPage eyebrow="YOUR TEAM" title="Add a team member" description="Add a staff member and their booking details." />} />
        <Route path="staff/:staffId" element={<PlaceholderPage eyebrow="YOUR TEAM" title="Staff profile" description="Review this team member’s profile and schedule." />} />
        <Route path="schedules" element={<PlaceholderPage eyebrow="AVAILABILITY" title="Schedules" description="Set regular working hours and staff availability." empty />} />
        <Route path="schedule-exceptions" element={<PlaceholderPage eyebrow="AVAILABILITY" title="Schedule exceptions" description="Manage holidays, time off, and one-off schedule changes." empty />} />
        <Route path="appointments" element={<PlaceholderPage eyebrow="BOOKING OPERATIONS" title="Appointments" description="View and manage appointments across the studio." empty />} />
        <Route path="appointments/:appointmentId" element={<PlaceholderPage eyebrow="BOOKING OPERATIONS" title="Appointment details" description="Review this appointment and its management options." />} />
        <Route path="settings" element={<PlaceholderPage eyebrow="STUDIO SETTINGS" title="Settings" description="Studio preferences will be managed here." />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <ScrollToTopButton />
      </Suspense>
    </>
  )
}

export default App
