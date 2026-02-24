import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthGuard, PortalGuard } from './shared/components/PortalGuard';
import { useAuthStore } from './shared/store/authStore';

// ── Lazy-loaded portal modules ──────────────────────
const LoginPage = lazy(() => import('./portals/e-ticket/pages/LoginPage'));
const PortalSelectPage = lazy(() => import('./portals/e-ticket/pages/PortalSelectPage'));
const UnauthorizedPage = lazy(() => import('./shared/components/UnauthorizedPage'));

// E-Ticket (Public)
const ETicketHome = lazy(() => import('./portals/e-ticket/pages/HomePage'));
const ETicketSearch = lazy(() => import('./portals/e-ticket/pages/SearchPage'));
const ETicketBooking = lazy(() => import('./portals/e-ticket/pages/BookingPage'));
const ETicketMyBookings = lazy(() => import('./portals/e-ticket/pages/MyBookingsPage'));

// Central Admin
const CentralAdminDashboard = lazy(() => import('./portals/central-admin/pages/Dashboard'));
const CentralAdminUsers = lazy(() => import('./portals/central-admin/pages/UsersPage'));
const CentralAdminRoles = lazy(() => import('./portals/central-admin/pages/RolesPage'));
const CentralAdminIPWhitelist = lazy(() => import('./portals/central-admin/pages/IPWhitelistPage'));
const CentralAdminTrains = lazy(() => import('./portals/central-admin/pages/TrainsPage'));
const CentralAdminStations = lazy(() => import('./portals/central-admin/pages/StationsPage'));
const CentralAdminBookings = lazy(() => import('./portals/central-admin/pages/BookingsPage'));
const CentralAdminAgents = lazy(() => import('./portals/central-admin/pages/AgentsPage'));

// TTE
const TTEDashboard = lazy(() => import('./portals/tte/pages/Dashboard'));
const TTEVerify = lazy(() => import('./portals/tte/pages/VerifyPage'));

// Station Counter
const CounterDashboard = lazy(() => import('./portals/station-counter/pages/Dashboard'));
const CounterBooking = lazy(() => import('./portals/station-counter/pages/BookingPage'));
const CounterFind = lazy(() => import('./portals/station-counter/pages/FindBookingPage'));

// Agent
const AgentDashboard = lazy(() => import('./portals/agents/pages/Dashboard'));
const AgentBooking = lazy(() => import('./portals/agents/pages/BookingPage'));

// Vending Machine
const VendingHome = lazy(() => import('./portals/vending/pages/HomePage'));
const VendingBooking = lazy(() => import('./portals/vending/pages/BookingPage'));

// Station Admin
const StationAdminDashboard = lazy(() => import('./portals/station-admin/pages/Dashboard'));

// Admin
const AdminDashboard = lazy(() => import('./portals/admin/pages/Dashboard'));

function Spinner() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-brits-light">
      <div className="animate-spin rounded-full h-12 w-12 border-4 border-brits-green border-t-transparent" />
    </div>
  );
}

function PortalRouter() {
  const user = useAuthStore((s) => s.user);
  if (!user) return <Navigate to="/login" />;
  const portals: Record<string, string> = {
    central_admin: '/central-admin',
    admin: '/admin',
    station_admin: '/station-admin',
    station_counter: '/station-counter',
    tte: '/tte',
    vending: '/vending',
    agent: '/agent',
    e_ticket: '/e-ticket',
  };
  return <Navigate to={portals[user.portal] || '/e-ticket'} />;
}

