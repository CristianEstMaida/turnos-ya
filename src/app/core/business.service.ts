import { Injectable, inject } from '@angular/core';
import { SupabaseService } from './supabase.service';
import { AvailabilityRule, Business, Service } from './models/booking.models';

@Injectable({ providedIn: 'root' })
export class BusinessService {
  private supabase = inject(SupabaseService).client;

  // --- Negocio del usuario logueado ---
  async getMyBusiness(): Promise<Business | null> {
    const { data: { user } } = await this.supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await this.supabase
      .from('businesses')
      .select('*')
      .eq('owner_id', user.id)
      .maybeSingle();

    if (error) throw error;
    return data;
  }

  async saveBusiness(payload: Partial<Business> & { name: string; slug: string; phone_whatsapp: string }) {
    const { data: { user } } = await this.supabase.auth.getUser();
    if (!user) throw new Error('No hay sesión activa');

    if (payload.id) {
      const { data, error } = await this.supabase
        .from('businesses')
        .update({
          slug: payload.slug,
          name: payload.name,
          category: payload.category ?? null,
          phone_whatsapp: payload.phone_whatsapp,
          address: payload.address ?? null,
          auto_confirm: payload.auto_confirm ?? false,
          updated_at: new Date().toISOString()
        })
        .eq('id', payload.id)
        .select()
        .single();
      if (error) throw error;
      return data as Business;
    }

    const { data, error } = await this.supabase
      .from('businesses')
      .insert({
        owner_id: user.id,
        slug: payload.slug,
        name: payload.name,
        category: payload.category ?? null,
        phone_whatsapp: payload.phone_whatsapp,
        address: payload.address ?? null,
        auto_confirm: payload.auto_confirm ?? false
      })
      .select()
      .single();
    if (error) throw error;
    return data as Business;
  }

  // --- Servicios ---
  async getServices(businessId: string): Promise<Service[]> {
    const { data, error } = await this.supabase
      .from('services')
      .select('*')
      .eq('business_id', businessId)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return data ?? [];
  }

  async createService(service: Omit<Service, 'id'>) {
    const { data, error } = await this.supabase
      .from('services')
      .insert(service)
      .select()
      .single();
    if (error) throw error;
    return data as Service;
  }

  async toggleServiceActive(id: string, is_active: boolean) {
    const { error } = await this.supabase
      .from('services')
      .update({ is_active })
      .eq('id', id);
    if (error) throw error;
  }

  // --- Horarios de atención ---
  async getAvailability(businessId: string): Promise<AvailabilityRule[]> {
    const { data, error } = await this.supabase
      .from('availability_rules')
      .select('*')
      .eq('business_id', businessId)
      .order('day_of_week', { ascending: true })
      .order('start_time', { ascending: true });
    if (error) throw error;
    return data ?? [];
  }

  async addAvailabilityRule(rule: Omit<AvailabilityRule, 'id'>) {
    const { data, error } = await this.supabase
      .from('availability_rules')
      .insert(rule)
      .select()
      .single();
    if (error) throw error;
    return data as AvailabilityRule;
  }

  async deleteAvailabilityRule(id: string) {
    const { error } = await this.supabase
      .from('availability_rules')
      .delete()
      .eq('id', id);
    if (error) throw error;
  }
}