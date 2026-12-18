export interface Business {
  id: string;
  owner_id: string;
  slug: string;
  name: string;
  category?: string | null;
  phone_whatsapp: string;
  address?: string | null;
  auto_confirm: boolean;
}

export interface Service {
  id: string;
  business_id: string;
  name: string;
  duration_minutes: number;
  price?: number | null;
  is_active: boolean;
}

export interface AvailabilityRule {
  id: string;
  business_id: string;
  day_of_week: number; // 0 = Dom, 1 = Lun, ..., 6 = Sáb
  start_time: string;  // '09:00:00'
  end_time: string;    // '18:00:00'
}

export interface OccupiedSlot {
  start_time: string;
  end_time: string;
  status: string;
}

export type AppointmentStatus =
  | 'pending'
  | 'confirmed'
  | 'completed'
  | 'cancelled'
  | 'blocked';

export interface Appointment {
  id: string;
  business_id: string;
  service_id?: string | null;
  date: string;       // 'YYYY-MM-DD'
  start_time: string; // 'HH:mm:ss'
  end_time: string;   // 'HH:mm:ss'
  client_name: string;
  client_phone: string;
  status: AppointmentStatus;
  notes?: string | null;
}