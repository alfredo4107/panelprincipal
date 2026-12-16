import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CameraOff,
  ChevronDown,
  Clock,
  Download,
  Layers,
  Loader2,
  MapPin,
  RefreshCw,
  X,
} from 'lucide-react';
import { getCalendario } from '../../api';
import type {
  CalendarioMensual,
  CeldaCalendario,
  CodigoCalendario,
  FilaCalendarioEmpleado,
} from '../../types';
import {
  MESES_ES,
  buildCalendarioCsv,
  formatCodigoCalendarioLabel,
  getCalendarMonthDays,
} from '../../utils/calendar';
import { formatSucursalServicio, getServiciosForSucursal } from '../../utils/sucursales';
import { AlertMessage } from '../AlertMessage';

const CODIGO_ESTILOS: Record<
  CodigoCalendario,
  { cell: string; swatch: string; text: string }
> = {
  A: {
    cell: 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100',
    swatch: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    text: 'text-emerald-800',
  },
  R: {
    cell: 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100',
    swatch: 'bg-amber-100 text-amber-900 border-amber-300',
    text: 'text-amber-800',
  },
  F: {
    cell: 'bg-red-50 text-red-900 border-red-200 hover:bg-red-100',
    swatch: 'bg-red-100 text-red-900 border-red-300',
    text: 'text-red-800',
  },
  D: {
    cell: 'bg-sky-50 text-sky-900 border-sky-200 hover:bg-sky-100',
    swatch: 'bg-sky-100 text-sky-900 border-sky-300',
    text: 'text-sky-800',
  },
  S: {
    cell: 'bg-slate-100 text-[#64748B] border-[#E2E8F0] hover:bg-slate-200/80',
    swatch: 'bg-slate-100 text-[#0F172A] border-[#CBD5E1]',
    text: 'text-[#64748B]',
  },
};

const CODIGOS_LEYENDA: CodigoCalendario[] = ['A', 'R', 'F', 'D', 'S'];

