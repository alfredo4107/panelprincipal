import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  Calendar,
  CheckCircle2,
  History,
  Info,
  Loader2,
} from 'lucide-react';
import { cambiarAsignacionEmpleado } from '../../api';
import type { Empleado, Sitio } from '../../types';
import {
  formatSucursalServicio,
  getServiciosForSucursal,
  getUltimaAsignacion,
  sortHistorialCronologico,
  validateNuevaAsignacionFecha,
} from '../../utils/sucursales';

interface HistorialAsignacionPanelProps {
  empleado: Empleado;
  sucursales: Sitio[];
  disabled?: boolean;
  onAsignacionActualizada: (actualizado: Empleado) => void;
}

function getDefaultFechaInicio(ultimaFecha?: string | null): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hoy = `${y}-${m}-${d}`;
  if (ultimaFecha && hoy < ultimaFecha) {
    return ultimaFecha;
  }
  return hoy;
}

export function HistorialAsignacionPanel({
  empleado,
  sucursales,
  disabled = false,
  onAsignacionActualizada,
}: HistorialAsignacionPanelProps) {
  const historial = useMemo(
    () => sortHistorialCronologico(empleado.historial_asignaciones ?? []),
    [empleado.historial_asignaciones],
  );
  const ultimaAsignacion = useMemo(() => getUltimaAsignacion(historial), [historial]);

  const [abierto, setAbierto] = useState(false);
  const [sucursalId, setSucursalId] = useState<string>('');
  const [servicioId, setServicioId] = useState<string>('');
  const [fechaInicio, setFechaInicio] = useState<string>('');
  const [fechaError, setFechaError] = useState<string | null>(null);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [exito, setExito] = useState<string | null>(null);

  const serviciosOpciones = useMemo(() => {
    if (!sucursalId) return [];
    return getServiciosForSucursal(sucursales, Number(sucursalId));
  }, [sucursales, sucursalId]);

  const abrirCambio = () => {
    const defaultSucId = empleado.sitio_ids[0] ?? sucursales[0]?.id ?? null;
    const serviciosSuc = defaultSucId
      ? getServiciosForSucursal(sucursales, defaultSucId)
      : [];
    const defaultSrvId =
      empleado.servicio_id && serviciosSuc.some((s) => s.id === empleado.servicio_id)
        ? empleado.servicio_id
        : (serviciosSuc[0]?.id ?? null);

    setSucursalId(defaultSucId ? String(defaultSucId) : '');
    setServicioId(defaultSrvId ? String(defaultSrvId) : '');
    setFechaInicio(getDefaultFechaInicio(ultimaAsignacion?.fecha_inicio));
    setFechaError(null);
    setGeneralError(null);
    setExito(null);
    setAbierto(true);
  };

  const handleSucursalChange = (val: string) => {
    setSucursalId(val);
    setGeneralError(null);
    if (!val) {
      setServicioId('');
      return;
    }
    const serviciosSuc = getServiciosForSucursal(sucursales, Number(val));
    setServicioId(serviciosSuc[0] ? String(serviciosSuc[0].id) : '');
  };

  const handleGuardarCambio = async () => {
    setFechaError(null);
    setGeneralError(null);
    setExito(null);

    if (!sucursalId) {
      setGeneralError('Selecciona una sucursal.');
      return;
    }

    const errFecha = validateNuevaAsignacionFecha(fechaInicio, historial);
    if (errFecha) {
      setFechaError(errFecha);
      return;
    }

    setGuardando(true);
    try {
      const actualizado = await cambiarAsignacionEmpleado(empleado.id, {
        sitio_id: Number(sucursalId),
        servicio_id: servicioId ? Number(servicioId) : null,
        fecha_inicio: fechaInicio.trim(),
      });
      onAsignacionActualizada(actualizado);
      setAbierto(false);
      setExito(
        `Asignación actualizada a ${formatSucursalServicio(
          actualizado.sucursal_nombre,
          actualizado.servicio_nombre,
        )} desde ${fechaInicio.trim()}.`,
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'No fue posible registrar el cambio de asignación.';
      if (/fecha de inicio/i.test(msg)) {
        setFechaError(msg);
      } else {
        setGeneralError(msg);
      }
    } finally {
      setGuardando(false);
    }
  };

  return (
    <section
      aria-labelledby="historial-asignacion-titulo"
      data-testid="emp-historial-asignacion"
      className="space-y-3 rounded-xl border border-[#E2E8F0] bg-slate-50/60 p-3.5 sm:p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
          <h3
            id="historial-asignacion-titulo"
            className="text-sm font-bold text-[#0F172A]"
          >
            Historial de sucursal y servicio
          </h3>
        </div>
        <span className="font-mono text-xs text-[#64748B] tabular-nums">
          {historial.length} {historial.length === 1 ? 'registro' : 'registros'}
        </span>
      </div>

      {/* Texto de ayuda obligatorio */}
      <p className="flex items-start gap-2 text-xs leading-relaxed text-[#475569]">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
        <span>Los cambios no modifican los fichajes ni las correcciones ya registrados.</span>
      </p>

      {exito && (
        <div
          role="status"
          data-testid="historial-cambio-exito"
          className="flex items-start gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2.5 text-xs font-medium text-emerald-900"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
          <span>{exito}</span>
        </div>
      )}

      {/* Lista cronológica (solo lectura) */}
      {historial.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-3 py-3 text-xs text-[#64748B]">
          Sin asignaciones registradas.
        </p>
      ) : (
        <ol
          data-testid="historial-asignacion-lista"
          className="divide-y divide-[#E2E8F0] overflow-hidden rounded-xl border border-[#E2E8F0] bg-white"
        >
          {historial.map((item) => {
            const esActual = item.fecha_fin === null;
            return (
              <li
                key={item.id}
                data-testid={`historial-item-${item.id}`}
                className="flex flex-col gap-1 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#0F172A]">
                    {formatSucursalServicio(item.sucursal_nombre, item.servicio_nombre)}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-[#64748B] tabular-nums">
                    Inicio: {item.fecha_inicio} · Fin:{' '}
                    {esActual ? (
                      <span className="font-sans font-semibold text-[#15803D]">Actual</span>
                    ) : (
                      item.fecha_fin
                    )}
                  </p>
                </div>

                {esActual && (
                  <span className="inline-flex shrink-0 items-center gap-1 self-start text-[11px] font-semibold text-[#15803D] sm:self-center">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Actual</span>
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      )}

      {/* Botón o formulario para cambiar sucursal o servicio */}
      {!abierto ? (
        <button
          type="button"
          onClick={abrirCambio}
          disabled={disabled || sucursales.length === 0}
          data-testid="btn-cambiar-sucursal-servicio"
          className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#1D4ED8] bg-white px-4 py-2 text-sm font-semibold text-[#1D4ED8] transition-colors hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <ArrowRightLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Cambiar sucursal o servicio</span>
        </button>
      ) : (
        <div
          data-testid="form-cambiar-asignacion"
          className="space-y-3 rounded-xl border border-blue-200 bg-white p-3.5"
        >
          <p className="text-xs font-bold text-[#0F172A]">Nueva asignación</p>

          {generalError && (
            <p
              role="alert"
              className="flex items-start gap-1.5 text-xs font-medium text-red-700"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{generalError}</span>
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="cambio-asig-sucursal"
                className="block text-xs font-medium text-[#0F172A]"
              >
                Sucursal
              </label>
              <select
                id="cambio-asig-sucursal"
                data-testid="cambio-asig-sucursal"
                value={sucursalId}
                disabled={guardando}
                onChange={(e) => handleSucursalChange(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 disabled:opacity-60"
              >
                {sucursales.map((suc) => (
                  <option key={suc.id} value={suc.id}>
                    {suc.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="cambio-asig-servicio"
                className="block text-xs font-medium text-[#0F172A]"
              >
                Servicio
              </label>
              <select
                id="cambio-asig-servicio"
                data-testid="cambio-asig-servicio"
                value={servicioId}
                disabled={guardando || serviciosOpciones.length === 0}
                onChange={(e) => setServicioId(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 disabled:bg-slate-50 disabled:text-[#64748B]"
              >
                {serviciosOpciones.length === 0 ? (
                  <option value="">Sin servicios en esta sucursal</option>
                ) : (
                  serviciosOpciones.map((srv) => (
                    <option key={srv.id} value={srv.id}>
                      {srv.nombre}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="cambio-asig-fecha"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F172A]"
            >
              <Calendar className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
              <span>Fecha de inicio</span>
            </label>
            <input
              id="cambio-asig-fecha"
              data-testid="cambio-asig-fecha"
              type="date"
              value={fechaInicio}
              disabled={guardando}
              aria-invalid={Boolean(fechaError)}
              aria-describedby={fechaError ? 'cambio-asig-fecha-error' : undefined}
              onChange={(e) => {
                setFechaInicio(e.target.value);
                if (fechaError) setFechaError(null);
              }}
              className={`mt-1 min-h-[44px] w-full rounded-xl border bg-white px-3 py-2 font-mono text-sm text-[#0F172A] focus:outline-none focus:ring-2 ${
                fechaError
                  ? 'border-red-500 focus:border-red-600 focus:ring-red-200'
                  : 'border-[#CBD5E1] focus:border-[#1D4ED8] focus:ring-[#1D4ED8]/20'
              }`}
            />
            {fechaError && (
              <p
                id="cambio-asig-fecha-error"
                role="alert"
                data-testid="cambio-asig-fecha-error"
                className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-red-700"
              >
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{fechaError}</span>
              </p>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={guardando}
              onClick={() => {
                setAbierto(false);
                setFechaError(null);
                setGeneralError(null);
              }}
              className="min-h-[44px] rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50 disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={guardando}
              onClick={() => void handleGuardarCambio()}
              data-testid="btn-guardar-cambio-asignacion"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60"
            >
              {guardando && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              <span>{guardando ? 'Guardando...' : 'Guardar cambio'}</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
