import type {
  AdminPerfil,
  Ajuste,
  AsignacionHistorial,
  CalendarioMensual,
  CambiarAsignacionPayload,
  CeldaCalendario,
  CodigoCalendario,
  ContenidoDocumentoLegal,
  CrearAjustePayload,
  CrearEmpleadoPayload,
  CrearServicioPayload,
  CrearSitioPayload,
  DatosEmpresaLegal,
  DocumentoLegal,
  EditarEmpleadoPayload,
  EditarServicioPayload,
  EditarSitioPayload,
  Empleado,
  EstadoContrasena,
  FilaCalendarioEmpleado,
  RegistroAsistenciaHoy,
  RegistroSospechoso,
  RespuestaAplicarActualizacion,
  RespuestaRestaurarVersion,
  ResultadoValidacionActualizacion,
  ResumenEmpleado,
  SeccionDocumentoLegal,
  Servicio,
  Sitio,
  VersionActualizacionSistema,
  VersionHistorialDocumento,
} from './types';
import { getDaysInMonth } from './utils/calendar';
import { DEFAULT_DATOS_EMPRESA, incrementLegalVersion } from './utils/legal';
import {
  applyCambioAsignacion,
  findAsignacionParaFecha,
  sortHistorialCronologico,
  validateNuevaAsignacionFecha,
} from './utils/sucursales';
import {
  extractVersionFromFilename,
  getVersionActualFromHistorial,
  validateUpdateZipFile,
} from './utils/systemUpdate';
import registroOficinaImg from './assets/images/registro_oficina_uno_1797269822132.jpg';
import registroPlantaImg from './assets/images/registro_planta_dos_1797269822871.jpg';
import fotoSofiaImg from './assets/images/empleado_foto_sofia_1797355590445.jpg';
import fotoCarlosImg from './assets/images/empleado_foto_carlos_1797355592186.jpg';
import fotoMarianaImg from './assets/images/empleado_foto_mariana_1797355592791.jpg';

import { APP_NAME, MAIL_FROM } from './config/brand';

export const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3000';
export const NOTIFICATION_MAIL_FROM = MAIL_FROM;
export const MOCK = true;

const TOKEN_STORAGE_KEY = 'control_asistencia_admin_token';
const PROFILE_STORAGE_KEY = 'control_asistencia_admin_profile';

const DEFAULT_ADMIN_PERFIL: AdminPerfil = {
  correo: 'admin@empresa.mx',
  nombre: 'Administrador',
  rol: 'superadministrador',
};

export function getAdminToken(): string | null {
  try {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAdminToken(token: string): void {
  try {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignorar si sessionStorage no está disponible
  }
}

export function getAdminPerfil(): AdminPerfil {
  try {
    const raw = sessionStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AdminPerfil>;
      if (
        parsed &&
        typeof parsed.correo === 'string' &&
        typeof parsed.nombre === 'string' &&
        (parsed.rol === 'superadministrador' ||
          parsed.rol === 'administrador_rh' ||
          parsed.rol === 'supervisor')
      ) {
        return {
          correo: parsed.correo,
          nombre: parsed.nombre,
          rol: parsed.rol,
        };
      }
    }
  } catch {
    // Ignorar si sessionStorage no está disponible
  }
  return { ...DEFAULT_ADMIN_PERFIL };
}

export function setAdminPerfil(perfil: AdminPerfil): void {
  try {
    sessionStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(perfil));
  } catch {
    // Ignorar si sessionStorage no está disponible
  }
}

export function clearAdminToken(): void {
  try {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(PROFILE_STORAGE_KEY);
  } catch {
    // Ignorar si sessionStorage no está disponible
  }
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  requiresAdminAuth = false,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (requiresAdminAuth) {
    const token = getAdminToken();
    if (!token) {
      throw new Error('Tu sesión administrativa expiró. Inicia sesión nuevamente.');
    }
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error(
      'No fue posible conectar con el servidor. Verifica tu conexión e intenta de nuevo.',
    );
  }

  let data: unknown = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const errorMessage =
      data &&
      typeof data === 'object' &&
      'error' in data &&
      typeof (data as { error: unknown }).error === 'string' &&
      (data as { error: string }).error.trim()
        ? (data as { error: string }).error
        : `Error de solicitud (${response.status}).`;
    throw new Error(errorMessage);
  }

  return data as T;
}

function delay(ms = 180): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// --- Datos de prueba (MOCK = true) ---

const mockSitios: Sitio[] = [
  {
    id: 1,
    nombre: 'Oficina central',
    direccion: 'Av. Paseo de la Reforma 296, Col. Juárez, CDMX',
    latitud: 19.4326,
    longitud: -99.1332,
    radio_metros: 20,
    activo: true,
    servicios: [
      { id: 101, sitio_id: 1, nombre: 'Administración', activo: true },
      { id: 102, sitio_id: 1, nombre: 'Ventas', activo: true },
      { id: 103, sitio_id: 1, nombre: 'Mantenimiento', activo: true },
    ],
  },
  {
    id: 2,
    nombre: 'Obra norte',
    direccion: 'Av. Universidad 1420, San Nicolás, Monterrey, N.L.',
    latitud: 25.6866,
    longitud: -100.3161,
    radio_metros: 50,
    activo: true,
    servicios: [
      { id: 201, sitio_id: 2, nombre: 'Campo', activo: true },
      { id: 202, sitio_id: 2, nombre: 'Supervisión', activo: true },
    ],
  },
  {
    id: 3,
    nombre: 'Almacén',
    direccion: 'Calz. Lázaro Cárdenas 2810, Zona Industrial, Guadalajara, Jal.',
    latitud: 20.6597,
    longitud: -103.3496,
    radio_metros: 35,
    activo: true,
    servicios: [
      { id: 301, sitio_id: 3, nombre: 'Recepción', activo: true },
      { id: 302, sitio_id: 3, nombre: 'Despacho', activo: true },
    ],
  },
];

