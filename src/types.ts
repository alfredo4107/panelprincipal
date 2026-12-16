// Tipo de movimiento mostrado en la tabla de alertas del panel de administración
export type TipoRegistro = 'entrada' | 'inicio_comida' | 'fin_comida' | 'salida';

export type EstadoAsistencia =
  | 'en_jornada'
  | 'en_comida'
  | 'jornada_completa'
  | 'retardo'
  | 'sin_registro'
  | 'fuera_de_geocerca';

export type EstadoAsistenciaDia = 'presente' | 'en_comida' | 'salio' | 'sin_registro';

export type EstadoAjuste =
  | 'pendiente_empleado'
  | 'aceptado_empleado'
  | 'rechazado_empleado'
  | 'autorizado';

export interface Servicio {
  id: number;
  sitio_id: number;
  nombre: string;
  activo: boolean;
}

export interface Sitio {
  id: number;
  nombre: string;
  direccion?: string;
  latitud: number;
  longitud: number;
  radio_metros: number;
  activo?: boolean;
  servicios?: Servicio[];
}

export type EstadoContrasena =
  | 'pendiente'
  | 'creada'
  | 'enlace_vencido'
  | 'sin_enlace';

export interface AsignacionHistorial {
  id: number;
  sucursal_id: number;
  sucursal_nombre: string;
  servicio_id: number | null;
  servicio_nombre: string | null;
  fecha_inicio: string;
  fecha_fin: string | null;
}

export interface CambiarAsignacionPayload {
  sitio_id: number;
  servicio_id: number | null;
  fecha_inicio: string;
}

export interface Empleado {
  id: number;
  numero_empleado: string;
  nombre: string;
  correo: string;
  telefono: string;
  activo: boolean;
  sitio_ids: number[];
  servicio_id?: number | null;
  sucursal_nombre?: string | null;
  servicio_nombre?: string | null;
  foto_url?: string | null;
  estado_contrasena?: EstadoContrasena;
  historial_asignaciones?: AsignacionHistorial[];
}

export interface CrearEmpleadoPayload {
  numero_empleado: string;
  nombre: string;
  correo: string;
  telefono: string;
  sitio_id?: number | null;
  servicio_id?: number | null;
  foto_url?: string | null;
}

export interface EditarEmpleadoPayload {
  numero_empleado?: string;
  nombre?: string;
  correo?: string;
  telefono?: string;
  activo?: boolean;
  sitio_id?: number | null;
  servicio_id?: number | null;
  foto_url?: string | null;
}

export interface CrearSitioPayload {
  nombre: string;
  direccion?: string;
  latitud: number;
  longitud: number;
  radio_metros: number;
}

export interface EditarSitioPayload {
  nombre?: string;
  direccion?: string;
  latitud?: number;
  longitud?: number;
  radio_metros?: number;
  activo?: boolean;
}

export interface CrearServicioPayload {
  nombre: string;
  activo: boolean;
}

export interface EditarServicioPayload {
  nombre?: string;
  activo?: boolean;
}

export interface RegistroAsistenciaHoy {
  empleado_id: number;
  numero_empleado: string;
  nombre: string;
  sitio_nombre: string | null;
  servicio_nombre?: string | null;
  estado: EstadoAsistencia;
  hora_entrada: string | null;
  hora_inicio_comida: string | null;
  hora_fin_comida: string | null;
  hora_salida: string | null;
  minutos_retardo: number;
}

export type CategoriaAlerta = 'sospechoso' | 'rechazado';

export interface RegistroSospechoso {
  id: number;
  empleado_id: number;
  numero_empleado: string;
  nombre: string;
  fecha_hora: string;
  tipo: TipoRegistro;
  sitio_nombre: string | null;
  servicio_nombre?: string | null;
  motivo: string;
  precision_metros: number;
  ubicacion_simulada: boolean;
  distancia_metros: number | null;
  latitud: number;
  longitud: number;
  categoria?: CategoriaAlerta;
  velocidad_kmh?: number | null;
}

export type TipoAjuste =
  | 'entrada'
  | 'salida'
  | 'inicio_comida'
  | 'fin_comida'
  | 'comida'
  | 'jornada_completa';

export type MotivoAjusteCategoria = 'olvido' | 'falla_tecnica' | 'otro';

export interface Ajuste {
  id: number;
  empleado_id: number;
  numero_empleado: string;
  empleado_nombre: string;
  sitio_nombre?: string | null;
  servicio_nombre?: string | null;
  fecha: string;
  tipo: TipoAjuste;
  hora_propuesta: string;
  motivo: string;
  estado: EstadoAjuste;
  creado_en: string;
  autorizado_en: string | null;
}

