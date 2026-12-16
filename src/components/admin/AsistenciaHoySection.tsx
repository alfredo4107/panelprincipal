import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Coffee,
  MinusCircle,
  RefreshCw,
  ShieldAlert,
  UserCheck,
  UserX,
} from 'lucide-react';
import {
  getAsistenciaHoy,
  getEmpleados,
  getSitios,
  getSospechosos,
} from '../../api';
import type {
  Empleado,
  RegistroAsistenciaHoy,
  RegistroSospechoso,
  Sitio,
} from '../../types';
import {
  buildRecentMovements,
  computeDashboardMetrics,
  computeSiteSummaries,
  getWeeklyAttendanceSeries,
  type MovimientoCategoria,
  type PeriodoGrafica,
} from '../../utils/dashboard';
import { AlertMessage } from '../AlertMessage';
import { WeeklyAttendanceChart } from './WeeklyAttendanceChart';

const AUTO_REFRESH_MS = 60_000;

interface AsistenciaHoySectionProps {
  searchQuery?: string;
  onOpenSospechosos: () => void;
  onOpenSitios?: () => void;
  onOpenSucursal?: (sucursalId: number) => void;
  onOpenEmpleados?: () => void;
  onOpenCalendario?: () => void;
}

function getDotColorClass(categoria: MovimientoCategoria): string {
  switch (categoria) {
    case 'entrada':
      return 'bg-[#1D4ED8]';
    case 'comida':
      return 'bg-[#0EA5E9]';
    case 'salida':
      return 'bg-[#16A34A]';
    case 'retardo':
      return 'bg-[#D97706]';
  }
}

