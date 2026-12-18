import { Injectable, inject } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { Appointment, AppointmentStatus } from './models/booking.models';

@Injectable({ providedIn: 'root' })
export class AgendaService {
  private supabase = inject(SupabaseService).client;

  async getAppointmentsByDate(businessId: string, dateIso: string): Promise<Appointment[]> {
    const { data, error } = await this.supabase
      .from('appointments')
      .select('*')
      .eq('business_id', businessId)
      .eq('date', dateIso)
      .order('start_time', { ascending: true });

    if (error) throw error;
    return (data ?? []) as Appointment[];
  }

  async updateStatus(appointmentId: string, status: AppointmentStatus): Promise<void> {
    const { error } = await this.supabase
      .from('appointments')
      .update({ status })
      .eq('id', appointmentId);

    if (error) throw error;
  }

  async createManualOrBlock(params: {
    businessId: string;
    dateIso: string;
    startTimeHhMm: string;
    endTimeHhMm: string;
    status: 'confirmed' | 'blocked';
    clientName?: string;
    clientPhone?: string;
    notes?: string;
  }): Promise<Appointment> {
    const isBlock = params.status === 'blocked';

    const { data, error } = await this.supabase
      .from('appointments')
      .insert({
        business_id: params.businessId,
        service_id: null,
        date: params.dateIso,
        start_time: `${params.startTimeHhMm}:00`,
        end_time: `${params.endTimeHhMm}:00`,
        client_name: isBlock ? 'Bloqueo manual' : (params.clientName?.trim() || 'Turno presencial'),
        client_phone: isBlock ? '-' : (params.clientPhone?.trim() || '-'),
        status: params.status,
        notes: params.notes?.trim() || null
      })
      .select()
      .single();

    if (error) throw error;
    return data as Appointment;
  }

  async deleteAppointment(appointmentId: string): Promise<void> {
    const { error } = await this.supabase
      .from('appointments')
      .delete()
      .eq('id', appointmentId);

    if (error) throw error;
  }
}