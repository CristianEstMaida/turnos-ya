import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AgendaService } from '../../../core/agenda.service';
import { AuthService } from '../../../core/auth.service';
import { BusinessService } from '../../../core/business.service';
import { Appointment, AppointmentStatus, Business } from '../../../core/models/booking.models';

@Component({
  selector: 'app-agenda',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <!-- Encabezado y navegación -->
      <header class="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-4">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">Agenda diaria</h1>
          @if (business()) {
            <p class="text-sm text-gray-500">
              {{ business()!.name }} · Link público:
              <a
                [routerLink]="['/', business()!.slug]"
                class="font-medium text-blue-600 underline"
              >
                /{{ business()!.slug }}
              </a>
            </p>
          }
        </div>

        <div class="flex items-center gap-2">
          <a
            routerLink="/admin/config"
            class="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Configuración
          </a>
          <button
            type="button"
            (click)="logout()"
            class="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
          >
            Salir
          </button>
        </div>
      </header>

      @if (loadingBusiness()) {
        <p class="text-sm text-gray-500">Cargando negocio...</p>
      } @else if (!business()) {
        <div class="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Todavía no configuraste tu comercio. Entrá a
          <a routerLink="/admin/config" class="font-semibold underline">Configuración</a>
          para crearlo.
        </div>
      } @else {
        <!-- Selector de fecha y botón para turno manual / bloqueo -->
        <section class="flex flex-wrap items-end justify-between gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div>
            <label for="agenda-date" class="mb-1 block text-xs font-semibold text-gray-700">
              Fecha de la agenda
            </label>
            <input
              id="agenda-date"
              type="date"
              [ngModel]="selectedDate()"
              (ngModelChange)="onDateChange($event)"
              class="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900"
            />
          </div>

          <button
            type="button"
            (click)="showManualForm.set(!showManualForm())"
            class="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            {{ showManualForm() ? 'Cerrar formulario' : '+ Turno manual / Bloqueo' }}
          </button>
        </section>

        <!-- Formulario rápido de turno manual o bloqueo -->
        @if (showManualForm()) {
          <section class="space-y-4 rounded-xl border border-blue-100 bg-blue-50/40 p-4">
            <h2 class="text-sm font-bold text-gray-900">Agregar turno manual o bloqueo horario</h2>

            <div class="grid gap-3 sm:grid-cols-3">
              <div>
                <label class="mb-1 block text-xs font-medium text-gray-700">Tipo</label>
                <select
                  [(ngModel)]="manualType"
                  class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="confirmed">Turno confirmado</option>
                  <option value="blocked">Bloqueo de horario</option>
                </select>
              </div>

              <div>
                <label class="mb-1 block text-xs font-medium text-gray-700">Desde (HH:mm)</label>
                <input
                  type="time"
                  [(ngModel)]="manualStart"
                  class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label class="mb-1 block text-xs font-medium text-gray-700">Hasta (HH:mm)</label>
                <input
                  type="time"
                  [(ngModel)]="manualEnd"
                  class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                />
              </div>
            </div>

            @if (manualType === 'confirmed') {
              <div class="grid gap-3 sm:grid-cols-2">
                <div>
                  <label class="mb-1 block text-xs font-medium text-gray-700">Nombre cliente</label>
                  <input
                    type="text"
                    [(ngModel)]="manualClientName"
                    placeholder="Ej. Martín Gómez"
                    class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label class="mb-1 block text-xs font-medium text-gray-700">Teléfono / WhatsApp</label>
                  <input
                    type="tel"
                    [(ngModel)]="manualClientPhone"
                    placeholder="Ej. 1144332211"
                    class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                  />
                </div>
              </div>
            }

            <div>
              <label class="mb-1 block text-xs font-medium text-gray-700">Nota (opcional)</label>
              <input
                type="text"
                [(ngModel)]="manualNotes"
                placeholder="Ej. Almuerzo, trámite o seña por mostrador"
                class="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
              />
            </div>

            @if (manualError()) {
              <p class="text-xs font-medium text-red-600">{{ manualError() }}</p>
            }

            <div class="flex justify-end">
              <button
                type="button"
                [disabled]="savingManual()"
                (click)="saveManualEntry()"
                class="rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-50"
              >
                {{ savingManual() ? 'Guardando...' : 'Guardar en agenda' }}
              </button>
            </div>
          </section>
        }

        <!-- Listado de turnos del día -->
        <section class="space-y-3">
          @if (loadingAppointments()) {
            <p class="text-sm text-gray-500">Cargando turnos del día...</p>
          } @else if (appointments().length === 0) {
            <div class="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">
              No hay turnos ni bloqueos registrados para el {{ selectedDate() }}.
            </div>
          } @else {
            @for (appt of appointments(); track appt.id) {
              <article
                class="flex flex-col justify-between gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center"
                [class.opacity-60]="appt.status === 'cancelled'"
              >
                <div class="space-y-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="text-base font-bold text-gray-900">
                      {{ appt.start_time.slice(0, 5) }} - {{ appt.end_time.slice(0, 5) }}
                    </span>
                    <span
                      class="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                      [class]="statusBadgeClass(appt.status)"
                    >
                      {{ statusLabel(appt.status) }}
                    </span>
                  </div>

                  <p class="text-sm font-medium text-gray-800">
                    {{ appt.client_name }}
                    @if (appt.client_phone && appt.client_phone !== '-') {
                      <span class="font-normal text-gray-500">· {{ appt.client_phone }}</span>
                    }
                  </p>

                  @if (appt.notes) {
                    <p class="text-xs text-gray-500">Nota: {{ appt.notes }}</p>
                  }
                </div>

                <div class="flex flex-wrap items-center gap-2">
                  @if (appt.status === 'pending') {
                    <button
                      type="button"
                      (click)="changeStatus(appt.id, 'confirmed')"
                      class="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700"
                    >
                      Confirmar
                    </button>
                  }

                  @if (appt.status === 'confirmed' || appt.status === 'pending') {
                    <button
                      type="button"
                      (click)="changeStatus(appt.id, 'completed')"
                      class="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      Atendido
                    </button>
                  }

                  @if (appt.status !== 'cancelled' && appt.status !== 'blocked') {
                    <button
                      type="button"
                      (click)="changeStatus(appt.id, 'cancelled')"
                      class="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                    >
                      Cancelar
                    </button>
                  }

                  @if (appt.client_phone && appt.client_phone !== '-') {
                    <a
                      [href]="clientWhatsAppUrl(appt)"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="rounded-lg border border-green-300 bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-800 hover:bg-green-100"
                    >
                      WhatsApp
                    </a>
                  }

                  <button
                    type="button"
                    (click)="removeAppointment(appt.id)"
                    class="rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                    title="Eliminar registro"
                  >
                    Borrar
                  </button>
                </div>
              </article>
            }
          }
        </section>
      }
    </div>
  `
})
export class AgendaComponent implements OnInit {
  private businessService = inject(BusinessService);
  private agendaService = inject(AgendaService);
  private authService = inject(AuthService);
  private router = inject(Router);

  business = signal<Business | null>(null);
  loadingBusiness = signal(true);

  selectedDate = signal<string>(this.getTodayIso());
  appointments = signal<Appointment[]>([]);
  loadingAppointments = signal(false);

  showManualForm = signal(false);
  manualType: 'confirmed' | 'blocked' = 'confirmed';
  manualStart = '10:00';
  manualEnd = '10:30';
  manualClientName = '';
  manualClientPhone = '';
  manualNotes = '';
  savingManual = signal(false);
  manualError = signal<string | null>(null);

  async ngOnInit() {
    try {
      const biz = await this.businessService.getMyBusiness();
      this.business.set(biz);
      if (biz) {
        await this.loadAppointments();
      }
    } finally {
      this.loadingBusiness.set(false);
    }
  }

  async onDateChange(dateIso: string) {
    this.selectedDate.set(dateIso);
    await this.loadAppointments();
  }

  async loadAppointments() {
    const biz = this.business();
    const dateIso = this.selectedDate();
    if (!biz || !dateIso) return;

    this.loadingAppointments.set(true);
    try {
      const rows = await this.agendaService.getAppointmentsByDate(biz.id, dateIso);
      this.appointments.set(rows);
    } finally {
      this.loadingAppointments.set(false);
    }
  }

  async changeStatus(id: string, status: AppointmentStatus) {
    await this.agendaService.updateStatus(id, status);
    await this.loadAppointments();
  }

  async removeAppointment(id: string) {
    await this.agendaService.deleteAppointment(id);
    this.appointments.update((list) => list.filter((item) => item.id !== id));
  }

  async saveManualEntry() {
    const biz = this.business();
    if (!biz) return;

    if (this.manualStart >= this.manualEnd) {
      this.manualError.set('La hora de fin debe ser posterior a la hora de inicio.');
      return;
    }

    this.savingManual.set(true);
    this.manualError.set(null);

    try {
      await this.agendaService.createManualOrBlock({
        businessId: biz.id,
        dateIso: this.selectedDate(),
        startTimeHhMm: this.manualStart,
        endTimeHhMm: this.manualEnd,
        status: this.manualType,
        clientName: this.manualClientName,
        clientPhone: this.manualClientPhone,
        notes: this.manualNotes
      });

      this.manualClientName = '';
      this.manualClientPhone = '';
      this.manualNotes = '';
      this.showManualForm.set(false);
      await this.loadAppointments();
    } catch {
      this.manualError.set('No se pudo guardar el registro.');
    } finally {
      this.savingManual.set(false);
    }
  }

  clientWhatsAppUrl(appt: Appointment): string {
    const digits = appt.client_phone.replace(/\D/g, '');
    const text = encodeURIComponent(
      `Hola ${appt.client_name}, te escribimos por tu turno del ${appt.date} a las ${appt.start_time.slice(0, 5)}.`
    );
    return `https://wa.me/${digits}?text=${text}`;
  }

  statusLabel(status: AppointmentStatus): string {
    const map: Record<AppointmentStatus, string> = {
      pending: 'Pendiente',
      confirmed: 'Confirmado',
      completed: 'Atendido',
      cancelled: 'Cancelado',
      blocked: 'Bloqueado'
    };
    return map[status] ?? status;
  }

  statusBadgeClass(status: AppointmentStatus): string {
    const map: Record<AppointmentStatus, string> = {
      pending: 'bg-amber-100 text-amber-800',
      confirmed: 'bg-green-100 text-green-800',
      completed: 'bg-blue-100 text-blue-800',
      cancelled: 'bg-gray-200 text-gray-600',
      blocked: 'bg-purple-100 text-purple-800'
    };
    return map[status] ?? 'bg-gray-100 text-gray-800';
  }

  async logout() {
    await this.authService.signOut();
    await this.router.navigate(['/admin/login']);
  }

  private getTodayIso(): string {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }
}