import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  FileEdit,
  FileText,
  History,
  Info,
  Loader2,
  Lock,
  RefreshCw,
  Save,
  Send,
} from 'lucide-react';
import {
  getDatosEmpresaLegales,
  getDocumentos,
  guardarBorrador,
  guardarDatosEmpresaLegales,
  publicarDocumento,
} from '../../api';
import { APP_NAME } from '../../config/brand';
import type {
  AdminPerfil,
  DatosEmpresaLegal,
  DocumentoLegal,
  SeccionDocumentoLegal,
  VersionActualizacionSistema,
} from '../../types';
import {
  DEFAULT_DATOS_EMPRESA,
  canAccessTextosLegales,
  formatFechaLegal,
  validateDatosEmpresa,
  type DatosEmpresaErrors,
} from '../../utils/legal';
import { AlertMessage } from '../AlertMessage';
import { ActualizarSistemaSection } from './ActualizarSistemaSection';
import {
  ConfirmarPublicacionModal,
  EditorDocumentoModal,
  EstadoDocumentoTexto,
  HistorialVersionesModal,
  VistaPreviaDocumentoModal,
} from './TextosLegalesModals';

interface ConfiguracionSectionProps {
  perfil: AdminPerfil;
  onBackToPanel: () => void;
}

export function ConfiguracionSection({
  perfil,
  onBackToPanel,
}: ConfiguracionSectionProps) {
  const esSuperadmin = canAccessTextosLegales(perfil.rol);

  // Control de paneles desplegables dentro de la columna única (sin pestañas ni menús anidados)
  const [empresaAbierta, setEmpresaAbierta] = useState(false);
  const [textosAbiertos, setTextosAbiertos] = useState(false);
  const [sistemaAbierto, setSistemaAbierto] = useState(true);
  const [historialAbierto, setHistorialAbierto] = useState(false);

  const [versionSistemaActual, setVersionSistemaActual] =
    useState<VersionActualizacionSistema | null>(null);

  // Estado: Datos de la empresa y Textos legales (compartido entre tarjetas y vistas previas)
  const [datosEmpresa, setDatosEmpresa] = useState<DatosEmpresaLegal>(DEFAULT_DATOS_EMPRESA);
  const [erroresEmpresa, setErroresEmpresa] = useState<DatosEmpresaErrors>({});
  const [guardandoEmpresa, setGuardandoEmpresa] = useState(false);
  const [avisoEmpresa, setAvisoEmpresa] = useState<string | null>(null);

  const [documentos, setDocumentos] = useState<DocumentoLegal[]>([]);
  const [cargandoLegales, setCargandoLegales] = useState(esSuperadmin);
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [avisoGeneral, setAvisoGeneral] = useState<string | null>(null);

  const [docEditando, setDocEditando] = useState<DocumentoLegal | null>(null);
  const [guardandoBorrador, setGuardandoBorrador] = useState(false);
  const [errorEditor, setErrorEditor] = useState<string | null>(null);

  const [docPreview, setDocPreview] = useState<DocumentoLegal | null>(null);
  const [docHistorial, setDocHistorial] = useState<DocumentoLegal | null>(null);

  const [docPorPublicar, setDocPorPublicar] = useState<DocumentoLegal | null>(null);
  const [publicando, setPublicando] = useState(false);
  const [errorPublicar, setErrorPublicar] = useState<string | null>(null);

  useEffect(() => {
    if (!esSuperadmin) {
      setCargandoLegales(false);
      return;
    }
    let active = true;
    const cargar = async () => {
      setCargandoLegales(true);
      setErrorGeneral(null);
      try {
        const [empresa, docs] = await Promise.all([
          getDatosEmpresaLegales(),
          getDocumentos(),
        ]);
        if (!active) return;
        setDatosEmpresa(empresa);
        setDocumentos(docs);
      } catch (err) {
        if (!active) return;
        setErrorGeneral(
          err instanceof Error
            ? err.message
            : 'No fue posible cargar la configuración legal.',
        );
      } finally {
        if (active) setCargandoLegales(false);
      }
    };
    void cargar();
    return () => {
      active = false;
    };
  }, [esSuperadmin]);

  const actualizarCampoEmpresa = (
    campo: keyof DatosEmpresaLegal,
    valor: string,
  ) => {
    setAvisoEmpresa(null);
    setErroresEmpresa((prev) => ({ ...prev, [campo]: undefined }));
    setDatosEmpresa((prev) => ({ ...prev, [campo]: valor }));
  };

  const handleGuardarDatosEmpresa = async (event: React.FormEvent) => {
    event.preventDefault();
    setAvisoEmpresa(null);
    const errors = validateDatosEmpresa(datosEmpresa);
    setErroresEmpresa(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setGuardandoEmpresa(true);
    try {
      const guardados = await guardarDatosEmpresaLegales(datosEmpresa);
      setDatosEmpresa(guardados);
      setAvisoEmpresa('Datos de la empresa guardados y aplicados a los textos legales.');
    } catch (err) {
      setErrorGeneral(
        err instanceof Error
          ? err.message
          : 'No fue posible guardar los datos de la empresa.',
      );
    } finally {
      setGuardandoEmpresa(false);
    }
  };

  const handleGuardarBorrador = async (secciones: SeccionDocumentoLegal[]) => {
    if (!docEditando) return;
    setErrorEditor(null);
    setGuardandoBorrador(true);
    try {
      const actualizado = await guardarBorrador(docEditando.id, { secciones });
      setDocumentos((prev) =>
        prev.map((d) => (d.id === actualizado.id ? actualizado : d)),
      );
      setDocEditando(null);
      setAvisoGeneral(
        `Borrador guardado para "${actualizado.titulo}" (versión ${actualizado.version}).`,
      );
    } catch (err) {
      setErrorEditor(
        err instanceof Error ? err.message : 'No fue posible guardar el borrador.',
      );
    } finally {
      setGuardandoBorrador(false);
    }
  };

  const handleConfirmarPublicacion = async () => {
    if (!docPorPublicar) return;
    setErrorPublicar(null);
    setPublicando(true);
    try {
      const publicado = await publicarDocumento(docPorPublicar.id);
      setDocumentos((prev) =>
        prev.map((d) => (d.id === publicado.id ? publicado : d)),
      );
      setDocPorPublicar(null);
      setDocPreview(null);
      setAvisoGeneral(
        `"${publicado.titulo}" versión ${publicado.version} publicado correctamente.`,
      );
    } catch (err) {
      setErrorPublicar(
        err instanceof Error ? err.message : 'No fue posible publicar el documento.',
      );
    } finally {
      setPublicando(false);
    }
  };

  const fechaLegible = formatFechaLegal(datosEmpresa.fecha_vigor);
  const totalPublicados = documentos.filter((d) => d.estado === 'publicado').length;
  const totalBorradores = documentos.filter((d) => d.estado === 'borrador').length;
  const totalVersionesHistorial = documentos.reduce(
    (sum, doc) => sum + doc.total_historial,
    0,
  );

  return (
    <div
      data-testid="configuracion-single-column"
      className="flex w-full max-w-[920px] flex-col gap-5 pb-8"
    >
      {/* Botón superior izquierdo: Volver al panel */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToPanel}
          data-testid="btn-volver-panel"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] transition-colors hover:border-[#3B82F6] hover:bg-blue-50/60 hover:text-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
        >
          <ArrowLeft className="h-4 w-4 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
          <span>Volver al panel</span>
        </button>
      </div>

      {!esSuperadmin && (
        <section
          data-testid="configuracion-solo-superadmin"
          className="flex items-start gap-3.5 rounded-[18px] border border-[#E2E8F0] bg-white p-5 sm:p-6"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#475569]">
            <Lock className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#0F172A]">
              Acceso exclusivo de superadministrador
            </h2>
            <p className="text-sm text-[#64748B]">
              La configuración de datos de la empresa, textos legales y actualización del sistema
              solo está disponible para cuentas con rol de superadministrador.
            </p>
          </div>
        </section>
      )}

      {errorGeneral && (
        <AlertMessage
          variant="error"
          message={errorGeneral}
          onDismiss={() => setErrorGeneral(null)}
        />
      )}

      {avisoGeneral && (
        <div
          role="status"
          data-testid="textos-legales-aviso"
          className="flex items-center justify-between gap-3 rounded-[18px] border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#15803D]" aria-hidden="true" />
            <span>{avisoGeneral}</span>
          </div>
          <button
            type="button"
            onClick={() => setAvisoGeneral(null)}
            className="text-xs font-semibold text-emerald-800 hover:underline"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* 1. Datos de la empresa (solo superadministrador) */}
      {esSuperadmin && (
        <section
          aria-labelledby="titulo-config-empresa"
          data-testid="config-card-empresa"
          className="rounded-[18px] border border-[#E2E8F0] bg-white p-5 sm:p-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8]">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <h2
                  id="titulo-config-empresa"
                  className="text-base font-bold tracking-tight text-[#0F172A] sm:text-lg"
                >
                  Datos de la empresa
                </h2>
                <p className="text-sm text-[#64748B]">
                  Razón social, domicilio, correo de privacidad y fecha de entrada en vigor.
                </p>
                {!cargandoLegales && (
                  <p className="pt-0.5 text-xs text-[#475569]">
                    <span className="font-medium text-[#0F172A]">{datosEmpresa.razon_social}</span>
                    {fechaLegible && (
                      <>
                        {' · '}
                        <span>Vigor: {fechaLegible}</span>
                      </>
                    )}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setEmpresaAbierta((v) => !v)}
              aria-expanded={empresaAbierta}
              data-testid="btn-toggle-empresa"
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] transition-colors hover:border-[#3B82F6] hover:bg-blue-50/60 hover:text-[#1D4ED8] whitespace-nowrap"
            >
              <span>{empresaAbierta ? 'Ocultar' : 'Editar datos'}</span>
              {empresaAbierta ? (
                <ChevronUp className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              )}
            </button>
          </div>

          {empresaAbierta && (
            <form
              noValidate
              onSubmit={handleGuardarDatosEmpresa}
              className="mt-5 space-y-5 border-t border-[#E2E8F0] pt-5"
            >
              <p className="text-xs text-[#64748B]">
                Estos valores reemplazan automáticamente{' '}
                <span className="font-mono text-[#0F172A]">[Razón social]</span>,{' '}
                <span className="font-mono text-[#0F172A]">[domicilio]</span>,{' '}
                <span className="font-mono text-[#0F172A]">[correo de privacidad]</span> y{' '}
                <span className="font-mono text-[#0F172A]">[fecha]</span> en los documentos legales.
              </p>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label
                    htmlFor="legal-razon-social"
                    className="block text-sm font-medium text-[#0F172A]"
                  >
                    Razón social
                  </label>
                  <input
                    id="legal-razon-social"
                    type="text"
                    value={datosEmpresa.razon_social}
                    onChange={(e) => actualizarCampoEmpresa('razon_social', e.target.value)}
                    placeholder="Ej. Servicios Corporativos del Centro, S.A. de C.V."
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                  {erroresEmpresa.razon_social && (
                    <p role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs text-red-700">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{erroresEmpresa.razon_social}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="legal-correo-privacidad"
                    className="block text-sm font-medium text-[#0F172A]"
                  >
                    Correo de privacidad
                  </label>
                  <input
                    id="legal-correo-privacidad"
                    type="email"
                    value={datosEmpresa.correo_privacidad}
                    onChange={(e) => actualizarCampoEmpresa('correo_privacidad', e.target.value)}
                    placeholder="privacidad@empresa.mx"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                  {erroresEmpresa.correo_privacidad && (
                    <p role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs text-red-700">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{erroresEmpresa.correo_privacidad}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="legal-domicilio"
                    className="block text-sm font-medium text-[#0F172A]"
                  >
                    Domicilio
                  </label>
                  <input
                    id="legal-domicilio"
                    type="text"
                    value={datosEmpresa.domicilio}
                    onChange={(e) => actualizarCampoEmpresa('domicilio', e.target.value)}
                    placeholder="Calle, número, colonia, C.P., ciudad"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                  {erroresEmpresa.domicilio && (
                    <p role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs text-red-700">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{erroresEmpresa.domicilio}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="legal-fecha-vigor"
                    className="block text-sm font-medium text-[#0F172A]"
                  >
                    Fecha de entrada en vigor
                  </label>
                  <input
                    id="legal-fecha-vigor"
                    type="date"
                    value={datosEmpresa.fecha_vigor}
                    onChange={(e) => actualizarCampoEmpresa('fecha_vigor', e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 font-mono text-sm text-[#0F172A] tabular-nums focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                  {fechaLegible && !erroresEmpresa.fecha_vigor && (
                    <p className="mt-1 text-xs text-[#64748B]">
                      En los textos aparecerá como:{' '}
                      <span className="font-medium text-[#0F172A]">{fechaLegible}</span>
                    </p>
                  )}
                  {erroresEmpresa.fecha_vigor && (
                    <p role="alert" className="mt-1.5 flex items-center gap-1.5 text-xs text-red-700">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{erroresEmpresa.fecha_vigor}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-h-[20px]">
                  {avisoEmpresa && (
                    <p
                      role="status"
                      data-testid="datos-empresa-aviso"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D]"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{avisoEmpresa}</span>
                    </p>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={guardandoEmpresa}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-60 whitespace-nowrap"
                >
                  {guardandoEmpresa ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>{guardandoEmpresa ? 'Guardando…' : 'Guardar datos'}</span>
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {/* 2. Textos legales (solo superadministrador) */}
      {esSuperadmin && (
        <section
          aria-labelledby="titulo-config-textos"
          data-testid="config-card-textos"
          className="rounded-[18px] border border-[#E2E8F0] bg-white p-5 sm:p-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8]">
                <FileText className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <h2
                  id="titulo-config-textos"
                  className="text-base font-bold tracking-tight text-[#0F172A] sm:text-lg"
                >
                  Textos legales
                </h2>
                <p className="text-sm text-[#64748B]">
                  Aviso de privacidad, consentimiento de ubicación y fotografía, y reglamento de
                  uso.
                </p>
                {!cargandoLegales && (
                  <p className="pt-0.5 text-xs text-[#475569] tabular-nums">
                    {documentos.length} documentos · {totalPublicados} publicados
                    {totalBorradores > 0 ? ` · ${totalBorradores} en borrador` : ''}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setTextosAbiertos((v) => !v)}
              aria-expanded={textosAbiertos}
              data-testid="btn-toggle-textos"
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] transition-colors hover:border-[#3B82F6] hover:bg-blue-50/60 hover:text-[#1D4ED8] whitespace-nowrap"
            >
              <span>{textosAbiertos ? 'Ocultar' : 'Gestionar textos'}</span>
              {textosAbiertos ? (
                <ChevronUp className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              )}
            </button>
          </div>

          {textosAbiertos && (
            <div
              data-testid="seccion-textos-legales"
              className="mt-5 space-y-4 border-t border-[#E2E8F0] pt-5"
            >
              <div
                role="note"
                data-testid="aviso-revision-legal"
                className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-sm text-[#1E3A8A]"
              >
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
                <span>Revisa estos textos con tu contador o abogado antes de publicar.</span>
              </div>

              {cargandoLegales ? (
                <div role="status" className="flex items-center gap-2.5 py-4 text-sm text-[#0F172A]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8]" aria-hidden="true" />
                  <span>Cargando documentos legales...</span>
                </div>
              ) : (
                <ul className="divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0]">
                  {documentos.map((doc) => {
                    const puedePublicar = doc.estado === 'borrador';
                    return (
                      <li
                        key={doc.id}
                        data-testid={`documento-legal-${doc.id}`}
                        className="flex flex-col gap-3.5 px-4 py-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between"
                      >
                        <div className="min-w-0 space-y-1">
                          <h3 className="text-sm font-semibold text-[#0F172A] sm:text-base">
                            {doc.titulo}
                          </h3>
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#64748B]">
                            <span className="font-mono font-medium text-[#0F172A] tabular-nums">
                              Versión {doc.version}
                            </span>
                            <span aria-hidden="true">·</span>
                            <EstadoDocumentoTexto estado={doc.estado} />
                            {doc.estado === 'borrador' && doc.version_publicada && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#475569]">
                                  Vigente: versión{' '}
                                  <span className="font-mono tabular-nums">
                                    {doc.version_publicada}
                                  </span>
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:items-center lg:shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setErrorEditor(null);
                              setDocEditando(doc);
                            }}
                            aria-label={`Editar ${doc.titulo}`}
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-slate-50 whitespace-nowrap"
                          >
                            <FileEdit className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>Editar</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setDocPreview(doc)}
                            aria-label={`Vista previa de ${doc.titulo}`}
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-[#1D4ED8] transition-colors hover:bg-blue-100 whitespace-nowrap"
                          >
                            <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>Vista previa</span>
                          </button>

                          <button
                            type="button"
                            disabled={!puedePublicar}
                            onClick={() => {
                              setErrorPublicar(null);
                              setDocPorPublicar(doc);
                            }}
                            aria-label={`Publicar ${doc.titulo}`}
                            title={
                              puedePublicar
                                ? `Publicar versión ${doc.version}`
                                : 'Edita el documento para crear un borrador antes de publicar'
                            }
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-[#64748B] whitespace-nowrap"
                          >
                            <Send className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>Publicar</span>
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </section>
      )}

      {/* 3. Actualizar sistema (solo superadministrador) */}
      {esSuperadmin && (
        <section
          aria-labelledby="titulo-actualizar-sistema"
          data-testid="config-card-sistema"
          className="rounded-[18px] border border-[#E2E8F0] bg-white p-5 sm:p-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8]">
                <RefreshCw className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <h2
                  id="titulo-actualizar-sistema"
                  className="text-base font-bold tracking-tight text-[#0F172A] sm:text-lg"
                >
                  Actualizar sistema
                </h2>
                <p className="text-sm text-[#64748B]">
                  Instala nuevas versiones del panel y de la app de fichaje de {APP_NAME} mediante
                  archivo .zip con respaldo automático.
                </p>
                {versionSistemaActual && (
                  <p className="pt-0.5 text-xs text-[#475569] tabular-nums">
                    Versión instalada:{' '}
                    <span className="font-mono font-semibold text-[#0F172A]">
                      {versionSistemaActual.version}
                    </span>{' '}
                    · Última actualización:{' '}
                    <span className="font-mono">{versionSistemaActual.fecha}</span>
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSistemaAbierto((v) => !v)}
              aria-expanded={sistemaAbierto}
              data-testid="btn-toggle-sistema"
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] transition-colors hover:border-[#3B82F6] hover:bg-blue-50/60 hover:text-[#1D4ED8] whitespace-nowrap"
            >
              <span>{sistemaAbierto ? 'Ocultar' : 'Gestionar actualizaciones'}</span>
              {sistemaAbierto ? (
                <ChevronUp className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              )}
            </button>
          </div>

          {sistemaAbierto && (
            <ActualizarSistemaSection onVersionActualChange={setVersionSistemaActual} />
          )}
        </section>
      )}

      {/* 4. Historial de versiones de documentos legales (solo superadministrador) */}
      {esSuperadmin && (
        <section
          aria-labelledby="titulo-config-historial"
          data-testid="config-card-historial"
          className="rounded-[18px] border border-[#E2E8F0] bg-white p-5 sm:p-6"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8]">
                <History className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <h2
                  id="titulo-config-historial"
                  className="text-base font-bold tracking-tight text-[#0F172A] sm:text-lg"
                >
                  Historial de versiones
                </h2>
                <p className="text-sm text-[#64748B]">
                  Consulta versiones publicadas anteriores de los textos legales con fecha y
                  responsable, en modo solo lectura.
                </p>
                {!cargandoLegales && (
                  <p className="pt-0.5 text-xs text-[#475569] tabular-nums">
                    {totalVersionesHistorial} versiones registradas en {documentos.length} documentos
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setHistorialAbierto((v) => !v)}
              aria-expanded={historialAbierto}
              data-testid="btn-toggle-historial"
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] transition-colors hover:border-[#3B82F6] hover:bg-blue-50/60 hover:text-[#1D4ED8] whitespace-nowrap"
            >
              <span>{historialAbierto ? 'Ocultar' : 'Ver historial'}</span>
              {historialAbierto ? (
                <ChevronUp className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              )}
            </button>
          </div>

          {historialAbierto && (
            <div className="mt-5 border-t border-[#E2E8F0] pt-5">
              {cargandoLegales ? (
                <div role="status" className="flex items-center gap-2.5 py-4 text-sm text-[#0F172A]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8]" aria-hidden="true" />
                  <span>Cargando historial...</span>
                </div>
              ) : (
                <ul className="divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0]">
                  {documentos.map((doc) => (
                    <li
                      key={doc.id}
                      data-testid={`historial-item-${doc.id}`}
                      className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                    >
                      <div className="min-w-0 space-y-1">
                        <h3 className="text-sm font-semibold text-[#0F172A] sm:text-base">
                          {doc.titulo}
                        </h3>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#64748B]">
                          <span className="font-mono font-medium text-[#0F172A] tabular-nums">
                            {doc.total_historial}{' '}
                            {doc.total_historial === 1 ? 'versión' : 'versiones'}
                          </span>
                          {doc.publicado_en && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>
                                Última publicación:{' '}
                                <span className="font-mono tabular-nums">{doc.publicado_en}</span>
                              </span>
                            </>
                          )}
                          {doc.publicado_por && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>Por {doc.publicado_por}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setDocHistorial(doc)}
                        aria-label={`Consultar historial de ${doc.titulo}`}
                        className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#3B82F6] hover:bg-blue-50/60 hover:text-[#1D4ED8] whitespace-nowrap"
                      >
                        <History className="h-4 w-4 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
                        <span>Consultar</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>
      )}

      {/* Modales de edición, vista previa, publicación e historial legal */}
      {docEditando && (
        <EditorDocumentoModal
          documento={docEditando}
          datosEmpresa={datosEmpresa}
          guardando={guardandoBorrador}
          error={errorEditor}
          onDismissError={() => setErrorEditor(null)}
          onClose={() => setDocEditando(null)}
          onSaveDraft={handleGuardarBorrador}
        />
      )}

      {docPreview && (
        <VistaPreviaDocumentoModal
          documento={docPreview}
          datosEmpresa={datosEmpresa}
          onClose={() => setDocPreview(null)}
          onRequestPublish={
            docPreview.estado === 'borrador'
              ? () => {
                  setErrorPublicar(null);
                  setDocPorPublicar(docPreview);
                }
              : undefined
          }
        />
      )}

      {docPorPublicar && (
        <ConfirmarPublicacionModal
          documento={docPorPublicar}
          publicando={publicando}
          error={errorPublicar}
          onDismissError={() => setErrorPublicar(null)}
          onCancel={() => setDocPorPublicar(null)}
          onConfirm={handleConfirmarPublicacion}
        />
      )}

      {docHistorial && (
        <HistorialVersionesModal
          documento={docHistorial}
          datosEmpresa={datosEmpresa}
          onClose={() => setDocHistorial(null)}
        />
      )}
    </div>
  );
}
