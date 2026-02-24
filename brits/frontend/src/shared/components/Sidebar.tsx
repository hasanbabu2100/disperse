import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, Shield, Globe, Train, MapPin, Route,
  Calendar, DollarSign, Ticket, CreditCard, UserCheck, MonitorSmartphone,
  BarChart3, Settings, LogOut, ChevronDown, ChevronRight, Menu, X,
  CheckSquare, RefreshCw, Printer, BookOpen, ClipboardList
} from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { usePermission } from '../hooks/usePermission';
import type { MenuModule } from '../types';

interface NavItem {
  label: string;
  icon: React.ReactNode;
  path: string;
  module: MenuModule;
  children?: NavItem[];
}

function SidebarLink({ item, collapsed }: { item: NavItem; collapsed: boolean }) {
  const [open, setOpen] = useState(false);
  const canView = usePermission(item.module, 'view');
  if (!canView) return null;

  if (item.children) {
    return (
      <div>
        <button
          onClick={() => setOpen(!open)}
          className="sidebar-link sidebar-link-inactive w-full"
        >
          {item.icon}
          {!collapsed && (
            <>
              <span className="flex-1 text-left">{item.label}</span>
              {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </>
          )}
        </button>
        {open && !collapsed && (
          <div className="ml-6 mt-1 space-y-1">
            {item.children.map((child) => (
              <SidebarLink key={child.path} item={child} collapsed={collapsed} />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <NavLink
      to={item.path}
      className={({ isActive }) =>
        `sidebar-link ${isActive ? 'sidebar-link-active' : 'sidebar-link-inactive'}`
      }
      title={collapsed ? item.label : undefined}
    >
      {item.icon}
      {!collapsed && <span>{item.label}</span>}
    </NavLink>
  );
}

const CENTRAL_ADMIN_MENU: NavItem[] = [
  { label: 'Dashboard', icon: <LayoutDashboard size={18} />, path: '/central-admin', module: 'dashboard' },
  { label: 'Users', icon: <Users size={18} />, path: '/central-admin/users', module: 'user_management' },
  { label: 'Roles & Permissions', icon: <Shield size={18} />, path: '/central-admin/roles', module: 'role_management' },
  { label: 'IP Whitelist', icon: <Globe size={18} />, path: '/central-admin/ip-whitelist', module: 'ip_management' },
  { label: 'Trains', icon: <Train size={18} />, path: '/central-admin/trains', module: 'train_management' },
  { label: 'Stations', icon: <MapPin size={18} />, path: '/central-admin/stations', module: 'station_management' },
  { label: 'Routes', icon: <Route size={18} />, path: '/central-admin/routes', module: 'route_management' },
  { label: 'Schedules', icon: <Calendar size={18} />, path: '/central-admin/schedules', module: 'schedule_management' },
  { label: 'Fares', icon: <DollarSign size={18} />, path: '/central-admin/fares', module: 'fare_management' },
  { label: 'Bookings', icon: <Ticket size={18} />, path: '/central-admin/bookings', module: 'booking_management' },
  { label: 'Payments', icon: <CreditCard size={18} />, path: '/central-admin/payments', module: 'payment_management' },
  { label: 'Agents', icon: <UserCheck size={18} />, path: '/central-admin/agents', module: 'agent_management' },
  { label: 'Vending Machines', icon: <MonitorSmartphone size={18} />, path: '/central-admin/vending', module: 'vending_management' },
  {
    label: 'Reports', icon: <BarChart3 size={18} />, path: '#', module: 'report_revenue',
    children: [
      { label: 'Revenue', icon: <DollarSign size={16} />, path: '/central-admin/reports/revenue', module: 'report_revenue' },
      { label: 'Occupancy', icon: <BarChart3 size={16} />, path: '/central-admin/reports/occupancy', module: 'report_occupancy' },
      { label: 'Audit Log', icon: <ClipboardList size={16} />, path: '/central-admin/reports/audit', module: 'report_audit' },
    ]
  },
  { label: 'System Settings', icon: <Settings size={18} />, path: '/central-admin/settings', module: 'system_settings' },
  // Portal shortcuts (sub-portals)
  { label: 'TTE Portal', icon: <CheckSquare size={18} />, path: '/tte', module: 'tte_management' },
  { label: 'Counter Portal', icon: <Ticket size={18} />, path: '/station-counter', module: 'ticket_management' },
  { label: 'Agent Portal', icon: <UserCheck size={18} />, path: '/agent', module: 'agent_management' },
  { label: 'Vending Portal', icon: <MonitorSmartphone size={18} />, path: '/vending', module: 'vending_management' },
  { label: 'Station Admin', icon: <MapPin size={18} />, path: '/station-admin', module: 'station_operations' },
  { label: 'Admin Panel', icon: <Shield size={18} />, path: '/admin', module: 'user_management' },
];

const PORTAL_MENUS: Record<string, NavItem[]> = {
  tte: [
    { label: 'Dashboard', icon: <LayoutDashboard size={18} />, path: '/tte', module: 'dashboard' },
    { label: 'Verify Ticket', icon: <CheckSquare size={18} />, path: '/tte/verify', module: 'tte_verify' },
    { label: 'My Assignments', icon: <Calendar size={18} />, path: '/tte/assignments', module: 'tte_assign' },
    { label: 'Verification Log', icon: <ClipboardList size={18} />, path: '/tte/log', module: 'tte_verify' },
  ],
  station_counter: [
    { label: 'Dashboard', icon: <LayoutDashboard size={18} />, path: '/station-counter', module: 'dashboard' },
    { label: 'New Booking', icon: <Ticket size={18} />, path: '/station-counter/booking', module: 'counter_booking' },
    { label: 'Find Booking', icon: <BookOpen size={18} />, path: '/station-counter/find', module: 'counter_booking' },
    { label: 'Cancellations', icon: <RefreshCw size={18} />, path: '/station-counter/cancel', module: 'counter_cancellation' },
    { label: 'Reprint Ticket', icon: <Printer size={18} />, path: '/station-counter/reprint', module: 'counter_reprint' },
  ],
  agent: [
    { label: 'Dashboard', icon: <LayoutDashboard size={18} />, path: '/agent', module: 'dashboard' },
    { label: 'New Booking', icon: <Ticket size={18} />, path: '/agent/booking', module: 'agent_booking' },
    { label: 'Booking History', icon: <ClipboardList size={18} />, path: '/agent/history', module: 'agent_history' },
    { label: 'Commission', icon: <DollarSign size={18} />, path: '/agent/commission', module: 'agent_commission' },
  ],
  vending: [
    { label: 'Home', icon: <LayoutDashboard size={18} />, path: '/vending', module: 'vending_booking' },
    { label: 'Buy Ticket', icon: <Ticket size={18} />, path: '/vending/booking', module: 'vending_booking' },
  ],
  station_admin: [
    { label: 'Dashboard', icon: <LayoutDashboard size={18} />, path: '/station-admin', module: 'dashboard' },
    { label: 'Operations', icon: <Train size={18} />, path: '/station-admin/operations', module: 'station_operations' },
    { label: 'Users', icon: <Users size={18} />, path: '/station-admin/users', module: 'user_management' },
    { label: 'Reports', icon: <BarChart3 size={18} />, path: '/station-admin/reports', module: 'station_reports' },
  ],
  admin: [
    { label: 'Dashboard', icon: <LayoutDashboard size={18} />, path: '/admin', module: 'dashboard' },
    { label: 'Users', icon: <Users size={18} />, path: '/admin/users', module: 'user_management' },
    { label: 'Bookings', icon: <Ticket size={18} />, path: '/admin/bookings', module: 'booking_management' },
    { label: 'Reports', icon: <BarChart3 size={18} />, path: '/admin/reports', module: 'report_revenue' },
    { label: 'Trains', icon: <Train size={18} />, path: '/admin/trains', module: 'train_management' },
    { label: 'Schedules', icon: <Calendar size={18} />, path: '/admin/schedules', module: 'schedule_management' },
  ],
};

interface SidebarProps {
  portal?: string;
}

export function Sidebar({ portal }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const { user, logout, refreshToken } = useAuthStore();

  const menuItems = portal === 'central_admin'
    ? CENTRAL_ADMIN_MENU
    : PORTAL_MENUS[portal || user?.portal || ''] || [];

  const handleLogout = async () => {
    try {
      if (refreshToken) {
        const { authApi } = await import('../api/endpoints');
        await authApi.logout(refreshToken);
      }
    } catch { /* ignore */ }
    logout();
    navigate('/login');
  };

  const portalLabels: Record<string, string> = {
    central_admin: 'Central Admin',
    admin: 'Admin Panel',
    station_admin: 'Station Admin',
    station_counter: 'Counter Panel',
    tte: 'TTE Panel',
    vending: 'Vending Machine',
    agent: 'Agent Portal',
  };

  return (
    <aside
      className={`bg-brits-dark flex flex-col h-full transition-all duration-200 ${
        collapsed ? 'w-16' : 'w-64'
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/10">
        {!collapsed && (
          <div>
            <div className="text-white font-bold text-sm">BRITS</div>
            <div className="text-gray-400 text-xs">
              {portalLabels[portal || user?.portal || ''] || 'Portal'}
            </div>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="text-gray-400 hover:text-white p-1"
        >
          {collapsed ? <Menu size={20} /> : <X size={20} />}
        </button>
      </div>

      {/* User Info */}
      {!collapsed && user && (
        <div className="px-4 py-3 border-b border-white/10">
          <div className="text-white text-sm font-medium truncate">{user.full_name}</div>
          <div className="text-gray-400 text-xs truncate">{user.role_detail?.name || 'Superuser'}</div>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {menuItems.map((item) => (
          <SidebarLink key={item.path} item={item} collapsed={collapsed} />
        ))}
      </nav>

      {/* Logout */}
      <div className="p-3 border-t border-white/10">
        <button
          onClick={handleLogout}
          className="sidebar-link sidebar-link-inactive w-full"
        >
          <LogOut size={18} />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
}