const mockEmpleados: Empleado[] = [
  {
    id: 1,
    numero_empleado: 'EMP-1001',
    nombre: 'Sofía Hernández García',
    correo: 'sofia.hernandez@empresa.mx',
    telefono: '5541201101',
    activo: true,
    sitio_ids: [1],
    servicio_id: 101,
    foto_url: fotoSofiaImg,
    estado_contrasena: 'creada',
    historial_asignaciones: [
      { id: 1001, sucursal_id: 1, sucursal_nombre: 'Oficina central', servicio_id: 102, servicio_nombre: 'Ventas', fecha_inicio: '2025-02-01', fecha_fin: '2026-05-31' },
      { id: 1002, sucursal_id: 1, sucursal_nombre: 'Oficina central', servicio_id: 101, servicio_nombre: 'Administración', fecha_inicio: '2026-06-01', fecha_fin: null },
    ],
  },
  {
    id: 2,
    numero_empleado: 'EMP-1002',
    nombre: 'Carlos Eduardo Mendoza',
    correo: 'carlos.mendoza@empresa.mx',
    telefono: '5541201102',
    activo: true,
    sitio_ids: [1],
    servicio_id: 102,
    foto_url: fotoCarlosImg,
    estado_contrasena: 'creada',
    historial_asignaciones: [
      { id: 1003, sucursal_id: 3, sucursal_nombre: 'Almacén', servicio_id: 302, servicio_nombre: 'Despacho', fecha_inicio: '2025-03-10', fecha_fin: '2026-04-30' },
      { id: 1004, sucursal_id: 1, sucursal_nombre: 'Oficina central', servicio_id: 102, servicio_nombre: 'Ventas', fecha_inicio: '2026-05-01', fecha_fin: null },
    ],
  },
  {
    id: 3,
    numero_empleado: 'EMP-1003',
    nombre: 'Valeria Morales Treviño',
    correo: 'valeria.morales@empresa.mx',
    telefono: '8182302203',
    activo: true,
    sitio_ids: [2],
    servicio_id: 202,
    foto_url: null,
    estado_contrasena: 'pendiente',
    historial_asignaciones: [
      { id: 1005, sucursal_id: 2, sucursal_nombre: 'Obra norte', servicio_id: 201, servicio_nombre: 'Campo', fecha_inicio: '2025-01-15', fecha_fin: '2026-07-31' },
      { id: 1006, sucursal_id: 2, sucursal_nombre: 'Obra norte', servicio_id: 202, servicio_nombre: 'Supervisión', fecha_inicio: '2026-08-01', fecha_fin: null },
    ],
  },
  {
    id: 4,
    numero_empleado: 'EMP-1004',
    nombre: 'Diego Alejandro Castillo',
    correo: 'diego.castillo@empresa.mx',
    telefono: '3336403304',
    activo: true,
    sitio_ids: [3],
    servicio_id: 301,
    foto_url: null,
    estado_contrasena: 'pendiente',
    historial_asignaciones: [
      { id: 1007, sucursal_id: 3, sucursal_nombre: 'Almacén', servicio_id: 302, servicio_nombre: 'Despacho', fecha_inicio: '2025-04-01', fecha_fin: '2026-08-31' },
      { id: 1008, sucursal_id: 3, sucursal_nombre: 'Almacén', servicio_id: 301, servicio_nombre: 'Recepción', fecha_inicio: '2026-09-01', fecha_fin: null },
    ],
  },
  {
    id: 5,
    numero_empleado: 'EMP-1005',
    nombre: 'Mariana Juárez Vázquez',
    correo: 'mariana.juarez@empresa.mx',
    telefono: '5541201105',
    activo: true,
    sitio_ids: [1],
    servicio_id: 101,
    foto_url: fotoMarianaImg,
    estado_contrasena: 'creada',
    historial_asignaciones: [
      { id: 1009, sucursal_id: 1, sucursal_nombre: 'Oficina central', servicio_id: 101, servicio_nombre: 'Administración', fecha_inicio: '2025-06-01', fecha_fin: null },
    ],
  },
  {
    id: 6,
    numero_empleado: 'EMP-1006',
    nombre: 'Luis Fernando Ortiz',
    correo: 'luis.ortiz@empresa.mx',
    telefono: '8182302206',
    activo: true,
    sitio_ids: [2],
    servicio_id: 201,
    foto_url: null,
    estado_contrasena: 'pendiente',
    historial_asignaciones: [
      { id: 1010, sucursal_id: 1, sucursal_nombre: 'Oficina central', servicio_id: 103, servicio_nombre: 'Mantenimiento', fecha_inicio: '2025-05-01', fecha_fin: '2026-09-30' },
      { id: 1011, sucursal_id: 2, sucursal_nombre: 'Obra norte', servicio_id: 201, servicio_nombre: 'Campo', fecha_inicio: '2026-10-01', fecha_fin: null },
    ],
  },
  {
    id: 7,
    numero_empleado: 'EMP-1007',
    nombre: 'Andrea Paola Ríos',
    correo: 'andrea.rios@empresa.mx',
    telefono: '3336403307',
    activo: true,
    sitio_ids: [3],
    servicio_id: 302,
    foto_url: null,
    estado_contrasena: 'creada',
    historial_asignaciones: [
      { id: 1012, sucursal_id: 3, sucursal_nombre: 'Almacén', servicio_id: 302, servicio_nombre: 'Despacho', fecha_inicio: '2025-07-01', fecha_fin: null },
    ],
  },
  {
    id: 8,
    numero_empleado: 'EMP-1008',
    nombre: 'Jorge Alberto Navarro',
    correo: 'jorge.navarro@empresa.mx',
    telefono: '5541201108',
    activo: true,
    sitio_ids: [1],
    servicio_id: 103,
    foto_url: null,
    estado_contrasena: 'enlace_vencido',
    historial_asignaciones: [
      { id: 1013, sucursal_id: 1, sucursal_nombre: 'Oficina central', servicio_id: 103, servicio_nombre: 'Mantenimiento', fecha_inicio: '2025-08-15', fecha_fin: null },
    ],
  },
  {
    id: 9,
    numero_empleado: 'EMP-1009',
    nombre: 'Fernanda Guadalupe Cruz',
    correo: 'fernanda.cruz@empresa.mx',
    telefono: '8182302209',
    activo: true,
    sitio_ids: [2],
    servicio_id: 201,
    foto_url: null,
    estado_contrasena: 'creada',
    historial_asignaciones: [
      { id: 1014, sucursal_id: 2, sucursal_nombre: 'Obra norte', servicio_id: 201, servicio_nombre: 'Campo', fecha_inicio: '2025-09-01', fecha_fin: null },
    ],
  },
  {
    id: 10,
    numero_empleado: 'EMP-1010',
    nombre: 'Ricardo Iván Domínguez',
    correo: 'ricardo.dominguez@empresa.mx',
    telefono: '3336403310',
    activo: true,
    sitio_ids: [3],
    servicio_id: 302,
    foto_url: null,
    estado_contrasena: 'pendiente',
    historial_asignaciones: [
      { id: 1015, sucursal_id: 3, sucursal_nombre: 'Almacén', servicio_id: 301, servicio_nombre: 'Recepción', fecha_inicio: '2025-06-01', fecha_fin: '2026-10-31' },
      { id: 1016, sucursal_id: 3, sucursal_nombre: 'Almacén', servicio_id: 302, servicio_nombre: 'Despacho', fecha_inicio: '2026-11-01', fecha_fin: null },
    ],
  },
  {
    id: 11,
    numero_empleado: 'EMP-1011',
    nombre: 'Ximena Delgado Salazar',
    correo: 'ximena.delgado@empresa.mx',
    telefono: '5541201111',
    activo: true,
    sitio_ids: [1],
    servicio_id: 102,
    foto_url: null,
    estado_contrasena: 'creada',
    historial_asignaciones: [
      { id: 1017, sucursal_id: 1, sucursal_nombre: 'Oficina central', servicio_id: 102, servicio_nombre: 'Ventas', fecha_inicio: '2026-01-10', fecha_fin: null },
    ],
  },
  {
    id: 12,
    numero_empleado: 'EMP-1012',
    nombre: 'Héctor Manuel Peña',
    correo: 'hector.pena@empresa.mx',
    telefono: '8182302212',
    activo: false,
    sitio_ids: [2],
    servicio_id: 202,
    foto_url: null,
    estado_contrasena: 'creada',
    historial_asignaciones: [
      { id: 1018, sucursal_id: 2, sucursal_nombre: 'Obra norte', servicio_id: 202, servicio_nombre: 'Supervisión', fecha_inicio: '2025-03-01', fecha_fin: null },
    ],
  },
  {
    id: 13,
    numero_empleado: 'EMP-1013',
    nombre: 'Camila Soto Ibarra',
    correo: 'camila.soto@empresa.mx',
    telefono: '3336403313',
    activo: true,
    sitio_ids: [3],
    servicio_id: 301,
    foto_url: null,
    estado_contrasena: 'creada',
    historial_asignaciones: [
      { id: 1019, sucursal_id: 3, sucursal_nombre: 'Almacén', servicio_id: 301, servicio_nombre: 'Recepción', fecha_inicio: '2026-02-01', fecha_fin: null },
    ],
  },
  {
    id: 14,
    numero_empleado: 'EMP-1014',
    nombre: 'Roberto Carlos Chávez',
    correo: 'roberto.chavez@empresa.mx',
    telefono: '5541201114',
    activo: true,
    sitio_ids: [1],
    servicio_id: 103,
    foto_url: null,
    estado_contrasena: 'pendiente',
    historial_asignaciones: [
      { id: 1020, sucursal_id: 1, sucursal_nombre: 'Oficina central', servicio_id: 103, servicio_nombre: 'Mantenimiento', fecha_inicio: '2026-03-15', fecha_fin: null },
    ],
  },
  {
    id: 15,
    numero_empleado: 'EMP-1015',
    nombre: 'Daniela Alejandra Paredes',
    correo: 'daniela.paredes@empresa.mx',
    telefono: '8182302215',
    activo: false,
    sitio_ids: [2],
    servicio_id: 201,
    foto_url: null,
    estado_contrasena: 'sin_enlace',
    historial_asignaciones: [
      { id: 1021, sucursal_id: 2, sucursal_nombre: 'Obra norte', servicio_id: 201, servicio_nombre: 'Campo', fecha_inicio: '2026-04-01', fecha_fin: null },
    ],
  },
];

const mockAsistenciaHoy: RegistroAsistenciaHoy[] = [
  { empleado_id: 1, numero_empleado: 'EMP-1001', nombre: 'Sofía Hernández García', sitio_nombre: 'Oficina central', servicio_nombre: 'Administración', estado: 'en_jornada', hora_entrada: '08:01', hora_inicio_comida: null, hora_fin_comida: null, hora_salida: null, minutos_retardo: 0 },
  { empleado_id: 2, numero_empleado: 'EMP-1002', nombre: 'Carlos Eduardo Mendoza', sitio_nombre: 'Oficina central', servicio_nombre: 'Ventas', estado: 'en_comida', hora_entrada: '08:04', hora_inicio_comida: '13:32', hora_fin_comida: null, hora_salida: null, minutos_retardo: 0 },
  { empleado_id: 3, numero_empleado: 'EMP-1003', nombre: 'Valeria Morales Treviño', sitio_nombre: 'Obra norte', servicio_nombre: 'Supervisión', estado: 'en_jornada', hora_entrada: '07:56', hora_inicio_comida: '13:00', hora_fin_comida: '13:45', hora_salida: null, minutos_retardo: 0 },
  { empleado_id: 4, numero_empleado: 'EMP-1004', nombre: 'Diego Alejandro Castillo', sitio_nombre: 'Almacén', servicio_nombre: 'Recepción', estado: 'retardo', hora_entrada: '08:23', hora_inicio_comida: null, hora_fin_comida: null, hora_salida: null, minutos_retardo: 23 },
  { empleado_id: 5, numero_empleado: 'EMP-1005', nombre: 'Mariana Juárez Vázquez', sitio_nombre: 'Oficina central', servicio_nombre: 'Administración', estado: 'jornada_completa', hora_entrada: '07:58', hora_inicio_comida: '13:05', hora_fin_comida: '13:50', hora_salida: '17:04', minutos_retardo: 0 },
  { empleado_id: 6, numero_empleado: 'EMP-1006', nombre: 'Luis Fernando Ortiz', sitio_nombre: 'Obra norte', servicio_nombre: 'Campo', estado: 'fuera_de_geocerca', hora_entrada: '08:11', hora_inicio_comida: null, hora_fin_comida: null, hora_salida: null, minutos_retardo: 11 },
  { empleado_id: 7, numero_empleado: 'EMP-1007', nombre: 'Andrea Paola Ríos', sitio_nombre: 'Almacén', servicio_nombre: 'Despacho', estado: 'en_jornada', hora_entrada: '08:00', hora_inicio_comida: null, hora_fin_comida: null, hora_salida: null, minutos_retardo: 0 },
  { empleado_id: 8, numero_empleado: 'EMP-1008', nombre: 'Jorge Alberto Navarro', sitio_nombre: 'Oficina central', servicio_nombre: 'Mantenimiento', estado: 'sin_registro', hora_entrada: null, hora_inicio_comida: null, hora_fin_comida: null, hora_salida: null, minutos_retardo: 0 },
  { empleado_id: 9, numero_empleado: 'EMP-1009', nombre: 'Fernanda Guadalupe Cruz', sitio_nombre: 'Obra norte', servicio_nombre: 'Campo', estado: 'en_comida', hora_entrada: '08:02', hora_inicio_comida: '14:00', hora_fin_comida: null, hora_salida: null, minutos_retardo: 0 },
  { empleado_id: 10, numero_empleado: 'EMP-1010', nombre: 'Ricardo Iván Domínguez', sitio_nombre: 'Almacén', servicio_nombre: 'Despacho', estado: 'retardo', hora_entrada: '08:18', hora_inicio_comida: '13:15', hora_fin_comida: '14:00', hora_salida: null, minutos_retardo: 18 },
  { empleado_id: 11, numero_empleado: 'EMP-1011', nombre: 'Ximena Delgado Salazar', sitio_nombre: 'Oficina central', servicio_nombre: 'Ventas', estado: 'jornada_completa', hora_entrada: '07:55', hora_inicio_comida: '12:55', hora_fin_comida: '13:40', hora_salida: '17:01', minutos_retardo: 0 },
  { empleado_id: 12, numero_empleado: 'EMP-1012', nombre: 'Héctor Manuel Peña', sitio_nombre: 'Obra norte', servicio_nombre: 'Supervisión', estado: 'sin_registro', hora_entrada: null, hora_inicio_comida: null, hora_fin_comida: null, hora_salida: null, minutos_retardo: 0 },
  { empleado_id: 13, numero_empleado: 'EMP-1013', nombre: 'Camila Soto Ibarra', sitio_nombre: 'Almacén', servicio_nombre: 'Recepción', estado: 'en_jornada', hora_entrada: '07:59', hora_inicio_comida: null, hora_fin_comida: null, hora_salida: null, minutos_retardo: 0 },
  { empleado_id: 14, numero_empleado: 'EMP-1014', nombre: 'Roberto Carlos Chávez', sitio_nombre: 'Oficina central', servicio_nombre: 'Mantenimiento', estado: 'sin_registro', hora_entrada: null, hora_inicio_comida: null, hora_fin_comida: null, hora_salida: null, minutos_retardo: 0 },
  { empleado_id: 15, numero_empleado: 'EMP-1015', nombre: 'Daniela Alejandra Paredes', sitio_nombre: 'Obra norte', servicio_nombre: 'Campo', estado: 'sin_registro', hora_entrada: null, hora_inicio_comida: null, hora_fin_comida: null, hora_salida: null, minutos_retardo: 0 },
];

