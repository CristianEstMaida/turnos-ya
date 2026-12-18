# Turnos Ya

Agenda web simple de turnos y reservas para comercios y servicios independientes. Permite compartir un enlace público (`/negocio`) para que los clientes reserven sin registrarse y gestionar la agenda diaria desde un panel simple (`/admin/agenda`).

## Alcance del MVP (v1)

### ✅ Qué entra en la v1
* **Auth y negocio:** Login del comercio (1 solo rol administrador), configuración de datos básicos (`slug`, nombre, WhatsApp, dirección) y confirmación manual o automática.
* **Catálogo y horarios:** ABM de servicios (nombre, duración en minutos, precio referencial) y franjas horarias de atención por día.
* **Reserva pública (`/negocio`):** Selección de servicio, día y horario disponible (calculado automáticamente), formulario simple (nombre + WhatsApp, sin registro) y pantalla de confirmación con enlace a WhatsApp (`wa.me/`) y cancelación.
* **Agenda diaria (`/admin/agenda`):** Lista de turnos por día, cambio de estado (*confirmar, cancelar, atendido*), bloqueo manual de horarios y alta rápida de turnos tomados por mostrador/privado.

### ❌ Qué queda fuera de la v1
* Pagos online y señas integradas.
* Recordatorios automáticos por WhatsApp API pago.
* Múltiples sucursales o comisiones por empleado.
* App móvil nativa (la web se hace 100% responsive).

## Stack tecnológico

* **Base de datos y Auth:** Supabase (PostgreSQL + Auth)
* **Frontend:** `[React / Angular]` *(reemplazar por el que elijas)*
* **Deploy:** Vercel

## Estructura inicial

```text
├── supabase/
│   └── schema.sql      # Tablas: businesses, services, availability_rules, appointments
├── src/
└── README.md
