import { useCallback, useEffect, useMemo, useState } from 'react';
import { Calendar, Gauge, Info, RefreshCw, ShieldAlert, XCircle } from 'lucide-react';
import { getSospechosos } from '../../api';
import type { CategoriaAlerta, RegistroSospechoso } from '../../types';
import { filterAlertas, formatTipoRegistro, formatVelocidadKmh } from '../../utils/attendance';
import { formatSucursalServicio } from '../../utils/sucursales';
import { AlertMessage } from '../AlertMessage';

export function AlertasSection() {
  const [registros, setRegistros] = useState<RegistroSospechoso[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tabActiva, setTabActiva] = useState<CategoriaAlerta>('sospechoso');
  const [fechaFiltro, setFechaFiltro] = useState('');

  const cargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    try {
      const data = await getSospechosos();
      setRegistros(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No fue posible cargar las alertas de asistencia.',
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const sospechososFiltrados = useMemo(
    () => filterAlertas(registros, 'sospechoso', fechaFiltro),
    [registros, fechaFiltro],
  );

  const rechazadosFiltrados = useMemo(
    () => filterAlertas(registros, 'rechazado', fechaFiltro),
    [registros, fechaFiltro],
  );

  const visibles = tabActiva === 'sospechoso' ? sospechososFiltrados : rechazadosFiltrados;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-[#64748B]">
          Revisión de registros marcados como sospechosos e intentos rechazados por el sistema.
        </p>

        <button
          type="button"
          onClick={() => void cargar()}
          disabled={cargando}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`h-4 w-4 ${cargando ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Actualizar</span>
        </button>
      </div>

      {/* Texto de ayuda obligatorio */}
      <div
        role="note"
        className="flex items-start gap-3 rounded-[18px] border border-blue-200 bg-blue-50 px-4 py-3.5 text-sm text-[#0F172A]"
      >
        <Info className="h-5 w-5 shrink-0 text-[#1D4ED8] mt-0.5" aria-hidden="true" />
        <p>
          Estos registros no se pueden editar. Si algo está mal, propón una corrección desde la
          sección Correcciones.
        </p>
      </div>

      {error && <AlertMessage variant="error" message={error} onDismiss={() => setError(null)} />}

      {/* Pestañas y filtro por fecha */}
      <div className="flex flex-col gap-4 rounded-[18px] border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="tablist"
            aria-label="Tipo de alertas"
            className="grid grid-cols-2 gap-2 sm:inline-flex sm:w-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tabActiva === 'sospechoso'}
              onClick={() => setTabActiva('sospechoso')}
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                tabActiva === 'sospechoso'
                  ? 'bg-[#1D4ED8] text-white'
                  : 'bg-slate-100 text-[#0F172A] hover:bg-slate-200'
              }`}
            >
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Sospechosos ({sospechososFiltrados.length})</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={tabActiva === 'rechazado'}
              onClick={() => setTabActiva('rechazado')}
              className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                tabActiva === 'rechazado'
                  ? 'bg-[#1D4ED8] text-white'
                  : 'bg-slate-100 text-[#0F172A] hover:bg-slate-200'
              }`}
            >
              <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Rechazados ({rechazadosFiltrados.length})</span>
            </button>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label
              htmlFor="alertas-filtro-fecha"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F172A] whitespace-nowrap"
            >
              <Calendar className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
              <span>Filtrar por fecha</span>
            </label>
            <div className="flex items-center gap-2">
              <input
                id="alertas-filtro-fecha"
                type="date"
                aria-label="Filtrar por fecha"
                value={fechaFiltro}
                onChange={(e) => setFechaFiltro(e.target.value)}
                className="min-h-[44px] flex-1 rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 font-mono text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
              {fechaFiltro && (
                <button
                  type="button"
                  onClick={() => setFechaFiltro('')}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-medium text-[#0F172A] hover:bg-slate-50 whitespace-nowrap"
                >
                  Todas
                </button>
              )}
            </div>
          </div>
        </div>

        <p className="text-xs text-[#64748B]">
          {tabActiva === 'sospechoso'
            ? 'Registros aceptados por el sistema pero marcados para revisión.'
            : 'Intentos no aceptados por incumplir geocerca, precisión o integridad de ubicación.'}
        </p>
      </div>

      {/* Contenido de la pestaña activa */}
      <div
        role="tabpanel"
        className="rounded-[18px] border border-[#E2E8F0] bg-white overflow-hidden"
      >
        {cargando ? (
          <div className="p-6 text-sm text-[#64748B]">Cargando alertas de asistencia...</div>
        ) : visibles.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#64748B]">
            {fechaFiltro
              ? `No hay registros ${
                  tabActiva === 'sospechoso' ? 'sospechosos' : 'rechazados'
                } para la fecha ${fechaFiltro}.`
              : `No hay registros ${
                  tabActiva === 'sospechoso' ? 'sospechosos' : 'rechazados'
                } por revisar.`}
          </div>
        ) : (
          <>
            {/* Tarjetas en celular (< md) */}
            <ul className="divide-y divide-[#E2E8F0] md:hidden">
              {visibles.map((item) => (
                <li key={item.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0F172A]">{item.nombre}</p>
                      <p className="mt-0.5 font-mono text-xs text-[#64748B] tabular-nums">
                        {item.numero_empleado}
                      </p>
                      <p className="mt-0.5 text-xs font-medium text-[#475569]">
                        {formatSucursalServicio(item.sitio_nombre, item.servicio_nombre)}
                      </p>
                    </div>
                    <span className="font-mono text-xs text-[#64748B] tabular-nums whitespace-nowrap shrink-0">
                      {item.fecha_hora}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#64748B]">
                    <span>
                      <strong className="font-semibold text-[#0F172A]">Tipo:</strong>{' '}
                      {formatTipoRegistro(item.tipo)}
                    </span>
                    {tabActiva === 'sospechoso' && (
                      <span className="inline-flex items-center gap-1 font-mono text-[#0F172A] tabular-nums">
                        <Gauge className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                        <span>{formatVelocidadKmh(item.velocidad_kmh)}</span>
                      </span>
                    )}
                  </div>

                  <p className="text-sm text-[#0F172A]">{item.motivo}</p>
                </li>
              ))}
            </ul>

            {/* Tabla en escritorio (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E2E8F0] bg-slate-50/70 text-xs font-semibold text-[#64748B]">
                  <tr>
                    <th className="px-4 py-3.5 whitespace-nowrap">Fecha y hora</th>
                    <th className="px-4 py-3.5">Empleado</th>
                    <th className="px-4 py-3.5">Sucursal y servicio</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Tipo de registro</th>
                    <th className="px-4 py-3.5">Motivo</th>
                    {tabActiva === 'sospechoso' && (
                      <th className="px-4 py-3.5 text-right whitespace-nowrap">
                        Velocidad calculada
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {visibles.map((item) => (
                    <tr key={item.id} className="hover:bg-blue-50/30">
                      <td className="px-4 py-3.5 font-mono text-xs text-[#64748B] tabular-nums whitespace-nowrap">
                        {item.fecha_hora}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#0F172A]">{item.nombre}</p>
                        <p className="font-mono text-xs text-[#64748B] tabular-nums">
                          {item.numero_empleado}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-sm text-[#475569]">
                        {formatSucursalServicio(item.sitio_nombre, item.servicio_nombre)}
                      </td>
                      <td className="px-4 py-3.5 text-[#0F172A] whitespace-nowrap">
                        {formatTipoRegistro(item.tipo)}
                      </td>
                      <td className="px-4 py-3.5 text-[#0F172A]">{item.motivo}</td>
                      {tabActiva === 'sospechoso' && (
                        <td className="px-4 py-3.5 text-right font-mono text-[#0F172A] tabular-nums whitespace-nowrap">
                          {formatVelocidadKmh(item.velocidad_kmh)}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
