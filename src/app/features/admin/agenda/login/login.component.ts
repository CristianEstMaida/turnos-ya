import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="mx-auto flex min-h-[70vh] max-w-md items-center p-4">
      <form
        (ngSubmit)="onSubmit()"
        class="w-full space-y-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
      >
        <div>
          <h1 class="text-xl font-bold text-gray-900">Panel del comercio</h1>
          <p class="text-xs text-gray-500">Ingresá con tu cuenta para gestionar turnos y horarios.</p>
        </div>

        <div>
          <label for="email" class="mb-1 block text-xs font-medium text-gray-700">Correo electrónico</label>
          <input
            id="email"
            type="email"
            name="email"
            required
            [(ngModel)]="email"
            placeholder="dueno@negocio.com"
            class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900"
          />
        </div>

        <div>
          <label for="password" class="mb-1 block text-xs font-medium text-gray-700">Contraseña</label>
          <input
            id="password"
            type="password"
            name="password"
            required
            [(ngModel)]="password"
            placeholder="••••••••"
            class="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900"
          />
        </div>

        @if (errorMsg()) {
          <p class="text-xs font-medium text-red-600">{{ errorMsg() }}</p>
        }

        <button
          type="submit"
          [disabled]="loading()"
          class="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {{ loading() ? 'Ingresando...' : 'Iniciar sesión' }}
        </button>
      </form>
    </div>
  `
})
export class LoginComponent {
  private authService = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';
  loading = signal(false);
  errorMsg = signal<string | null>(null);

  async onSubmit() {
    if (!this.email.trim() || !this.password) return;

    this.loading.set(true);
    this.errorMsg.set(null);

    try {
      await this.authService.signIn(this.email.trim(), this.password);
      await this.router.navigate(['/admin/agenda']);
    } catch {
      this.errorMsg.set('Credenciales inválidas o error al iniciar sesión.');
    } finally {
      this.loading.set(false);
    }
  }
}