export default function App() {
  return (
    <Suspense fallback={<Spinner />}>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<Navigate to="/e-ticket" />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/portal-select" element={<PortalSelectPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />
        <Route path="/portal" element={<AuthGuard><PortalRouter /></AuthGuard>} />

        {/* ── E-Ticket (Public + Authenticated) ─── */}
        <Route path="/e-ticket" element={<ETicketHome />} />
        <Route path="/e-ticket/search" element={<ETicketSearch />} />
        <Route path="/e-ticket/booking" element={<ETicketBooking />} />
        <Route path="/e-ticket/my-bookings" element={
          <AuthGuard><ETicketMyBookings /></AuthGuard>
        } />

        {/* ── Central Admin Panel ──────────────── */}
        <Route path="/central-admin" element={
          <PortalGuard allowedPortals={['central_admin']}>
            <CentralAdminDashboard />
          </PortalGuard>
        } />
        <Route path="/central-admin/users" element={
          <PortalGuard allowedPortals={['central_admin']}>
            <CentralAdminUsers />
          </PortalGuard>
        } />
        <Route path="/central-admin/roles" element={
          <PortalGuard allowedPortals={['central_admin']}>
            <CentralAdminRoles />
          </PortalGuard>
        } />
        <Route path="/central-admin/ip-whitelist" element={
          <PortalGuard allowedPortals={['central_admin']}>
            <CentralAdminIPWhitelist />
          </PortalGuard>
        } />
        <Route path="/central-admin/trains" element={
          <PortalGuard allowedPortals={['central_admin']}>
            <CentralAdminTrains />
          </PortalGuard>
        } />
        <Route path="/central-admin/stations" element={
          <PortalGuard allowedPortals={['central_admin']}>
            <CentralAdminStations />
          </PortalGuard>
        } />
        <Route path="/central-admin/bookings" element={
          <PortalGuard allowedPortals={['central_admin']}>
            <CentralAdminBookings />
          </PortalGuard>
        } />
        <Route path="/central-admin/agents" element={
          <PortalGuard allowedPortals={['central_admin']}>
            <CentralAdminAgents />
          </PortalGuard>
        } />

        {/* ── Admin Panel ──────────────────────── */}
        <Route path="/admin/*" element={
          <PortalGuard allowedPortals={['central_admin', 'admin']}>
            <AdminDashboard />
          </PortalGuard>
        } />

        {/* ── Station Admin ─────────────────────── */}
        <Route path="/station-admin/*" element={
          <PortalGuard allowedPortals={['central_admin', 'admin', 'station_admin']}>
            <StationAdminDashboard />
          </PortalGuard>
        } />

        {/* ── Station Counter ───────────────────── */}
        <Route path="/station-counter" element={
          <PortalGuard allowedPortals={['central_admin', 'station_counter']}>
            <CounterDashboard />
          </PortalGuard>
        } />
        <Route path="/station-counter/booking" element={
          <PortalGuard allowedPortals={['central_admin', 'station_counter']}>
            <CounterBooking />
          </PortalGuard>
        } />
        <Route path="/station-counter/find" element={
          <PortalGuard allowedPortals={['central_admin', 'station_counter']}>
            <CounterFind />
          </PortalGuard>
        } />

        {/* ── TTE Panel ─────────────────────────── */}
        <Route path="/tte" element={
          <PortalGuard allowedPortals={['central_admin', 'tte']}>
            <TTEDashboard />
          </PortalGuard>
        } />
        <Route path="/tte/verify" element={
          <PortalGuard allowedPortals={['central_admin', 'tte']}>
            <TTEVerify />
          </PortalGuard>
        } />

        {/* ── Agent Portal ───────────────────────── */}
        <Route path="/agent" element={
          <PortalGuard allowedPortals={['central_admin', 'agent']}>
            <AgentDashboard />
          </PortalGuard>
        } />
        <Route path="/agent/booking" element={
          <PortalGuard allowedPortals={['central_admin', 'agent']}>
            <AgentBooking />
          </PortalGuard>
        } />

        {/* ── Vending Machine ────────────────────── */}
        <Route path="/vending" element={<VendingHome />} />
        <Route path="/vending/booking" element={<VendingBooking />} />

        <Route path="*" element={<Navigate to="/e-ticket" />} />
      </Routes>
    </Suspense>
  );
}