export function CalendarioSection() {
  const fechaActual = useMemo(() => new Date(), []);
  const [anio, setAnio] = useState<number>(() => fechaActual.getFullYear());
  const [mes, setMes] = useState<number>(() => fechaActual.getMonth() + 1);
  const [sucursalFiltro, setSucursalFiltro] = useState<number | 'todas'>('todas');
  const [servicioFiltro, setServicioFiltro] = useState<number | 'todos'>('todos');

  const [calendario, setCalendario] = useState<CalendarioMensual | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [celdaActiva, setCeldaActiva] = useState<{
    fila: FilaCalendarioEmpleado;
    celda: CeldaCalendario;
  } | null>(null);
  const [errorFoto, setErrorFoto] = useState(false);

  const aniosOpciones = useMemo(() => {
    const base = fechaActual.getFullYear();
    return [base - 2, base - 1, base, base + 1];
  }, [fechaActual]);

  const cargarCalendario = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const data = await getCalendario(
        anio,
        mes,
        sucursalFiltro === 'todas' ? 'todos' : sucursalFiltro,
        servicioFiltro,
      );
      setCalendario(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No fue posible cargar el calendario de asistencia.',
      );
    } finally {
      setCargando(false);
    }
  }, [anio, mes, sucursalFiltro, servicioFiltro]);

  useEffect(() => {
    void cargarCalendario();
  }, [cargarCalendario]);

  useEffect(() => {
    if (!celdaActiva) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setCeldaActiva(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [celdaActiva]);

  const diasMes = useMemo(() => getCalendarMonthDays(anio, mes), [anio, mes]);
  const filasVisibles = calendario?.filas ?? [];
  const sucursalesDisponibles = calendario?.sitios ?? [];

  const serviciosDisponibles = useMemo(
    () => getServiciosForSucursal(sucursalesDisponibles, sucursalFiltro),
    [sucursalesDisponibles, sucursalFiltro],
  );

  const sucursalActivaNombre = useMemo(() => {
    if (sucursalFiltro === 'todas') return 'Todas las sucursales';
    return (
      sucursalesDisponibles.find((s) => s.id === sucursalFiltro)?.nombre ??
      'Sucursal seleccionada'
    );
  }, [sucursalesDisponibles, sucursalFiltro]);

  const servicioActivoNombre = useMemo(() => {
    if (servicioFiltro === 'todos') return 'Todos los servicios';
    return (
      serviciosDisponibles.find((srv) => srv.id === servicioFiltro)?.nombre ??
      'Servicio seleccionado'
    );
  }, [serviciosDisponibles, servicioFiltro]);

  const handleSucursalChange = (val: string) => {
    const next = val === 'todas' ? 'todas' : Number(val);
    setSucursalFiltro(next);
    setServicioFiltro('todos');
  };

  const abrirDetalleCelda = (fila: FilaCalendarioEmpleado, celda: CeldaCalendario) => {
    setErrorFoto(false);
    setCeldaActiva({ fila, celda });
  };

  const handleExportarCsv = () => {
    if (!calendario || filasVisibles.length === 0) return;
    const csvContent = buildCalendarioCsv(diasMes, filasVisibles);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const mm = String(mes).padStart(2, '0');
    link.href = url;
    link.download = `calendario_asistencia_${anio}-${mm}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-[#64748B]">
          Matriz mensual tipo hoja de cálculo por sucursal y servicio. Selecciona cualquier día para
          ver el detalle completo.
        </p>

        <button
          type="button"
          onClick={handleExportarCsv}
          disabled={cargando || filasVisibles.length === 0}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>Exportar CSV</span>
        </button>
      </div>

      {/* Filtros: mes, año, sucursal y servicio (en cascada) */}
      <section
        aria-label="Filtros del calendario"
        className="grid grid-cols-1 gap-3 rounded-[18px] border border-[#E2E8F0] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div>
          <label htmlFor="calendario-mes" className="block text-sm font-medium text-[#0F172A]">
            Mes
          </label>
          <div className="relative mt-1.5">
            <select
              id="calendario-mes"
              value={mes}
              onChange={(e) => setMes(Number(e.target.value))}
              className="min-h-[44px] w-full appearance-none rounded-xl border border-[#CBD5E1] bg-white pl-3 pr-9 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            >
              {MESES_ES.map((nombreMes, idx) => (
                <option key={nombreMes} value={idx + 1}>
                  {nombreMes}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
              aria-hidden="true"
            />
          </div>
        </div>

        <div>
          <label htmlFor="calendario-anio" className="block text-sm font-medium text-[#0F172A]">
            Año
          </label>
          <div className="relative mt-1.5">
            <select
              id="calendario-anio"
              value={anio}
              onChange={(e) => setAnio(Number(e.target.value))}
              className="min-h-[44px] w-full appearance-none rounded-xl border border-[#CBD5E1] bg-white pl-3 pr-9 py-2 font-mono text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            >
              {aniosOpciones.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
              aria-hidden="true"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="calendario-sucursal"
            className="block text-sm font-medium text-[#0F172A]"
          >
            Sucursal
          </label>
          <div className="relative mt-1.5">
            <select
              id="calendario-sucursal"
              data-testid="calendario-filtro-sucursal"
              value={sucursalFiltro}
              onChange={(e) => handleSucursalChange(e.target.value)}
              className="min-h-[44px] w-full appearance-none rounded-xl border border-[#CBD5E1] bg-white pl-3 pr-9 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            >
              <option value="todas">Todas</option>
              {sucursalesDisponibles.map((suc) => (
                <option key={suc.id} value={suc.id}>
                  {suc.nombre}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
              aria-hidden="true"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="calendario-servicio"
            className="block text-sm font-medium text-[#0F172A]"
          >
            Servicio
          </label>
          <div className="relative mt-1.5">
            <select
              id="calendario-servicio"
              data-testid="calendario-filtro-servicio"
              value={servicioFiltro}
              onChange={(e) => {
                const val = e.target.value;
                setServicioFiltro(val === 'todos' ? 'todos' : Number(val));
              }}
              className="min-h-[44px] w-full appearance-none rounded-xl border border-[#CBD5E1] bg-white pl-3 pr-9 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            >
              <option value="todos">Todos</option>
              {serviciosDisponibles.map((srv) => (
                <option key={srv.id} value={srv.id}>
                  {srv.nombre}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
              aria-hidden="true"
            />
          </div>
        </div>
      </section>

      {/* Leyenda arriba de la tabla con código, color y texto */}
      <div
        aria-label="Leyenda de códigos de asistencia"
        className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-[18px] border border-[#E2E8F0] bg-white px-4 py-3 text-xs"
      >
        <span className="font-semibold text-[#0F172A]">Códigos:</span>
        {CODIGOS_LEYENDA.map((codigo) => (
          <div key={codigo} className="inline-flex items-center gap-2">
            <span
              className={`inline-flex h-6 w-6 items-center justify-center rounded-md border font-mono text-xs font-bold ${CODIGO_ESTILOS[codigo].swatch}`}
            >
              {codigo}
            </span>
            <span className={`font-medium ${CODIGO_ESTILOS[codigo].text}`}>
              {formatCodigoCalendarioLabel(codigo)}
            </span>
          </div>
        ))}
      </div>

      {error && (
        <div className="space-y-3">
          <AlertMessage variant="error" message={error} onDismiss={() => setError(null)} />
          <button
            type="button"
            onClick={() => void cargarCalendario()}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#0F172A] hover:bg-slate-50"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Reintentar</span>
          </button>
        </div>
      )}

      {/* Tabla tipo Excel con encabezado de sucursal y servicio seleccionados */}
      <div className="rounded-[18px] border border-[#E2E8F0] bg-white overflow-hidden">
        <div
          data-testid="calendario-encabezado-filtros"
          className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] bg-slate-50/70 px-4 py-3 text-xs"
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#0F172A]">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <MapPin className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
              <span>Sucursal: {sucursalActivaNombre}</span>
            </span>
            <span className="text-[#CBD5E1]" aria-hidden="true">
              ·
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <Layers className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
              <span>Servicio: {servicioActivoNombre}</span>
            </span>
          </div>
          <span className="font-mono text-[#64748B] tabular-nums">
            {MESES_ES[mes - 1]} {anio} · {filasVisibles.length}{' '}
            {filasVisibles.length === 1 ? 'empleado' : 'empleados'}
          </span>
        </div>

        {cargando ? (
          <div role="status" className="p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-sm font-medium text-[#0F172A]">
              <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8]" aria-hidden="true" />
              <span>
                Cargando calendario de {MESES_ES[mes - 1]} {anio}...
              </span>
            </div>
            <div className="space-y-2" aria-hidden="true">
              <div className="h-10 rounded-xl bg-slate-100 animate-pulse" />
              <div className="h-10 rounded-xl bg-slate-100 animate-pulse" />
              <div className="h-10 rounded-xl bg-slate-100 animate-pulse" />
              <div className="h-10 rounded-xl bg-slate-100 animate-pulse" />
            </div>
          </div>
        ) : filasVisibles.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#64748B]">
            No hay empleados asignados a la sucursal y servicio seleccionados para{' '}
            {MESES_ES[mes - 1]} {anio}.
          </div>
        ) : (
          <div
            data-testid="calendario-scroll-container"
            className="max-h-[65vh] w-full overflow-auto"
          >
            <table className="w-max min-w-full border-separate border-spacing-0 text-left text-xs">
              <thead>
                <tr>
                  <th
                    scope="col"
                    data-testid="calendario-sticky-header"
                    className="sticky left-0 top-0 z-30 min-w-[142px] max-w-[142px] sm:min-w-[230px] sm:max-w-none border-b border-r border-[#E2E8F0] bg-slate-50 px-3 py-2.5 text-xs font-semibold text-[#0F172A] shadow-[2px_0_4px_-2px_rgba(15,23,42,0.08)]"
                  >
                    Empleado ({filasVisibles.length})
                  </th>
                  {diasMes.map((d) => (
                    <th
                      key={d.fecha}
                      scope="col"
                      className={`sticky top-0 z-20 min-w-[48px] border-b border-r border-[#E2E8F0] px-1 py-2 text-center ${
                        d.esFinDeSemana ? 'bg-slate-100' : 'bg-slate-50'
                      }`}
                    >
                      <span className="block text-[10px] font-medium text-[#64748B]">
                        {d.diaSemana}
                      </span>
                      <span className="mt-0.5 block font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                        {String(d.dia).padStart(2, '0')}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filasVisibles.map((fila) => (
                  <tr key={fila.empleado_id} className="group hover:bg-blue-50/30">
                    <td
                      data-testid="calendario-sticky-cell"
                      className="sticky left-0 z-10 min-w-[142px] max-w-[142px] sm:min-w-[230px] sm:max-w-none border-b border-r border-[#E2E8F0] bg-white px-3 py-2 shadow-[2px_0_4px_-2px_rgba(15,23,42,0.08)] group-hover:bg-blue-50/40"
                    >
                      <p className="font-semibold text-[#0F172A] truncate max-w-[122px] sm:max-w-[205px]">
                        {fila.nombre}
                      </p>
                      <p className="font-mono text-[11px] text-[#64748B] tabular-nums">
                        {fila.numero_empleado}
                      </p>
                      <p className="hidden sm:block truncate text-[11px] text-[#64748B] max-w-[205px]">
                        {formatSucursalServicio(fila.sitio_nombre, fila.servicio_nombre)}
                      </p>
                    </td>

                    {diasMes.map((d) => {
                      const celda: CeldaCalendario = fila.dias[d.fecha] ?? {
                        fecha: d.fecha,
                        codigo: 'S',
                        sitio_nombre: fila.sitio_nombre,
                        servicio_nombre: fila.servicio_nombre ?? null,
                        hora_entrada: null,
                        hora_salida: null,
                        horas_trabajadas: null,
                        estado_dia: 'Sin registro',
                        foto_url: null,
                      };
                      const estilo = CODIGO_ESTILOS[celda.codigo];

                      return (
                        <td
                          key={d.fecha}
                          className="border-b border-r border-[#E2E8F0] p-1 text-center align-middle"
                        >
                          <button
                            type="button"
                            onClick={() => abrirDetalleCelda(fila, celda)}
                            title={`${fila.nombre} · ${celda.fecha}: ${formatCodigoCalendarioLabel(celda.codigo)}`}
                            aria-label={`${fila.nombre}, ${celda.fecha}, ${formatCodigoCalendarioLabel(celda.codigo)}`}
                            className={`flex min-h-[44px] md:min-h-[38px] w-full min-w-[40px] items-center justify-center rounded-lg border font-mono text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8] ${estilo.cell}`}
                          >
                            {celda.codigo}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal de detalle del día */}
      {celdaActiva && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-celda-titulo"
          onClick={() => setCeldaActiva(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-[18px] border border-[#E2E8F0] bg-white p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 id="modal-celda-titulo" className="text-lg font-bold text-[#0F172A]">
                  {celdaActiva.fila.nombre}
                </h2>
                <p className="font-mono text-xs text-[#64748B] tabular-nums">
                  {celdaActiva.fila.numero_empleado}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCeldaActiva(null)}
                aria-label="Cerrar detalle del día"
                className="flex min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] shrink-0 items-center justify-center rounded-xl p-2 text-[#64748B] hover:bg-slate-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <dl className="divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] px-3.5 text-sm">
              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-[#64748B]">Fecha</dt>
                <dd className="font-mono font-medium text-[#0F172A] tabular-nums">
                  {celdaActiva.celda.fecha}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="inline-flex items-center gap-1.5 text-[#64748B]">
                  <MapPin className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                  <span>Sucursal</span>
                </dt>
                <dd className="text-right font-medium text-[#0F172A]">
                  {celdaActiva.celda.sitio_nombre || 'Sin sucursal asignada'}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="inline-flex items-center gap-1.5 text-[#64748B]">
                  <Layers className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                  <span>Servicio</span>
                </dt>
                <dd className="text-right font-medium text-[#0F172A]">
                  {celdaActiva.celda.servicio_nombre ||
                    celdaActiva.fila.servicio_nombre ||
                    'Sin servicio asignado'}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="inline-flex items-center gap-1.5 text-[#64748B]">
                  <Clock className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                  <span>Hora de entrada</span>
                </dt>
                <dd className="font-mono font-medium text-[#0F172A] tabular-nums">
                  {celdaActiva.celda.hora_entrada || '—'}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-[#64748B]">Hora de salida</dt>
                <dd className="font-mono font-medium text-[#0F172A] tabular-nums">
                  {celdaActiva.celda.hora_salida || '—'}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-[#64748B]">Horas trabajadas</dt>
                <dd className="font-mono font-medium text-[#0F172A] tabular-nums">
                  {typeof celdaActiva.celda.horas_trabajadas === 'number'
                    ? `${celdaActiva.celda.horas_trabajadas} h`
                    : '—'}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-3 py-2.5">
                <dt className="text-[#64748B]">Estado del día</dt>
                <dd
                  className={`font-semibold ${CODIGO_ESTILOS[celdaActiva.celda.codigo].text}`}
                >
                  {celdaActiva.celda.codigo} · {celdaActiva.celda.estado_dia}
                </dd>
              </div>
            </dl>

            <div className="space-y-2">
              <p className="text-sm font-semibold text-[#0F172A]">Foto del registro</p>
              {celdaActiva.celda.foto_url && !errorFoto ? (
                <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
                  <img
                    src={celdaActiva.celda.foto_url}
                    alt={`Fotografía de registro de ${celdaActiva.fila.nombre} el ${celdaActiva.celda.fecha}`}
                    referrerPolicy="no-referrer"
                    onError={() => setErrorFoto(true)}
                    className="h-52 w-full object-cover"
                  />
                </div>
              ) : (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-slate-50 px-4 py-8 text-sm font-medium text-[#64748B]">
                  <CameraOff className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                  <span>Sin foto</span>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setCeldaActiva(null)}
                className="min-h-[44px] w-full rounded-xl bg-[#1D4ED8] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] sm:w-auto"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
