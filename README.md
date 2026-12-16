# Atalayas

Panel administrativo de **Atalayas** para el registro electrónico de jornada laboral, gestión de empleados, sucursales y servicios, calendario, alertas, correcciones de asistencia, textos legales y reportes.

## Dominios

| Servicio | URL |
| --- | --- |
| Panel administrativo | `https://panel.atalayas.com.mx` |
| App de fichaje | `https://fichaje.atalayas.com.mx` |
| API | `https://api.atalayas.com.mx` |

## Variables de entorno

Copia `.env.example` a `.env` y ajusta los valores según tu entorno:

```env
VITE_API_BASE="https://api.atalayas.com.mx"
VITE_PANEL_URL="https://panel.atalayas.com.mx"
VITE_FICHAJE_URL="https://fichaje.atalayas.com.mx"
VITE_MAIL_FROM="noreply@atalayas.com.mx"
```

- `VITE_API_BASE`: URL base de la API de Atalayas (`https://api.atalayas.com.mx` en producción).
- `VITE_PANEL_URL`: URL pública del panel administrativo (`https://panel.atalayas.com.mx`).
- `VITE_FICHAJE_URL`: URL pública de la app de fichaje (`https://fichaje.atalayas.com.mx`).
- `VITE_MAIL_FROM`: Correo remitente para avisos y enlaces de contraseña (`noreply@atalayas.com.mx`).

## Desarrollo local

```bash
npm install
npm run dev
```

## Compilación y verificación

```bash
npm run build
npm run lint
```
