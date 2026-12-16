import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ChevronRight,
  Layers,
  Loader2,
  MapPin,
  MinusCircle,
  Plus,
  Users,
} from 'lucide-react';
import { getEmpleados, getSitios } from '../../api';
import type { Empleado, Sitio } from '../../types';
import { getSiteInitials } from '../../utils/dashboard';
import { countEmpleadosEnSucursal } from '../../utils/sucursales';
import { AlertMessage } from '../AlertMessage';
import { NuevoSitioModal } from './NuevoSitioModal';

interface SitiosSectionProps {
  onOpenSucursal: (sucursalId: number) => void;
}

export function SitiosSection({ onOpenSucursal }: SitiosSectionProps) {
  const [sucursales, setSucursales] = useState<Sitio[]>([]);
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [cargando, setCargando] = useState(true);
  const [modalAbierto, setModalAbierto] = useState(false);

  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [avisoExito, setAvisoExito] = useState<string | null>(null);

  const agregarBtnRef = useRef<HTMLButtonElement>(null);
  const exitoTimerRef = useRef<number | null>(null);

  const cargar = async () => {
    setCargando(true);
    try {
      const [sitesData, empData] = await Promise.all([getSitios(), getEmpleados()]);
      setSucursales(sitesData);
      setEmpleados(empData);
    } catch (err) {
      setErrorCarga(
        err instanceof Error ? err.message : 'No fue posible cargar las sucursales.',
      );
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    void cargar();
    return () => {
      if (exitoTimerRef.current !== null) {
        window.clearTimeout(exitoTimerRef.current);
      }
    };
  }, []);

  const restaurarFocoAgregar = useCallback(() => {
    window.requestAnimationFrame(() => {
      agregarBtnRef.current?.focus();
    });
  }, []);

  const handleCerrarModal = useCallback(() => {
    setModalAbierto(false);
    restaurarFocoAgregar();
  }, [restaurarFocoAgregar]);

  const handleSucursalCreada = useCallback(
    (creada: Sitio) => {
      setSucursales((prev) => [...prev, creada]);
      setModalAbierto(false);
      restaurarFocoAgregar();

      if (exitoTimerRef.current !== null) {
        window.clearTimeout(exitoTimerRef.current);
      }
      setAvisoExito('Sucursal agregada');
      exitoTimerRef.current = window.setTimeout(() => {
        setAvisoExito(null);
        exitoTimerRef.current = null;
      }, 3000);
    },
    [restaurarFocoAgregar],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-[#64748B]">
          Administra las ubicaciones de trabajo, su radio de fichaje y los servicios de cada
          sucursal.
        </p>
        <button
          ref={agregarBtnRef}
          type="button"
          onClick={() => {
            setErrorCarga(null);
            setModalAbierto(true);
          }}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Agregar sucursal</span>
        </button>
      </div>

      {avisoExito && (
        <div
          role="status"
          aria-live="polite"
          data-testid="sucursal-agregada-aviso"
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
          <span>Cargando sucursales...</span>
        </div>
      ) : sucursales.length === 0 ? (
        <div className="rounded-[18px] border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#64748B]">
          Aún no hay sucursales registradas. Usa el botón{' '}
          <strong className="font-semibold text-[#0F172A]">Agregar sucursal</strong> para crear la
          primera.
        </div>
      ) : (
        <ul
          aria-label="Lista de sucursales"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {sucursales.map((sucursal) => {
            const activa = sucursal.activo !== false;
            const totalServicios = (sucursal.servicios ?? []).length;
            const totalEmpleados = countEmpleadosEnSucursal(empleados, sucursal.id);

            return (
              <li key={sucursal.id} className="flex">
                <button
                  type="button"
                  onClick={() => onOpenSucursal(sucursal.id)}
                  data-testid={`sucursal-card-${sucursal.id}`}
                  className="group flex w-full flex-col justify-between rounded-[18px] border border-[#E2E8F0] bg-white p-5 text-left transition-colors hover:border-[#3B82F6] hover:bg-blue-50/20 focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
                >
                  <div className="w-full space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <span
                          aria-hidden="true"
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border border-blue-100 bg-blue-50 text-sm font-bold text-[#1D4ED8]"
                        >
                          {getSiteInitials(sucursal.nombre)}
                        </span>
                        <div className="min-w-0">
                          <h2 className="text-base font-bold leading-snug text-[#0F172A] group-hover:text-[#1D4ED8]">
                            {sucursal.nombre}
                          </h2>
                          <p className="mt-1 flex items-start gap-1.5 text-xs leading-relaxed text-[#64748B]">
                            <MapPin
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#64748B]"
                              aria-hidden="true"
                            />
                            <span className="line-clamp-2">
                              {sucursal.direccion?.trim() || 'Sin dirección registrada'}
                            </span>
                          </p>
                        </div>
                      </div>
                      <ChevronRight
                        className="mt-1 h-4 w-4 shrink-0 text-[#64748B] transition-transform group-hover:translate-x-0.5 group-hover:text-[#1D4ED8]"
                        aria-hidden="true"
                      />
                    </div>

                    <dl className="space-y-2 border-t border-[#E2E8F0] pt-3 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-xs text-[#64748B]">Radio de fichaje</dt>
                        <dd className="font-mono text-xs font-semibold text-[#1D4ED8] tabular-nums">
                          {sucursal.radio_metros ?? 20} m
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt className="inline-flex items-center gap-1.5 text-xs text-[#64748B]">
                          <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Servicios</span>
                        </dt>
                        <dd className="font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                          {totalServicios} {totalServicios === 1 ? 'servicio' : 'servicios'}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt className="inline-flex items-center gap-1.5 text-xs text-[#64748B]">
                          <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>Empleados</span>
                        </dt>
                        <dd className="font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                          {totalEmpleados} {totalEmpleados === 1 ? 'empleado' : 'empleados'}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="mt-4 flex w-full items-center justify-between border-t border-[#E2E8F0] pt-3">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
                      <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Estado</span>
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                        activa ? 'text-[#15803D]' : 'text-[#64748B]'
                      }`}
                    >
                      {activa ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <MinusCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span>{activa ? 'Activa' : 'Inactiva'}</span>
                    </span>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <NuevoSitioModal
        open={modalAbierto}
        onClose={handleCerrarModal}
        onCreated={handleSucursalCreada}
      />
    </div>
  );
}
