import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  FileBarChart2,
  Info,
  Printer,
} from 'lucide-react';
import { getEmpleados, getResumen, getSitios } from '../../api';
import { APP_NAME } from '../../config/brand';
import type { Empleado, ResumenEmpleado, Sitio } from '../../types';
import { computeSemanasReporte, normalizeDiasReporte } from '../../utils/attendance';
import {
  filterEmpleadosBySucursalServicio,
  formatSucursalServicio,
  getServiciosForSucursal,
} from '../../utils/sucursales';
import { AlertMessage } from '../AlertMessage';

export function ReportesSection() {
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [sucursales, setSucursales] = useState<Sitio[]>([]);
  const [cargandoEmpleados, setCargandoEmpleados] = useState(true);

  const [sucursalFiltro, setSucursalFiltro] = useState<number | 'todas'>('todas');
  const [servicioFiltro, setServicioFiltro] = useState<number | 'todos'>('todos');
  const [empleadoId, setEmpleadoId] = useState<number>(1);
  const [inicio, setInicio] = useState('2026-12-01');
  const [fin, setFin] = useState('2026-12-14');

  const [resumen, setResumen] = useState<ResumenEmpleado | null>(null);
  const [generando, setGenerando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const cargar = async () => {
      setCargandoEmpleados(true);
      try {
        const [lista, sitesData] = await Promise.all([getEmpleados(), getSitios()]);
        setEmpleados(lista);
        setSucursales(sitesData);
        const primero = lista.find((e) => e.activo) || lista[0];
        if (primero) {
          setEmpleadoId(primero.id);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'No fue posible cargar la lista de empleados.',
        );
      } finally {
        setCargandoEmpleados(false);
      }
    };
    void cargar();
  }, []);

  const serviciosOpciones = useMemo(
    () => getServiciosForSucursal(sucursales, sucursalFiltro),
    [sucursales, sucursalFiltro],
  );

  const empleadosFiltrados = useMemo(
    () => filterEmpleadosBySucursalServicio(empleados, sucursalFiltro, servicioFiltro),
    [empleados, sucursalFiltro, servicioFiltro],
  );

  useEffect(() => {
    if (empleadosFiltrados.length === 0) {
      return;
    }
    if (!empleadosFiltrados.some((e) => e.id === empleadoId)) {
      setEmpleadoId(empleadosFiltrados[0].id);
    }
  }, [empleadosFiltrados, empleadoId]);

  const handleSucursalChange = (val: string) => {
    const next = val === 'todas' ? 'todas' : Number(val);
    setSucursalFiltro(next);
    setServicioFiltro('todos');
  };

  const handleGenerar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (empleadosFiltrados.length === 0) {
      setError('No hay empleados en la sucursal y servicio seleccionados.');
      return;
    }
    if (!inicio || !fin) {
      setError('Selecciona la fecha de inicio y la fecha de fin del reporte.');
      return;
    }
    if (inicio > fin) {
      setError('La fecha de inicio no puede ser posterior a la fecha de fin.');
      return;
    }

    setGenerando(true);
    try {
      const data = await getResumen(empleadoId, inicio, fin);
      setResumen(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible generar el reporte.');
    } finally {
      setGenerando(false);
    }
  };

  const handleImprimir = () => {
    window.print();
  };

  const filasDia = useMemo(
    () => (resumen ? normalizeDiasReporte(resumen.dias) : []),
    [resumen],
  );

  const filasSemana = useMemo(
    () => (resumen ? computeSemanasReporte(resumen.dias, resumen.semanas) : []),
    [resumen],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <p className="text-sm text-[#64748B]">
          Desglose diario y semanal de horas ordinarias, horas extra e incidencias por periodo.
        </p>

        <button
          type="button"
          onClick={handleImprimir}
          disabled={!resumen}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          <span>Imprimir</span>
        </button>
      </div>

      {/* Nota fija obligatoria */}
      <div
        role="note"
        className="flex items-start gap-3 rounded-[18px] border border-blue-200 bg-blue-50 px-4 py-3.5 text-sm text-[#0F172A] print:border-[#CBD5E1] print:bg-white print:text-[#0F172A]"
      >
        <Info className="h-5 w-5 shrink-0 text-[#1D4ED8] mt-0.5 print:hidden" aria-hidden="true" />
        <p>Retardos y faltas se calcularán en una versión posterior.</p>
      </div>

      {error && (
        <div className="print:hidden">
          <AlertMessage variant="error" message={error} onDismiss={() => setError(null)} />
        </div>
      )}

      {/* Filtros de generación con Sucursal y Servicio en cascada */}
      <section
        aria-labelledby="generar-reporte-titulo"
        className="rounded-[18px] border border-[#E2E8F0] bg-white p-5 sm:p-6 print:hidden"
      >
        <h2 id="generar-reporte-titulo" className="sr-only">
          Parámetros del reporte
        </h2>
        <form onSubmit={handleGenerar} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label
                htmlFor="reporte-sucursal"
                className="block text-sm font-medium text-[#0F172A]"
              >
                Sucursal
              </label>
              <select
                id="reporte-sucursal"
                data-testid="reporte-filtro-sucursal"
                value={sucursalFiltro}
                disabled={cargandoEmpleados}
                onChange={(e) => handleSucursalChange(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 disabled:opacity-60"
              >
                <option value="todas">Todas</option>
                {sucursales.map((suc) => (
                  <option key={suc.id} value={suc.id}>
                    {suc.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="reporte-servicio"
                className="block text-sm font-medium text-[#0F172A]"
              >
                Servicio
              </label>
              <select
                id="reporte-servicio"
                data-testid="reporte-filtro-servicio"
                value={servicioFiltro}
                disabled={cargandoEmpleados}
                onChange={(e) => {
                  const val = e.target.value;
                  setServicioFiltro(val === 'todos' ? 'todos' : Number(val));
                }}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 disabled:opacity-60"
              >
                <option value="todos">Todos</option>
                {serviciosOpciones.map((srv) => (
                  <option key={srv.id} value={srv.id}>
                    {srv.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 lg:col-span-1">
              <label
                htmlFor="reporte-empleado"
                className="block text-sm font-medium text-[#0F172A]"
              >
                Empleado ({empleadosFiltrados.length})
              </label>
              <select
                id="reporte-empleado"
                data-testid="reporte-select-empleado"
                value={empleadosFiltrados.length > 0 ? empleadoId : ''}
                disabled={cargandoEmpleados || empleadosFiltrados.length === 0}
                onChange={(e) => setEmpleadoId(Number(e.target.value))}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 disabled:opacity-60"
              >
                {empleadosFiltrados.length === 0 ? (
                  <option value="">Sin empleados en este filtro</option>
                ) : (
                  empleadosFiltrados.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.numero_empleado} — {emp.nombre}
                      {emp.activo ? '' : ' (Baja)'}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end">
            <div>
              <label
                htmlFor="reporte-inicio"
                className="block text-sm font-medium text-[#0F172A]"
              >
                Fecha inicio
              </label>
              <input
                id="reporte-inicio"
                type="date"
                required
                value={inicio}
                onChange={(e) => setInicio(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 font-mono text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>

            <div>
              <label htmlFor="reporte-fin" className="block text-sm font-medium text-[#0F172A]">
                Fecha fin
              </label>
              <input
                id="reporte-fin"
                type="date"
                required
                value={fin}
                onChange={(e) => setFin(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 font-mono text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>

            <div>
              <button
                type="submit"
                disabled={generando || cargandoEmpleados || empleadosFiltrados.length === 0}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-60"
              >
                <FileBarChart2 className="h-4 w-4" aria-hidden="true" />
                <span>{generando ? 'Generando...' : 'Generar'}</span>
              </button>
            </div>
          </div>
        </form>
      </section>

      {!resumen ? (
        <div className="rounded-[18px] border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#64748B] print:hidden">
          Selecciona un empleado y un rango de fechas, luego presiona{' '}
          <strong className="font-semibold text-[#0F172A]">Generar</strong> para ver el desglose por
          día y por semana.
        </div>
      ) : (
        <div className="space-y-5">
          {/* Cabecera del reporte */}
          <div className="rounded-[18px] border border-[#E2E8F0] bg-white p-4 sm:p-5 print:border-[#CBD5E1] print:p-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
              <div className="space-y-0.5">
                <p className="hidden text-xs font-semibold uppercase tracking-wide text-[#64748B] print:block">
                  {APP_NAME} — Reporte de horas
                </p>
                <h2 className="text-lg font-bold text-[#0F172A]">
                  {resumen.nombre}{' '}
                  <span className="font-mono text-sm font-medium text-[#64748B]">
                    ({resumen.numero_empleado})
                  </span>
                </h2>
                <p
                  data-testid="reporte-sucursal-servicio"
                  className="text-xs font-medium text-[#475569]"
                >
                  {formatSucursalServicio(resumen.sitio_nombre, resumen.servicio_nombre)}
                </p>
              </div>
              <p className="font-mono text-xs text-[#64748B] tabular-nums">
                Periodo: {resumen.periodo_inicio} al {resumen.periodo_fin}
              </p>
            </div>
          </div>

          {/* Tabla por semana */}
          <section
            aria-labelledby="reporte-semanas-titulo"
            className="rounded-[18px] border border-[#E2E8F0] bg-white overflow-hidden print:border-[#CBD5E1] break-inside-avoid"
          >
            <div className="border-b border-[#E2E8F0] px-4 py-3.5 sm:px-5 print:border-[#CBD5E1]">
              <h3 id="reporte-semanas-titulo" className="text-base font-bold text-[#0F172A]">
                Resumen por semana
              </h3>
            </div>

            {filasSemana.length === 0 ? (
              <div className="p-6 text-sm text-[#64748B]">
                No hay semanas registradas en el periodo seleccionado.
              </div>
            ) : (
              <>
                <ul className="divide-y divide-[#E2E8F0] md:hidden print:hidden">
                  {filasSemana.map((sem) => (
                    <li key={sem.inicio_semana} className="p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#64748B]">Inicio de semana</span>
                        <span className="font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
                          {sem.inicio_semana}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-2 text-xs">
                        <div>
                          <span className="block text-[#64748B]">Ord.</span>
                          <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                            {sem.horas_ordinarias} h
                          </span>
                        </div>
                        <div>
                          <span className="block text-[#64748B]">Dobles</span>
                          <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                            {sem.extra_dobles} h
                          </span>
                        </div>
                        <div>
                          <span className="block text-[#64748B]">Triples</span>
                          <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                            {sem.extra_triples} h
                          </span>
                        </div>
                        <div>
                          <span className="block text-[#64748B]">Exced.</span>
                          <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                            {sem.excedentes} h
                          </span>
                        </div>
                      </div>
                      <SemanaAlertaText alerta={sem.alerta} />
                    </li>
                  ))}
                </ul>

                <div className="hidden md:block print:block overflow-x-auto print:overflow-visible">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#E2E8F0] bg-slate-50/70 text-xs font-semibold text-[#64748B] print:bg-white print:border-[#CBD5E1]">
                      <tr>
                        <th className="px-4 py-3 whitespace-nowrap">Inicio de semana</th>
                        <th className="px-4 py-3 text-right whitespace-nowrap">Horas ordinarias</th>
                        <th className="px-4 py-3 text-right whitespace-nowrap">Extra dobles</th>
                        <th className="px-4 py-3 text-right whitespace-nowrap">Extra triples</th>
                        <th className="px-4 py-3 text-right whitespace-nowrap">Excedentes</th>
                        <th className="px-4 py-3">Alertas</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] print:divide-[#CBD5E1]">
                      {filasSemana.map((sem) => (
                        <tr key={sem.inicio_semana} className="hover:bg-blue-50/30">
                          <td className="px-4 py-3 font-mono text-xs font-medium text-[#0F172A] tabular-nums whitespace-nowrap">
                            {sem.inicio_semana}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-[#0F172A] tabular-nums whitespace-nowrap">
                            {sem.horas_ordinarias} h
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-[#0F172A] tabular-nums whitespace-nowrap">
                            {sem.extra_dobles} h
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-[#0F172A] tabular-nums whitespace-nowrap">
                            {sem.extra_triples} h
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-[#0F172A] tabular-nums whitespace-nowrap">
                            {sem.excedentes} h
                          </td>
                          <td className="px-4 py-3">
                            <SemanaAlertaText alerta={sem.alerta} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>

          {/* Tabla por día */}
          <section
            aria-labelledby="reporte-dias-titulo"
            className="rounded-[18px] border border-[#E2E8F0] bg-white overflow-hidden print:border-[#CBD5E1]"
          >
            <div className="border-b border-[#E2E8F0] px-4 py-3.5 sm:px-5 print:border-[#CBD5E1]">
              <h3 id="reporte-dias-titulo" className="text-base font-bold text-[#0F172A]">
                Detalle por día
              </h3>
            </div>

            {filasDia.length === 0 ? (
              <div className="p-6 text-sm text-[#64748B]">
                No hay días registrados en el periodo seleccionado.
              </div>
            ) : (
              <>
                <ul className="divide-y divide-[#E2E8F0] md:hidden print:hidden">
                  {filasDia.map((dia) => (
                    <li key={dia.fecha} className="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
                          {dia.fecha}
                        </span>
                        <JornadaIncompletaText incompleta={dia.jornada_incompleta} />
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <span className="block text-[#64748B]">Trabajadas</span>
                          <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                            {dia.horas_trabajadas} h
                          </span>
                        </div>
                        <div>
                          <span className="block text-[#64748B]">Ordinarias</span>
                          <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                            {dia.horas_ordinarias} h
                          </span>
                        </div>
                        <div>
                          <span className="block text-[#64748B]">Extra</span>
                          <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                            {dia.horas_extra} h
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="hidden md:block print:block overflow-x-auto print:overflow-visible">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[#E2E8F0] bg-slate-50/70 text-xs font-semibold text-[#64748B] print:bg-white print:border-[#CBD5E1]">
                      <tr>
                        <th className="px-4 py-3 whitespace-nowrap">Fecha</th>
                        <th className="px-4 py-3 text-right whitespace-nowrap">Horas trabajadas</th>
                        <th className="px-4 py-3 text-right whitespace-nowrap">Ordinarias</th>
                        <th className="px-4 py-3 text-right whitespace-nowrap">Extra</th>
                        <th className="px-4 py-3 whitespace-nowrap">Jornada incompleta</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] print:divide-[#CBD5E1]">
                      {filasDia.map((dia) => (
                        <tr
                          key={dia.fecha}
                          className="hover:bg-blue-50/30 break-inside-avoid"
                        >
                          <td className="px-4 py-3 font-mono text-xs font-medium text-[#0F172A] tabular-nums whitespace-nowrap">
                            {dia.fecha}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-[#0F172A] tabular-nums whitespace-nowrap">
                            {dia.horas_trabajadas} h
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-[#0F172A] tabular-nums whitespace-nowrap">
                            {dia.horas_ordinarias} h
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-[#0F172A] tabular-nums whitespace-nowrap">
                            {dia.horas_extra} h
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <JornadaIncompletaText incompleta={dia.jornada_incompleta} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function JornadaIncompletaText({ incompleta }: { incompleta: boolean }) {
  if (incompleta) {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-amber-800">
        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Sí (incompleta)</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-[#64748B]">
      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
      <span>No (completa)</span>
    </span>
  );
}

function SemanaAlertaText({
  alerta,
}: {
  alerta?: { nivel: 'ambar' | 'rojo'; mensaje: string } | null;
}) {
  if (!alerta) {
    return <span className="text-sm text-[#64748B]">Sin alertas</span>;
  }

  if (alerta.nivel === 'rojo') {
    return (
      <span className="inline-flex items-start gap-1.5 text-sm font-semibold text-red-700">
        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
        <span>{alerta.mensaje}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-start gap-1.5 text-sm font-semibold text-amber-800">
      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
      <span>{alerta.mensaje}</span>
    </span>
  );
}
