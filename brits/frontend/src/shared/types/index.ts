// ─────────────────────────────────────────────
// BRITS Shared Types
// ─────────────────────────────────────────────

export type Portal =
  | 'central_admin'
  | 'admin'
  | 'station_admin'
  | 'station_counter'
  | 'tte'
  | 'vending'
  | 'agent'
  | 'e_ticket';

export type MenuModule =
  | 'dashboard' | 'user_management' | 'role_management' | 'ip_management'
  | 'train_management' | 'station_management' | 'route_management'
  | 'schedule_management' | 'fare_management' | 'ticket_management'
  | 'booking_management' | 'cancellation_management' | 'payment_management'
  | 'agent_management' | 'vending_management' | 'tte_management'
  | 'report_revenue' | 'report_occupancy' | 'report_audit' | 'system_settings'
  | 'tte_verify' | 'tte_assign' | 'counter_booking' | 'counter_cancellation'
  | 'counter_reprint' | 'agent_booking' | 'agent_history' | 'agent_commission'
  | 'vending_booking' | 'station_reports' | 'station_operations';

export interface MenuPermission {
  view: boolean;
  create: boolean;
  edit: boolean;
  delete: boolean;
  export: boolean;
}

export interface User {
  id: string;
  username: string;
  email: string;
  full_name: string;
  phone: string;
  portal: Portal;
  role: string | null;
  role_detail?: Role;
  station: string | null;
  station_name?: string;
  is_active: boolean;
  last_login: string;
  menu_permissions: Record<MenuModule, MenuPermission>;
  force_password_change: boolean;
}

export interface Role {
  id: string;
  name: string;
  code: string;
  portal: Portal;
  portal_display: string;
  is_active: boolean;
  menu_permissions: RoleMenuPermission[];
  user_count: number;
}

export interface RoleMenuPermission {
  module: MenuModule;
  module_display: string;
  can_view: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_delete: boolean;
  can_export: boolean;
}

export interface Station {
  id: string;
  code: string;
  name: string;
  name_bn: string;
  division: string;
  district: string;
  has_counter: boolean;
  has_vending: boolean;
  is_active: boolean;
}

export interface Train {
  id: string;
  number: string;
  name: string;
  name_bn: string;
  train_type: string;
  train_type_display: string;
  origin_name: string;
  destination_name: string;
  days_of_operation: number[];
  is_active: boolean;
}

export interface Schedule {
  id: string;
  train: string;
  train_number: string;
  train_name: string;
  departure_date: string;
  departure_time: string;
  status: string;
  status_display: string;
  delay_minutes: number;
}

export interface Booking {
  id: string;
  pnr: string;
  passenger_name: string;
  passenger_phone: string;
  passenger_email: string;
  train_number: string;
  train_name: string;
  departure_date: string;
  departure_time: string;
  from_station_name: string;
  to_station_name: string;
  status: string;
  status_display: string;
  booking_source: string;
  booking_source_display: string;
  subtotal: number;
  total_amount: number;
  tickets: Ticket[];
  created_at: string;
}

export interface Ticket {
  id: string;
  ticket_number: string;
  passenger_name: string;
  passenger_type: string;
  coach_number: string;
  coach_class: string;
  seat_number: string;
  from_station_name: string;
  to_station_name: string;
  fare: number;
  status: string;
  status_display: string;
  tte_checked: boolean;
}

export interface IPWhitelist {
  id: string;
  ip_address: string;
  ip_type: string;
  ip_type_display: string;
  label: string;
  station: string | null;
  station_name?: string;
  is_active: boolean;
}

export interface AgentProfile {
  id: string;
  agent_code: string;
  business_name: string;
  contact_person: string;
  phone: string;
  commission_percent: number;
  current_balance: number;
  credit_limit: number;
  station_name?: string;
  is_active: boolean;
}

export interface TrainSearchResult {
  train_id: string;
  train_number: string;
  train_name: string;
  train_type: string;
  departure: string;
  arrival: string;
  from_station: { code: string; name: string };
  to_station: { code: string; name: string };
  fares: FareOption[];
  schedule_id: string | null;
  status: string;
}

export interface FareOption {
  coach_class: string;
  coach_class_display: string;
  base_fare: number;
  total_fare: number;
  available_seats: number;
  fare_id: string;
}

export interface SeatInfo {
  id: string;
  seat_number: string;
  berth_type: string;
  available: boolean;
}

export interface CoachSeats {
  coach_id: string;
  coach_number: string;
  coach_class: string;
  coach_class_display: string;
  total_seats: number;
  available_count: number;
  seats: SeatInfo[];
}