export function AsistenciaHoySection({
  searchQuery = '',
  onOpenSospechosos,
  onOpenSitios,
  onOpenSucursal,
  onOpenEmpleados,
  onOpenCalendario,
}: AsistenciaHoySectionProps) {
  const [registros, setRegistros] = useState<RegistroAsistenciaHoy[]>([]);
  const [sitios, setSitios] = useState<Sitio[]>([]);
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [sospechosos, setSospechosos] = useState<RegistroSospechoso[]>([]);
  const [periodo, setPeriodo] = useState<PeriodoGrafica>('esta_semana');

  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cargar = useCallback(async (silencioso = false) => {
    if (silencioso) {
      setRefrescando(true);
    } else {
      setCargando(true);
    }
    setError(null);
    try {
      const [asistData, sitesData, empData, sospData] = await Promise.all([
        getAsistenciaHoy(),
        getSitios(),
        getEmpleados(),
        getSospechosos(),
      ]);
      setRegistros(asistData);
      setSitios(sitesData);
      setEmpleados(empData);
      setSospechosos(sospData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No fue posible cargar los datos del dashboard.',
      );
    } finally {
      setCargando(false);
      setRefrescando(false);
    }
  }, []);

  useEffect(() => {
    void cargar(false);
    const intervalId = window.setInterval(() => {
      void cargar(true);
    }, AUTO_REFRESH_MS);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [cargar]);

  const metrics = useMemo(
    () => computeDashboardMetrics(registros, sospechosos),
    [registros, sospechosos],
  );

  const movimientos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtrados = q
      ? registros.filter(
          (r) =>
            r.nombre.toLowerCase().includes(q) ||
            r.numero_empleado.toLowerCase().includes(q) ||
            (r.sitio_nombre ?? '').toLowerCase().includes(q) ||
            (r.servicio_nombre ?? '').toLowerCase().includes(q),
        )
      : registros;
    return buildRecentMovements(filtrados, q ? 10 : 6);
  }, [registros, searchQuery]);

  const serieSemanal = useMemo(() => getWeeklyAttendanceSeries(periodo), [periodo]);

  const sitiosResumen = useMemo(
    () => computeSiteSummaries(sitios, empleados, registros),
    [sitios, empleados, registros],
  );

  // Geometría del anillo SVG
  const ringRadius = 52;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCircumference - (metrics.porcentajeAsistencia / 100) * ringCircumference;

  return (
    <div className="space-y-6">
      {error && (
        <AlertMessage variant="error" message={error} onDismiss={() => setError(null)} />
      )}

      {/* Fila de 4 tarjetas de resumen con degradado azul */}
      <section aria-label="Resumen diario de asistencia">
        <div
          data-testid="kpi-cards-grid"
          className="grid grid-cols-2 gap-3.5 sm:gap-4 min-[1001px]:grid-cols-4"
        >
          {/* Presentes hoy */}
          <article className="flex flex-col justify-between rounded-[18px] bg-gradient-to-br from-[#1D4ED8] to-[#2563EB] p-3.5 text-white sm:p-5">
            <div className="flex items-center justify-between gap-1.5">
              <p className="text-[13px] font-semibold text-blue-50 whitespace-nowrap sm:text-sm">
                Presentes hoy
              </p>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15 sm:h-9 sm:w-9">
                <UserCheck className="h-4 w-4 text-white sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-3.5 sm:mt-4">
              <p
                data-testid="kpi-presentes-value"
                className="text-[30px] font-bold leading-none tracking-tight text-white tabular-nums min-[761px]:text-[40px]"
              >
                {cargando ? '—' : metrics.presentesHoy}
              </p>
              <p className="mt-2 text-xs text-blue-100">Con entrada registrada</p>
            </div>
          </article>

          {/* Retardos */}
          <article className="flex flex-col justify-between rounded-[18px] bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] p-3.5 text-white sm:p-5">
            <div className="flex items-center justify-between gap-1.5">
              <p className="text-[13px] font-semibold text-blue-50 whitespace-nowrap sm:text-sm">
                Retardos
              </p>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15 sm:h-9 sm:w-9">
                <Clock className="h-4 w-4 text-white sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-3.5 sm:mt-4">
              <p
                data-testid="kpi-retardos-value"
                className="text-[30px] font-bold leading-none tracking-tight text-white tabular-nums min-[761px]:text-[40px]"
              >
                {cargando ? '—' : metrics.retardos}
              </p>
              <p className="mt-2 text-xs text-blue-100">Después de tolerancia</p>
            </div>
          </article>

          {/* Faltas */}
          <article className="flex flex-col justify-between rounded-[18px] bg-gradient-to-br from-[#1E40AF] to-[#2563EB] p-3.5 text-white sm:p-5">
            <div className="flex items-center justify-between gap-1.5">
              <p className="text-[13px] font-semibold text-blue-50 whitespace-nowrap sm:text-sm">
                Faltas
              </p>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15 sm:h-9 sm:w-9">
                <UserX className="h-4 w-4 text-white sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-3.5 sm:mt-4">
              <p
                data-testid="kpi-faltas-value"
                className="text-[30px] font-bold leading-none tracking-tight text-white tabular-nums min-[761px]:text-[40px]"
              >
                {cargando ? '—' : metrics.faltas}
              </p>
              <p className="mt-2 text-xs text-blue-100">Sin registro de entrada</p>
            </div>
          </article>

          {/* Sospechosos */}
          <button
            type="button"
            onClick={onOpenSospechosos}
            className="flex flex-col justify-between rounded-[18px] bg-gradient-to-br from-[#1D4ED8] to-[#0284C7] p-3.5 text-left text-white transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] sm:p-5"
          >
            <div className="flex w-full items-center justify-between gap-1.5">
              <p className="text-[13px] font-semibold text-blue-50 whitespace-nowrap sm:text-sm">
                Sospechosos
              </p>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15 sm:h-9 sm:w-9">
                <ShieldAlert className="h-4 w-4 text-white sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-3.5 w-full sm:mt-4">
              <p
                data-testid="kpi-sospechosos-value"
                className="text-[30px] font-bold leading-none tracking-tight text-white tabular-nums min-[761px]:text-[40px]"
              >
                {cargando ? '—' : metrics.sospechosos}
              </p>
              <p className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-blue-50">
                <span>Ver alertas</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Tarjeta de acceso rápido Calendario en celular, a todo el ancho, debajo de las tarjetas de resumen y arriba de Sitios */}
      {onOpenCalendario && (
        <section
          aria-label="Acceso rápido a Calendario"
          data-testid="dashboard-quick-access"
          className="min-[761px]:hidden"
        >
          <button
            type="button"
            onClick={onOpenCalendario}
            data-testid="dashboard-calendario-card"
            className="flex min-h-[64px] w-full items-center justify-between gap-3 rounded-[18px] border border-[#E2E8F0] bg-white px-4 py-3.5 text-left transition-colors hover:border-[#3B82F6] hover:bg-blue-50/40 focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-[#1D4ED8]">
                <CalendarDays className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[15px] font-bold text-[#0F172A]">Calendario</p>
                <p className="truncate text-xs text-[#64748B]">
                  Asistencia mensual por empleado
                </p>
              </div>
            </div>
            <ArrowRight className="h-5 w-5 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
          </button>
        </section>
      )}

      {/* Fila intermedia: Columna izquierda (300px en computadora) + Columna derecha (Gráfica semanal) */}
      <div className="grid grid-cols-1 gap-6 min-[1100px]:grid-cols-[300px_minmax(0,1fr)] items-stretch">
        {/* Columna izquierda: anillo de asistencia + 3 indicadores + movimientos recientes */}
        <section
          aria-labelledby="asistencia-hoy-ring-titulo"
          className="flex flex-col justify-between rounded-[18px] border border-[#E2E8F0] bg-white p-5"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2
                id="asistencia-hoy-ring-titulo"
                className="text-base font-bold tracking-tight text-[#0F172A]"
              >
                Asistencia de hoy
              </h2>
              <button
                type="button"
                onClick={() => void cargar(true)}
                disabled={cargando || refrescando}
                aria-label="Actualizar asistencia de hoy"
                className="flex min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#64748B] transition-colors hover:border-[#3B82F6] hover:text-[#1D4ED8] disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-4 w-4 ${cargando || refrescando ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
              </button>
            </div>

            {/* Anillo de porcentaje */}
            <div className="mt-4 flex flex-col items-center">
              <div className="relative flex h-[132px] w-[132px] items-center justify-center">
                <svg
                  width="132"
                  height="132"
                  viewBox="0 0 132 132"
                  role="img"
                  aria-label={`${metrics.porcentajeAsistencia}% de asistencia hoy`}
                  className="-rotate-90"
                >
                  <circle
                    cx="66"
                    cy="66"
                    r={ringRadius}
                    fill="none"
                    stroke="#E2E8F0"
                    strokeWidth="12"
                  />
                  <circle
                    cx="66"
                    cy="66"
                    r={ringRadius}
                    fill="none"
                    stroke="#1D4ED8"
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={cargando ? ringCircumference : ringOffset}
                    className="transition-all duration-300"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[28px] font-bold leading-none text-[#0F172A] tabular-nums">
                    {cargando ? '—' : `${metrics.porcentajeAsistencia}%`}
                  </span>
                  <span className="mt-1 text-[11px] font-medium text-[#64748B]">Asistencia</span>
                </div>
              </div>

              <p className="mt-3 text-center text-sm font-medium text-[#0F172A] tabular-nums">
                {cargando
                  ? 'Cargando personal...'
                  : `${metrics.presentesHoy} de ${metrics.totalEmpleados} empleados activos`}
              </p>
            </div>

            {/* Tres indicadores: Presentes, En comida, Sin registro */}
            <div className="mt-4 grid grid-cols-3 divide-x divide-[#E2E8F0] border-y border-[#E2E8F0] py-3 text-center">
              <div className="px-1">
                <div className="inline-flex items-center justify-center gap-1 text-[#15803D]">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="text-base font-bold tabular-nums">
                    {metrics.indicadores.presentes}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] font-medium text-[#64748B]">Presentes</p>
              </div>
              <div className="px-1">
                <div className="inline-flex items-center justify-center gap-1 text-[#0284C7]">
                  <Coffee className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="text-base font-bold tabular-nums">
                    {metrics.indicadores.enComida}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] font-medium text-[#64748B]">En comida</p>
              </div>
              <div className="px-1">
                <div className="inline-flex items-center justify-center gap-1 text-[#B91C1C]">
                  <MinusCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="text-base font-bold tabular-nums">
                    {metrics.indicadores.sinRegistro}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] font-medium text-[#64748B]">Sin registro</p>
              </div>
            </div>

            {/* Lista de movimientos recientes */}
            <div className="mt-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-[#64748B]">
                  {searchQuery.trim()
                    ? `Coincidencias (${movimientos.length})`
                    : 'Movimientos recientes'}
                </h3>
                {onOpenEmpleados && (
                  <button
                    type="button"
                    onClick={onOpenEmpleados}
                    className="text-xs font-semibold text-[#1D4ED8] hover:underline"
                  >
                    Ver equipo
                  </button>
                )}
              </div>

              {cargando ? (
                <p className="mt-3 text-xs text-[#64748B]">Cargando movimientos...</p>
              ) : movimientos.length === 0 ? (
                <p className="mt-3 text-xs text-[#64748B]">
                  No hay movimientos que coincidan con "{searchQuery.trim()}".
                </p>
              ) : (
                <ul className="mt-3 space-y-2.5">
                  {movimientos.map((mov) => (
                    <li
                      key={`${mov.empleado_id}-${mov.hora}`}
                      className="flex items-center justify-between gap-2.5 text-sm"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className={`h-2.5 w-2.5 shrink-0 rounded-full ${getDotColorClass(
                            mov.categoria,
                          )}`}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-[#0F172A]">
                            {mov.nombre}
                          </p>
                          <p className="truncate text-[11px] text-[#64748B]">{mov.tipoLabel}</p>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                        {mov.hora}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        {/* Columna derecha: Gráfica de asistencia semanal */}
        <WeeklyAttendanceChart
          periodo={periodo}
          onPeriodoChange={setPeriodo}
          datos={serieSemanal}
        />
      </div>

      {/* Sección Sucursales */}
      <section aria-labelledby="dashboard-sucursales-titulo" className="space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2
              id="dashboard-sucursales-titulo"
              className="text-lg font-bold tracking-tight text-[#0F172A]"
            >
              Sucursales
            </h2>
            <p className="text-xs text-[#64748B]">
              Estado operativo, servicios y plantilla asignada por sucursal.
            </p>
          </div>
          {onOpenSitios && (
            <button
              type="button"
              onClick={onOpenSitios}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#1D4ED8] transition-colors hover:border-[#3B82F6] hover:bg-blue-50/60 whitespace-nowrap shrink-0"
            >
              <span>Ver sucursales</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sitiosResumen.map((sucursal) => {
            const operando = sucursal.estado === 'operando';
            const serviciosCount =
              (sitios.find((s) => s.id === sucursal.id)?.servicios ?? []).length;

            const cardContent = (
              <>
                <div className="flex items-start gap-3.5">
                  <div
                    aria-hidden="true"
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] border border-blue-100 bg-blue-50 text-base font-bold text-[#1D4ED8]"
                  >
                    {sucursal.iniciales}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[15px] font-bold leading-snug text-[#0F172A]">
                      {sucursal.nombre}
                    </h3>
                    <p className="mt-1 text-xs text-[#64748B] tabular-nums">
                      {serviciosCount} {serviciosCount === 1 ? 'servicio' : 'servicios'} ·{' '}
                      {sucursal.empleadosCount}{' '}
                      {sucursal.empleadosCount === 1 ? 'empleado' : 'empleados'} ·{' '}
                      {sucursal.presentesCount} presentes hoy
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#E2E8F0] pt-3">
                  <span className="text-xs font-medium text-[#64748B]">Estado</span>
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                      operando ? 'text-[#15803D]' : 'text-[#B45309]'
                    }`}
                  >
                    {operando ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      {operando
                        ? sucursal.estadoLabel
                        : `${sucursal.estadoLabel} (${sucursal.retardosCount})`}
                    </span>
                  </span>
                </div>
              </>
            );

            return onOpenSucursal ? (
              <button
                key={sucursal.id}
                type="button"
                onClick={() => onOpenSucursal(sucursal.id)}
                className="flex flex-col justify-between rounded-[18px] border border-[#E2E8F0] bg-white p-5 text-left transition-colors hover:border-[#3B82F6] hover:bg-blue-50/20 focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
              >
                {cardContent}
              </button>
            ) : (
              <article
                key={sucursal.id}
                className="flex flex-col justify-between rounded-[18px] border border-[#E2E8F0] bg-white p-5 transition-colors hover:border-[#3B82F6]"
              >
                {cardContent}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
