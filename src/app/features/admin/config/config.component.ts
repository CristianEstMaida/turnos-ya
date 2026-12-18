import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BusinessService } from '../../../core/business.service';
import { AvailabilityRule, Business, Service } from '../../../core/models/booking.models';

@Component({
  selector: 'app-config',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <header class="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-4">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">Configuración del negocio</h1>
          <p class="text-sm text-gray-500">Datos del local, servicios disponibles y franjas horarias.</p>
        </div>

        <a
          routerLink="/admin/agenda"
          class="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Ir a la agenda
        </a>
      </header>

      @if (loading()) {
        <p class="text-sm text-gray-500">Cargando configuración...</p>
      } @else {
        <!-- 1. Datos del comercio -->
        <section class="space-y-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 class="text-base font-bold text-gray-900">1. Datos del comercio</h2>

          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label class="mb-1 block text-xs font-medium text-gray-700">Nombre del negocio *</label>
              <input
                type="text"
                [(ngModel)]="bizName"
                placeholder="Ej. Barbería El Noble"
                class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label class="mb-1 block text-xs font-medium text-gray-700">Enlace público (slug) *</label>
              <input
                type="text"
                [(ngModel)]="bizSlug"
                (ngModelChange)="bizSlug = normalizeSlug($event)"
                placeholder="ej. barberia-el-noble"
                class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
              @if (bizSlug) {
                <p class="mt-1 text-xs text-gray-500">URL: /{{ bizSlug }}</p>
              }
            </div>

            <div>
              <label class="mb-1 block text-xs font-medium text-gray-700">WhatsApp del comercio *</label>
              <input
                type="tel"
                [(ngModel)]="bizPhone"
                placeholder="Ej. 5491155667788"
                class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label class="mb-1 block text-xs font-medium text-gray-700">Rubro / Categoría</label>
              <input
                type="text"
                [(ngModel)]="bizCategory"
                placeholder="Ej. Barbería, Estética, Consultorio"
                class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div class="sm:col-span-2">
              <label class="mb-1 block text-xs font-medium text-gray-700">Dirección</label>
              <input
                type="text"
                [(ngModel)]="bizAddress"
                placeholder="Ej. Av. Mitre 1234, Avellaneda"
                class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <label class="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" [(ngModel)]="bizAutoConfirm" class="rounded border-gray-300" />
            Confirmar turnos automáticamente al reservar
          </label>

          @if (bizMessage()) {
            <p class="text-xs font-medium text-green-700">{{ bizMessage() }}</p>
          }
          @if (bizError()) {
            <p class="text-xs font-medium text-red-600">{{ bizError() }}</p>
          }

          <button
            type="button"
            [disabled]="savingBiz() || !bizName.trim() || !bizSlug.trim() || !bizPhone.trim()"
            (click)="saveBusiness()"
            class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {{ savingBiz() ? 'Guardando...' : 'Guardar negocio' }}
          </button>
        </section>

        @if (business()) {
          <!-- 2. Servicios -->
          <section class="space-y-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 class="text-base font-bold text-gray-900">2. Servicios</h2>

            <div class="grid gap-3 sm:grid-cols-4">
              <input
                type="text"
                [(ngModel)]="srvName"
                placeholder="Nombre del servicio"
                class="rounded-lg border border-gray-300 px-3 py-2 text-sm sm:col-span-2"
              />
              <input
                type="number"
                min="5"
                step="5"
                [(ngModel)]="srvDuration"
                placeholder="Duración (min)"
                class="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
              <input
                type="number"
                min="0"
                [(ngModel)]="srvPrice"
                placeholder="Precio opcional"
                class="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="button"
              [disabled]="!srvName.trim() || srvDuration <= 0"
              (click)="addService()"
              class="rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-50"
            >
              + Agregar servicio
            </button>

            <div class="divide-y divide-gray-100 border-t border-gray-100 pt-2">
              @for (srv of services(); track srv.id) {
                <div class="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <span class="font-medium text-gray-900">{{ srv.name }}</span>
                    <span class="ml-2 text-xs text-gray-500">
                      {{ srv.duration_minutes }} min
                      @if (srv.price != null) {
                        · \${{ srv.price }}
                      }
                    </span>
                  </div>

                  <button
                    type="button"
                    (click)="toggleService(srv)"
                    class="rounded-lg border px-2.5 py-1 text-xs font-medium"
                    [class.border-green-300]="srv.is_active"
                    [class.bg-green-50]="srv.is_active"
                    [class.text-green-800]="srv.is_active"
                    [class.border-gray-300]="!srv.is_active"
                    [class.text-gray-500]="!srv.is_active"
                  >
                    {{ srv.is_active ? 'Activo' : 'Inactivo' }}
                  </button>
                </div>
              }
            </div>
          </section>

          <!-- 3. Franjas horarias -->
          <section class="space-y-4 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 class="text-base font-bold text-gray-900">3. Horarios de atención</h2>

            <div class="grid gap-3 sm:grid-cols-4">
              <select
                [(ngModel)]="ruleDay"
                class="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
              >
                <option [ngValue]="1">Lunes</option>
                <option [ngValue]="2">Martes</option>
                <option [ngValue]="3">Miércoles</option>
                <option [ngValue]="4">Jueves</option>
                <option [ngValue]="5">Viernes</option>
                <option [ngValue]="6">Sábado</option>
                <option [ngValue]="0">Domingo</option>
              </select>

              <input
                type="time"
                [(ngModel)]="ruleStart"
                class="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />

              <input
                type="time"
                [(ngModel)]="ruleEnd"
                class="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />

              <button
                type="button"
                (click)="addRule()"
                class="rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800"
              >
                + Agregar franja
              </button>
            </div>

            @if (ruleError()) {
              <p class="text-xs font-medium text-red-600">{{ ruleError() }}</p>
            }

            <div class="divide-y divide-gray-100 border-t border-gray-100 pt-2">
              @for (rule of rules(); track rule.id) {
                <div class="flex items-center justify-between py-2 text-sm">
                  <span class="text-gray-800">
                    <strong>{{ dayLabel(rule.day_of_week) }}:</strong>
                    {{ rule.start_time.slice(0, 5) }} a {{ rule.end_time.slice(0, 5) }}
                  </span>
                  <button
                    type="button"
                    (click)="deleteRule(rule.id)"
                    class="text-xs font-medium text-red-600 hover:underline"
                  >
                    Quitar
                  </button>
                </div>
              }
            </div>
          </section>
        }
      }
    </div>
  `
})
export class ConfigComponent implements OnInit {
  private businessService = inject(BusinessService);

  loading = signal(true);
  business = signal<Business | null>(null);
  services = signal<Service[]>([]);
  rules = signal<AvailabilityRule[]>([]);

  bizName = '';
  bizSlug = '';
  bizPhone = '';
  bizCategory = '';
  bizAddress = '';
  bizAutoConfirm = false;
  savingBiz = signal(false);
  bizMessage = signal<string | null>(null);
  bizError = signal<string | null>(null);

  srvName = '';
  srvDuration = 30;
  srvPrice: number | null = null;

  ruleDay = 1;
  ruleStart = '09:00';
  ruleEnd = '18:00';
  ruleError = signal<string | null>(null);

  async ngOnInit() {
    try {
      const biz = await this.businessService.getMyBusiness();
      if (biz) {
        this.applyBusinessToForm(biz);
        await this.loadChildren(biz.id);
      }
    } finally {
      this.loading.set(false);
    }
  }

  private applyBusinessToForm(biz: Business) {
    this.business.set(biz);
    this.bizName = biz.name;
    this.bizSlug = biz.slug;
    this.bizPhone = biz.phone_whatsapp;
    this.bizCategory = biz.category ?? '';
    this.bizAddress = biz.address ?? '';
    this.bizAutoConfirm = biz.auto_confirm;
  }

  private async loadChildren(businessId: string) {
    const [srvs, rls] = await Promise.all([
      this.businessService.getServices(businessId),
      this.businessService.getAvailability(businessId)
    ]);
    this.services.set(srvs);
    this.rules.set(rls);
  }

  normalizeSlug(value: string): string {
    return value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  async saveBusiness() {
    this.savingBiz.set(true);
    this.bizMessage.set(null);
    this.bizError.set(null);

    try {
      const saved = await this.businessService.saveBusiness({
        id: this.business()?.id,
        name: this.bizName.trim(),
        slug: this.normalizeSlug(this.bizSlug),
        phone_whatsapp: this.bizPhone.trim(),
        category: this.bizCategory.trim() || null,
        address: this.bizAddress.trim() || null,
        auto_confirm: this.bizAutoConfirm
      });
      this.applyBusinessToForm(saved);
      if (!this.services().length && !this.rules().length) {
        await this.loadChildren(saved.id);
      }
      this.bizMessage.set('Configuración guardada.');
    } catch {
      this.bizError.set('No se pudo guardar. Revisá que el enlace (slug) no esté en uso.');
    } finally {
      this.savingBiz.set(false);
    }
  }

  async addService() {
    const biz = this.business();
    if (!biz || !this.srvName.trim()) return;

    const created = await this.businessService.createService({
      business_id: biz.id,
      name: this.srvName.trim(),
      duration_minutes: Number(this.srvDuration),
      price: this.srvPrice != null ? Number(this.srvPrice) : null,
      is_active: true
    });

    this.services.update((list) => [...list, created]);
    this.srvName = '';
    this.srvDuration = 30;
    this.srvPrice = null;
  }

  async toggleService(srv: Service) {
    const next = !srv.is_active;
    await this.businessService.toggleServiceActive(srv.id, next);
    this.services.update((list) =>
      list.map((item) => (item.id === srv.id ? { ...item, is_active: next } : item))
    );
  }

  async addRule() {
    const biz = this.business();
    if (!biz) return;

    if (this.ruleStart >= this.ruleEnd) {
      this.ruleError.set('La hora de cierre debe ser posterior a la de apertura.');
      return;
    }

    this.ruleError.set(null);
    const created = await this.businessService.addAvailabilityRule({
      business_id: biz.id,
      day_of_week: Number(this.ruleDay),
      start_time: `${this.ruleStart}:00`,
      end_time: `${this.ruleEnd}:00`
    });

    this.rules.update((list) => [...list, created]);
  }

  async deleteRule(id: string) {
    await this.businessService.deleteAvailabilityRule(id);
    this.rules.update((list) => list.filter((item) => item.id !== id));
  }

  dayLabel(day: number): string {
    const labels = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    return labels[day] ?? String(day);
  }
}