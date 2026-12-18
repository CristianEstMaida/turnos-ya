import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { BookingService, PublicBusinessData } from '../../core/booking.service';
import { Appointment, Service } from '../../core/models/booking.models';

@Component({
  selector: 'app-booking',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="mx-auto max-w-xl p-4 sm:p-6">
      @if (loading()) {
        <p class="text-sm text-gray-500">Cargando agenda...</p>
      } @else if (errorMsg()) {
        <div class="rounded border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {{ errorMsg() }}
        </div>
      } @else if (createdAppointment() && data()) {
        <!-- Pantalla de confirmación -->
        <div class="space-y-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div class="inline-block rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-800">
            {{ createdAppointment()!.status === 'confirmed' ? 'Turno confirmado' : 'Solicitud enviada' }}
          </div>

          <h1 class="text-xl font-semibold text-gray-900">
            {{ data()!.business.name }}
          </h1>

          <div class="space-y-1 text-sm text-gray-700">
            <p><strong>Servicio:</strong> {{ selectedService()?.name }}</p>
            <p><strong>Fecha:</strong> {{ createdAppointment()!.date }}</p>
            <p><strong>Hora:</strong> {{ createdAppointment()!.start_time.slice(0, 5) }}</p>
            @if (data()!.business.address) {
              <p><strong>Dirección:</strong> {{ data()!.business.address }}</p>
            }
          </div>

          <div class="flex flex-col gap-2 pt-2 sm:flex-row">
            <a
              [href]="whatsappConfirmationUrl()"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center justify-center rounded-lg bg-green-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-green-700"
            >
              Enviar aviso por WhatsApp
            </a>

            <button
              type="button"
              (click)="resetBooking()"
              class="inline-flex items-center justify-center rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              Reservar otro turno
            </button>
          </div>
        </div>
      } @else if (data()) {
        <!-- Flujo de reserva -->
        <div class="space-y-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <header class="border-b border-gray-100 pb-4">
            <h1 class="text-2xl font-bold text-gray-900">{{ data()!.business.name }}</h1>
            @if (data()!.business.category) {
              <p class="text-sm text-gray-500">{{ data()!.business.category }}</p>
            }
            @if (data()!.business.address) {
              <p class="mt-1 text-xs text-gray-500">{{ data()!.business.address }}</p>
            }
          </header>

          <!-- Paso 1: Servicio -->
          <section class="space-y-2">
            <h2 class="text-sm font-semibold text-gray-800">1. Elegí un servicio</h2>
            <div class="grid gap-2 sm:grid-cols-2">
              @for (srv of data()!.services; track srv.id) {
                <button
                  type="button"
                  (click)="onSelectService(srv)"
                  class="rounded-lg border p-3 text-left transition"
                  [class.border-blue-600]="selectedService()?.id === srv.id"
                  [class.bg-blue-50]="selectedService()?.id === srv.id"
                  [class.border-gray-200]="selectedService()?.id !== srv.id"
                >
                  <div class="font-medium text-gray-900">{{ srv.name }}</div>
                  <div class="mt-1 text-xs text-gray-600">
                    {{ srv.duration_minutes }} min
                    @if (srv.price != null) {
                      · \${{ srv.price }}
                    }
                  </div>
                </button>
              }
            </div>
          </section>

          <!-- Paso 2: Fecha y Horario -->
          <section class="space-y-3">
            <h2 class="text-sm font-semibold text-gray-800">2. Elegí día y horario</h2>

            <input
              type="date"
              [ngModel]="selectedDate()"
              (ngModelChange)="onDateChange($event)"
              class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900"
            />

            @if (loadingSlots()) {
              <p class="text-xs text-gray-500">Buscando horarios disponibles...</p>
            } @else if (!selectedService()) {
              <p class="text-xs text-gray-500">Seleccioná un servicio para ver los horarios.</p>
            } @else if (availableSlots().length === 0) {
              <p class="text-xs text-amber-700">No hay horarios disponibles para ese día y servicio.</p>
            } @else {
              <div class="flex flex-wrap gap-2">
                @for (slot of availableSlots(); track slot) {
                  <button
                    type="button"
                    (click)="selectedSlot.set(slot)"
                    class="rounded-lg border px-3 py-1.5 text-sm font-medium transition"
                    [class.border-blue-600]="selectedSlot() === slot"
                    [class.bg-blue-600]="selectedSlot() === slot"
                    [class.text-white]="selectedSlot() === slot"
                    [class.border-gray-300]="selectedSlot() !== slot"
                    [class.text-gray-800]="selectedSlot() !== slot"
                  >
                    {{ slot }}
                  </button>
                }
              </div>
            }
          </section>

          <!-- Paso 3: Datos del cliente -->
          @if (selectedService() && selectedSlot()) {
            <section class="space-y-3 border-t border-gray-100 pt-4">
              <h2 class="text-sm font-semibold text-gray-800">3. Tus datos</h2>

              <div>
                <label class="mb-1 block text-xs font-medium text-gray-700">Nombre y apellido *</label>
                <input
                  type="text"
                  [(ngModel)]="clientName"
                  placeholder="Ej. Lucas Peralta"
                  class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label class="mb-1 block text-xs font-medium text-gray-700">WhatsApp *</label>
                <input
                  type="tel"
                  [(ngModel)]="clientPhone"
                  placeholder="Ej. 1155667788"
                  class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label class="mb-1 block text-xs font-medium text-gray-700">Nota opcional</label>
                <input
                  type="text"
                  [(ngModel)]="notes"
                  placeholder="Algún detalle o preferencia"
                  class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>

              @if (submitError()) {
                <p class="text-xs text-red-600">{{ submitError() }}</p>
              }

              <button
                type="button"
                [disabled]="submitting() || !clientName.trim() || !clientPhone.trim()"
                (click)="confirmBooking()"
                class="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {{ submitting() ? 'Confirmando...' : 'Confirmar turno' }}
              </button>
            </section>
          }
        </div>
      }
    </div>
  `
})
export class BookingComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private bookingService = inject(BookingService);

  data = signal<PublicBusinessData | null>(null);
  loading = signal(true);
  errorMsg = signal<string | null>(null);

  selectedService = signal<Service | null>(null);
  selectedDate = signal<string>(this.getTodayIso());
  availableSlots = signal<string[]>([]);
  loadingSlots = signal(false);
  selectedSlot = signal<string | null>(null);

  clientName = '';
  clientPhone = '';
  notes = '';
  submitting = signal(false);
  submitError = signal<string | null>(null);
  createdAppointment = signal<Appointment | null>(null);

  whatsappConfirmationUrl = computed(() => {
    const biz = this.data()?.business;
    const appt = this.createdAppointment();
    const srv = this.selectedService();
    if (!biz || !appt) return '#';

    const msg =
      `Hola ${biz.name}, reservé un turno:\n` +
      `• Servicio: ${srv?.name ?? 'Servicio'}\n` +
      `• Fecha: ${appt.date}\n` +
      `• Hora: ${appt.start_time.slice(0, 5)}\n` +
      `• Nombre: ${appt.client_name}`;

    return this.bookingService.buildWhatsAppUrl(biz.phone_whatsapp, msg);
  });

  async ngOnInit() {
    const slug = this.route.snapshot.paramMap.get('slug');
    if (!slug) {
      this.errorMsg.set('Enlace de agenda no válido.');
      this.loading.set(false);
      return;
    }

    try {
      const res = await this.bookingService.getPublicBusinessBySlug(slug);
      if (!res) {
        this.errorMsg.set('No encontramos un comercio con ese enlace.');
      } else {
        this.data.set(res);
        if (res.services.length > 0) {
          this.selectedService.set(res.services[0]);
          await this.refreshSlots();
        }
      }
    } catch {
      this.errorMsg.set('Ocurrió un error al cargar la agenda.');
    } finally {
      this.loading.set(false);
    }
  }

  async onSelectService(srv: Service) {
    this.selectedService.set(srv);
    this.selectedSlot.set(null);
    await this.refreshSlots();
  }

  async onDateChange(dateIso: string) {
    this.selectedDate.set(dateIso);
    this.selectedSlot.set(null);
    await this.refreshSlots();
  }

  async refreshSlots() {
    const current = this.data();
    const srv = this.selectedService();
    const dateIso = this.selectedDate();

    if (!current || !srv || !dateIso) {
      this.availableSlots.set([]);
      return;
    }

    this.loadingSlots.set(true);
    try {
      const occupied = await this.bookingService.getOccupiedSlots(
        current.business.id,
        dateIso
      );
      const slots = this.bookingService.getAvailableStartTimes({
        dateIso,
        durationMinutes: srv.duration_minutes,
        stepMinutes: 15,
        rules: current.rules,
        occupied
      });
      this.availableSlots.set(slots);
    } finally {
      this.loadingSlots.set(false);
    }
  }

  async confirmBooking() {
    const current = this.data();
    const srv = this.selectedService();
    const slot = this.selectedSlot();
    if (!current || !srv || !slot) return;

    this.submitting.set(true);
    this.submitError.set(null);

    try {
      const appt = await this.bookingService.createAppointment({
        business: current.business,
        service: srv,
        dateIso: this.selectedDate(),
        startTimeHhMm: slot,
        clientName: this.clientName,
        clientPhone: this.clientPhone,
        notes: this.notes
      });
      this.createdAppointment.set(appt);
    } catch {
      this.submitError.set('No se pudo registrar el turno. Intentá nuevamente.');
    } finally {
      this.submitting.set(false);
    }
  }

  async resetBooking() {
    this.createdAppointment.set(null);
    this.selectedSlot.set(null);
    this.clientName = '';
    this.clientPhone = '';
    this.notes = '';
    await this.refreshSlots();
  }

  private getTodayIso(): string {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd}`;
  }
}