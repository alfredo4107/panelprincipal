import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Plus } from 'lucide-react';
import { autorizarAjuste, crearAjuste, getAjustes, getEmpleados } from '../../api';
import type { Ajuste, Empleado, MotivoAjusteCategoria, TipoAjuste } from '../../types';
import { buildAjusteMotivo, formatTipoAjuste } from '../../utils/attendance';
import { formatSucursalServicio } from '../../utils/sucursales';
import { AlertMessage } from '../AlertMessage';
import { AjusteStatusText } from '../StatusIndicator';

const MOTIVO_OPCIONES: Array<{ value: MotivoAjusteCategoria; label: string }> = [
  { value: 'olvido', label: 'Olvido' },
  { value: 'falla_tecnica', label: 'Falla técnica' },
  { value: 'otro', label: 'Otro' },
];

const TIPO_OPCIONES: Array<{
  value: 'entrada' | 'salida' | 'inicio_comida' | 'fin_comida';
  label: string;
}> = [
  { value: 'entrada', label: 'Entrada' },
  { value: 'salida', label: 'Salida' },
  { value: 'inicio_comida', label: 'Inicio de comida' },
  { value: 'fin_comida', label: 'Fin de comida' },
];

export function AjustesSection() {
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [cargandoDatos, setCargandoDatos] = useState(true);

  const [empleadoId, setEmpleadoId] = useState<number>(1);
  const [tipo, setTipo] = useState<TipoAjuste>('entrada');
  const [fecha, setFecha] = useState('2026-12-14');
  const [horaPropuesta, setHoraPropuesta] = useState('08:00');
  const [motivoCategoria, setMotivoCategoria] = useState<MotivoAjusteCategoria>('olvido');
  const [textoOpcional, setTextoOpcional] = useState('');

  const [creando, setCreando] = useState(false);
  const [autorizandoId, setAutorizandoId] = useState<number | null>(null);
  const [ajustes, setAjustes] = useState<Ajuste[]>([]);

  const [feedback, setFeedback] = useState<{
    variant: 'error' | 'success';
    message: string;
  } | null>(null);

  useEffect(() => {
    const cargarInicial = async () => {
      setCargandoDatos(true);
      try {
        const [listaEmpleados, listaAjustes] = await Promise.all([
          getEmpleados(),
          getAjustes(),
        ]);
        setEmpleados(listaEmpleados);
        setAjustes(listaAjustes);
        const primeroActivo = listaEmpleados.find((e) => e.activo) || listaEmpleados[0];
        if (primeroActivo) {
          setEmpleadoId(primeroActivo.id);
        }
      } catch (err) {
        setFeedback({
          variant: 'error',
          message:
            err instanceof Error
              ? err.message
              : 'No fue posible cargar las correcciones de asistencia.',
        });
      } finally {
        setCargandoDatos(false);
      }
    };
    void cargarInicial();
  }, []);

  const handleCrear = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!fecha.trim() || !horaPropuesta.trim()) {
      setFeedback({
        variant: 'error',
        message: 'Selecciona la fecha y la hora propuesta de la corrección.',
      });
      return;
    }

    setCreando(true);
    try {
      const motivoBase = buildAjusteMotivo(motivoCategoria);
      const nuevo = await crearAjuste({
        empleado_id: empleadoId,
        fecha: fecha.trim(),
        tipo,
        hora_propuesta: horaPropuesta.trim(),
        motivo: motivoBase,
        comentario: textoOpcional.trim() || undefined,
      });
      setAjustes((prev) => [nuevo, ...prev]);
      setTextoOpcional('');
      setFeedback({
        variant: 'success',
        message: `Corrección #${nuevo.id} propuesta para ${nuevo.empleado_nombre}.`,
      });
    } catch (err) {
      setFeedback({
        variant: 'error',
        message: err instanceof Error ? err.message : 'No se pudo proponer la corrección.',
      });
    } finally {
      setCreando(false);
    }
  };

  const handleAutorizar = async (id: number) => {
    setFeedback(null);
    setAutorizandoId(id);
    try {
      const actualizado = await autorizarAjuste(id);
      setAjustes((prev) => prev.map((a) => (a.id === id ? actualizado : a)));
      setFeedback({
        variant: 'success',
        message: `Corrección #${actualizado.id} de ${actualizado.empleado_nombre} autorizada correctamente.`,
      });
    } catch (err) {
      setFeedback({
        variant: 'error',
        message: err instanceof Error ? err.message : 'No fue posible autorizar la corrección.',
      });
    } finally {
      setAutorizandoId(null);
    }
  };

  return (
    <div className="space-y-5">
      <p className="text-sm text-[#64748B]">
        Las correcciones de asistencia no editan registros originales; generan un registro
        complementario que requiere aceptación del empleado antes de autorizarse.
      </p>

      {feedback && (
        <AlertMessage
          variant={feedback.variant}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {/* Formulario "Proponer corrección" */}
      <section
        aria-labelledby="proponer-correccion-titulo"
        className="rounded-[18px] border border-[#E2E8F0] bg-white p-5 sm:p-6 space-y-5"
      >
        <div className="flex items-center gap-2">
          <Plus className="h-5 w-5 text-[#1D4ED8] shrink-0" aria-hidden="true" />
          <h2 id="proponer-correccion-titulo" className="text-lg font-bold text-[#0F172A]">
            Proponer corrección
          </h2>
        </div>

        <form onSubmit={handleCrear} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="ajuste-empleado" className="block text-sm font-medium text-[#0F172A]">
              Empleado
            </label>
            <select
              id="ajuste-empleado"
              value={empleadoId}
              disabled={cargandoDatos}
              onChange={(e) => setEmpleadoId(Number(e.target.value))}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 disabled:opacity-60"
            >
              {empleados.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.numero_empleado} — {emp.nombre}
                  {emp.activo ? '' : ' (Baja)'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ajuste-tipo" className="block text-sm font-medium text-[#0F172A]">
              Tipo
            </label>
            <select
              id="ajuste-tipo"
              value={tipo}
              onChange={(e) => setTipo(e.target.value as TipoAjuste)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            >
              {TIPO_OPCIONES.map((op) => (
                <option key={op.value} value={op.value}>
                  {op.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ajuste-fecha" className="block text-sm font-medium text-[#0F172A]">
              Fecha propuesta
            </label>
            <input
              id="ajuste-fecha"
              type="date"
              required
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 font-mono text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>

          <div>
            <label htmlFor="ajuste-hora" className="block text-sm font-medium text-[#0F172A]">
              Hora propuesta
            </label>
            <input
              id="ajuste-hora"
              type="time"
              required
              value={horaPropuesta}
              onChange={(e) => setHoraPropuesta(e.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 font-mono text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="ajuste-motivo" className="block text-sm font-medium text-[#0F172A]">
              Motivo
            </label>
            <select
              id="ajuste-motivo"
              value={motivoCategoria}
              onChange={(e) => setMotivoCategoria(e.target.value as MotivoAjusteCategoria)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            >
              {MOTIVO_OPCIONES.map((op) => (
                <option key={op.value} value={op.value}>
                  {op.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="ajuste-texto-opcional"
              className="block text-sm font-medium text-[#0F172A]"
            >
              Comentario adicional (opcional)
            </label>
            <textarea
              id="ajuste-texto-opcional"
              rows={2}
              value={textoOpcional}
              onChange={(e) => setTextoOpcional(e.target.value)}
              placeholder="Agrega detalles adicionales si son necesarios..."
              className="mt-1.5 w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2.5 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={creando || cargandoDatos}
              className="min-h-[44px] w-full rounded-xl bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-60 sm:w-auto"
            >
              {creando ? 'Proponiendo corrección...' : 'Proponer corrección'}
            </button>
          </div>
        </form>
      </section>

      {/* Lista de correcciones de asistencia */}
      <section
        aria-labelledby="correcciones-lista-titulo"
        className="rounded-[18px] border border-[#E2E8F0] bg-white p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="correcciones-lista-titulo" className="text-lg font-bold text-[#0F172A]">
            Correcciones de asistencia
          </h2>
          {!cargandoDatos && (
            <span className="font-mono text-xs text-[#64748B] tabular-nums">
              {ajustes.length} {ajustes.length === 1 ? 'registro' : 'registros'}
            </span>
          )}
        </div>

        {cargandoDatos ? (
          <div role="status" className="flex items-center gap-2.5 py-4 text-sm text-[#64748B]">
            <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8]" aria-hidden="true" />
            <span>Cargando correcciones...</span>
          </div>
        ) : ajustes.length === 0 ? (
          <p className="text-sm text-[#64748B]">No hay correcciones registradas.</p>
        ) : (
          <ul className="divide-y divide-[#E2E8F0] border-t border-[#E2E8F0]">
            {ajustes.map((ajuste) => (
              <li
                key={ajuste.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
                    <span className="font-mono text-xs font-semibold text-[#1D4ED8] tabular-nums">
                      ID #{ajuste.id}
                    </span>
                    <span className="text-[#CBD5E1]" aria-hidden="true">
                      ·
                    </span>
                    <span className="font-semibold text-[#0F172A]">{ajuste.empleado_nombre}</span>
                    <span className="font-mono text-xs text-[#64748B] tabular-nums">
                      {ajuste.numero_empleado}
                    </span>
                  </div>

                  <p className="text-xs font-medium text-[#475569]">
                    {formatSucursalServicio(ajuste.sitio_nombre, ajuste.servicio_nombre)}
                  </p>

                  <p className="text-sm text-[#64748B]">
                    <span className="font-semibold text-[#0F172A]">
                      {formatTipoAjuste(ajuste.tipo)}
                    </span>{' '}
                    <span className="font-mono text-xs text-[#64748B] tabular-nums">
                      ({ajuste.fecha} {ajuste.hora_propuesta})
                    </span>
                    {' — '}
                    <span className="text-[#0F172A]">{ajuste.motivo}</span>
                  </p>

                  <div className="pt-0.5">
                    <AjusteStatusText estado={ajuste.estado} />
                  </div>
                </div>

                {ajuste.estado !== 'autorizado' && (
                  <button
                    type="button"
                    disabled={autorizandoId === ajuste.id}
                    onClick={() => void handleAutorizar(ajuste.id)}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    <span>{autorizandoId === ajuste.id ? 'Autorizando...' : 'Autorizar'}</span>
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