const mockSospechosos: RegistroSospechoso[] = [
  {
    id: 201,
    empleado_id: 6,
    numero_empleado: 'EMP-1006',
    nombre: 'Luis Fernando Ortiz',
    fecha_hora: '2026-12-14 08:11',
    tipo: 'entrada',
    sitio_nombre: 'Obra norte',
    servicio_nombre: 'Campo',
    motivo: 'Desplazamiento inusual respecto al último punto conocido (410 m del perímetro)',
    precision_metros: 22,
    ubicacion_simulada: false,
    distancia_metros: 410,
    latitud: 25.6901,
    longitud: -100.3182,
    categoria: 'sospechoso',
    velocidad_kmh: 138,
  },
  {
    id: 202,
    empleado_id: 10,
    numero_empleado: 'EMP-1010',
    nombre: 'Ricardo Iván Domínguez',
    fecha_hora: '2026-12-14 13:15',
    tipo: 'inicio_comida',
    sitio_nombre: 'Almacén',
    servicio_nombre: 'Despacho',
    motivo: 'Cambio rápido de ubicación entre entrada y comida',
    precision_metros: 18,
    ubicacion_simulada: false,
    distancia_metros: 32,
    latitud: 20.6603,
    longitud: -103.3501,
    categoria: 'sospechoso',
    velocidad_kmh: 94,
  },
  {
    id: 203,
    empleado_id: 3,
    numero_empleado: 'EMP-1003',
    nombre: 'Valeria Morales Treviño',
    fecha_hora: '2026-12-13 13:45',
    tipo: 'fin_comida',
    sitio_nombre: 'Obra norte',
    servicio_nombre: 'Supervisión',
    motivo: 'Precisión GPS baja al registrar regreso de comida (±140 m)',
    precision_metros: 140,
    ubicacion_simulada: false,
    distancia_metros: 45,
    latitud: 25.6869,
    longitud: -100.3164,
    categoria: 'sospechoso',
    velocidad_kmh: 62,
  },
  {
    id: 204,
    empleado_id: 12,
    numero_empleado: 'EMP-1012',
    nombre: 'Héctor Manuel Peña',
    fecha_hora: '2026-12-13 08:03',
    tipo: 'entrada',
    sitio_nombre: 'Obra norte',
    servicio_nombre: 'Supervisión',
    motivo: 'Precisión GPS moderada en primer registro del día (±115 m)',
    precision_metros: 115,
    ubicacion_simulada: false,
    distancia_metros: 24,
    latitud: 25.6868,
    longitud: -100.3159,
    categoria: 'sospechoso',
    velocidad_kmh: null,
  },
  {
    id: 205,
    empleado_id: 4,
    numero_empleado: 'EMP-1004',
    nombre: 'Diego Alejandro Castillo',
    fecha_hora: '2026-12-14 08:23',
    tipo: 'entrada',
    sitio_nombre: 'Almacén',
    servicio_nombre: 'Recepción',
    motivo: 'Ubicación simulada reportada por el dispositivo',
    precision_metros: 5,
    ubicacion_simulada: true,
    distancia_metros: 18,
    latitud: 20.6598,
    longitud: -103.3495,
    categoria: 'rechazado',
    velocidad_kmh: null,
  },
  {
    id: 206,
    empleado_id: 8,
    numero_empleado: 'EMP-1008',
    nombre: 'Jorge Alberto Navarro',
    fecha_hora: '2026-12-14 08:09',
    tipo: 'entrada',
    sitio_nombre: 'Oficina central',
    servicio_nombre: 'Mantenimiento',
    motivo: 'Fuera del radio permitido (520 m de la sucursal asignada)',
    precision_metros: 25,
    ubicacion_simulada: false,
    distancia_metros: 520,
    latitud: 19.4371,
    longitud: -99.1342,
    categoria: 'rechazado',
    velocidad_kmh: null,
  },
  {
    id: 207,
    empleado_id: 10,
    numero_empleado: 'EMP-1010',
    nombre: 'Ricardo Iván Domínguez',
    fecha_hora: '2026-12-13 17:45',
    tipo: 'salida',
    sitio_nombre: 'Almacén',
    servicio_nombre: 'Despacho',
    motivo: 'Precisión GPS insuficiente (±320 m)',
    precision_metros: 320,
    ubicacion_simulada: false,
    distancia_metros: 95,
    latitud: 20.6603,
    longitud: -103.3501,
    categoria: 'rechazado',
    velocidad_kmh: null,
  },
];

const mockAjustes: Ajuste[] = [
  {
    id: 301,
    empleado_id: 1,
    numero_empleado: 'EMP-1001',
    empleado_nombre: 'Sofía Hernández García',
    sitio_nombre: 'Oficina central',
    servicio_nombre: 'Administración',
    fecha: '2026-12-11',
    tipo: 'salida',
    hora_propuesta: '17:05',
    motivo: 'Falla técnica: sin red al registrar salida presencial en recepción',
    estado: 'pendiente_empleado',
    creado_en: '2026-12-12 09:30',
    autorizado_en: null,
  },
  {
    id: 302,
    empleado_id: 6,
    numero_empleado: 'EMP-1006',
    empleado_nombre: 'Luis Fernando Ortiz',
    sitio_nombre: 'Obra norte',
    servicio_nombre: 'Campo',
    fecha: '2026-12-12',
    tipo: 'entrada',
    hora_propuesta: '08:00',
    motivo: 'Otro: acceso por puerta sur fuera de radio habitual por mantenimiento',
    estado: 'aceptado_empleado',
    creado_en: '2026-12-12 11:15',
    autorizado_en: null,
  },
  {
    id: 303,
    empleado_id: 4,
    numero_empleado: 'EMP-1004',
    empleado_nombre: 'Diego Alejandro Castillo',
    sitio_nombre: 'Almacén',
    servicio_nombre: 'Recepción',
    fecha: '2026-12-10',
    tipo: 'fin_comida',
    hora_propuesta: '14:15',
    motivo: 'Olvido: corrección de regreso de comida olvidado',
    estado: 'autorizado',
    creado_en: '2026-12-10 16:00',
    autorizado_en: '2026-12-11 10:20',
  },
];

function resolveSucursalServicioForEmpleado(emp: Pick<Empleado, 'sitio_ids' | 'servicio_id'>): {
  sucursal: Sitio | null;
  servicio: Servicio | null;
} {
  const sucursal =
    emp.sitio_ids.length > 0
      ? mockSitios.find((s) => s.id === emp.sitio_ids[0]) ?? null
      : null;
  let servicio: Servicio | null = null;
  if (emp.servicio_id) {
    for (const s of mockSitios) {
      const match = (s.servicios ?? []).find((srv) => srv.id === emp.servicio_id);
      if (match) {
        servicio = match;
        break;
      }
    }
  }
  return { sucursal, servicio };
}

function cloneSitio(s: Sitio): Sitio {
  return {
    ...s,
    servicios: (s.servicios ?? []).map((srv) => ({ ...srv })),
  };
}

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function nextAsignacionId(): number {
  let maxId = 1000;
  for (const emp of mockEmpleados) {
    for (const item of emp.historial_asignaciones ?? []) {
      if (item.id > maxId) maxId = item.id;
    }
  }
  return maxId + 1;
}

function cloneEmpleado(e: Empleado): Empleado {
  const { sucursal, servicio } = resolveSucursalServicioForEmpleado(e);
  const historial = sortHistorialCronologico(e.historial_asignaciones ?? []).map((h) => ({
    ...h,
  }));
  return {
    ...e,
    sitio_ids: [...e.sitio_ids],
    sucursal_nombre: sucursal?.nombre ?? null,
    servicio_nombre: servicio?.nombre ?? null,
    historial_asignaciones: historial,
  };
}

// Solo sincroniza datos de identidad del empleado (nombre/número) sin modificar
// la sucursal ni el servicio históricos de fichajes, alertas o correcciones ya registrados.
function syncMockEmployeeIdentityOnly(emp: Empleado): void {
  for (const row of mockAsistenciaHoy) {
    if (row.empleado_id === emp.id) {
      row.nombre = emp.nombre;
      row.numero_empleado = emp.numero_empleado;
    }
  }
  for (const item of mockSospechosos) {
    if (item.empleado_id === emp.id) {
      item.nombre = emp.nombre;
      item.numero_empleado = emp.numero_empleado;
    }
  }
  for (const aj of mockAjustes) {
    if (aj.empleado_id === emp.id) {
      aj.empleado_nombre = emp.nombre;
      aj.numero_empleado = emp.numero_empleado;
    }
  }
}

function nextServicioId(): number {
  let maxId = 100;
  for (const s of mockSitios) {
    for (const srv of s.servicios ?? []) {
      if (srv.id > maxId) maxId = srv.id;
    }
  }
  return maxId + 1;
}

function nextId(items: Array<{ id: number }>): number {
  return items.reduce((max, item) => Math.max(max, item.id), 0) + 1;
}

