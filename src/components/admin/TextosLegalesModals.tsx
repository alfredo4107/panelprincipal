import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  FileEdit,
  History,
  Info,
  Loader2,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { getHistorial } from '../../api';
import type {
  DatosEmpresaLegal,
  DocumentoLegal,
  SeccionDocumentoLegal,
  VersionHistorialDocumento,
} from '../../types';
import { incrementLegalVersion, renderDocumentoPreview } from '../../utils/legal';
import { AlertMessage } from '../AlertMessage';

export function EstadoDocumentoTexto({ estado }: { estado: DocumentoLegal['estado'] }) {
  if (estado === 'publicado') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D]">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Publicado</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309]">
      <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Borrador</span>
    </span>
  );
}

interface EditorDocumentoModalProps {
  documento: DocumentoLegal;
  datosEmpresa: DatosEmpresaLegal;
  guardando: boolean;
  error: string | null;
  onDismissError: () => void;
  onClose: () => void;
  onSaveDraft: (secciones: SeccionDocumentoLegal[]) => Promise<void>;
}

export function EditorDocumentoModal({
  documento,
  datosEmpresa,
  guardando,
  error,
  onDismissError,
  onClose,
  onSaveDraft,
}: EditorDocumentoModalProps) {
  const [secciones, setSecciones] = useState<SeccionDocumentoLegal[]>(() =>
    documento.secciones.map((s) => ({ ...s })),
  );
  const [vista, setVista] = useState<'editar' | 'preview'>('editar');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !guardando) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [guardando, onClose]);

  const previewSecciones = useMemo(
    () => renderDocumentoPreview(secciones, datosEmpresa),
    [secciones, datosEmpresa],
  );

  const siguienteVersion =
    documento.estado === 'publicado'
      ? incrementLegalVersion(documento.version_publicada ?? documento.version)
      : documento.version;

  const updateSeccion = (index: number, field: 'titulo' | 'contenido', value: string) => {
    setLocalError(null);
    setSecciones((prev) =>
      prev.map((sec, idx) => (idx === index ? { ...sec, [field]: value } : sec)),
    );
  };

  const addSeccion = () => {
    setLocalError(null);
    const nextNum = secciones.length + 1;
    setSecciones((prev) => [
      ...prev,
      {
        id: `${documento.id}-sec-${Date.now()}`,
        titulo: `Sección ${nextNum}`,
        contenido: '',
      },
    ]);
  };

  const removeSeccion = (index: number) => {
    if (secciones.length <= 1) return;
    setLocalError(null);
    setSecciones((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLocalError(null);
    if (secciones.some((s) => !s.titulo.trim() || !s.contenido.trim())) {
      setLocalError('Completa el título y el contenido de cada sección antes de guardar.');
      return;
    }
    await onSaveDraft(secciones);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-editor-legal-titulo"
      data-testid="modal-editor-legal"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/50 p-0 sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !guardando) {
          onClose();
        }
      }}
    >
      <form
        noValidate
        onSubmit={handleSubmit}
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[18px] border border-[#E2E8F0] bg-white sm:rounded-[18px]"
      >
        {/* Encabezado */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2
              id="modal-editor-legal-titulo"
              className="text-lg font-bold tracking-tight text-[#0F172A]"
            >
              {documento.titulo}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
              <span className="font-mono tabular-nums">
                {documento.estado === 'publicado'
                  ? `Publicado v${documento.version} → Nuevo borrador v${siguienteVersion}`
                  : `Borrador v${documento.version}`}
              </span>
              {documento.version_publicada && documento.estado === 'borrador' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Vigente: v{documento.version_publicada}</span>
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={guardando}
            aria-label="Cerrar editor de documento"
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] sm:min-h-[38px] sm:min-w-[38px]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Barra de aviso + pestañas Editar / Vista previa */}
        <div className="flex flex-col gap-3 border-b border-[#E2E8F0] bg-slate-50/70 px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="flex items-start gap-2 text-xs font-medium text-[#475569]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
            <span>Revisa estos textos con tu contador o abogado antes de publicar.</span>
          </p>

          <div
            role="tablist"
            aria-label="Modo de edición del documento"
            className="inline-flex shrink-0 items-center gap-1 self-start rounded-xl bg-slate-200/70 p-1 sm:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={vista === 'editar'}
              onClick={() => setVista('editar')}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                vista === 'editar'
                  ? 'bg-white text-[#1D4ED8] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Editar secciones</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={vista === 'preview'}
              onClick={() => setVista('preview')}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                vista === 'preview'
                  ? 'bg-white text-[#1D4ED8] shadow-xs'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Vista previa</span>
            </button>
          </div>
        </div>

        {/* Contenido desplazable */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
          {documento.estado === 'publicado' && (
            <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 text-xs text-[#1E3A8A]">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
              <span>
                Al guardar cambios se creará un borrador con la versión{' '}
                <strong className="font-mono">v{siguienteVersion}</strong>. La versión{' '}
                <strong className="font-mono">v{documento.version}</strong> publicada seguirá
                vigente hasta que publiques el borrador.
              </span>
            </div>
          )}

          {(error || localError) && (
            <AlertMessage
              variant="error"
              message={error || localError || ''}
              onDismiss={() => {
                setLocalError(null);
                onDismissError();
              }}
            />
          )}

          {vista === 'editar' ? (
            <div className="space-y-5">
              <p className="text-xs text-[#64748B]">
                Marcadores disponibles:{' '}
                <span className="font-mono text-[#0F172A]">[Razón social]</span>,{' '}
                <span className="font-mono text-[#0F172A]">[domicilio]</span>,{' '}
                <span className="font-mono text-[#0F172A]">[correo de privacidad]</span> y{' '}
                <span className="font-mono text-[#0F172A]">[fecha]</span>.
              </p>

              <div className="divide-y divide-[#E2E8F0]">
                {secciones.map((sec, idx) => (
                  <div
                    key={sec.id}
                    data-testid={`editor-seccion-${idx}`}
                    className={idx === 0 ? 'pb-5 space-y-3' : 'py-5 space-y-3'}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#64748B] tabular-nums">
                        Sección {idx + 1}
                      </span>
                      {secciones.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeSeccion(idx)}
                          aria-label={`Eliminar sección ${idx + 1}: ${sec.titulo}`}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Quitar</span>
                        </button>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor={`sec-titulo-${idx}`}
                        className="block text-xs font-medium text-[#0F172A]"
                      >
                        Título de la sección
                      </label>
                      <input
                        id={`sec-titulo-${idx}`}
                        type="text"
                        value={sec.titulo}
                        onChange={(e) => updateSeccion(idx, 'titulo', e.target.value)}
                        className="mt-1 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-medium text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`sec-contenido-${idx}`}
                        className="block text-xs font-medium text-[#0F172A]"
                      >
                        Texto
                      </label>
                      <textarea
                        id={`sec-contenido-${idx}`}
                        rows={sec.contenido.includes('\n') ? 6 : 3}
                        value={sec.contenido}
                        onChange={(e) => updateSeccion(idx, 'contenido', e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm leading-relaxed text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={addSeccion}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-dashed border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-[#1D4ED8] transition-colors hover:border-[#3B82F6] hover:bg-blue-50/50"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Agregar sección</span>
              </button>
            </div>
          ) : (
            <div data-testid="editor-preview-panel" className="space-y-5 py-1">
              {previewSecciones.map((sec) => (
                <section key={sec.id} className="space-y-1.5">
                  <h3 className="text-sm font-bold text-[#0F172A]">{sec.titulo}</h3>
                  <p className="whitespace-pre-line text-sm leading-relaxed text-[#334155]">
                    {sec.contenido}
                  </p>
                </section>
              ))}
            </div>
          )}
        </div>

        {/* Pie */}
        <div className="flex flex-col-reverse gap-2 border-t border-[#E2E8F0] bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-end sm:px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={guardando}
            className="min-h-[44px] rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#0F172A] hover:bg-slate-50 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={guardando}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60"
          >
            {guardando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>{guardando ? 'Guardando…' : 'Guardar borrador'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}

interface VistaPreviaDocumentoModalProps {
  documento: DocumentoLegal;
  datosEmpresa: DatosEmpresaLegal;
  onClose: () => void;
  onRequestPublish?: () => void;
}

export function VistaPreviaDocumentoModal({
  documento,
  datosEmpresa,
  onClose,
  onRequestPublish,
}: VistaPreviaDocumentoModalProps) {
  const tienePublicadoYBorrador =
    documento.estado === 'borrador' &&
    Boolean(documento.version_publicada) &&
    Boolean(documento.secciones_publicadas);

  const [fuente, setFuente] = useState<'borrador' | 'publicado'>('borrador');

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const seccionesBase =
    tienePublicadoYBorrador && fuente === 'publicado' && documento.secciones_publicadas
      ? documento.secciones_publicadas
      : documento.secciones;

  const seccionesResueltas = useMemo(
    () => renderDocumentoPreview(seccionesBase, datosEmpresa),
    [seccionesBase, datosEmpresa],
  );

  const versionMostrada =
    tienePublicadoYBorrador && fuente === 'publicado'
      ? documento.version_publicada
      : documento.version;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-preview-legal-titulo"
      data-testid="modal-vista-previa-legal"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/50 p-0 sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[18px] border border-[#E2E8F0] bg-white sm:rounded-[18px]">
        <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2
              id="modal-preview-legal-titulo"
              className="text-lg font-bold tracking-tight text-[#0F172A]"
            >
              {documento.titulo}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
              <span className="font-mono tabular-nums">Versión {versionMostrada}</span>
              <span aria-hidden="true">·</span>
              <EstadoDocumentoTexto
                estado={
                  tienePublicadoYBorrador && fuente === 'publicado'
                    ? 'publicado'
                    : documento.estado
                }
              />
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar vista previa"
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] sm:min-h-[38px] sm:min-w-[38px]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-3 border-b border-[#E2E8F0] bg-slate-50/70 px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="flex items-start gap-2 text-xs font-medium text-[#475569]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1D4ED8]" aria-hidden="true" />
            <span>Revisa estos textos con tu contador o abogado antes de publicar.</span>
          </p>

          {tienePublicadoYBorrador && (
            <div
              role="tablist"
              aria-label="Versión a consultar en vista previa"
              className="inline-flex shrink-0 items-center gap-1 self-start rounded-xl bg-slate-200/70 p-1 sm:self-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={fuente === 'borrador'}
                onClick={() => setFuente('borrador')}
                className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  fuente === 'borrador'
                    ? 'bg-white text-[#1D4ED8] shadow-xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                Borrador v{documento.version}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={fuente === 'publicado'}
                onClick={() => setFuente('publicado')}
                className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  fuente === 'publicado'
                    ? 'bg-white text-[#1D4ED8] shadow-xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                Vigente v{documento.version_publicada}
              </button>
            </div>
          )}
        </div>

        <div
          data-testid="vista-previa-contenido"
          className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6"
        >
          {seccionesResueltas.map((sec) => (
            <section key={sec.id} className="space-y-1.5">
              <h3 className="text-sm font-bold text-[#0F172A]">{sec.titulo}</h3>
              <p className="whitespace-pre-line text-sm leading-relaxed text-[#334155]">
                {sec.contenido}
              </p>
            </section>
          ))}
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-[#E2E8F0] bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-end sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#0F172A] hover:bg-slate-50"
          >
            Cerrar
          </button>
          {documento.estado === 'borrador' && onRequestPublish && (
            <button
              type="button"
              onClick={onRequestPublish}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF]"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>Publicar</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

interface ConfirmarPublicacionModalProps {
  documento: DocumentoLegal;
  publicando: boolean;
  error: string | null;
  onDismissError: () => void;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
}

export function ConfirmarPublicacionModal({
  documento,
  publicando,
  error,
  onDismissError,
  onCancel,
  onConfirm,
}: ConfirmarPublicacionModalProps) {
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !publicando) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [publicando, onCancel]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-confirmar-publicacion-titulo"
      data-testid="modal-confirmar-publicacion"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0F172A]/50 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !publicando) {
          onCancel();
        }
      }}
    >
      <div className="w-full max-w-md space-y-4 rounded-[18px] border border-[#E2E8F0] bg-white p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-[#B45309]">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2
              id="modal-confirmar-publicacion-titulo"
              className="text-base font-bold text-[#0F172A]"
            >
              Publicar {documento.titulo} (v{documento.version})
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#475569]">
              Al publicar, las personas trabajadoras deberán aceptar la nueva versión en su
              próximo ingreso.
            </p>
          </div>
        </div>

        {error && (
          <AlertMessage variant="error" message={error} onDismiss={onDismissError} />
        )}

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={publicando}
            className="min-h-[44px] rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#0F172A] hover:bg-slate-50 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void onConfirm()}
            disabled={publicando}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60"
          >
            {publicando && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            <span>{publicando ? 'Publicando…' : 'Publicar'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

interface HistorialVersionesModalProps {
  documento: DocumentoLegal;
  datosEmpresa: DatosEmpresaLegal;
  onClose: () => void;
}

export function HistorialVersionesModal({
  documento,
  datosEmpresa,
  onClose,
}: HistorialVersionesModalProps) {
  const [historial, setHistorial] = useState<VersionHistorialDocumento[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [versionActiva, setVersionActiva] = useState<string | null>(null);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  useEffect(() => {
    let active = true;
    const cargar = async () => {
      setCargando(true);
      setError(null);
      try {
        const rows = await getHistorial(documento.id);
        if (!active) return;
        setHistorial(rows);
        setVersionActiva(rows[0]?.version ?? null);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'No fue posible cargar el historial de versiones.',
        );
      } finally {
        if (active) setCargando(false);
      }
    };
    void cargar();
    return () => {
      active = false;
    };
  }, [documento.id]);

  const seleccionada = useMemo(
    () => historial.find((h) => h.version === versionActiva) ?? historial[0] ?? null,
    [historial, versionActiva],
  );

  const seccionesSeleccionadas = useMemo(
    () =>
      seleccionada ? renderDocumentoPreview(seleccionada.secciones, datosEmpresa) : [],
    [seleccionada, datosEmpresa],
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-historial-legal-titulo"
      data-testid="modal-historial-legal"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/50 p-0 sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-[18px] border border-[#E2E8F0] bg-white sm:rounded-[18px]">
        <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2
              id="modal-historial-legal-titulo"
              className="text-lg font-bold tracking-tight text-[#0F172A]"
            >
              Historial de versiones · {documento.titulo}
            </h2>
            <p className="mt-1 text-xs text-[#64748B]">
              Solo consulta: las versiones publicadas no se editan ni se eliminan.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar historial de versiones"
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] sm:min-h-[38px] sm:min-w-[38px]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          {cargando ? (
            <div role="status" className="flex items-center gap-2.5 py-8 text-sm text-[#64748B]">
              <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8]" aria-hidden="true" />
              <span>Cargando historial de versiones...</span>
            </div>
          ) : error ? (
            <AlertMessage variant="error" message={error} onDismiss={() => setError(null)} />
          ) : historial.length === 0 ? (
            <div className="py-10 text-center">
              <History
                className="mx-auto h-8 w-8 text-[#94A3B8]"
                aria-hidden="true"
              />
              <p className="mt-2 text-sm font-medium text-[#0F172A]">
                Sin versiones publicadas todavía
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                Cuando publiques este documento, cada versión quedará registrada aquí con fecha y
                responsable.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-[240px_1fr]">
              {/* Lista de versiones */}
              <div className="space-y-2 md:border-r md:border-[#E2E8F0] md:pr-4">
                <p className="text-xs font-semibold text-[#64748B]">
                  Versiones publicadas ({historial.length})
                </p>
                <ul className="space-y-1.5">
                  {historial.map((item, idx) => {
                    const active = seleccionada?.version === item.version;
                    return (
                      <li key={`${item.version}-${item.fecha_publicacion}`}>
                        <button
                          type="button"
                          onClick={() => setVersionActiva(item.version)}
                          className={`w-full rounded-xl border px-3 py-2.5 text-left transition-colors ${
                            active
                              ? 'border-[#1D4ED8] bg-blue-50/70'
                              : 'border-[#E2E8F0] bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`font-mono text-sm font-bold tabular-nums ${
                                active ? 'text-[#1D4ED8]' : 'text-[#0F172A]'
                              }`}
                            >
                              Versión {item.version}
                            </span>
                            {idx === 0 && (
                              <span className="text-[11px] font-semibold text-[#15803D]">
                                Vigente
                              </span>
                            )}
                          </div>
                          <p className="mt-1 font-mono text-xs text-[#64748B] tabular-nums">
                            {item.fecha_publicacion}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-[#475569]">
                            {item.publicado_por}
                          </p>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Consulta de la versión seleccionada */}
              {seleccionada && (
                <div
                  data-testid="historial-version-detalle"
                  className="space-y-4 min-w-0"
                >
                  <div className="border-b border-[#E2E8F0] pb-3">
                    <p className="text-sm font-bold text-[#0F172A]">
                      Versión {seleccionada.version}
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      Publicada el{' '}
                      <span className="font-mono tabular-nums text-[#0F172A]">
                        {seleccionada.fecha_publicacion}
                      </span>{' '}
                      por <span className="text-[#0F172A]">{seleccionada.publicado_por}</span>
                    </p>
                  </div>

                  <div className="space-y-4">
                    {seccionesSeleccionadas.map((sec) => (
                      <section key={sec.id} className="space-y-1">
                        <h3 className="text-sm font-semibold text-[#0F172A]">{sec.titulo}</h3>
                        <p className="whitespace-pre-line text-sm leading-relaxed text-[#334155]">
                          {sec.contenido}
                        </p>
                      </section>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-[#E2E8F0] bg-white px-5 py-4 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl border border-[#CBD5E1] bg-white px-5 py-2 text-sm font-medium text-[#0F172A] hover:bg-slate-50"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
