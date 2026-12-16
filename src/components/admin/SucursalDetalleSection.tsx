import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Layers,
  Loader2,
  MapPin,
  MinusCircle,
  Pencil,
  Plus,
  Users,
  X,
} from 'lucide-react';
import {
  asignarServicioEmpleado,
  crearServicio,
  editarServicio,
  getEmpleados,
  getSitios,
} from '../../api';
import type { Empleado, Servicio, Sitio } from '../../types';
import { getInitials } from '../../utils/avatar';
import {
  SERVICIO_NOMBRE_MAX_LENGTH,
  countEmpleadosEnServicio,
  validateServicioNombre,
} from '../../utils/sucursales';
import { AlertMessage } from '../AlertMessage';
import { NuevoSitioModal } from './NuevoSitioModal';

interface SucursalDetalleSectionProps {
  sucursalId: number;
  onVolver: () => void;
}

export function SucursalDetalleSection({
  sucursalId,
  onVolver,
}: SucursalDetalleSectionProps) {
  const [todasSucursales, setTodasSucursales] = useState<Sitio[]>([]);
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [avisoExito, setAvisoExito] = useState<string | null>(null);

  const [editarSucursalAbierto, setEditarSucursalAbierto] = useState(false);

  // Servicio expandido para ver y reasignar empleados
  const [servicioExpandidoId, setServicioExpandidoId] = useState<number | null>(null);
  const [reasignandoEmpId, setReasignandoEmpId] = useState<number | null>(null);

  // Modal de agregar / editar servicio
  const [servicioModalAbierto, setServicioModalAbierto] = useState(false);
  const [servicioEnEdicion, setServicioEnEdicion] = useState<Servicio | null>(null);
  const [servicioNombre, setServicioNombre] = useState('');
  const [servicioActivo, setServicioActivo] = useState(true);
  const [servicioError, setServicioError] = useState<string | null>(null);
  const [guardandoServicio, setGuardandoServicio] = useState(false);

  const servicioInputRef = useRef<HTMLInputElement>(null);
  const avisoTimerRef = useRef<number | null>(null);

  const mostrarAviso = useCallback((mensaje: string) => {
    if (avisoTimerRef.current !== null) {
      window.clearTimeout(avisoTimerRef.current);
    }
    setAvisoExito(mensaje);
    avisoTimerRef.current = window.setTimeout(() => {
      setAvisoExito(null);
      avisoTimerRef.current = null;
    }, 3500);
  }, []);

  const cargar = useCallback(async () => {
    setCargando(true);
    setErrorCarga(null);
    try {
      const [sitesData, empData] = await Promise.all([getSitios(), getEmpleados()]);
      setTodasSucursales(sitesData);
      setEmpleados(empData);
    } catch (err) {
      setErrorCarga(
        err instanceof Error ? err.message : 'No fue posible cargar la ficha de la sucursal.',
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    void cargar();
    return () => {
      if (avisoTimerRef.current !== null) {
        window.clearTimeout(avisoTimerRef.current);
      }
    };
  }, [cargar, sucursalId]);

  useEffect(() => {
    if (!servicioModalAbierto) return;
    const timer = window.setTimeout(() => servicioInputRef.current?.focus(), 10);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !guardandoServicio) {
        setServicioModalAbierto(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [servicioModalAbierto, guardandoServicio]);

  const sucursal = useMemo(
    () => todasSucursales.find((s) => s.id === sucursalId) ?? null,
    [todasSucursales, sucursalId],
  );

  const servicios = sucursal?.servicios ?? [];

  const abrirNuevoServicio = () => {
    setServicioEnEdicion(null);
    setServicioNombre('');
    setServicioActivo(true);
    setServicioError(null);
    setServicioModalAbierto(true);
  };

  const abrirEditarServicio = (srv: Servicio) => {
    setServicioEnEdicion(srv);
    setServicioNombre(srv.nombre);
    setServicioActivo(srv.activo);
    setServicioError(null);
    setServicioModalAbierto(true);
  };

  const handleGuardarServicio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sucursal) return;
    setServicioError(null);

    const validationErr = validateServicioNombre(servicioNombre);
    if (validationErr) {
      setServicioError(validationErr);
      servicioInputRef.current?.focus();
      return;
    }

    setGuardandoServicio(true);
    try {
      if (servicioEnEdicion) {
        const actualizado = await editarServicio(sucursal.id, servicioEnEdicion.id, {
          nombre: servicioNombre.trim(),
          activo: servicioActivo,
        });
        setTodasSucursales((prev) =>
          prev.map((s) =>
            s.id === sucursal.id
              ? {
                  ...s,
                  servicios: (s.servicios ?? []).map((srv) =>
                    srv.id === actualizado.id ? actualizado : srv,
                  ),
                }
              : s,
          ),
        );
        setServicioModalAbierto(false);
        mostrarAviso(`Servicio "${actualizado.nombre}" actualizado.`);
      } else {
        const creado = await crearServicio(sucursal.id, {
          nombre: servicioNombre.trim(),
          activo: servicioActivo,
        });
        setTodasSucursales((prev) =>
          prev.map((s) =>
            s.id === sucursal.id
              ? { ...s, servicios: [...(s.servicios ?? []), creado] }
              : s,
          ),
        );
        setServicioModalAbierto(false);
        setServicioExpandidoId(creado.id);
        mostrarAviso(`Servicio "${creado.nombre}" agregado.`);
      }
    } catch (err) {
      setServicioError(
        err instanceof Error ? err.message : 'No se pudo guardar el servicio.',
      );
    } finally {
      setGuardandoServicio(false);
    }
  };

  const handleMoverEmpleado = async (
    emp: Empleado,
    targetValue: string,
  ) => {
    if (!targetValue) return;
    const [sitioStr, servicioStr] = targetValue.split(':');
    const targetSitioId = Number(sitioStr);
    const targetServicioId = Number(servicioStr);
    if (!Number.isInteger(targetSitioId) || !Number.isInteger(targetServicioId)) return;
    if (emp.sitio_ids[0] === targetSitioId && emp.servicio_id === targetServicioId) return;

    setReasignandoEmpId(emp.id);
    setErrorCarga(null);
    try {
      const actualizado = await asignarServicioEmpleado(
        emp.id,
        targetSitioId,
        targetServicioId,
      );
      setEmpleados((prev) => prev.map((e) => (e.id === actualizado.id ? actualizado : e)));
      mostrarAviso(
        `${actualizado.nombre} se movió a ${actualizado.sucursal_nombre ?? ''} · ${
          actualizado.servicio_nombre ?? ''
        }.`,
      );
    } catch (err) {
      setErrorCarga(
        err instanceof Error
          ? err.message
          : 'No fue posible reasignar al empleado a otro servicio.',
      );
    } finally {
      setReasignandoEmpId(null);
    }
  };

  const handleSucursalActualizada = (actualizada: Sitio) => {
    setTodasSucursales((prev) =>
      prev.map((s) => (s.id === actualizada.id ? actualizada : s)),
    );
    setEditarSucursalAbierto(false);
    mostrarAviso('Datos de la sucursal actualizados.');
  };

  return (
    <div className="max-w-4xl space-y-5">
      {/* Botón Volver a sucursales */}
      <div>
        <button
          type="button"
          onClick={onVolver}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] transition-colors hover:border-[#3B82F6] hover:bg-blue-50/60 hover:text-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Volver a sucursales</span>
        </button>
      </div>

      {avisoExito && (
        <div
          role="status"
          aria-live="polite"
          data-testid="sucursal-detalle-aviso"
          className="flex items-center gap-2.5 rounded-[18px] border border-emerald-300 bg-emerald-50 px-4 py-3.5 text-sm font-semibold text-emerald-900"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-[#15803D]" aria-hidden="true" />
          <span>{avisoExito}</span>
        </div>
      )}

      {errorCarga && (
        <AlertMessage
          variant="error"
          message={errorCarga}
          onDismiss={() => setErrorCarga(null)}
        />
      )}

      {cargando ? (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-[18px] border border-[#E2E8F0] bg-white p-6 text-sm text-[#64748B]"
        >
          <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8]" aria-hidden="true" />
          <span>Cargando ficha de sucursal...</span>
        </div>
      ) : !sucursal ? (
        <div className="rounded-[18px] border border-[#E2E8F0] bg-white p-8 text-center space-y-3">
          <p className="text-base font-semibold text-[#0F172A]">
            No se encontró la sucursal solicitada.
          </p>
          <button
            type="button"
            onClick={onVolver}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF]"
          >
            Volver a sucursales
          </button>
        </div>
      ) : (
        <>
          {/* Encabezado de la sucursal */}
          <section
            aria-labelledby="ficha-sucursal-nombre"
            className="rounded-[18px] border border-[#E2E8F0] bg-white p-5 sm:p-6"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 space-y-1.5">
                <h2
                  id="ficha-sucursal-nombre"
                  className="text-xl font-bold tracking-tight text-[#0F172A]"
                >
                  {sucursal.nombre}
                </h2>
                <p className="flex items-start gap-2 text-sm text-[#64748B]">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
                  <span>{sucursal.direccion?.trim() || 'Sin dirección registrada'}</span>
                </p>
              </div>
              <span
                data-testid="sucursal-detalle-estado"
                className={`inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold ${
                  sucursal.activo !== false ? 'text-[#15803D]' : 'text-[#64748B]'
                }`}
              >
                {sucursal.activo !== false ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <MinusCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>{sucursal.activo !== false ? 'Activa' : 'Inactiva'}</span>
              </span>
            </div>
          </section>

          {/* Datos de ubicación */}
          <section
            aria-labelledby="ficha-ubicacion-titulo"
            className="rounded-[18px] border border-[#E2E8F0] bg-white p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between gap-3">
              <h3
                id="ficha-ubicacion-titulo"
                className="text-base font-bold text-[#0F172A]"
              >
                Datos de ubicación
              </h3>
              <button
                type="button"
                onClick={() => setEditarSucursalAbierto(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm font-semibold text-[#0F172A] transition-colors hover:border-[#3B82F6] hover:bg-blue-50/50 hover:text-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
                <span>Editar</span>
              </button>
            </div>

            <dl className="divide-y divide-[#E2E8F0] border-t border-[#E2E8F0] text-sm">
              <div className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:justify-between">
                <dt className="text-[#64748B]">Dirección</dt>
                <dd className="font-medium text-[#0F172A] sm:text-right">
                  {sucursal.direccion?.trim() || 'Sin dirección registrada'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="text-[#64748B]">Latitud</dt>
                <dd className="font-mono font-medium text-[#0F172A] tabular-nums">
                  {sucursal.latitud}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="text-[#64748B]">Longitud</dt>
                <dd className="font-mono font-medium text-[#0F172A] tabular-nums">
                  {sucursal.longitud}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="text-[#64748B]">Radio de fichaje</dt>
                <dd className="font-mono font-semibold text-[#1D4ED8] tabular-nums">
                  {sucursal.radio_metros ?? 20} m
                </dd>
              </div>
            </dl>
          </section>

          {/* Sección Servicios en una sola columna */}
          <section
            aria-labelledby="ficha-servicios-titulo"
            className="rounded-[18px] border border-[#E2E8F0] bg-white p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-0.5">
                <h3
                  id="ficha-servicios-titulo"
                  className="inline-flex items-center gap-2 text-base font-bold text-[#0F172A]"
                >
                  <Layers className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                  <span>Servicios ({servicios.length})</span>
                </h3>
                <p className="text-xs text-[#64748B]">
                  Toca un servicio para ver los empleados asignados y moverlos a otro servicio.
                </p>
              </div>

              <button
                type="button"
                onClick={abrirNuevoServicio}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Agregar servicio</span>
              </button>
            </div>

            {servicios.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-slate-50/70 p-6 text-center text-sm text-[#64748B]">
                Esta sucursal aún no tiene servicios registrados. Agrega el primero para asignar
                personal.
              </div>
            ) : (
              <ul className="space-y-3" aria-label="Lista de servicios de la sucursal">
                {servicios.map((srv) => {
                  const totalEmp = countEmpleadosEnServicio(empleados, srv.id);
                  const expandido = servicioExpandidoId === srv.id;
                  const empleadosDelServicio = empleados.filter(
                    (e) => e.servicio_id === srv.id,
                  );

                  return (
                    <li
                      key={srv.id}
                      data-testid={`servicio-item-${srv.id}`}
                      className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white"
                    >
                      <div className="flex items-stretch justify-between gap-2 p-3 sm:p-4">
                        <button
                          type="button"
                          onClick={() =>
                            setServicioExpandidoId((prev) => (prev === srv.id ? null : srv.id))
                          }
                          aria-expanded={expandido}
                          aria-controls={`servicio-empleados-${srv.id}`}
                          className="flex min-h-[44px] min-w-0 flex-1 items-center justify-between gap-3 rounded-xl px-1.5 py-1 text-left transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
                        >
                          <div className="min-w-0 space-y-1">
                            <p className="truncate text-sm font-bold text-[#0F172A]">
                              {srv.nombre}
                            </p>
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                              <span className="inline-flex items-center gap-1 text-[#64748B] tabular-nums">
                                <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>
                                  {totalEmp} {totalEmp === 1 ? 'empleado' : 'empleados'}
                                </span>
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 font-semibold ${
                                  srv.activo ? 'text-[#15803D]' : 'text-[#64748B]'
                                }`}
                              >
                                {srv.activo ? (
                                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                ) : (
                                  <MinusCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                )}
                                <span>{srv.activo ? 'Activo' : 'Inactivo'}</span>
                              </span>
                            </div>
                          </div>
                          {expandido ? (
                            <ChevronUp
                              className="h-4 w-4 shrink-0 text-[#1D4ED8]"
                              aria-hidden="true"
                            />
                          ) : (
                            <ChevronDown
                              className="h-4 w-4 shrink-0 text-[#64748B]"
                              aria-hidden="true"
                            />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => abrirEditarServicio(srv)}
                          aria-label={`Editar servicio ${srv.nombre}`}
                          className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-1 rounded-xl border border-[#CBD5E1] bg-white px-3 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="hidden sm:inline">Editar</span>
                        </button>
                      </div>

                      {expandido && (
                        <div
                          id={`servicio-empleados-${srv.id}`}
                          data-testid={`servicio-empleados-panel-${srv.id}`}
                          className="border-t border-[#E2E8F0] bg-slate-50/70 px-4 py-3.5 space-y-3"
                        >
                          <p className="text-xs font-semibold text-[#475569]">
                            Empleados asignados a {srv.nombre}
                          </p>

                          {empleadosDelServicio.length === 0 ? (
                            <p className="text-xs text-[#64748B]">
                              No hay empleados asignados a este servicio.
                            </p>
                          ) : (
                            <ul className="space-y-2.5">
                              {empleadosDelServicio.map((emp) => (
                                <li
                                  key={emp.id}
                                  className="flex flex-col gap-2.5 rounded-xl border border-[#E2E8F0] bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
                                >
                                  <div className="flex min-w-0 items-center gap-2.5">
                                    <span
                                      aria-hidden="true"
                                      className="inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-blue-200 bg-blue-50 text-xs font-bold text-[#1D4ED8]"
                                    >
                                      {emp.foto_url ? (
                                        <img
                                          src={emp.foto_url}
                                          alt=""
                                          className="h-full w-full object-cover"
                                        />
                                      ) : (
                                        getInitials(emp.nombre)
                                      )}
                                    </span>
                                    <div className="min-w-0">
                                      <p className="truncate text-sm font-semibold text-[#0F172A]">
                                        {emp.nombre}
                                      </p>
                                      <p className="font-mono text-xs text-[#64748B] tabular-nums">
                                        {emp.numero_empleado}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex flex-col gap-1 sm:w-64 sm:shrink-0">
                                    <label
                                      htmlFor={`mover-emp-${emp.id}`}
                                      className="text-[11px] font-semibold text-[#475569]"
                                    >
                                      Mover a otro servicio
                                    </label>
                                    <select
                                      id={`mover-emp-${emp.id}`}
                                      aria-label={`Mover a ${emp.nombre} a otro servicio`}
                                      disabled={reasignandoEmpId === emp.id}
                                      value={`${emp.sitio_ids[0] ?? sucursal.id}:${emp.servicio_id ?? srv.id}`}
                                      onChange={(e) =>
                                        void handleMoverEmpleado(emp, e.target.value)
                                      }
                                      className="min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 disabled:opacity-60"
                                    >
                                      {todasSucursales.map((branch) => {
                                        const branchServices = branch.servicios ?? [];
                                        if (branchServices.length === 0) return null;
                                        return (
                                          <optgroup key={branch.id} label={branch.nombre}>
                                            {branchServices.map((optSrv) => (
                                              <option
                                                key={optSrv.id}
                                                value={`${branch.id}:${optSrv.id}`}
                                              >
                                                {optSrv.nombre}
                                                {branch.id !== sucursal.id
                                                  ? ` (${branch.nombre})`
                                                  : ''}
                                              </option>
                                            ))}
                                          </optgroup>
                                        );
                                      })}
                                    </select>
                                  </div>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}

      {/* Modal editar sucursal */}
      <NuevoSitioModal
        open={editarSucursalAbierto}
        initialSitio={sucursal}
        onClose={() => setEditarSucursalAbierto(false)}
        onSaved={handleSucursalActualizada}
      />

      {/* Modal agregar / editar servicio */}
      {servicioModalAbierto && sucursal && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !guardandoServicio) {
              setServicioModalAbierto(false);
            }
          }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/50 p-0 min-[761px]:items-center min-[761px]:p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-servicio-titulo"
            data-testid="servicio-modal-dialog"
            className="w-full overflow-hidden rounded-t-[18px] border border-[#E2E8F0] bg-white shadow-[0_14px_40px_rgba(15,23,42,0.16)] min-[761px]:max-w-md min-[761px]:rounded-[18px]"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] px-5 py-4 sm:px-6">
              <h2 id="modal-servicio-titulo" className="text-lg font-bold text-[#0F172A]">
                {servicioEnEdicion ? 'Editar servicio' : 'Agregar servicio'}
              </h2>
              <button
                type="button"
                onClick={() => !guardandoServicio && setServicioModalAbierto(false)}
                disabled={guardandoServicio}
                aria-label="Cerrar modal de servicio"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#475569] hover:bg-slate-100"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <form noValidate onSubmit={handleGuardarServicio} className="space-y-4 p-5 sm:p-6">
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="modal-servicio-nombre"
                    className="block text-sm font-semibold text-[#0F172A]"
                  >
                    Nombre del servicio
                  </label>
                  <span className="font-mono text-xs text-[#64748B] tabular-nums">
                    {servicioNombre.length}/{SERVICIO_NOMBRE_MAX_LENGTH}
                  </span>
                </div>
                <input
                  ref={servicioInputRef}
                  id="modal-servicio-nombre"
                  type="text"
                  maxLength={SERVICIO_NOMBRE_MAX_LENGTH}
                  required
                  value={servicioNombre}
                  onChange={(e) => {
                    setServicioNombre(e.target.value);
                    if (servicioError) setServicioError(null);
                  }}
                  placeholder="Ej. Atención a clientes"
                  aria-invalid={Boolean(servicioError)}
                  aria-describedby={servicioError ? 'modal-servicio-error' : undefined}
                  className={`mt-1.5 min-h-[44px] w-full rounded-xl border bg-white px-3.5 py-2 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:ring-2 ${
                    servicioError
                      ? 'border-red-500 focus:border-red-600 focus:ring-red-600/20'
                      : 'border-[#CBD5E1] focus:border-[#1D4ED8] focus:ring-[#1D4ED8]/20'
                  }`}
                />
                {servicioError && (
                  <p
                    id="modal-servicio-error"
                    role="alert"
                    className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-red-700"
                  >
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{servicioError}</span>
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="modal-servicio-estado"
                  className="block text-sm font-semibold text-[#0F172A]"
                >
                  Estado
                </label>
                <select
                  id="modal-servicio-estado"
                  value={servicioActivo ? 'activo' : 'inactivo'}
                  onChange={(e) => setServicioActivo(e.target.value === 'activo')}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                >
                  <option value="activo">Activo</option>
                  <option value="inactivo">Inactivo</option>
                </select>
              </div>

              <div className="flex flex-col-reverse gap-2.5 border-t border-[#E2E8F0] pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setServicioModalAbierto(false)}
                  disabled={guardandoServicio}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] hover:bg-slate-50 disabled:opacity-50 sm:w-auto"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardandoServicio}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#1D4ED8] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60 sm:w-auto"
                >
                  {guardandoServicio
                    ? 'Guardando…'
                    : servicioEnEdicion
                      ? 'Guardar cambios'
                      : 'Guardar servicio'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