function nowTimeHHMM(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function nowTimestamp(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${nowTimeHHMM()}`;
}

// --- Funciones públicas del área de administración ---

export async function adminLogin(
  correo: string,
  password: string,
): Promise<{ token: string; perfil?: AdminPerfil }> {
  if (!MOCK) {
    const res = await apiRequest<{ token: string; perfil?: AdminPerfil }>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ correo, password }),
    });
    setAdminToken(res.token);
    if (res.perfil) {
      setAdminPerfil(res.perfil);
    }
    return res;
  }

  await delay(220);
  const emailClean = correo.trim().toLowerCase();
  if (!emailClean || !password) {
    throw new Error('Ingresa correo electrónico y contraseña.');
  }

  if (emailClean === 'admin@empresa.mx' && password === 'Admin1234') {
    const perfil: AdminPerfil = {
      correo: 'admin@empresa.mx',
      nombre: 'Administrador',
      rol: 'superadministrador',
    };
    const token = 'mock-jwt-admin-control-asistencia-2026';
    setAdminToken(token);
    setAdminPerfil(perfil);
    return { token, perfil };
  }

  if (emailClean === 'rh@empresa.mx' && password === 'Admin1234') {
    const perfil: AdminPerfil = {
      correo: 'rh@empresa.mx',
      nombre: 'Coordinación RH',
      rol: 'administrador_rh',
    };
    const token = 'mock-jwt-rh-control-asistencia-2026';
    setAdminToken(token);
    setAdminPerfil(perfil);
    return { token, perfil };
  }

  throw new Error('Correo o contraseña incorrectos. Verifica tus credenciales.');
}

export async function getEmpleados(): Promise<Empleado[]> {
  if (!MOCK) {
    return apiRequest<Empleado[]>('/api/empleados', { method: 'GET' }, true);
  }
  await delay(160);
  return mockEmpleados.map(cloneEmpleado);
}

export async function crearEmpleado(payload: CrearEmpleadoPayload): Promise<Empleado> {
  if (!MOCK) {
    return apiRequest<Empleado>(
      '/api/empleados',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      true,
    );
  }

  await delay(200);
  const numeroClean = payload.numero_empleado.trim().toUpperCase();
  if (!numeroClean || !payload.nombre.trim() || !payload.correo.trim()) {
    throw new Error('Faltan campos obligatorios para crear el empleado.');
  }
  if (mockEmpleados.some((e) => e.numero_empleado.toUpperCase() === numeroClean)) {
    throw new Error(`El número de empleado ${numeroClean} ya existe.`);
  }

  const sitioIds = payload.sitio_id ? [payload.sitio_id] : [];
  const tempEmp = { sitio_ids: sitioIds, servicio_id: payload.servicio_id ?? null };
  const { sucursal, servicio } = resolveSucursalServicioForEmpleado(tempEmp);
  const historialInicial: AsignacionHistorial[] = sucursal
    ? [
        {
          id: nextAsignacionId(),
          sucursal_id: sucursal.id,
          sucursal_nombre: sucursal.nombre,
          servicio_id: servicio?.id ?? null,
          servicio_nombre: servicio?.nombre ?? null,
          fecha_inicio: todayIsoDate(),
          fecha_fin: null,
        },
      ]
    : [];

  const nuevo: Empleado = {
    id: nextId(mockEmpleados),
    numero_empleado: numeroClean,
    nombre: payload.nombre.trim(),
    correo: payload.correo.trim(),
    telefono: payload.telefono.trim(),
    activo: true,
    sitio_ids: sitioIds,
    servicio_id: payload.servicio_id ?? null,
    foto_url: payload.foto_url ?? null,
    estado_contrasena: 'sin_enlace',
    historial_asignaciones: historialInicial,
  };
  mockEmpleados.unshift(nuevo);
  mockAsistenciaHoy.unshift({
    empleado_id: nuevo.id,
    numero_empleado: nuevo.numero_empleado,
    nombre: nuevo.nombre,
    sitio_nombre: sucursal?.nombre ?? null,
    servicio_nombre: servicio?.nombre ?? null,
    estado: 'sin_registro',
    hora_entrada: null,
    hora_inicio_comida: null,
    hora_fin_comida: null,
    hora_salida: null,
    minutos_retardo: 0,
  });
  return cloneEmpleado(nuevo);
}

export async function editarEmpleado(
  id: number,
  cambios: EditarEmpleadoPayload,
): Promise<Empleado> {
  if (!MOCK) {
    return apiRequest<Empleado>(
      `/api/empleados/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify(cambios),
      },
      true,
    );
  }

  await delay(180);
  const idx = mockEmpleados.findIndex((e) => e.id === id);
  if (idx === -1) {
    throw new Error('No se encontró el empleado solicitado.');
  }

  const actual = mockEmpleados[idx];
  const nextNumero = cambios.numero_empleado
    ? cambios.numero_empleado.trim().toUpperCase()
    : actual.numero_empleado;

  if (
    cambios.numero_empleado &&
    mockEmpleados.some(
      (e) => e.id !== id && e.numero_empleado.toUpperCase() === nextNumero,
    )
  ) {
    throw new Error(`El número de empleado ${nextNumero} ya está asignado a otra persona.`);
  }

  const nextSitioIds =
    cambios.sitio_id !== undefined
      ? cambios.sitio_id
        ? [cambios.sitio_id]
        : []
      : actual.sitio_ids;

  const nextServicioId =
    cambios.servicio_id !== undefined ? cambios.servicio_id : actual.servicio_id;

  const prevSitioId = actual.sitio_ids[0] ?? null;
  const nextSitioId = nextSitioIds[0] ?? null;
  const assignmentChanged =
    prevSitioId !== nextSitioId || (actual.servicio_id ?? null) !== (nextServicioId ?? null);

  let nextHistorial = actual.historial_asignaciones ?? [];
  if (assignmentChanged && nextSitioId !== null) {
    const { sucursal, servicio } = resolveSucursalServicioForEmpleado({
      sitio_ids: nextSitioIds,
      servicio_id: nextServicioId,
    });
    if (sucursal) {
      const hoy = todayIsoDate();
      const fechaErr = validateNuevaAsignacionFecha(hoy, nextHistorial);
      const fechaInicio = fechaErr
        ? (sortHistorialCronologico(nextHistorial).slice(-1)[0]?.fecha_inicio ?? hoy)
        : hoy;
      nextHistorial = applyCambioAsignacion(nextHistorial, {
        id: nextAsignacionId(),
        sucursal_id: sucursal.id,
        sucursal_nombre: sucursal.nombre,
        servicio_id: servicio?.id ?? null,
        servicio_nombre: servicio?.nombre ?? null,
        fecha_inicio: fechaInicio,
      });
    }
  }

  mockEmpleados[idx] = {
    ...actual,
    ...(cambios.nombre !== undefined ? { nombre: cambios.nombre } : {}),
    ...(cambios.correo !== undefined ? { correo: cambios.correo } : {}),
    ...(cambios.telefono !== undefined ? { telefono: cambios.telefono } : {}),
    ...(cambios.activo !== undefined ? { activo: cambios.activo } : {}),
    ...(cambios.foto_url !== undefined ? { foto_url: cambios.foto_url } : {}),
    numero_empleado: nextNumero,
    sitio_ids: nextSitioIds,
    servicio_id: nextServicioId,
    historial_asignaciones: nextHistorial,
  };

  syncMockEmployeeIdentityOnly(mockEmpleados[idx]);

  return cloneEmpleado(mockEmpleados[idx]);
}

export async function cambiarAsignacionEmpleado(
  empleadoId: number,
  payload: CambiarAsignacionPayload,
): Promise<Empleado> {
  if (!MOCK) {
    return apiRequest<Empleado>(
      `/api/empleados/${empleadoId}/asignaciones`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      true,
    );
  }

  await delay(180);
  const emp = mockEmpleados.find((e) => e.id === empleadoId);
  if (!emp) {
    throw new Error('No se encontró el empleado seleccionado.');
  }

  const sitio = mockSitios.find((s) => s.id === payload.sitio_id);
  if (!sitio) {
    throw new Error('Selecciona una sucursal válida.');
  }

  let servicio: Servicio | null = null;
  if (payload.servicio_id !== null) {
    servicio = (sitio.servicios ?? []).find((srv) => srv.id === payload.servicio_id) ?? null;
    if (!servicio) {
      throw new Error('El servicio seleccionado no pertenece a la sucursal.');
    }
  }

  const historialActual = emp.historial_asignaciones ?? [];
  const fechaErr = validateNuevaAsignacionFecha(payload.fecha_inicio, historialActual);
  if (fechaErr) {
    throw new Error(fechaErr);
  }

  emp.sitio_ids = [sitio.id];
  emp.servicio_id = servicio?.id ?? null;
  emp.historial_asignaciones = applyCambioAsignacion(historialActual, {
    id: nextAsignacionId(),
    sucursal_id: sitio.id,
    sucursal_nombre: sitio.nombre,
    servicio_id: servicio?.id ?? null,
    servicio_nombre: servicio?.nombre ?? null,
    fecha_inicio: payload.fecha_inicio.trim(),
  });

  // No se modifican fichajes, alertas ni correcciones ya registrados.
  return cloneEmpleado(emp);
}

function blobToDataUrl(archivo: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    if (typeof FileReader === 'undefined') {
      resolve('');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      resolve(typeof reader.result === 'string' ? reader.result : '');
    };
    reader.onerror = () => {
      reject(new Error('No fue posible procesar el archivo de imagen.'));
    };
    reader.readAsDataURL(archivo);
  });
}

export async function subirFotoEmpleado(
  id: number,
  archivo: Blob | File,
): Promise<{ foto_url: string }> {
  if (!MOCK) {
    const formData = new FormData();
    formData.append('foto', archivo, archivo instanceof File ? archivo.name : 'foto.jpg');
    return apiRequest<{ foto_url: string }>(
      `/api/empleados/${id}/foto`,
      {
        method: 'POST',
        body: formData,
      },
      true,
    );
  }

  await delay(160);
  const emp = mockEmpleados.find((e) => e.id === id);
  if (!emp) {
    throw new Error('No se encontró el empleado para actualizar su foto.');
  }

  const dataUrl = await blobToDataUrl(archivo);
  emp.foto_url = dataUrl || emp.foto_url || null;
  return { foto_url: emp.foto_url ?? '' };
}

export async function enviarEnlaceContrasena(
  id: number,
): Promise<{ estado_contrasena: EstadoContrasena }> {
  if (!MOCK) {
    return apiRequest<{ estado_contrasena: EstadoContrasena }>(
      `/api/empleados/${id}/enviar-enlace`,
      {
        method: 'POST',
        body: JSON.stringify({ remitente: MAIL_FROM }),
      },
      true,
    );
  }

  await delay(220);
  const emp = mockEmpleados.find((e) => e.id === id);
  if (!emp) {
    throw new Error('No se encontró el empleado solicitado.');
  }
  if (!emp.correo.trim()) {
    throw new Error('El empleado no tiene un correo registrado para enviar el enlace.');
  }

  emp.estado_contrasena = 'pendiente';
  return { estado_contrasena: 'pendiente' };
}

export async function getSitios(): Promise<Sitio[]> {
  if (!MOCK) {
    return apiRequest<Sitio[]>('/api/sitios', { method: 'GET' }, true);
  }
  await delay(140);
  return mockSitios.map(cloneSitio);
}

export async function crearSitio(payload: CrearSitioPayload): Promise<Sitio> {
  if (!MOCK) {
    return apiRequest<Sitio>(
      '/api/sitios',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      true,
    );
  }

  await delay(200);
  if (!payload.nombre.trim()) {
    throw new Error('El nombre de la sucursal es obligatorio.');
  }
  const nuevo: Sitio = {
    id: nextId(mockSitios),
    nombre: payload.nombre.trim(),
    direccion: payload.direccion?.trim() || '',
    latitud: payload.latitud,
    longitud: payload.longitud,
    radio_metros: payload.radio_metros,
    activo: true,
    servicios: [],
  };
  mockSitios.push(nuevo);
  return cloneSitio(nuevo);
}