export interface CrearAjustePayload {
  empleado_id: number;
  fecha: string;
  tipo: TipoAjuste;
  hora_propuesta: string;
  motivo: string;
  comentario?: string;
}

export interface DiaResumen {
  fecha: string;
  entrada: string | null;
  salida: string | null;
  horas_trabajadas: number;
  horas_ordinarias?: number;
  horas_extra?: number;
  jornada_incompleta?: boolean;
  estado: string;
  nota: string | null;
}

export interface AlertaSemana {
  nivel: 'ambar' | 'rojo';
  mensaje: string;
}

export interface SemanaResumen {
  inicio_semana: string;
  horas_ordinarias: number;
  extra_dobles: number;
  extra_triples: number;
  excedentes: number;
  porcentaje_limite?: number;
  alerta?: AlertaSemana | null;
}

export interface ResumenEmpleado {
  empleado_id: number;
  numero_empleado: string;
  nombre: string;
  sitio_nombre?: string | null;
  servicio_nombre?: string | null;
  periodo_inicio: string;
  periodo_fin: string;
  dias_trabajados: number;
  horas_totales: number;
  retardos: number;
  faltas: number;
  ajustes_autorizados: number;
  dias: DiaResumen[];
  semanas?: SemanaResumen[];
}

export type CodigoCalendario = 'A' | 'R' | 'F' | 'D' | 'S';

export interface CeldaCalendario {
  fecha: string;
  codigo: CodigoCalendario;
  sitio_nombre: string | null;
  servicio_nombre?: string | null;
  hora_entrada: string | null;
  hora_salida: string | null;
  horas_trabajadas: number | null;
  estado_dia: string;
  foto_url: string | null;
}

export interface FilaCalendarioEmpleado {
  empleado_id: number;
  numero_empleado: string;
  nombre: string;
  sitio_id: number | null;
  sitio_nombre: string | null;
  servicio_id?: number | null;
  servicio_nombre?: string | null;
  dias: Record<string, CeldaCalendario>;
}

export interface CalendarioMensual {
  anio: number;
  mes: number;
  sitios: Sitio[];
  filas: FilaCalendarioEmpleado[];
}

export type AdminRol = 'superadministrador' | 'administrador_rh' | 'supervisor';

export interface AdminPerfil {
  correo: string;
  nombre: string;
  rol: AdminRol;
}

export interface DatosEmpresaLegal {
  razon_social: string;
  domicilio: string;
  correo_privacidad: string;
  fecha_vigor: string;
}

export type EstadoDocumentoLegal = 'borrador' | 'publicado';

export interface SeccionDocumentoLegal {
  id: string;
  titulo: string;
  contenido: string;
}

export interface ContenidoDocumentoLegal {
  secciones: SeccionDocumentoLegal[];
}

export interface VersionHistorialDocumento {
  version: string;
  fecha_publicacion: string;
  publicado_por: string;
  secciones: SeccionDocumentoLegal[];
}

export interface DocumentoLegal {
  id: string;
  titulo: string;
  /** Versión mostrada actualmente (si existe borrador, corresponde a la siguiente versión) */
  version: string;
  estado: EstadoDocumentoLegal;
  /** Última versión publicada vigente (null si nunca se ha publicado) */
  version_publicada: string | null;
  /** Contenido de la última versión publicada vigente */
  secciones_publicadas: SeccionDocumentoLegal[] | null;
  /** Contenido actual en edición (borrador activo o copia del publicado si no hay borrador) */
  secciones: SeccionDocumentoLegal[];
  actualizado_en: string;
  publicado_en: string | null;
  publicado_por: string | null;
  total_historial: number;
}

export type EstadoActualizacionSistema = 'aplicada' | 'restaurada';

export interface VersionActualizacionSistema {
  id: string;
  version: string;
  fecha: string;
  aplicado_por: string;
  estado: EstadoActualizacionSistema;
  es_actual: boolean;
}

export interface ResultadoValidacionActualizacion {
  id: string;
  valido: boolean;
  version_actual: string;
  version_nueva: string | null;
  total_archivos: number;
  archivos_principales: string[];
  todos_archivos: string[];
  advertencias: string[];
  motivo_error: string | null;
}

export interface RespuestaAplicarActualizacion {
  version_nueva: string;
  registro: VersionActualizacionSistema;
  historial: VersionActualizacionSistema[];
}

export interface RespuestaRestaurarVersion {
  version_restaurada: string;
  registro: VersionActualizacionSistema;
  historial: VersionActualizacionSistema[];
}



