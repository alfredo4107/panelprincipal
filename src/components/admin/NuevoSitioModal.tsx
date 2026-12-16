import { useEffect, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import { crearSitio, editarSitio } from '../../api';
import type { Sitio } from '../../types';
import { type SitioFieldErrors, validateSitioFields } from '../../utils/attendance';

interface NuevoSitioModalProps {
  open: boolean;
  initialSitio?: Sitio | null;
  onClose: () => void;
  onCreated?: (sitio: Sitio) => void;
  onSaved?: (sitio: Sitio) => void;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function NuevoSitioModal({
  open,
  initialSitio = null,
  onClose,
  onCreated,
  onSaved,
}: NuevoSitioModalProps) {
  const isEditing = Boolean(initialSitio);

  const [nombre, setNombre] = useState('');
  const [direccion, setDireccion] = useState('');
  const [latitud, setLatitud] = useState('');
  const [longitud, setLongitud] = useState('');
  const [radio, setRadio] = useState('20');
  const [activo, setActivo] = useState(true);
  const [fieldErrors, setFieldErrors] = useState<SitioFieldErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const dialogRef = useRef<HTMLDivElement>(null);
  const nombreInputRef = useRef<HTMLInputElement>(null);
  const onCloseRef = useRef(onClose);
  const guardandoRef = useRef(guardando);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    guardandoRef.current = guardando;
  }, [guardando]);

  // Reiniciar estado, bloquear scroll y enfocar el primer campo al abrir
  useEffect(() => {
    if (!open) return;

    if (initialSitio) {
      setNombre(initialSitio.nombre);
      setDireccion(initialSitio.direccion ?? '');
      setLatitud(String(initialSitio.latitud));
      setLongitud(String(initialSitio.longitud));
      setRadio(String(initialSitio.radio_metros ?? 20));
      setActivo(initialSitio.activo !== false);
    } else {
      setNombre('');
      setDireccion('');
      setLatitud('');
      setLongitud('');
      setRadio('20');
      setActivo(true);
    }

    setFieldErrors({});
    setApiError(null);
    setGuardando(false);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      nombreInputRef.current?.focus();
    }, 10);

    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, initialSitio]);

  // Escape para cerrar + trampa de foco (Tab / Shift+Tab) dentro del modal
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (!guardandoRef.current) {
          event.preventDefault();
          onCloseRef.current();
        }
        return;
      }

      if (event.key !== 'Tab') return;
      const container = dialogRef.current;
      if (!container) return;

      const focusables = Array.from(
        container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter((el) => el.offsetParent !== null);

      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (event.shiftKey) {
        if (!active || active === first || !container.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (!active || active === last || !container.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  if (!open) return null;

  const clearFieldError = (key: keyof SitioFieldErrors) => {
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget && !guardando) {
      onClose();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);

    const { errors, parsed } = validateSitioFields({
      nombre,
      latitud,
      longitud,
      radio_metros: radio,
    });

    if (!parsed) {
      setFieldErrors(errors);
      if (errors.nombre) {
        nombreInputRef.current?.focus();
      } else if (errors.latitud) {
        document.getElementById('modal-sucursal-lat')?.focus();
      } else if (errors.longitud) {
        document.getElementById('modal-sucursal-lon')?.focus();
      } else if (errors.radio_metros) {
        document.getElementById('modal-sucursal-radio')?.focus();
      }
      return;
    }

    setFieldErrors({});
    setGuardando(true);
    try {
      if (initialSitio) {
        const actualizado = await editarSitio(initialSitio.id, {
          ...parsed,
          direccion: direccion.trim(),
          activo,
        });
        onSaved?.(actualizado);
        onCreated?.(actualizado);
      } else {
        const creado = await crearSitio({
          ...parsed,
          direccion: direccion.trim(),
        });
        onCreated?.(creado);
        onSaved?.(creado);
      }
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar la sucursal. Intenta de nuevo.',
      );
    } finally {
      setGuardando(false);
    }
  };

  const modalTitle = isEditing ? 'Editar sucursal' : 'Nueva sucursal';

  return (
    <div
      data-testid="nueva-sucursal-backdrop"
      onClick={handleBackdropClick}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/50 p-0 min-[761px]:items-center min-[761px]:p-4"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-nueva-sucursal-titulo"
        data-testid="nueva-sucursal-dialog"
        className="flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-[18px] rounded-b-none border border-[#E2E8F0] bg-white shadow-[0_14px_40px_rgba(15,23,42,0.16)] min-[761px]:max-w-[480px] min-[761px]:rounded-[18px]"
      >
        {/* Indicador superior de hoja en teléfono */}
        <div
          aria-hidden="true"
          className="flex justify-center pt-2.5 pb-0.5 min-[761px]:hidden"
        >
          <span className="h-1 w-10 rounded-full bg-[#CBD5E1]" />
        </div>

        {/* Encabezado del modal */}
        <div className="flex items-center justify-between gap-3 border-b border-[#E2E8F0] px-5 py-4 sm:px-6">
          <h2
            id="modal-nueva-sucursal-titulo"
            className="text-lg font-bold tracking-tight text-[#0F172A]"
          >
            {modalTitle}
          </h2>
          <button
            type="button"
            onClick={() => {
              if (!guardando) onClose();
            }}
            disabled={guardando}
            aria-label={`Cerrar modal ${modalTitle}`}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#475569] transition-colors hover:bg-slate-100 hover:text-[#0F172A] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Formulario con cuerpo desplazable y pie fijo */}
        <form noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
            {/* Nombre de la sucursal */}
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor="modal-sucursal-nombre"
                  className="block text-sm font-semibold text-[#0F172A]"
                >
                  Nombre de la sucursal
                </label>
                <span className="font-mono text-xs text-[#64748B] tabular-nums">
                  {nombre.length}/60
                </span>
              </div>
              <input
                ref={nombreInputRef}
                id="modal-sucursal-nombre"
                type="text"
                maxLength={60}
                required
                value={nombre}
                onChange={(e) => {
                  setNombre(e.target.value);
                  clearFieldError('nombre');
                }}
                aria-invalid={Boolean(fieldErrors.nombre)}
                aria-describedby={fieldErrors.nombre ? 'modal-sucursal-nombre-error' : undefined}
                placeholder="Ej. Sucursal Querétaro"
                className={`mt-1.5 min-h-[44px] w-full rounded-xl border bg-white px-3.5 py-2 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:ring-2 ${
                  fieldErrors.nombre
                    ? 'border-red-500 focus:border-red-600 focus:ring-red-600/20'
                    : 'border-[#CBD5E1] focus:border-[#1D4ED8] focus:ring-[#1D4ED8]/20'
                }`}
              />
              {fieldErrors.nombre && (
                <p
                  id="modal-sucursal-nombre-error"
                  role="alert"
                  className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-red-700"
                >
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{fieldErrors.nombre}</span>
                </p>
              )}
            </div>

            {/* Dirección */}
            <div>
              <label
                htmlFor="modal-sucursal-direccion"
                className="block text-sm font-semibold text-[#0F172A]"
              >
                Dirección (opcional)
              </label>
              <input
                id="modal-sucursal-direccion"
                type="text"
                maxLength={140}
                value={direccion}
                onChange={(e) => setDireccion(e.target.value)}
                placeholder="Ej. Av. Constituyentes 410, Querétaro"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>

            {/* Coordenadas: Latitud y Longitud */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="modal-sucursal-lat"
                  className="block text-sm font-semibold text-[#0F172A]"
                >
                  Latitud
                </label>
                <input
                  id="modal-sucursal-lat"
                  type="text"
                  inputMode="decimal"
                  required
                  value={latitud}
                  onChange={(e) => {
                    setLatitud(e.target.value);
                    clearFieldError('latitud');
                  }}
                  aria-invalid={Boolean(fieldErrors.latitud)}
                  aria-describedby={fieldErrors.latitud ? 'modal-sucursal-lat-error' : undefined}
                  placeholder="Ej. 19.4326"
                  className={`mt-1.5 min-h-[44px] w-full rounded-xl border bg-white px-3.5 py-2 font-mono text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:ring-2 ${
                    fieldErrors.latitud
                      ? 'border-red-500 focus:border-red-600 focus:ring-red-600/20'
                      : 'border-[#CBD5E1] focus:border-[#1D4ED8] focus:ring-[#1D4ED8]/20'
                  }`}
                />
                {fieldErrors.latitud && (
                  <p
                    id="modal-sucursal-lat-error"
                    role="alert"
                    className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-red-700"
                  >
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{fieldErrors.latitud}</span>
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="modal-sucursal-lon"
                  className="block text-sm font-semibold text-[#0F172A]"
                >
                  Longitud
                </label>
                <input
                  id="modal-sucursal-lon"
                  type="text"
                  inputMode="decimal"
                  required
                  value={longitud}
                  onChange={(e) => {
                    setLongitud(e.target.value);
                    clearFieldError('longitud');
                  }}
                  aria-invalid={Boolean(fieldErrors.longitud)}
                  aria-describedby={fieldErrors.longitud ? 'modal-sucursal-lon-error' : undefined}
                  placeholder="Ej. -99.1332"
                  className={`mt-1.5 min-h-[44px] w-full rounded-xl border bg-white px-3.5 py-2 font-mono text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:ring-2 ${
                    fieldErrors.longitud
                      ? 'border-red-500 focus:border-red-600 focus:ring-red-600/20'
                      : 'border-[#CBD5E1] focus:border-[#1D4ED8] focus:ring-[#1D4ED8]/20'
                  }`}
                />
                {fieldErrors.longitud && (
                  <p
                    id="modal-sucursal-lon-error"
                    role="alert"
                    className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-red-700"
                  >
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{fieldErrors.longitud}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Nota de ayuda debajo de las coordenadas */}
            <p className="flex items-start gap-2 rounded-xl border border-[#E2E8F0] bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-[#475569]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
              <span>
                Puedes copiar las coordenadas desde Google Maps: clic derecho sobre el lugar y luego
                en las coordenadas.
              </span>
            </p>

            {/* Radio de fichaje en metros */}
            <div>
              <label
                htmlFor="modal-sucursal-radio"
                className="block text-sm font-semibold text-[#0F172A]"
              >
                Radio de fichaje en metros
              </label>
              <input
                id="modal-sucursal-radio"
                type="text"
                inputMode="numeric"
                required
                value={radio}
                onChange={(e) => {
                  setRadio(e.target.value);
                  clearFieldError('radio_metros');
                }}
                aria-invalid={Boolean(fieldErrors.radio_metros)}
                aria-describedby={
                  fieldErrors.radio_metros
                    ? 'modal-sucursal-radio-error'
                    : 'modal-sucursal-radio-hint'
                }
                placeholder="20"
                className={`mt-1.5 min-h-[44px] w-full rounded-xl border bg-white px-3.5 py-2 font-mono text-sm text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:ring-2 ${
                  fieldErrors.radio_metros
                    ? 'border-red-500 focus:border-red-600 focus:ring-red-600/20'
                    : 'border-[#CBD5E1] focus:border-[#1D4ED8] focus:ring-[#1D4ED8]/20'
                }`}
              />
              {fieldErrors.radio_metros ? (
                <p
                  id="modal-sucursal-radio-error"
                  role="alert"
                  className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-red-700"
                >
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{fieldErrors.radio_metros}</span>
                </p>
              ) : (
                <p id="modal-sucursal-radio-hint" className="mt-1 text-xs text-[#64748B]">
                  Valor entre 5 y 200 metros (por defecto 20).
                </p>
              )}
            </div>

            {isEditing && (
              <div>
                <label
                  htmlFor="modal-sucursal-estado"
                  className="block text-sm font-semibold text-[#0F172A]"
                >
                  Estado
                </label>
                <select
                  id="modal-sucursal-estado"
                  value={activo ? 'activa' : 'inactiva'}
                  onChange={(e) => setActivo(e.target.value === 'activa')}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                >
                  <option value="activa">Activa</option>
                  <option value="inactiva">Inactiva</option>
                </select>
              </div>
            )}

            {/* Recuadro de error de API justo arriba de los botones */}
            {apiError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 px-3.5 py-3 text-sm text-red-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                <span>{apiError}</span>
              </div>
            )}
          </div>

          {/* Pie del modal */}
          <div className="flex flex-col-reverse gap-2.5 border-t border-[#E2E8F0] bg-white px-5 pt-3.5 pb-[calc(16px+env(safe-area-inset-bottom,0px))] sm:flex-row sm:justify-end sm:px-6 min-[761px]:py-4">
            <button
              type="button"
              onClick={onClose}
              disabled={guardando}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-slate-50 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#1D4ED8] sm:w-auto"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#1D4ED8] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] sm:w-auto"
            >
              {guardando
                ? 'Guardando…'
                : isEditing
                  ? 'Guardar cambios'
                  : 'Guardar sucursal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