export async function editarSitio(
  id: number,
  payload: EditarSitioPayload,
): Promise<Sitio> {
  if (!MOCK) {
    return apiRequest<Sitio>(
      `/api/sitios/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
      true,
    );
  }

  await delay(180);
  const sitio = mockSitios.find((s) => s.id === id);
  if (!sitio) {
    throw new Error('No se encontró la sucursal solicitada.');
  }
  if (payload.nombre !== undefined) {
    const clean = payload.nombre.trim();
    if (!clean) {
      throw new Error('El nombre de la sucursal es obligatorio.');
    }
    sitio.nombre = clean;
  }
  if (payload.direccion !== undefined) {
    sitio.direccion = payload.direccion.trim();
  }
  if (payload.latitud !== undefined) {
    sitio.latitud = payload.latitud;
  }
  if (payload.longitud !== undefined) {
    sitio.longitud = payload.longitud;
  }
  if (payload.radio_metros !== undefined) {
    sitio.radio_metros = payload.radio_metros;
  }
  if (payload.activo !== undefined) {
    sitio.activo = payload.activo;
  }

  // Actualizar nombre de la sucursal en la asignación activa actual si cambió
  if (payload.nombre !== undefined) {
    for (const emp of mockEmpleados) {
      for (const item of emp.historial_asignaciones ?? []) {
        if (item.sucursal_id === id && item.fecha_fin === null) {
          item.sucursal_nombre = sitio.nombre;
        }
      }
    }
  }

  return cloneSitio(sitio);
}

export async function crearServicio(
  sitioId: number,
  payload: CrearServicioPayload,
): Promise<Servicio> {
  if (!MOCK) {
    return apiRequest<Servicio>(
      `/api/sitios/${sitioId}/servicios`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      true,
    );
  }

  await delay(160);
  const sitio = mockSitios.find((s) => s.id === sitioId);
  if (!sitio) {
    throw new Error('No se encontró la sucursal seleccionada.');
  }
  const nombreClean = payload.nombre.trim();
  if (!nombreClean) {
    throw new Error('Ingresa el nombre del servicio.');
  }
  if (nombreClean.length > 60) {
    throw new Error('El nombre del servicio no puede superar 60 caracteres.');
  }
  const lista = sitio.servicios ?? [];
  if (lista.some((srv) => srv.nombre.toLowerCase() === nombreClean.toLowerCase())) {
    throw new Error(`Ya existe un servicio llamado "${nombreClean}" en esta sucursal.`);
  }
  const nuevo: Servicio = {
    id: nextServicioId(),
    sitio_id: sitioId,
    nombre: nombreClean,
    activo: payload.activo,
  };
  sitio.servicios = [...lista, nuevo];
  return { ...nuevo };
}

export async function editarServicio(
  sitioId: number,
  servicioId: number,
  payload: EditarServicioPayload,
): Promise<Servicio> {
  if (!MOCK) {
    return apiRequest<Servicio>(
      `/api/sitios/${sitioId}/servicios/${servicioId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      },
      true,
    );
  }

  await delay(160);
  const sitio = mockSitios.find((s) => s.id === sitioId);
  if (!sitio) {
    throw new Error('No se encontró la sucursal seleccionada.');
  }
  const servicio = (sitio.servicios ?? []).find((srv) => srv.id === servicioId);
  if (!servicio) {
    throw new Error('No se encontró el servicio solicitado.');
  }
  if (payload.nombre !== undefined) {
    const nombreClean = payload.nombre.trim();
    if (!nombreClean) {
      throw new Error('Ingresa el nombre del servicio.');
    }
    if (nombreClean.length > 60) {
      throw new Error('El nombre del servicio no puede superar 60 caracteres.');
    }
    if (
      (sitio.servicios ?? []).some(
        (srv) => srv.id !== servicioId && srv.nombre.toLowerCase() === nombreClean.toLowerCase(),
      )
    ) {
      throw new Error(`Ya existe un servicio llamado "${nombreClean}" en esta sucursal.`);
    }
    servicio.nombre = nombreClean;
  }
  if (payload.activo !== undefined) {
    servicio.activo = payload.activo;
  }

  if (payload.nombre !== undefined) {
    for (const emp of mockEmpleados) {
      for (const item of emp.historial_asignaciones ?? []) {
        if (item.servicio_id === servicioId && item.fecha_fin === null) {
          item.servicio_nombre = servicio.nombre;
        }
      }
    }
  }

  return { ...servicio };
}

export async function asignarServicioEmpleado(
  empleadoId: number,
  sitioId: number,
  servicioId: number | null,
): Promise<Empleado> {
  if (!MOCK) {
    return apiRequest<Empleado>(
      `/api/empleados/${empleadoId}/servicio`,
      {
        method: 'PUT',
        body: JSON.stringify({ sitio_id: sitioId, servicio_id: servicioId }),
      },
      true,
    );
  }

  await delay(160);
  const emp = mockEmpleados.find((e) => e.id === empleadoId);
  if (!emp) {
    throw new Error('No se encontró el empleado seleccionado.');
  }
  const sitio = mockSitios.find((s) => s.id === sitioId);
  if (!sitio) {
    throw new Error('No se encontró la sucursal seleccionada.');
  }
  let servicio: Servicio | null = null;
  if (servicioId !== null) {
    servicio = (sitio.servicios ?? []).find((srv) => srv.id === servicioId) ?? null;
    if (!servicio) {
      throw new Error('El servicio seleccionado no pertenece a la sucursal.');
    }
  }
  const changed = emp.sitio_ids[0] !== sitioId || (emp.servicio_id ?? null) !== (servicioId ?? null);
  emp.sitio_ids = [sitioId];
  emp.servicio_id = servicioId;
  if (changed) {
    const historialActual = emp.historial_asignaciones ?? [];
    const hoy = todayIsoDate();
    const fechaErr = validateNuevaAsignacionFecha(hoy, historialActual);
    const fechaInicio = fechaErr
      ? (sortHistorialCronologico(historialActual).slice(-1)[0]?.fecha_inicio ?? hoy)
      : hoy;
    emp.historial_asignaciones = applyCambioAsignacion(historialActual, {
      id: nextAsignacionId(),
      sucursal_id: sitio.id,
      sucursal_nombre: sitio.nombre,
      servicio_id: servicio?.id ?? null,
      servicio_nombre: servicio?.nombre ?? null,
      fecha_inicio: fechaInicio,
    });
  }
  // No modifica fichajes, alertas ni correcciones históricos
  return cloneEmpleado(emp);
}

export async function asignarSitios(
  empleadoId: number,
  sitio_ids: number[],
): Promise<Empleado> {
  if (!MOCK) {
    return apiRequest<Empleado>(
      `/api/empleados/${empleadoId}/sitios`,
      {
        method: 'PUT',
        body: JSON.stringify({ sitio_ids }),
      },
      true,
    );
  }

  await delay(180);
  const emp = mockEmpleados.find((e) => e.id === empleadoId);
  if (!emp) {
    throw new Error('No se encontró el empleado para asignar sucursales.');
  }
  emp.sitio_ids = [...sitio_ids];
  if (sitio_ids.length > 0) {
    const firstSite = mockSitios.find((s) => s.id === sitio_ids[0]);
    const belongs = (firstSite?.servicios ?? []).some((srv) => srv.id === emp.servicio_id);
    if (!belongs) {
      emp.servicio_id = firstSite?.servicios?.[0]?.id ?? null;
    }
  } else {
    emp.servicio_id = null;
  }
  return cloneEmpleado(emp);
}

export async function getAsistenciaHoy(): Promise<RegistroAsistenciaHoy[]> {
  if (!MOCK) {
    return apiRequest<RegistroAsistenciaHoy[]>('/api/asistencia/hoy', { method: 'GET' }, true);
  }
  await delay(180);
  return mockAsistenciaHoy.map((r) => ({ ...r }));
}

export async function getSospechosos(fecha?: string): Promise<RegistroSospechoso[]> {
  if (!MOCK) {
    const query = fecha ? `?fecha=${encodeURIComponent(fecha)}` : '';
    return apiRequest<RegistroSospechoso[]>(`/api/sospechosos${query}`, { method: 'GET' }, true);
  }
  await delay(160);
  const rows = fecha
    ? mockSospechosos.filter((s) => s.fecha_hora.startsWith(fecha))
    : mockSospechosos;
  return rows.map((s) => ({ ...s }));
}

export async function getAjustes(): Promise<Ajuste[]> {
  if (!MOCK) {
    return apiRequest<Ajuste[]>('/api/ajustes', { method: 'GET' }, true);
  }
  await delay(150);
  return mockAjustes.map((a) => ({ ...a }));
}

export async function crearAjuste(datos: CrearAjustePayload): Promise<Ajuste> {
  if (!MOCK) {
    return apiRequest<Ajuste>(
      '/api/ajustes',
      {
        method: 'POST',
        body: JSON.stringify(datos),
      },
      true,
    );
  }

  await delay(200);
  const emp = mockEmpleados.find((e) => e.id === datos.empleado_id);
  if (!emp) {
    throw new Error('Selecciona un empleado válido para proponer la corrección.');
  }
  if (!datos.fecha.trim() || !datos.hora_propuesta.trim()) {
    throw new Error('Indica la fecha y la hora propuesta de la corrección.');
  }
  if (!datos.motivo.trim()) {
    throw new Error('Selecciona o describe el motivo de la corrección.');
  }

  const motivoTexto = datos.comentario?.trim()
    ? `${datos.motivo.trim()}: ${datos.comentario.trim()}`
    : datos.motivo.trim();
  const asignacionFecha = findAsignacionParaFecha(emp.historial_asignaciones, datos.fecha);
  const { sucursal, servicio } = resolveSucursalServicioForEmpleado(emp);

  const nuevo: Ajuste = {
    id: nextId(mockAjustes),
    empleado_id: emp.id,
    numero_empleado: emp.numero_empleado,
    empleado_nombre: emp.nombre,
    sitio_nombre: asignacionFecha?.sucursal_nombre ?? sucursal?.nombre ?? null,
    servicio_nombre: asignacionFecha?.servicio_nombre ?? servicio?.nombre ?? null,
    fecha: datos.fecha,
    tipo: datos.tipo,
    hora_propuesta: datos.hora_propuesta,
    motivo: motivoTexto,
    estado: 'pendiente_empleado',
    creado_en: nowTimestamp(),
    autorizado_en: null,
  };
  mockAjustes.unshift(nuevo);
  return { ...nuevo };
}

export async function autorizarAjuste(id: number): Promise<Ajuste> {
  if (!MOCK) {
    return apiRequest<Ajuste>(`/api/ajustes/${id}/autorizar`, { method: 'POST' }, true);
  }

  await delay(180);
  const ajuste = mockAjustes.find((a) => a.id === id);
  if (!ajuste) {
    throw new Error('No se encontró la corrección solicitada.');
  }
  if (ajuste.estado === 'pendiente_empleado') {
    throw new Error('El empleado aún no ha aceptado esta corrección.');
  }
  if (ajuste.estado === 'rechazado_empleado') {
    throw new Error('No se puede autorizar una corrección rechazada por el empleado.');
  }
  if (ajuste.estado === 'autorizado') {
    throw new Error('Esta corrección ya fue autorizada anteriormente.');
  }
  ajuste.estado = 'autorizado';
  ajuste.autorizado_en = nowTimestamp();
  return { ...ajuste };
}

