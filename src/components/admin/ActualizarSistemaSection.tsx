import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileArchive,
  History,
  Info,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import {
  aplicarActualizacion,
  getHistorialActualizaciones,
  restaurarVersion,
  validarActualizacion,
} from '../../api';
import type {
  ResultadoValidacionActualizacion,
  VersionActualizacionSistema,
} from '../../types';
import {
  SCOPE_UPDATE_MESSAGE,
  canApplySystemUpdate,
  formatEstadoActualizacionLabel,
  formatFileSize,
  getVersionActualFromHistorial,
  validateUpdateZipFile,
} from '../../utils/systemUpdate';

interface ActualizarSistemaSectionProps {
  onVersionActualChange?: (actual: VersionActualizacionSistema | null) => void;
}

type ApplyProgressStep = 'respaldando' | 'aplicando' | 'listo';

const APPLY_STEPS: Array<{ id: ApplyProgressStep; label: string }> = [
  { id: 'respaldando', label: 'Respaldando versión actual…' },
  { id: 'aplicando', label: 'Aplicando archivos…' },
  { id: 'listo', label: 'Listo' },
];

export function ActualizarSistemaSection({
  onVersionActualChange,
}: ActualizarSistemaSectionProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [historial, setHistorial] = useState<VersionActualizacionSistema[]>([]);
  const [cargandoHistorial, setCargandoHistorial] = useState(true);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);

  const [archivoSeleccionado, setArchivoSeleccionado] = useState<File | null>(null);
  const [errorArchivo, setErrorArchivo] = useState<string | null>(null);

  const [revisando, setRevisando] = useState(false);
  const [resultadoRevision, setResultadoRevision] =
    useState<ResultadoValidacionActualizacion | null>(null);
  const [errorRevisionApi, setErrorRevisionApi] = useState<string | null>(null);
  const [verTodosArchivos, setVerTodosArchivos] = useState(false);

  const [aceptoRespaldo, setAceptoRespaldo] = useState(false);
  const [confirmarAplicarAbierto, setConfirmarAplicarAbierto] = useState(false);
  const [aplicando, setAplicando] = useState(false);
  const [pasoAplicacion, setPasoAplicacion] = useState<ApplyProgressStep | null>(null);
  const [mensajeExito, setMensajeExito] = useState<string | null>(null);
  const [errorAplicar, setErrorAplicar] = useState<string | null>(null);

  const [versionARestaurar, setVersionARestaurar] =
    useState<VersionActualizacionSistema | null>(null);
  const [restaurando, setRestaurando] = useState(false);
  const [errorRestaurar, setErrorRestaurar] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const cargar = async () => {
      setCargandoHistorial(true);
      setErrorCarga(null);
      try {
        const lista = await getHistorialActualizaciones();
        if (!active) return;
        setHistorial(lista);
        onVersionActualChange?.(getVersionActualFromHistorial(lista));
      } catch (err) {
        if (!active) return;
        setErrorCarga(
          err instanceof Error
            ? err.message
            : 'No fue posible cargar el historial de actualizaciones.',
        );
      } finally {
        if (active) setCargandoHistorial(false);
      }
    };
    void cargar();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (confirmarAplicarAbierto && !aplicando) {
        setConfirmarAplicarAbierto(false);
      }
      if (versionARestaurar && !restaurando) {
        setVersionARestaurar(null);
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [confirmarAplicarAbierto, aplicando, versionARestaurar, restaurando]);

  const versionActual = getVersionActualFromHistorial(historial);

  const handleSeleccionarArchivo = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setMensajeExito(null);
    setErrorRevisionApi(null);
    setErrorAplicar(null);
    setErrorRestaurar(null);
    setResultadoRevision(null);
    setVerTodosArchivos(false);
    setAceptoRespaldo(false);
    setPasoAplicacion(null);

    if (!file) {
      setArchivoSeleccionado(null);
      setErrorArchivo(null);
      return;
    }

    setArchivoSeleccionado(file);
    const validationErr = validateUpdateZipFile(file);
    setErrorArchivo(validationErr);
  };

  const handleRevisarArchivo = async () => {
    if (!archivoSeleccionado || errorArchivo) return;
    setRevisando(true);
    setErrorRevisionApi(null);
    setErrorAplicar(null);
    setMensajeExito(null);
    setResultadoRevision(null);
    setVerTodosArchivos(false);
    setAceptoRespaldo(false);
    setPasoAplicacion(null);

    try {
      const resultado = await validarActualizacion(archivoSeleccionado);
      setResultadoRevision(resultado);
    } catch (err) {
      setErrorRevisionApi(
        err instanceof Error
          ? err.message
          : 'No fue posible revisar el archivo seleccionado.',
      );
    } finally {
      setRevisando(false);
    }
  };

  const handleConfirmarAplicacion = async () => {
    if (!resultadoRevision || !resultadoRevision.valido) return;
    setConfirmarAplicarAbierto(false);
    setAplicando(true);
    setErrorAplicar(null);
    setMensajeExito(null);
    setPasoAplicacion('respaldando');

    try {
      await new Promise((resolve) => window.setTimeout(resolve, 240));
      setPasoAplicacion('aplicando');
      const respuesta = await aplicarActualizacion(resultadoRevision.id);
      setPasoAplicacion('listo');
      setHistorial(respuesta.historial);
      onVersionActualChange?.(getVersionActualFromHistorial(respuesta.historial));
      setMensajeExito(`Actualización aplicada. Versión nueva: ${respuesta.version_nueva}`);
      setArchivoSeleccionado(null);
      setResultadoRevision(null);
      setAceptoRespaldo(false);
      setVerTodosArchivos(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err) {
      setPasoAplicacion(null);
      setErrorAplicar(
        err instanceof Error
          ? err.message
          : 'No fue posible aplicar la actualización.',
      );
    } finally {
      setAplicando(false);
    }
  };

  const handleConfirmarRestauracion = async () => {
    if (!versionARestaurar) return;
    setRestaurando(true);
    setErrorRestaurar(null);
    setErrorAplicar(null);
    setMensajeExito(null);

    try {
      const respuesta = await restaurarVersion(versionARestaurar.id);
      setHistorial(respuesta.historial);
      onVersionActualChange?.(getVersionActualFromHistorial(respuesta.historial));
      setVersionARestaurar(null);
      setMensajeExito(
        `Versión ${respuesta.version_restaurada} restaurada correctamente. La versión anterior quedó guardada como respaldo.`,
      );
    } catch (err) {
      setErrorRestaurar(
        err instanceof Error
          ? err.message
          : 'No fue posible restaurar la versión seleccionada.',
      );
    } finally {
      setRestaurando(false);
    }
  };

  const puedeRevisar =
    Boolean(archivoSeleccionado) &&
    !errorArchivo &&
    !revisando &&
    !aplicando &&
    !restaurando;

  const puedeAplicar = canApplySystemUpdate({
    resultado: resultadoRevision,
    aceptoRespaldo,
    aplicando,
    restaurando,
  });

  const archivosVisibles = resultadoRevision
    ? verTodosArchivos
      ? resultadoRevision.todos_archivos
      : resultadoRevision.archivos_principales
    : [];

  const currentStepIndex = pasoAplicacion
    ? APPLY_STEPS.findIndex((s) => s.id === pasoAplicacion)
    : -1;

  return (
    <div
      data-testid="actualizar-sistema-workspace"
      className="mt-5 space-y-6 border-t border-[#E2E8F0] pt-5"
    >
      {/* Texto fijo de alcance */}
      <div
        role="note"
        data-testid="actualizacion-alcance-nota"
        className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-sm text-[#1E3A8A]"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
        <span>{SCOPE_UPDATE_MESSAGE}</span>
      </div>

      {/* Versión actual */}
      <div
        data-testid="version-actual-card"
        className="rounded-xl border border-[#E2E8F0] bg-slate-50/60 p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#0F172A]">Versión actual</h3>
          {versionActual && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D]">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Instalada y activa</span>
            </span>
          )}
        </div>

        {cargandoHistorial ? (
          <div role="status" className="mt-3 flex items-center gap-2 text-sm text-[#64748B]">
            <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8]" aria-hidden="true" />
            <span>Cargando versión instalada...</span>
          </div>
        ) : errorCarga ? (
          <div
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm text-red-900"
          >
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
            <span>{errorCarga}</span>
          </div>
        ) : versionActual ? (
          <dl className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <dt className="text-xs text-[#64748B]">Versión instalada</dt>
              <dd
                data-testid="version-instalada-valor"
                className="mt-0.5 font-mono text-lg font-bold text-[#0F172A] tabular-nums"
              >
                {versionActual.version}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B]">Fecha de la última actualización</dt>
              <dd className="mt-0.5 font-mono text-sm font-medium text-[#0F172A] tabular-nums">
                {versionActual.fecha}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#64748B]">Aplicada por</dt>
              <dd className="mt-0.5 text-sm font-medium text-[#0F172A] break-words">
                {versionActual.aplicado_por}
              </dd>
            </div>
          </dl>
        ) : (
          <p className="mt-2 text-sm text-[#64748B]">
            Sin registros de versiones aplicadas.
          </p>
        )}
      </div>

      {/* Mensaje de éxito (aplicación o restauración) */}
      {mensajeExito && (
        <div
          role="status"
          data-testid="actualizacion-exito-banner"
          className="flex items-start justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-950"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]"
              aria-hidden="true"
            />
            <span>{mensajeExito}</span>
          </div>
          <button
            type="button"
            onClick={() => setMensajeExito(null)}
            aria-label="Cerrar aviso de éxito"
            className="shrink-0 text-xs font-semibold text-emerald-900 hover:underline"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* Progreso durante la aplicación */}
      {(aplicando || pasoAplicacion === 'listo') && (
        <div
          role="status"
          aria-live="polite"
          data-testid="actualizacion-progreso"
          className="rounded-xl border border-blue-200 bg-blue-50/50 p-4"
        >
          <p className="text-xs font-semibold text-[#1E3A8A]">
            Progreso de la actualización
          </p>
          <ol className="mt-2.5 space-y-2">
            {APPLY_STEPS.map((step, index) => {
              const completed =
                pasoAplicacion === 'listo' || index < currentStepIndex;
              const current = !completed && index === currentStepIndex;
              return (
                <li
                  key={step.id}
                  className={`flex items-center gap-2.5 text-sm ${
                    completed
                      ? 'font-semibold text-[#15803D]'
                      : current
                        ? 'font-semibold text-[#1D4ED8]'
                        : 'text-[#64748B]'
                  }`}
                >
                  {completed ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : current ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="inline-block h-4 w-4 shrink-0 rounded-full border border-[#CBD5E1]"
                    />
                  )}
                  <span>{step.label}</span>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {/* Error al aplicar actualización (no cambia nada en pantalla) */}
      {errorAplicar && (
        <div
          role="alert"
          data-testid="actualizacion-error-aplicar"
          className="flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-950"
        >
          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
          <div className="space-y-0.5">
            <p className="font-semibold text-red-900">Error al aplicar la actualización</p>
            <p>{errorAplicar}</p>
          </div>
        </div>
      )}

      {/* Subir archivo */}
      <div className="space-y-3.5 border-t border-[#E2E8F0] pt-5">
        <div className="space-y-1">
          <h3 className="text-sm font-bold text-[#0F172A]">Subir archivo</h3>
          <p className="text-sm text-[#64748B]">
            Sube el archivo .zip con la nueva versión del panel. Antes de aplicarla, el sistema la
            revisa. Tus datos de empleados, sucursales, asistencia y correcciones no se modifican.
          </p>
        </div>

        <input
          ref={fileInputRef}
          id="sistema-update-zip-input"
          type="file"
          accept=".zip"
          aria-label="Seleccionar archivo .zip"
          onChange={handleSeleccionarArchivo}
          className="sr-only"
        />

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <button
            type="button"
            disabled={revisando || aplicando || restaurando}
            onClick={() => fileInputRef.current?.click()}
            data-testid="btn-seleccionar-zip"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] transition-colors hover:border-[#3B82F6] hover:bg-blue-50/60 hover:text-[#1D4ED8] disabled:opacity-60 whitespace-nowrap"
          >
            <Upload className="h-4 w-4 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
            <span>Seleccionar archivo .zip</span>
          </button>

          <button
            type="button"
            disabled={!puedeRevisar}
            onClick={handleRevisarArchivo}
            data-testid="btn-revisar-archivo"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-[#1D4ED8] transition-colors hover:bg-blue-100 disabled:cursor-not-allowed disabled:border-[#E2E8F0] disabled:bg-slate-100 disabled:text-[#64748B] whitespace-nowrap"
          >
            {revisando ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
            ) : (
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{revisando ? 'Revisando archivo…' : 'Revisar archivo'}</span>
          </button>
        </div>

        {/* Información del archivo seleccionado */}
        {archivoSeleccionado && (
          <div
            data-testid="archivo-seleccionado-info"
            className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#475569]"
          >
            <FileArchive className="h-4 w-4 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
            <span className="font-medium text-[#0F172A] break-all">
              {archivoSeleccionado.name}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {formatFileSize(archivoSeleccionado.size)}
            </span>
          </div>
        )}

        {/* Validación en navegador */}
        {errorArchivo && (
          <p
            role="alert"
            data-testid="error-archivo-zip"
            className="flex items-center gap-2 text-sm font-medium text-red-700"
          >
            <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorArchivo}</span>
          </p>
        )}

        {errorRevisionApi && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900"
          >
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
            <span>{errorRevisionApi}</span>
          </div>
        )}
      </div>

      {/* Resultado de la revisión */}
      {resultadoRevision && (
        <div
          data-testid="resultado-revision-card"
          className={`rounded-xl border p-4 sm:p-5 space-y-4 ${
            resultadoRevision.valido
              ? 'border-[#E2E8F0] bg-white'
              : 'border-red-300 bg-red-50/70'
          }`}
        >
          {resultadoRevision.valido ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[#0F172A]">
                  Resultado de la revisión
                </h3>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Revisión correcta</span>
                </span>
              </div>

              <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <dt className="text-xs text-[#64748B]">Versión actual</dt>
                  <dd className="mt-0.5 font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
                    {resultadoRevision.version_actual}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64748B]">Versión nueva</dt>
                  <dd className="mt-0.5 font-mono text-sm font-bold text-[#1D4ED8] tabular-nums">
                    {resultadoRevision.version_nueva}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#64748B]">Archivos que se reemplazarán</dt>
                  <dd className="mt-0.5 font-mono text-sm font-semibold text-[#0F172A] tabular-nums">
                    {resultadoRevision.total_archivos} archivos
                  </dd>
                </div>
              </dl>

              {/* Advertencias en ámbar con texto explícito */}
              {resultadoRevision.advertencias.length > 0 && (
                <div
                  role="alert"
                  data-testid="revision-advertencias"
                  className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 space-y-1.5"
                >
                  <div className="flex items-center gap-2 font-semibold text-amber-900">
                    <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      Advertencia ({resultadoRevision.advertencias.length})
                    </span>
                  </div>
                  <ul className="list-disc space-y-1 pl-5 text-sm">
                    {resultadoRevision.advertencias.map((adv, idx) => (
                      <li key={idx}>{adv}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Lista de archivos principales + Ver todos */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#0F172A]">
                    {verTodosArchivos
                      ? `Todos los archivos (${resultadoRevision.todos_archivos.length})`
                      : 'Archivos principales'}
                  </p>
                  {resultadoRevision.todos_archivos.length >
                    resultadoRevision.archivos_principales.length && (
                    <button
                      type="button"
                      onClick={() => setVerTodosArchivos((v) => !v)}
                      data-testid="btn-ver-todos-archivos"
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-50"
                    >
                      <span>{verTodosArchivos ? 'Ver menos' : 'Ver todos'}</span>
                      {verTodosArchivos ? (
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>
                  )}
                </div>

                <ul
                  data-testid="lista-archivos-revision"
                  className="max-h-56 divide-y divide-[#E2E8F0] overflow-y-auto rounded-xl border border-[#E2E8F0] bg-slate-50/50 font-mono text-xs text-[#0F172A]"
                >
                  {archivosVisibles.map((ruta) => (
                    <li key={ruta} className="px-3 py-2 break-all">
                      {ruta}
                    </li>
                  ))}
                </ul>
              </div>
            </>
          ) : (
            <div role="alert" data-testid="revision-error" className="space-y-2">
              <div className="flex items-center gap-2 font-bold text-red-900">
                <XCircle className="h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
                <span>Revisión fallida</span>
              </div>
              <p className="text-sm text-red-900">
                {resultadoRevision.motivo_error ||
                  'El archivo no cumple los requisitos mínimos para aplicarse.'}
              </p>
              <p className="text-xs text-red-800">
                Corrige el paquete .zip y vuelve a revisarlo. La aplicación permanece deshabilitada.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Aplicar actualización */}
      <div className="space-y-4 border-t border-[#E2E8F0] pt-5">
        <h3 className="text-sm font-bold text-[#0F172A]">Aplicar actualización</h3>

        <label className="flex min-h-[44px] cursor-pointer items-start gap-3 text-sm text-[#0F172A]">
          <input
            type="checkbox"
            checked={aceptoRespaldo}
            onChange={(e) => setAceptoRespaldo(e.target.checked)}
            disabled={aplicando || restaurando}
            data-testid="checkbox-respaldo-actualizacion"
            className="mt-0.5 h-5 w-5 shrink-0 rounded border-[#CBD5E1] text-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/25"
          />
          <span>
            Entiendo que la versión actual se guardará como respaldo y puedo volver a ella
          </span>
        </label>

        <div>
          <button
            type="button"
            disabled={!puedeAplicar}
            onClick={() => setConfirmarAplicarAbierto(true)}
            data-testid="btn-aplicar-actualizacion"
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-[#64748B] sm:w-auto whitespace-nowrap"
          >
            {aplicando ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
            ) : (
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{aplicando ? 'Aplicando actualización…' : 'Aplicar actualización'}</span>
          </button>
        </div>
      </div>

      {/* Historial de versiones del sistema */}
      <div
        data-testid="historial-actualizaciones-sistema"
        className="space-y-3 border-t border-[#E2E8F0] pt-5"
      >
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
          <h3 className="text-sm font-bold text-[#0F172A]">
            Historial de versiones del sistema
          </h3>
        </div>

        {errorRestaurar && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900"
          >
            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
            <span>{errorRestaurar}</span>
          </div>
        )}

        {cargandoHistorial ? (
          <div role="status" className="flex items-center gap-2 py-3 text-sm text-[#64748B]">
            <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8]" aria-hidden="true" />
            <span>Cargando historial de versiones...</span>
          </div>
        ) : historial.length === 0 ? (
          <p className="text-sm text-[#64748B]">
            Aún no hay versiones registradas en el historial.
          </p>
        ) : (
          <ul className="divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0]">
            {historial.map((item) => {
              const estadoLabel = formatEstadoActualizacionLabel(item.estado);
              return (
                <li
                  key={item.id}
                  data-testid={`sistema-version-row-${item.version}`}
                  className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="font-mono text-sm font-bold text-[#0F172A] tabular-nums">
                        Versión {item.version}
                      </span>
                      <span aria-hidden="true" className="text-[#CBD5E1]">
                        ·
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          item.estado === 'restaurada'
                            ? 'text-[#1D4ED8]'
                            : 'text-[#15803D]'
                        }`}
                      >
                        {item.estado === 'restaurada' ? (
                          <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        )}
                        <span>{estadoLabel}</span>
                      </span>
                      {item.es_actual && (
                        <>
                          <span aria-hidden="true" className="text-[#CBD5E1]">
                            ·
                          </span>
                          <span className="text-xs font-semibold text-[#0F172A]">
                            Versión actual
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#64748B]">
                      <span className="font-mono tabular-nums">{item.fecha}</span>
                      <span aria-hidden="true">·</span>
                      <span className="break-words">{item.aplicado_por}</span>
                    </div>
                  </div>

                  {!item.es_actual && (
                    <button
                      type="button"
                      disabled={aplicando || restaurando}
                      onClick={() => {
                        setErrorRestaurar(null);
                        setVersionARestaurar(item);
                      }}
                      data-testid={`btn-restaurar-${item.version}`}
                      aria-label={`Restaurar versión ${item.version}`}
                      className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#3B82F6] hover:bg-blue-50/60 hover:text-[#1D4ED8] disabled:opacity-60 whitespace-nowrap"
                    >
                      <RotateCcw className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
                      <span>Restaurar esta versión</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Modal de confirmación: Aplicar actualización */}
      {confirmarAplicarAbierto && resultadoRevision && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-aplicar-actualizacion-titulo"
          onClick={(e) => {
            if (e.target === e.currentTarget && !aplicando) {
              setConfirmarAplicarAbierto(false);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/50 p-4"
        >
          <div className="w-full max-w-[460px] rounded-[18px] bg-white p-6 shadow-lg space-y-4">
            <div className="flex items-start justify-between gap-3">
              <h3
                id="modal-aplicar-actualizacion-titulo"
                className="text-lg font-bold text-[#0F172A]"
              >
                Confirmar actualización
              </h3>
              <button
                type="button"
                onClick={() => setConfirmarAplicarAbierto(false)}
                aria-label="Cerrar ventana"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="text-sm text-[#475569]">
              Se reemplazará la versión del panel. Esta acción queda registrada.
            </p>

            <p className="text-xs text-[#64748B] font-mono tabular-nums">
              Versión {resultadoRevision.version_actual} → {resultadoRevision.version_nueva} (
              {resultadoRevision.total_archivos} archivos)
            </p>

            <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmarAplicarAbierto(false)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmarAplicacion}
                data-testid="modal-confirmar-aplicar-btn"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#1D4ED8] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF]"
              >
                Aplicar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de confirmación: Restaurar versión */}
      {versionARestaurar && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-restaurar-version-titulo"
          onClick={(e) => {
            if (e.target === e.currentTarget && !restaurando) {
              setVersionARestaurar(null);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/50 p-4"
        >
          <div className="w-full max-w-[460px] rounded-[18px] bg-white p-6 shadow-lg space-y-4">
            <div className="flex items-start justify-between gap-3">
              <h3
                id="modal-restaurar-version-titulo"
                className="text-lg font-bold text-[#0F172A]"
              >
                Restaurar versión {versionARestaurar.version}
              </h3>
              <button
                type="button"
                disabled={restaurando}
                onClick={() => setVersionARestaurar(null)}
                aria-label="Cerrar ventana"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] disabled:opacity-50"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="text-sm text-[#475569]">
              Se volverá a esta versión. La versión actual quedará como respaldo.
            </p>

            <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={restaurando}
                onClick={() => setVersionARestaurar(null)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] hover:bg-slate-50 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={restaurando}
                onClick={handleConfirmarRestauracion}
                data-testid="modal-confirmar-restaurar-btn"
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60"
              >
                {restaurando && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>{restaurando ? 'Restaurando…' : 'Restaurar'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
