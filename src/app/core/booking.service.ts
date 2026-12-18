import { Injectable, inject } from '@angular/core';
import { SupabaseService } from './supabase.service';
import {
  Appointment,
  AvailabilityRule,
  Business,
  OccupiedSlot,
  Service
} from './models/booking.models';

export interface PublicBusinessData {
  business: Business;
  services: Service[];
  rules: AvailabilityRule[];
}

@Injectable({ providedIn: 'root' })
export class BookingService {
  private supabase = inject(SupabaseService).client;

  async getPublicBusinessBySlug(slug: string): Promise<PublicBusinessData | null> {
    const { data: business, error: bizError } = await this.supabase
      .from('businesses')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();

    if (bizError) throw bizError;
    if (!business) return null;

    const [servicesRes, rulesRes] = await Promise.all([
      this.supabase
        .from('services')
        .select('*')
        .eq('business_id', business.id)
        .eq('is_active', true)
        .order('name', { ascending: true }),
      this.supabase
        .from('availability_rules')
        .select('*')
        .eq('business_id', business.id)
        .order('start_time', { ascending: true })
    ]);

    if (servicesRes.error) throw servicesRes.error;
    if (rulesRes.error) throw rulesRes.error;

    return {
      business: business as Business,
      services: (servicesRes.data ?? []) as Service[],
      rules: (rulesRes.data ?? []) as AvailabilityRule[]
    };
  }

  async getOccupiedSlots(businessId: string, dateIso: string): Promise<OccupiedSlot[]> {
    const { data, error } = await this.supabase.rpc('get_occupied_slots', {
      p_business_id: businessId,
      p_date: dateIso
    });
    if (error) throw error;
    return (data ?? []) as OccupiedSlot[];
  }

  /**
   * Calcula horarios de inicio disponibles ('HH:mm') para una fecha ('YYYY-MM-DD')
   * y duración de servicio en minutos.
   */
  getAvailableStartTimes(params: {
    dateIso: string;
    durationMinutes: number;
    stepMinutes?: number;
    rules: AvailabilityRule[];
    occupied: OccupiedSlot[];
  }): string[] {
    const { dateIso, durationMinutes, rules, occupied } = params;
    const step = params.stepMinutes ?? 15;

    const [year, month, day] = dateIso.split('-').map(Number);
    const dayOfWeek = new Date(year, month - 1, day).getDay(); // 0 = Dom ... 6 = Sáb

    const dayRules = rules.filter((r) => r.day_of_week === dayOfWeek);
    if (!dayRules.length) return [];

    const busyRanges = occupied.map((o) => ({
      start: this.timeToMinutes(o.start_time),
      end: this.timeToMinutes(o.end_time)
    }));

    const slots: string[] = [];

    for (const rule of dayRules) {
      const ruleStart = this.timeToMinutes(rule.start_time);
      const ruleEnd = this.timeToMinutes(rule.end_time);

      for (let cursor = ruleStart; cursor + durationMinutes <= ruleEnd; cursor += step) {
        const slotStart = cursor;
        const slotEnd = cursor + durationMinutes;

        // Hay superposición si slotStart < busy.end y slotEnd > busy.start
        const overlaps = busyRanges.some(
          (b) => slotStart < b.end && slotEnd > b.start
        );

        if (!overlaps) {
          slots.push(this.minutesToHhMm(slotStart));
        }
      }
    }

    return slots;
  }

  async createAppointment(input: {
    business: Business;
    service: Service;
    dateIso: string;
    startTimeHhMm: string; // '10:30'
    clientName: string;
    clientPhone: string;
    notes?: string;
  }): Promise<Appointment> {
    const startMin = this.timeToMinutes(input.startTimeHhMm);
    const endMin = startMin + input.service.duration_minutes;
    const status = input.business.auto_confirm ? 'confirmed' : 'pending';

    const { data, error } = await this.supabase
      .from('appointments')
      .insert({
        business_id: input.business.id,
        service_id: input.service.id,
        date: input.dateIso,
        start_time: `${input.startTimeHhMm}:00`,
        end_time: `${this.minutesToHhMm(endMin)}:00`,
        client_name: input.clientName.trim(),
        client_phone: input.clientPhone.trim(),
        status,
        notes: input.notes?.trim() || null
      })
      .select()
      .single();

    if (error) throw error;
    return data as Appointment;
  }

  buildWhatsAppUrl(phoneRaw: string, message: string): string {
    const digits = phoneRaw.replace(/\D/g, '');
    return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
  }

  private timeToMinutes(timeStr: string): number {
    const [hh, mm] = timeStr.split(':').map(Number);
    return hh * 60 + mm;
  }

  private minutesToHhMm(totalMinutes: number): string {
    const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
    const mm = String(totalMinutes % 60).padStart(2, '0');
    return `${hh}:${mm}`;
  }
}