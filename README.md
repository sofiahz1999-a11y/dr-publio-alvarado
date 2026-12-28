# App Consultorio — Dr. Publio Alvarado (Ginecólogo Obstetra)

Aplicación web móvil (PWA) diseñada para el consultorio del **Dr. Publio Alvarado**, Médico Cirujano egresado de la UCLA y Especialista en Gineco-Obstetricia de la Universidad de Carabobo (**Centro Profesional Arca, 2do Piso — Barquisimeto, Edo. Lara**).

## Funcionalidades

- **Portal de Pacientes**:
  - **Mi Ciclo**: calendario menstrual interactivo con días de período, estimación de ventana fértil y ovulación, marcado de **corazoncito ❤️** (intimidad con o sin protección), registro diario de **pastilla anticonceptiva 💊** (blíster de 21/28 pastillas + racha) y notas/síntomas por día.
  - **Agenda de Citas**: consultas únicamente en los días de atención (**Lunes, Miércoles y Viernes desde las 3:00 PM · Previa Cita**), servicios reales (*Control prenatal, Consulta ginecológica, Ecografías, Citologías, Colposcopias*) y confirmación directa por WhatsApp (`+58 426-5530059`).
  - **Guía Básica de Salud Femenina** y **Galería oficial** (`@dr.publioalvarado`).
  - **Registro de Pacientes** con nombre, número telefónico y fecha de nacimiento + buzón **Avisos del Doctor**.
- **Panel del Dr. Publio Alvarado (`Modo Doctor`, PIN demo: `2026`)**:
  - **Mensajes y Difusión**: plantillas listas para **Feliz Año Nuevo**, **Feliz Cumpleaños**, **Promociones / Jornadas** y **Recordatorio de Cita**, entrega directa en el buzón de cada paciente dentro de la app y **Cola de envío personalizado por WhatsApp**.
  - **Agenda del Consultorio**: confirmar, completar o cancelar citas y enviar recordatorios en 1 clic.
  - **Directorio de Pacientes**: alertas automáticas de cumpleaños, exportación CSV y copia rápida de números.
  - **Gestor de Fotos y Videos**: agregar nuevas publicaciones o enlaces de Reels/YouTube.

## Ver en el teléfono

- **Vista instantánea (GitHub Pages)**: abre la URL publicada en GitHub Pages desde Safari (iPhone) o Chrome (Android) y elige **Agregar a pantalla de inicio / Instalar app** para verla con el logo circular del Dr. Publio Alvarado. *(En modo estático los cambios se guardan localmente en el teléfono).*
- **Servidor compartido entre todos los teléfonos (Render)**: conecta este repositorio en [render.com](https://render.com) usando el archivo `render.yaml` incluido para ejecutar la API Node/Express compartida entre el Dr. Publio y todas sus pacientes.

## Desarrollo local

```bash
npm install
npm run dev
```

Pruebas automáticas de la API:

```bash
npm run build
node --test server/api.test.mjs
```