export async function getResumen(
  empleadoId: number,
  inicio: string,
  fin: string,
): Promise<ResumenEmpleado> {
  if (!MOCK) {
    const params = new URLSearchParams({ inicio, fin });
    return apiRequest<ResumenEmpleado>(
      `/api/resumen/${empleadoId}?${params.toString()}`,
      { method: 'GET' },
      true,
    );
  }

  await delay(200);
  const emp = mockEmpleados.find((e) => e.id === empleadoId);
  if (!emp) {
    throw new Error('No se encontró el empleado seleccionado.');
  }
  if (!inicio || !fin || inicio > fin) {
    throw new Error('El rango de fechas del periodo no es válido.');
  }

  const startUtc = new Date(`${inicio}T00:00:00Z`);
  const endUtc = new Date(`${fin}T00:00:00Z`);
  const dias: ResumenEmpleado['dias'] = [];
  const cursor = new Date(startUtc);
  let dayIdx = 0;

  while (cursor <= endUtc && dayIdx < 31) {
    const dow = cursor.getUTCDay();
    if (dow !== 0) {
      const fechaStr = cursor.toISOString().slice(0, 10);
      // Semana 1 (dayIdx 0..4): 8.1 h extra en total (90% del límite semanal de 9 h extra)
      // Semana 2 (dayIdx 6..11): 5 días con 10.5 h (12.5 h extra => 9 dobles + 3.5 triples) + 1 jornada incompleta (4.5 h)
      const isIncomplete = dayIdx === 11;
      const isHeavyOvertime = dayIdx >= 6 && dayIdx <= 10;
      const isNinetyPercentOvertime = dayIdx === 1 || dayIdx === 3 || dayIdx === 4;
      const isNinetyPercentPeak = dayIdx === 2;

      const horasTrab = isIncomplete
        ? 4.5
        : isHeavyOvertime
          ? 10.5
          : isNinetyPercentPeak
            ? 10.1
            : isNinetyPercentOvertime
              ? 10.0
              : 8.0;
      const horasOrd = Number(Math.min(horasTrab, 8).toFixed(1));
      const horasExt = Number(Math.max(0, horasTrab - 8).toFixed(1));

      dias.push({
        fecha: fechaStr,
        entrada: '08:00',
        salida: isIncomplete
          ? null
          : isHeavyOvertime
            ? '18:30'
            : isNinetyPercentPeak
              ? '18:06'
              : isNinetyPercentOvertime
                ? '18:00'
                : '16:00',
        horas_trabajadas: horasTrab,
        horas_ordinarias: horasOrd,
        horas_extra: horasExt,
        jornada_incompleta: isIncomplete,
        estado: isIncomplete ? 'Jornada incompleta' : 'Completa',
        nota: isIncomplete ? 'Sin registro de salida' : null,
      });
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    dayIdx += 1;
  }

  const authorizedCount = mockAjustes.filter(
    (a) => a.empleado_id === empleadoId && a.estado === 'autorizado',
  ).length;
  const { sucursal, servicio } = resolveSucursalServicioForEmpleado(emp);

  return {
    empleado_id: emp.id,
    numero_empleado: emp.numero_empleado,
    nombre: emp.nombre,
    sitio_nombre: sucursal?.nombre ?? null,
    servicio_nombre: servicio?.nombre ?? null,
    periodo_inicio: inicio,
    periodo_fin: fin,
    dias_trabajados: dias.length,
    horas_totales: Number(dias.reduce((acc, d) => acc + d.horas_trabajadas, 0).toFixed(1)),
    retardos: emp.id % 3 === 0 ? 2 : 1,
    faltas: emp.activo ? 0 : 2,
    ajustes_autorizados: authorizedCount,
    dias,
  };
}

export async function getCalendario(
  anio: number,
  mes: number,
  sitioId?: number | 'todos',
  servicioId?: number | 'todos',
): Promise<CalendarioMensual> {
  if (!MOCK) {
    const params = new URLSearchParams({
      anio: String(anio),
      mes: String(mes),
    });
    if (sitioId && sitioId !== 'todos') {
      params.set('sitio_id', String(sitioId));
    }
    if (servicioId && servicioId !== 'todos') {
      params.set('servicio_id', String(servicioId));
    }
    return apiRequest<CalendarioMensual>(
      `/api/calendario?${params.toString()}`,
      { method: 'GET' },
      true,
    );
  }

  await delay(180);

  if (!Number.isInteger(anio) || !Number.isInteger(mes) || mes < 1 || mes > 12) {
    throw new Error('Selecciona un mes y año válidos para consultar el calendario.');
  }

  const sitiosCalendario = mockSitios.map(cloneSitio);
  const totalDias = getDaysInMonth(anio, mes);
  const mm = String(mes).padStart(2, '0');

  const today = new Date();
  const isCurrentMonth =
    anio === today.getFullYear() && mes === today.getMonth() + 1;
  const isFutureMonth =
    anio > today.getFullYear() ||
    (anio === today.getFullYear() && mes > today.getMonth() + 1);
  const cutoffDay = isCurrentMonth ? Math.min(today.getDate(), totalDias) : totalDias;

  const filas: FilaCalendarioEmpleado[] = mockEmpleados
    .map((emp) => {
      const { sucursal, servicio } = resolveSucursalServicioForEmpleado(emp);
      const assignedSite = sucursal ?? sitiosCalendario[0];
      const diasMap: Record<string, CeldaCalendario> = {};

      for (let day = 1; day <= totalDias; day += 1) {
        const dd = String(day).padStart(2, '0');
        const fecha = `${anio}-${mm}-${dd}`;
        const dow = new Date(Date.UTC(anio, mes - 1, day)).getUTCDay();
        const isRestDay = dow === 0 || (assignedSite.id === 1 && dow === 6);

        let codigo: CodigoCalendario = 'A';
        let horaEntrada: string | null = null;
        let horaSalida: string | null = null;
        let horasTrabajadas: number | null = null;
        let estadoDia = 'Asistencia';
        let fotoUrl: string | null = null;

        if (isRestDay) {
          codigo = 'D';
          estadoDia = 'Descanso programado';
        } else if (isFutureMonth || day > cutoffDay) {
          codigo = 'S';
          estadoDia = 'Sin registro';
        } else if (!emp.activo && day > 6) {
          codigo = 'S';
          estadoDia = 'Sin registro';
        } else {
          const seed = (emp.id * 7 + day * 3 + mes) % 19;
          if (seed === 2) {
            codigo = 'F';
            horasTrabajadas = 0;
            estadoDia = 'Falta injustificada';
          } else if (seed === 5 || seed === 11) {
            codigo = 'R';
            const minRetardo = 12 + ((emp.id + day) % 18);
            horaEntrada = `08:${String(minRetardo).padStart(2, '0')}`;
            horaSalida = '17:05';
            horasTrabajadas = Number((8 - minRetardo / 60).toFixed(1));
            estadoDia = `Retardo (${minRetardo} min)`;
            fotoUrl =
              (emp.id + day) % 2 === 0
                ? assignedSite.id === 2
                  ? registroPlantaImg
                  : registroOficinaImg
                : null;
          } else if (seed === 16) {
            codigo = 'S';
            estadoDia = 'Sin registro';
          } else {
            codigo = 'A';
            const minEntrada = (emp.id + day) % 6;
            horaEntrada = `08:0${minEntrada}`;
            horaSalida = assignedSite.id === 2 ? '17:10' : '17:02';
            horasTrabajadas = 8.0;
            estadoDia = 'Asistencia';
            fotoUrl =
              (emp.id + day) % 3 !== 0
                ? assignedSite.id === 2
                  ? registroPlantaImg
                  : registroOficinaImg
                : null;
          }
        }

        diasMap[fecha] = {
          fecha,
          codigo,
          sitio_nombre: assignedSite.nombre,
          servicio_nombre: servicio?.nombre ?? null,
          hora_entrada: horaEntrada,
          hora_salida: horaSalida,
          horas_trabajadas: horasTrabajadas,
          estado_dia: estadoDia,
          foto_url: fotoUrl,
        };
      }

      return {
        empleado_id: emp.id,
        numero_empleado: emp.numero_empleado,
        nombre: emp.nombre,
        sitio_id: assignedSite.id,
        sitio_nombre: assignedSite.nombre,
        servicio_id: servicio?.id ?? null,
        servicio_nombre: servicio?.nombre ?? null,
        dias: diasMap,
      };
    })
    .filter((fila) => {
      if (sitioId && sitioId !== 'todos' && fila.sitio_id !== sitioId) return false;
      if (servicioId && servicioId !== 'todos' && (fila.servicio_id ?? null) !== servicioId) {
        return false;
      }
      return true;
    });

  return {
    anio,
    mes,
    sitios: sitiosCalendario,
    filas,
  };
}

// --- Textos legales y configuración de la empresa (MOCK = true) ---

function cloneSecciones(secciones: SeccionDocumentoLegal[]): SeccionDocumentoLegal[] {
  return secciones.map((s) => ({ ...s }));
}

const INITIAL_AVISO_PRIVACIDAD_SECCIONES: SeccionDocumentoLegal[] = [
  {
    id: 'aviso-1',
    titulo: 'Responsable',
    contenido:
      'Responsable: [Razón social], con domicilio en [domicilio] y correo de privacidad [correo de privacidad].',
  },
  {
    id: 'aviso-2',
    titulo: 'Datos personales que recabamos',
    contenido:
      'Datos personales que recabamos: nombre, número de empleado, correo electrónico, teléfono, fotografía de perfil, fotografía al registrar entrada o salida, ubicación geográfica en el momento del registro, dirección IP y datos del dispositivo al fichar, y horas de entrada y salida.',
  },
  {
    id: 'aviso-3',
    titulo: 'Finalidades',
    contenido:
      `Finalidades:\n1. Llevar el registro electrónico de su jornada laboral mediante ${APP_NAME}, conforme a la Ley Federal del Trabajo.\n2. Verificar que el registro se realice en las sucursales autorizadas.\n3. Calcular horas, retardos, faltas y horas extra para el pago de nómina.\n4. Enviarle avisos relacionados con su relación laboral, como el enlace para crear su contraseña.\n5. Conservar la evidencia de su jornada durante los plazos que exige la ley.`,
  },
  {
    id: 'aviso-4',
    titulo: 'Finalidades que requieren su consentimiento',
    contenido:
      'Finalidades que requieren su consentimiento: el uso de la ubicación y de la fotografía al registrar su jornada. Usted lo otorga al aceptar el Consentimiento de ubicación y fotografía.',
  },
  {
    id: 'aviso-5',
    titulo: 'Datos sensibles',
    contenido:
      `Datos sensibles: ${APP_NAME} no utiliza reconocimiento facial ni datos biométricos. Cualquier cambio en ese sentido requerirá una nueva versión de este aviso y un consentimiento expreso.`,
  },
  {
    id: 'aviso-6',
    titulo: 'Transferencias',
    contenido:
      'Transferencias: no vendemos ni cedemos sus datos. Se comparten únicamente con los proveedores que los procesan a nombre de [Razón social] (hosting y correo electrónico) y con las autoridades cuando la ley lo requiera, como la STPS, el IMSS y el SAT.',
  },
  {
    id: 'aviso-7',
    titulo: 'Derechos ARCO',
    contenido:
      'Derechos ARCO: puede solicitar acceso, rectificación, cancelación u oposición escribiendo a [correo de privacidad]. Las respuestas se darán en los plazos que establece la ley.',
  },
  {
    id: 'aviso-8',
    titulo: 'Limitación del uso',
    contenido:
      'Limitación del uso: registrar la jornada es obligatorio por ley, por lo que no puede oponerse a esa finalidad. Sí puede retirar su consentimiento de ubicación y fotografía, en los términos del consentimiento.',
  },
  {
    id: 'aviso-9',
    titulo: 'Cambios',
    contenido:
      `Cambios: cualquier modificación se publicará en la aplicación y en el panel de ${APP_NAME}, y se le pedirá aceptarla de nuevo.`,
  },
  {
    id: 'aviso-10',
    titulo: 'Versión y última actualización',
    contenido: 'Versión 1.0. Última actualización: [fecha].',
  },
];

const INITIAL_CONSENTIMIENTO_SECCIONES: SeccionDocumentoLegal[] = [
  {
    id: 'cons-1',
    titulo: 'Autorización de ubicación y fotografía',
    contenido:
      `Autorizo que [Razón social] obtenga mi ubicación en el momento en que registre mi entrada o salida, y una fotografía de mí al momento de fichar en ${APP_NAME}, únicamente para verificar que mi registro se realiza en una sucursal autorizada y como evidencia de mi jornada. No se da seguimiento a mi ubicación fuera de esos momentos.`,
  },
  {
    id: 'cons-2',
    titulo: 'Retiro del consentimiento',
    contenido:
      'Puedo retirar este consentimiento en cualquier momento. Si lo hago, mi asistencia se registrará por el procedimiento alterno que indique el Reglamento de uso del registro electrónico.',
  },
];

const INITIAL_REGLAMENTO_SECCIONES: SeccionDocumentoLegal[] = [
  {
    id: 'reg-1',
    titulo: 'Artículo 1. Objeto.',
    contenido:
      `Artículo 1. Objeto. Este reglamento regula el registro electrónico de la jornada laboral en ${APP_NAME}, conforme al artículo 132 de la Ley Federal del Trabajo.`,
  },
  {
    id: 'reg-2',
    titulo: 'Artículo 2. Alcance.',
    contenido:
      `Artículo 2. Alcance. Aplica a todas las personas trabajadoras y al personal administrativo que utilizan ${APP_NAME} en [Razón social].`,
  },
  {
    id: 'reg-3',
    titulo: 'Artículo 3. Registro personal.',
    contenido:
      'Artículo 3. Registro personal. Cada persona registra únicamente su propia jornada. Su número de empleado y su contraseña son personales e intransferibles.',
  },
  {
    id: 'reg-4',
    titulo: 'Artículo 4. Procedimiento.',
    contenido:
      `Artículo 4. Procedimiento. El registro se realiza desde la aplicación ${APP_NAME}, dentro de la sucursal autorizada. La comida debe durar al menos 30 minutos y se registra como inicio y fin de comida.`,
  },
  {
    id: 'reg-5',
    titulo: 'Artículo 5. Ajustes.',
    contenido:
      `Artículo 5. Ajustes. Cuando se omita un registro por olvido o por falla técnica, la persona trabajadora puede solicitar un ajuste por escrito a través de ${APP_NAME}, dentro del plazo de [plazo por definir]. El ajuste requiere autorización de Recursos Humanos y la aceptación de la persona trabajadora.`,
  },
  {
    id: 'reg-6',
    titulo: 'Artículo 6. Confirmación de periodo.',
    contenido:
      'Artículo 6. Confirmación de periodo. Antes del pago de nómina, la persona trabajadora revisa su resumen de horas y puede confirmarlo o impugnarlo dentro del plazo de [plazo por definir]. [Efecto si no responde: por definir con abogado.]',
  },
  {
    id: 'reg-7',
    titulo: 'Artículo 7. Horas extra.',
    contenido:
      'Artículo 7. Horas extra. Solo se pagan las horas extra autorizadas previamente por escrito. Se respetan los límites legales: hasta 3 horas diarias, hasta 3 días por semana y hasta 9 horas a la semana.',
  },
  {
    id: 'reg-8',
    titulo: 'Artículo 8. Jornada.',
    contenido:
      'Artículo 8. Jornada. La jornada no debe exceder los límites legales vigentes. A partir de 2027, el máximo semanal es de 46 horas, conforme a la reforma publicada en el Diario Oficial de la Federación el 1 de mayo de 2026.',
  },
  {
    id: 'reg-9',
    titulo: 'Artículo 9. Conservación.',
    contenido:
      'Artículo 9. Conservación. Los registros se conservan durante la relación laboral y el plazo que establece la ley después de concluida.',
  },
  {
    id: 'reg-10',
    titulo: 'Artículo 10. Seguridad e inmutabilidad.',
    contenido:
      'Artículo 10. Seguridad e inmutabilidad. Los registros no se editan ni se eliminan. Las correcciones se hacen mediante nuevos registros vinculados al original.',
  },
  {
    id: 'reg-11',
    titulo: 'Artículo 11. Uso indebido.',
    contenido:
      'Artículo 11. Uso indebido. Registrar la jornada de otra persona, simular la ubicación o alterar datos se considera falta grave conforme al Reglamento Interior de Trabajo.',
  },
  {
    id: 'reg-12',
    titulo: 'Artículo 12. Aceptación.',
    contenido:
      `Artículo 12. Aceptación. La aceptación de este reglamento se registra en ${APP_NAME} con fecha, hora y dirección IP.`,
  },
  {
    id: 'reg-13',
    titulo: 'Artículo 13. Vigencia.',
    contenido: 'Artículo 13. Vigencia. Entra en vigor el [fecha].',
  },
];

let mockDatosEmpresaLegal: DatosEmpresaLegal = { ...DEFAULT_DATOS_EMPRESA };

const mockDocumentosLegales: DocumentoLegal[] = [
  {
    id: 'aviso-privacidad',
    titulo: 'Aviso de privacidad integral',
    version: '1.0',
    estado: 'publicado',
    version_publicada: '1.0',
    secciones_publicadas: cloneSecciones(INITIAL_AVISO_PRIVACIDAD_SECCIONES),
    secciones: cloneSecciones(INITIAL_AVISO_PRIVACIDAD_SECCIONES),
    actualizado_en: '2026-12-01 10:00',
    publicado_en: '2026-12-01 10:00',
    publicado_por: 'Administrador (admin@empresa.mx)',
    total_historial: 1,
  },
  {
    id: 'consentimiento-ubicacion-fotografia',
    titulo: 'Consentimiento de ubicación y fotografía',
    version: '1.0',
    estado: 'publicado',
    version_publicada: '1.0',
    secciones_publicadas: cloneSecciones(INITIAL_CONSENTIMIENTO_SECCIONES),
    secciones: cloneSecciones(INITIAL_CONSENTIMIENTO_SECCIONES),
    actualizado_en: '2026-12-01 10:05',
    publicado_en: '2026-12-01 10:05',
    publicado_por: 'Administrador (admin@empresa.mx)',
    total_historial: 1,
  },
  {
    id: 'reglamento-registro-electronico',
    titulo: 'Reglamento de uso del registro electrónico',
    version: '1.0',
    estado: 'borrador',
    version_publicada: null,
    secciones_publicadas: null,
    secciones: cloneSecciones(INITIAL_REGLAMENTO_SECCIONES),
    actualizado_en: '2026-12-10 16:30',
    publicado_en: null,
    publicado_por: null,
    total_historial: 0,
  },
];

const mockHistorialDocumentos: Record<string, VersionHistorialDocumento[]> = {
  'aviso-privacidad': [
    {
      version: '1.0',
      fecha_publicacion: '2026-12-01 10:00',
      publicado_por: 'Administrador (admin@empresa.mx)',
      secciones: cloneSecciones(INITIAL_AVISO_PRIVACIDAD_SECCIONES),
    },
  ],
  'consentimiento-ubicacion-fotografia': [
    {
      version: '1.0',
      fecha_publicacion: '2026-12-01 10:05',
      publicado_por: 'Administrador (admin@empresa.mx)',
      secciones: cloneSecciones(INITIAL_CONSENTIMIENTO_SECCIONES),
    },
  ],
  'reglamento-registro-electronico': [],
};

function cloneDocumentoLegal(doc: DocumentoLegal): DocumentoLegal {
  return {
    ...doc,
    secciones: cloneSecciones(doc.secciones),
    secciones_publicadas: doc.secciones_publicadas
      ? cloneSecciones(doc.secciones_publicadas)
      : null,
  };
}

export async function getDatosEmpresaLegales(): Promise<DatosEmpresaLegal> {
  if (!MOCK) {
    return apiRequest<DatosEmpresaLegal>('/api/documentos/empresa', { method: 'GET' }, true);
  }
  await delay(100);
  return { ...mockDatosEmpresaLegal };
}

export async function guardarDatosEmpresaLegales(
  datos: DatosEmpresaLegal,
): Promise<DatosEmpresaLegal> {
  if (!MOCK) {
    return apiRequest<DatosEmpresaLegal>(
      '/api/documentos/empresa',
      {
        method: 'PUT',
        body: JSON.stringify(datos),
      },
      true,
    );
  }
  await delay(140);
  mockDatosEmpresaLegal = {
    razon_social: datos.razon_social.trim(),
    domicilio: datos.domicilio.trim(),
    correo_privacidad: datos.correo_privacidad.trim(),
    fecha_vigor: datos.fecha_vigor.trim(),
  };
  return { ...mockDatosEmpresaLegal };
}

export async function getDocumentos(): Promise<DocumentoLegal[]> {
  if (!MOCK) {
    return apiRequest<DocumentoLegal[]>('/api/documentos', { method: 'GET' }, true);
  }
  await delay(150);
  return mockDocumentosLegales.map(cloneDocumentoLegal);
}

export async function guardarBorrador(
  id: string,
  contenido: ContenidoDocumentoLegal,
): Promise<DocumentoLegal> {
  if (!MOCK) {
    return apiRequest<DocumentoLegal>(
      `/api/documentos/${encodeURIComponent(id)}/borrador`,
      {
        method: 'PUT',
        body: JSON.stringify(contenido),
      },
      true,
    );
  }

  await delay(180);
  const idx = mockDocumentosLegales.findIndex((d) => d.id === id);
  if (idx === -1) {
    throw new Error('No se encontró el documento legal solicitado.');
  }
  if (!contenido.secciones || contenido.secciones.length === 0) {
    throw new Error('El documento debe incluir al menos una sección con contenido.');
  }

  const actual = mockDocumentosLegales[idx];
  const seccionesLimpias = contenido.secciones.map((sec, index) => ({
    id: sec.id || `${id}-sec-${index + 1}`,
    titulo: sec.titulo.trim() || `Sección ${index + 1}`,
    contenido: sec.contenido.trim(),
  }));

  if (seccionesLimpias.some((sec) => !sec.contenido)) {
    throw new Error('Completa el texto de todas las secciones antes de guardar el borrador.');
  }

  // Si el documento estaba publicado, editarlo crea un borrador con la siguiente versión;
  // la versión publicada sigue vigente hasta que se publique el borrador.
  const nextVersion =
    actual.estado === 'publicado'
      ? incrementLegalVersion(actual.version_publicada ?? actual.version)
      : actual.version;

  const actualizado: DocumentoLegal = {
    ...actual,
    version: nextVersion,
    estado: 'borrador',
    secciones: cloneSecciones(seccionesLimpias),
    actualizado_en: nowTimestamp(),
  };

  mockDocumentosLegales[idx] = actualizado;
  return cloneDocumentoLegal(actualizado);
}

export async function publicarDocumento(id: string): Promise<DocumentoLegal> {
  if (!MOCK) {
    return apiRequest<DocumentoLegal>(
      `/api/documentos/${encodeURIComponent(id)}/publicar`,
      {
        method: 'POST',
      },
      true,
    );
  }

  await delay(220);
  const idx = mockDocumentosLegales.findIndex((d) => d.id === id);
  if (idx === -1) {
    throw new Error('No se encontró el documento legal para publicar.');
  }

  const actual = mockDocumentosLegales[idx];
  const perfil = getAdminPerfil();
  const timestamp = nowTimestamp();
  const publicadoPor = `${perfil.nombre} (${perfil.correo})`;

  const seccionesPublicadas = cloneSecciones(actual.secciones);
  const historialActual = mockHistorialDocumentos[id] ?? [];
  const nuevaEntradaHistorial: VersionHistorialDocumento = {
    version: actual.version,
    fecha_publicacion: timestamp,
    publicado_por: publicadoPor,
    secciones: cloneSecciones(seccionesPublicadas),
  };

  mockHistorialDocumentos[id] = [nuevaEntradaHistorial, ...historialActual];

  const publicado: DocumentoLegal = {
    ...actual,
    estado: 'publicado',
    version_publicada: actual.version,
    secciones_publicadas: cloneSecciones(seccionesPublicadas),
    secciones: cloneSecciones(seccionesPublicadas),
    actualizado_en: timestamp,
    publicado_en: timestamp,
    publicado_por: publicadoPor,
    total_historial: mockHistorialDocumentos[id].length,
  };

  mockDocumentosLegales[idx] = publicado;
  return cloneDocumentoLegal(publicado);
}

export async function getHistorial(id: string): Promise<VersionHistorialDocumento[]> {
  if (!MOCK) {
    return apiRequest<VersionHistorialDocumento[]>(
      `/api/documentos/${encodeURIComponent(id)}/historial`,
      { method: 'GET' },
      true,
    );
  }
  await delay(140);
  const entries = mockHistorialDocumentos[id] ?? [];
  return entries.map((entry) => ({
    ...entry,
    secciones: cloneSecciones(entry.secciones),
  }));
}

// ---------------------------------------------------------------------------
// Actualizaciones del sistema (panel de administración y app de fichaje)
// ---------------------------------------------------------------------------

const MOCK_ARCHIVOS_PAQUETE_42: string[] = [
  'index.html',
  'fichaje/index.html',
  'assets/panel-app.js',
  'assets/panel-styles.css',
  'assets/fichaje-app.js',
  'assets/fichaje-styles.css',
  'manifest.json',
  'sw.js',
  'assets/vendor-react.js',
  'assets/vendor-icons.js',
  'assets/dashboard-chunk.js',
  'assets/empleados-chunk.js',
  'assets/sucursales-chunk.js',
  'assets/calendario-chunk.js',
  'assets/alertas-chunk.js',
  'assets/correcciones-chunk.js',
  'assets/reportes-chunk.js',
  'assets/configuracion-chunk.js',
  'assets/textos-legales-chunk.js',
  'assets/sistema-update-chunk.js',
  'assets/geofence-worker.js',
  'assets/camera-capture.js',
  'assets/csv-export.js',
  'assets/date-utils.js',
  'assets/print-reportes.css',
  'assets/mobile-nav.css',
  'fichaje/manifest.json',
  'fichaje/sw.js',
  'fichaje/assets/login-chunk.js',
  'fichaje/assets/checador-chunk.js',
  'fichaje/assets/historial-chunk.js',
  'fichaje/assets/aceptaciones-chunk.js',
  'fichaje/assets/offline-queue.js',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png',
  'fichaje/icons/icon-192.png',
  'fichaje/icons/icon-512.png',
  'fonts/system-fallback.css',
  'locales/es-MX.json',
  'version.json',
  'robots.txt',
];

let mockHistorialActualizaciones: VersionActualizacionSistema[] = [
  {
    id: 'upd-hist-3',
    version: '1.0.0',
    fecha: '2026-12-10 14:20',
    aplicado_por: 'Administrador (admin@empresa.mx)',
    estado: 'aplicada',
    es_actual: true,
  },
  {
    id: 'upd-hist-2',
    version: '0.9.5',
    fecha: '2026-11-28 09:40',
    aplicado_por: 'Administrador (admin@empresa.mx)',
    estado: 'restaurada',
    es_actual: false,
  },
  {
    id: 'upd-hist-1',
    version: '0.9.0',
    fecha: '2026-11-12 17:05',
    aplicado_por: 'Administrador (admin@empresa.mx)',
    estado: 'aplicada',
    es_actual: false,
  },
];

interface MockPendingUpdate {
  id: string;
  version_nueva: string;
  simularErrorAplicar: boolean;
}

const mockValidacionesPendientes = new Map<string, MockPendingUpdate>();
let mockUpdateCounter = 4;

export async function getHistorialActualizaciones(): Promise<VersionActualizacionSistema[]> {
  if (!MOCK) {
    return apiRequest<VersionActualizacionSistema[]>(
      '/api/sistema/actualizaciones',
      { method: 'GET' },
      true,
    );
  }
  await delay(140);
  return mockHistorialActualizaciones.map((item) => ({ ...item }));
}

export async function validarActualizacion(
  file: File,
): Promise<ResultadoValidacionActualizacion> {
  if (!MOCK) {
    const formData = new FormData();
    formData.append('archivo', file);
    return apiRequest<ResultadoValidacionActualizacion>(
      '/api/sistema/actualizaciones/validar',
      {
        method: 'POST',
        body: formData,
      },
      true,
    );
  }

  await delay(320);

  const clientErr = validateUpdateZipFile(file);
  if (clientErr) {
    throw new Error(clientErr);
  }

  const actual = getVersionActualFromHistorial(mockHistorialActualizaciones);
  const versionActual = actual?.version ?? '1.0.0';
  const lowerName = file.name.toLowerCase();
  const id = `upd-val-${mockUpdateCounter++}`;

  // Simulación de revisión fallida: falta index.html
  if (
    lowerName.includes('sin-index') ||
    lowerName.includes('error') ||
    lowerName.includes('falla') ||
    lowerName.includes('invalido')
  ) {
    return {
      id,
      valido: false,
      version_actual: versionActual,
      version_nueva: null,
      total_archivos: 0,
      archivos_principales: [],
      todos_archivos: [],
      advertencias: [],
      motivo_error:
        'El archivo .zip no contiene index.html en la raíz del paquete. Verifica que comprimiste la carpeta compilada del panel.',
    };
  }

  const versionNueva = extractVersionFromFilename(file.name, versionActual);
  const tieneAdvertencia =
    lowerName.includes('advertencia') ||
    lowerName.includes('aviso') ||
    lowerName.includes('warn') ||
    lowerName.includes('omitido');
  const simularErrorAplicar = lowerName.includes('fallo-aplicar');

  mockValidacionesPendientes.set(id, {
    id,
    version_nueva: versionNueva,
    simularErrorAplicar,
  });

  return {
    id,
    valido: true,
    version_actual: versionActual,
    version_nueva: versionNueva,
    total_archivos: MOCK_ARCHIVOS_PAQUETE_42.length,
    archivos_principales: MOCK_ARCHIVOS_PAQUETE_42.slice(0, 6),
    todos_archivos: [...MOCK_ARCHIVOS_PAQUETE_42],
    advertencias: tieneAdvertencia
      ? ['Archivo no permitido: se omitió (scripts/install.sh)']
      : [],
    motivo_error: null,
  };
}

export async function aplicarActualizacion(
  id: string,
): Promise<RespuestaAplicarActualizacion> {
  if (!MOCK) {
    return apiRequest<RespuestaAplicarActualizacion>(
      `/api/sistema/actualizaciones/${encodeURIComponent(id)}/aplicar`,
      { method: 'POST' },
      true,
    );
  }

  await delay(420);
  const pendiente = mockValidacionesPendientes.get(id);
  if (!pendiente) {
    throw new Error(
      'La revisión del paquete expiró o no es válida. Vuelve a revisar el archivo .zip.',
    );
  }
  if (pendiente.simularErrorAplicar) {
    throw new Error(
      'No fue posible escribir los archivos en el directorio del panel. Se conservó la versión actual sin cambios.',
    );
  }

  const perfil = getAdminPerfil();
  const timestamp = nowTimestamp();
  const nuevoRegistro: VersionActualizacionSistema = {
    id: `upd-hist-${mockUpdateCounter++}`,
    version: pendiente.version_nueva,
    fecha: timestamp,
    aplicado_por: `${perfil.nombre} (${perfil.correo})`,
    estado: 'aplicada',
    es_actual: true,
  };

  mockHistorialActualizaciones = [
    nuevoRegistro,
    ...mockHistorialActualizaciones.map((item) => ({ ...item, es_actual: false })),
  ];
  mockValidacionesPendientes.delete(id);

  return {
    version_nueva: nuevoRegistro.version,
    registro: { ...nuevoRegistro },
    historial: mockHistorialActualizaciones.map((item) => ({ ...item })),
  };
}

export async function restaurarVersion(
  id: string,
): Promise<RespuestaRestaurarVersion> {
  if (!MOCK) {
    return apiRequest<RespuestaRestaurarVersion>(
      `/api/sistema/actualizaciones/${encodeURIComponent(id)}/restaurar`,
      { method: 'POST' },
      true,
    );
  }

  await delay(360);
  const objetivo = mockHistorialActualizaciones.find((item) => item.id === id);
  if (!objetivo) {
    throw new Error('No se encontró la versión solicitada en el respaldo.');
  }
  if (objetivo.es_actual) {
    throw new Error('Esta versión ya es la que se encuentra instalada actualmente.');
  }

  const perfil = getAdminPerfil();
  const timestamp = nowTimestamp();
  const registroRestaurado: VersionActualizacionSistema = {
    id: `upd-hist-${mockUpdateCounter++}`,
    version: objetivo.version,
    fecha: timestamp,
    aplicado_por: `${perfil.nombre} (${perfil.correo})`,
    estado: 'restaurada',
    es_actual: true,
  };

  mockHistorialActualizaciones = [
    registroRestaurado,
    ...mockHistorialActualizaciones.map((item) => ({ ...item, es_actual: false })),
  ];

  return {
    version_restaurada: registroRestaurado.version,
    registro: { ...registroRestaurado },
    historial: mockHistorialActualizaciones.map((item) => ({ ...item })),
  };
}



