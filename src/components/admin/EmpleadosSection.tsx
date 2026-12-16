import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  MinusCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserX,
  X,
} from 'lucide-react';
import {
  crearEmpleado,
  editarEmpleado,
  enviarEnlaceContrasena,
  getEmpleados,
  getSitios,
  subirFotoEmpleado,
} from '../../api';
import type { Empleado, EstadoContrasena, Sitio } from '../../types';
import {
  filterEmpleados,
  type FiltroEstadoContrasena,
  formatEstadoContrasenaLabel,
  validateEmpleadoInput,
} from '../../utils/attendance';
import {
  cropAndResizeProfilePhoto,
  getInitials,
  validateProfilePhotoFile,
} from '../../utils/avatar';
import {
  filterEmpleadosBySucursalServicio,
  formatSucursalServicio,
  getServiciosForSucursal,
} from '../../utils/sucursales';
import { AlertMessage } from '../AlertMessage';
import { HistorialAsignacionPanel } from './HistorialAsignacionPanel';

interface EmpleadoAvatarProps {
  nombre: string;
  fotoUrl?: string | null;
  sizeClass: string;
  textClass: string;
  testId?: string;
}

function EmpleadoAvatar({
  nombre,
  fotoUrl,
  sizeClass,
  textClass,
  testId,
}: EmpleadoAvatarProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [fotoUrl]);

  const showImg = Boolean(fotoUrl && !imgError);

  return (
    <span
      data-testid={testId}
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border ${
        showImg
          ? 'border-[#E2E8F0] bg-slate-100'
          : 'border-blue-200 bg-blue-50 font-bold text-[#1D4ED8]'
      } ${sizeClass} ${textClass}`}
    >
      {showImg ? (
        <img
          src={fotoUrl!}
          alt={nombre}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{getInitials(nombre)}</span>
      )}
    </span>
  );
}

interface EstadoContrasenaBadgeProps {
  estado?: EstadoContrasena | null;
}

function EstadoContrasenaTexto({ estado }: EstadoContrasenaBadgeProps) {
  const value: EstadoContrasena = estado ?? 'sin_enlace';
  const label = formatEstadoContrasenaLabel(value);

  if (value === 'creada') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#15803D]">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (value === 'pendiente') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B45309]">
        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (value === 'enlace_vencido') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B91C1C]">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569]">
      <MinusCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

interface EmpleadosSectionProps {
  externalSearch?: string;
  onExternalSearchChange?: (value: string) => void;
}

export function EmpleadosSection({
  externalSearch = '',
  onExternalSearchChange,
}: EmpleadosSectionProps) {
  const [empleados, setEmpleados] = useState<Empleado[]>([]);
  const [sucursales, setSucursales] = useState<Sitio[]>([]);
  const [cargando, setCargando] = useState(true);
  const [localBusqueda, setLocalBusqueda] = useState(externalSearch);
  const [filtroSucursal, setFiltroSucursal] = useState<number | 'todas'>('todas');
  const [filtroServicio, setFiltroServicio] = useState<number | 'todos'>('todos');
  const [filtroContrasena, setFiltroContrasena] = useState<FiltroEstadoContrasena>('todos');
  const [feedback, setFeedback] = useState<{
    variant: 'error' | 'success';
    message: string;
  } | null>(null);
  const [avisoEnlace, setAvisoEnlace] = useState<string | null>(null);
  const avisoEnlaceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setLocalBusqueda(externalSearch);
  }, [externalSearch]);

  useEffect(() => {
    return () => {
      if (avisoEnlaceTimerRef.current !== null) {
        window.clearTimeout(avisoEnlaceTimerRef.current);
      }
    };
  }, []);

  const mostrarAvisoEnlaceTemporal = (mensaje: string) => {
    if (avisoEnlaceTimerRef.current !== null) {
      window.clearTimeout(avisoEnlaceTimerRef.current);
    }
    setAvisoEnlace(mensaje);
    avisoEnlaceTimerRef.current = window.setTimeout(() => {
      setAvisoEnlace(null);
      avisoEnlaceTimerRef.current = null;
    }, 4000);
  };

  const handleBusquedaChange = (value: string) => {
    setLocalBusqueda(value);
    onExternalSearchChange?.(value);
  };

  // Formulario unificado para Nuevo empleado y Editar
  const [formAbierto, setFormAbierto] = useState(false);
  const [empleadoEnEdicion, setEmpleadoEnEdicion] = useState<Empleado | null>(null);
  const [formNumero, setFormNumero] = useState('');
  const [formNombre, setFormNombre] = useState('');
  const [formCorreo, setFormCorreo] = useState('');
  const [formTelefono, setFormTelefono] = useState('');
  const [formSucursalId, setFormSucursalId] = useState<string>('');
  const [formServicioId, setFormServicioId] = useState<string>('');
  const [enviarEnlaceAlCrear, setEnviarEnlaceAlCrear] = useState(true);
  const [formFotoPreview, setFormFotoPreview] = useState<string | null>(null);
  const [formFotoBlob, setFormFotoBlob] = useState<Blob | null>(null);
  const [formFotoError, setFormFotoError] = useState<string | null>(null);
  const [procesandoFoto, setProcesandoFoto] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [guardandoForm, setGuardandoForm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Envío/reenvío de enlace desde la ficha de empleado
  const [confirmarEnvioEnlace, setConfirmarEnvioEnlace] = useState(false);
  const [enviandoEnlace, setEnviandoEnlace] = useState(false);
  const [enlaceFeedback, setEnlaceFeedback] = useState<{
    variant: 'success' | 'error';
    message: string;
  } | null>(null);

  // Diálogo de confirmación para Dar de baja
  const [empleadoParaBaja, setEmpleadoParaBaja] = useState<Empleado | null>(null);
  const [procesandoBaja, setProcesandoBaja] = useState(false);

  const cargarTodo = async () => {
    setCargando(true);
    try {
      const [emps, sites] = await Promise.all([getEmpleados(), getSitios()]);
      setEmpleados(emps);
      setSucursales(sites);
    } catch (err) {
      setFeedback({
        variant: 'error',
        message: err instanceof Error ? err.message : 'No fue posible cargar el directorio.',
      });
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    void cargarTodo();
  }, []);

  const serviciosFiltroOpciones = useMemo(
    () => getServiciosForSucursal(sucursales, filtroSucursal),
    [sucursales, filtroSucursal],
  );

  const serviciosFormOpciones = useMemo(() => {
    if (!formSucursalId) return [];
    return getServiciosForSucursal(sucursales, Number(formSucursalId));
  }, [sucursales, formSucursalId]);

  const filtrados = useMemo(() => {
    const porBusquedaYContrasena = filterEmpleados(empleados, localBusqueda, filtroContrasena);
    return filterEmpleadosBySucursalServicio(
      porBusquedaYContrasena,
      filtroSucursal,
      filtroServicio,
    );
  }, [empleados, localBusqueda, filtroContrasena, filtroSucursal, filtroServicio]);

  const handleFiltroSucursalChange = (val: string) => {
    const next = val === 'todas' ? 'todas' : Number(val);
    setFiltroSucursal(next);
    setFiltroServicio('todos');
  };

  const handleFormSucursalChange = (val: string) => {
    setFormSucursalId(val);
    if (!val) {
      setFormServicioId('');
      return;
    }
    const serviciosSuc = getServiciosForSucursal(sucursales, Number(val));
    setFormServicioId(serviciosSuc[0] ? String(serviciosSuc[0].id) : '');
  };

  const abrirNuevo = () => {
    const defaultSuc = sucursales[0] ?? null;
    const defaultSrv = defaultSuc?.servicios?.[0] ?? null;
    setEmpleadoEnEdicion(null);
    setFormNumero('');
    setFormNombre('');
    setFormCorreo('');
    setFormTelefono('');
    setFormSucursalId(defaultSuc ? String(defaultSuc.id) : '');
    setFormServicioId(defaultSrv ? String(defaultSrv.id) : '');
    setEnviarEnlaceAlCrear(true);
    setFormFotoPreview(null);
    setFormFotoBlob(null);
    setFormFotoError(null);
    setProcesandoFoto(false);
    setConfirmarEnvioEnlace(false);
    setEnviandoEnlace(false);
    setEnlaceFeedback(null);
    setFormError(null);
    setFeedback(null);
    setFormAbierto(true);
  };

  const abrirEdicion = (emp: Empleado) => {
    const sucId = emp.sitio_ids[0] ?? null;
    setEmpleadoEnEdicion(emp);
    setFormNumero(emp.numero_empleado);
    setFormNombre(emp.nombre);
    setFormCorreo(emp.correo);
    setFormTelefono(emp.telefono);
    setFormSucursalId(sucId ? String(sucId) : '');
    setFormServicioId(emp.servicio_id ? String(emp.servicio_id) : '');
    setFormFotoPreview(emp.foto_url ?? null);
    setFormFotoBlob(null);
    setFormFotoError(null);
    setProcesandoFoto(false);
    setConfirmarEnvioEnlace(false);
    setEnviandoEnlace(false);
    setEnlaceFeedback(null);
    setFormError(null);
    setFeedback(null);
    setFormAbierto(true);
  };

  const cerrarFormulario = () => {
    setFormAbierto(false);
    setEmpleadoEnEdicion(null);
    setFormFotoPreview(null);
    setFormFotoBlob(null);
    setFormFotoError(null);
    setProcesandoFoto(false);
    setConfirmarEnvioEnlace(false);
    setEnviandoEnlace(false);
    setEnlaceFeedback(null);
    setFormError(null);
  };

  const handleAsignacionActualizada = (actualizado: Empleado) => {
    setEmpleados((prev) => prev.map((e) => (e.id === actualizado.id ? actualizado : e)));
    setEmpleadoEnEdicion(actualizado);
    const nextSucId = actualizado.sitio_ids[0] ?? null;
    setFormSucursalId(nextSucId ? String(nextSucId) : '');
    setFormServicioId(actualizado.servicio_id ? String(actualizado.servicio_id) : '');
  };

  const handleSelectFoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setFormFotoError(null);
    const validationErr = validateProfilePhotoFile(file);
    if (validationErr) {
      setFormFotoError(validationErr);
      return;
    }

    setProcesandoFoto(true);
    try {
      const { blob, dataUrl } = await cropAndResizeProfilePhoto(file);
      setFormFotoPreview(dataUrl);
      setFormFotoBlob(blob);
    } catch (err) {
      setFormFotoError(
        err instanceof Error ? err.message : 'No fue posible procesar la imagen seleccionada.',
      );
    } finally {
      setProcesandoFoto(false);
    }
  };

  const handleQuitarFoto = () => {
    setFormFotoPreview(null);
    setFormFotoBlob(null);
    setFormFotoError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleGuardarFormulario = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const validationError = validateEmpleadoInput({
      numero_empleado: formNumero,
      nombre: formNombre,
      correo: formCorreo,
      telefono: formTelefono,
    });
    if (validationError) {
      setFormError(validationError);
      return;
    }

    const parsedSitioId = formSucursalId ? Number(formSucursalId) : null;
    const parsedServicioId = formServicioId ? Number(formServicioId) : null;

    setGuardandoForm(true);
    try {
      if (empleadoEnEdicion) {
        const fotoEliminada = Boolean(empleadoEnEdicion.foto_url && !formFotoPreview);
        let actualizado = await editarEmpleado(empleadoEnEdicion.id, {
          numero_empleado: formNumero.trim(),
          nombre: formNombre.trim(),
          correo: formCorreo.trim(),
          telefono: formTelefono.trim(),
          sitio_id: parsedSitioId,
          servicio_id: parsedServicioId,
          ...(fotoEliminada ? { foto_url: null } : {}),
        });
        setEmpleados((prev) =>
          prev.map((emp) => (emp.id === actualizado.id ? actualizado : emp)),
        );
        setEmpleadoEnEdicion(actualizado);

        if (formFotoBlob) {
          const uploaded = await subirFotoEmpleado(actualizado.id, formFotoBlob);
          actualizado = { ...actualizado, foto_url: uploaded.foto_url };
          setEmpleados((prev) =>
            prev.map((emp) => (emp.id === actualizado.id ? actualizado : emp)),
          );
        }

        cerrarFormulario();
        setFeedback({
          variant: 'success',
          message: `Datos de ${actualizado.nombre} actualizados correctamente.`,
        });
      } else {
        let creado = await crearEmpleado({
          numero_empleado: formNumero.trim(),
          nombre: formNombre.trim(),
          correo: formCorreo.trim(),
          telefono: formTelefono.trim(),
          sitio_id: parsedSitioId,
          servicio_id: parsedServicioId,
        });
        setEmpleados((prev) => [creado, ...prev]);
        setEmpleadoEnEdicion(creado);

        if (formFotoBlob) {
          const uploaded = await subirFotoEmpleado(creado.id, formFotoBlob);
          creado = { ...creado, foto_url: uploaded.foto_url };
          setEmpleados((prev) =>
            prev.map((emp) => (emp.id === creado.id ? creado : emp)),
          );
          setEmpleadoEnEdicion(creado);
        }

        const tieneCorreo = Boolean(creado.correo.trim());
        const debeEnviarEnlace = tieneCorreo && enviarEnlaceAlCrear;
        if (debeEnviarEnlace) {
          const enlaceRes = await enviarEnlaceContrasena(creado.id);
          creado = {
            ...creado,
            estado_contrasena: enlaceRes.estado_contrasena ?? 'pendiente',
          };
          setEmpleados((prev) =>
            prev.map((emp) => (emp.id === creado.id ? creado : emp)),
          );
          setEmpleadoEnEdicion(creado);
        }

        cerrarFormulario();
        setFeedback({
          variant: 'success',
          message: `Empleado ${creado.nombre} (${creado.numero_empleado}) registrado.`,
        });
        if (debeEnviarEnlace) {
          mostrarAvisoEnlaceTemporal(`Enlace enviado a ${creado.correo}`);
        }
      }
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'No fue posible guardar los datos del empleado.',
      );
    } finally {
      setGuardandoForm(false);
    }
  };

  const handleConfirmarEnvioEnlace = async () => {
    if (!empleadoEnEdicion) return;
    setConfirmarEnvioEnlace(false);
    setEnlaceFeedback(null);
    setEnviandoEnlace(true);
    try {
      const res = await enviarEnlaceContrasena(empleadoEnEdicion.id);
      const nextEstado: EstadoContrasena = res.estado_contrasena ?? 'pendiente';
      const actualizado: Empleado = {
        ...empleadoEnEdicion,
        estado_contrasena: nextEstado,
      };
      setEmpleadoEnEdicion(actualizado);
      setEmpleados((prev) =>
        prev.map((emp) => (emp.id === actualizado.id ? actualizado : emp)),
      );
      setEnlaceFeedback({
        variant: 'success',
        message: 'Enlace enviado',
      });
    } catch (err) {
      setEnlaceFeedback({
        variant: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'No fue posible enviar el enlace de contraseña.',
      });
    } finally {
      setEnviandoEnlace(false);
    }
  };

  const confirmarBaja = async () => {
    if (!empleadoParaBaja) return;
    setProcesandoBaja(true);
    setFeedback(null);
    try {
      const actualizado = await editarEmpleado(empleadoParaBaja.id, { activo: false });
      setEmpleados((prev) =>
        prev.map((emp) => (emp.id === actualizado.id ? actualizado : emp)),
      );
      setEmpleadoParaBaja(null);
      setFeedback({
        variant: 'success',
        message: `${actualizado.nombre} fue dado de baja y quedó en estado inactivo.`,
      });
    } catch (err) {
      setEmpleadoParaBaja(null);
      setFeedback({
        variant: 'error',
        message: err instanceof Error ? err.message : 'No fue posible dar de baja al empleado.',
      });
    } finally {
      setProcesandoBaja(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-[#64748B]">
          Directorio de personal, altas, edición, bajas y asignación de sucursal y servicio.
        </p>
        <button
          type="button"
          onClick={abrirNuevo}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Nuevo empleado</span>
        </button>
      </div>

      {feedback && (
        <AlertMessage
          variant={feedback.variant}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {avisoEnlace && (
        <div
          role="status"
          aria-live="polite"
          data-testid="enlace-enviado-aviso"
          className="flex items-center gap-2.5 rounded-[18px] border border-emerald-300 bg-emerald-50 px-4 py-3.5 text-sm font-semibold text-emerald-900"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0 text-[#15803D]" aria-hidden="true" />
          <span>{avisoEnlace}</span>
        </div>
      )}

      {/* Buscador y filtros en cascada: Sucursal, Servicio y Contraseña */}
      <div className="rounded-[18px] border border-[#E2E8F0] bg-white p-4 space-y-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Filtrar por nombre o número de empleado"
            value={localBusqueda}
            onChange={(e) => handleBusquedaChange(e.target.value)}
            placeholder="Filtrar por nombre o número de empleado..."
            className="min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white pl-10 pr-4 py-2 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label
              htmlFor="filtro-empleado-sucursal"
              className="block text-xs font-semibold text-[#475569]"
            >
              Sucursal
            </label>
            <select
              id="filtro-empleado-sucursal"
              data-testid="filtro-empleado-sucursal"
              value={filtroSucursal}
              onChange={(e) => handleFiltroSucursalChange(e.target.value)}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-medium text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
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
              htmlFor="filtro-empleado-servicio"
              className="block text-xs font-semibold text-[#475569]"
            >
              Servicio
            </label>
            <select
              id="filtro-empleado-servicio"
              data-testid="filtro-empleado-servicio"
              value={filtroServicio}
              onChange={(e) => {
                const val = e.target.value;
                setFiltroServicio(val === 'todos' ? 'todos' : Number(val));
              }}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-medium text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            >
              <option value="todos">Todos</option>
              {serviciosFiltroOpciones.map((srv) => (
                <option key={srv.id} value={srv.id}>
                  {srv.nombre}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filtro-estado-contrasena"
              className="block text-xs font-semibold text-[#475569]"
            >
              Contraseña
            </label>
            <select
              id="filtro-estado-contrasena"
              aria-label="Filtrar por estado de contraseña"
              data-testid="filtro-estado-contrasena"
              value={filtroContrasena}
              onChange={(e) =>
                setFiltroContrasena(e.target.value as FiltroEstadoContrasena)
              }
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-medium text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            >
              <option value="todos">Todos</option>
              <option value="pendiente">Pendiente</option>
              <option value="creada">Creada</option>
              <option value="enlace_vencido">Enlace vencido</option>
              <option value="sin_enlace">Sin enlace</option>
            </select>
          </div>
        </div>
      </div>

      {/* Lista / Tabla de empleados */}
      <div className="rounded-[18px] border border-[#E2E8F0] bg-white overflow-hidden">
        {cargando ? (
          <div role="status" className="p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-sm font-medium text-[#0F172A]">
              <Loader2 className="h-4 w-4 animate-spin text-[#1D4ED8]" aria-hidden="true" />
              <span>Cargando empleados...</span>
            </div>
            <div className="space-y-2.5" aria-hidden="true">
              <div className="h-10 rounded-xl bg-slate-100 animate-pulse" />
              <div className="h-10 rounded-xl bg-slate-100 animate-pulse" />
              <div className="h-10 rounded-xl bg-slate-100 animate-pulse" />
            </div>
          </div>
        ) : filtrados.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#64748B]">
            No se encontraron empleados con esa búsqueda.
          </div>
        ) : (
          <>
            {/* Tarjetas en celular (< md) */}
            <ul className="divide-y divide-[#E2E8F0] md:hidden">
              {filtrados.map((emp) => (
                <li key={emp.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <EmpleadoAvatar
                        nombre={emp.nombre}
                        fotoUrl={emp.foto_url}
                        sizeClass="h-12 w-12"
                        textClass="text-sm"
                        testId={`emp-card-avatar-${emp.id}`}
                      />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#0F172A]">{emp.nombre}</p>
                        <p
                          data-testid={`emp-card-ubicacion-${emp.id}`}
                          className="truncate text-xs font-medium text-[#475569]"
                        >
                          {formatSucursalServicio(emp.sucursal_nombre, emp.servicio_nombre)}
                        </p>
                        <p className="font-mono text-xs text-[#64748B] tabular-nums">
                          {emp.numero_empleado}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                        emp.activo ? 'text-[#15803D]' : 'text-[#64748B]'
                      }`}
                    >
                      {emp.activo ? (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <MinusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>{emp.activo ? 'Activo' : 'Inactivo'}</span>
                    </span>
                  </div>

                  <dl className="space-y-1 text-xs text-[#64748B]">
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#64748B]">Correo</dt>
                      <dd className="truncate text-[#0F172A]">{emp.correo}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#64748B]">Teléfono</dt>
                      <dd className="font-mono text-[#0F172A] tabular-nums">{emp.telefono}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-[#64748B]">Contraseña</dt>
                      <dd>
                        <EstadoContrasenaTexto estado={emp.estado_contrasena} />
                      </dd>
                    </div>
                  </dl>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => abrirEdicion(emp)}
                      aria-label={`Editar a ${emp.nombre}`}
                      className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm font-medium text-[#0F172A] hover:bg-slate-50 ${
                        emp.activo ? '' : 'col-span-2'
                      }`}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                      <span>Editar</span>
                    </button>
                    {emp.activo && (
                      <button
                        type="button"
                        onClick={() => {
                          setFeedback(null);
                          setEmpleadoParaBaja(emp);
                        }}
                        aria-label={`Dar de baja a ${emp.nombre}`}
                        className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                      >
                        <UserX className="h-4 w-4" aria-hidden="true" />
                        <span>Dar de baja</span>
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>

            {/* Tabla en computadora (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E2E8F0] bg-slate-50/70 text-xs font-semibold text-[#64748B]">
                  <tr>
                    <th className="py-3.5 pl-4 pr-3 whitespace-nowrap">Número</th>
                    <th className="px-3 py-3.5">Nombre</th>
                    <th className="px-3 py-3.5 whitespace-nowrap">Sucursal · Servicio</th>
                    <th className="px-3 py-3.5">Correo</th>
                    <th className="px-3 py-3.5 whitespace-nowrap">Estado</th>
                    <th className="px-3 py-3.5 whitespace-nowrap">Contraseña</th>
                    <th className="py-3.5 pl-3 pr-4 text-right whitespace-nowrap">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]">
                  {filtrados.map((emp) => (
                    <tr key={emp.id} className="hover:bg-blue-50/30">
                      <td className="py-3.5 pl-4 pr-3 font-mono text-xs text-[#64748B] tabular-nums whitespace-nowrap">
                        {emp.numero_empleado}
                      </td>
                      <td className="px-3 py-3.5 font-semibold text-[#0F172A]">
                        <div className="flex items-center gap-2.5">
                          <EmpleadoAvatar
                            nombre={emp.nombre}
                            fotoUrl={emp.foto_url}
                            sizeClass="h-10 w-10"
                            textClass="text-xs"
                            testId={`emp-table-avatar-${emp.id}`}
                          />
                          <div className="min-w-0 max-w-[195px]">
                            <span className="block truncate text-[13px]" title={emp.nombre}>
                              {emp.nombre}
                            </span>
                            <span className="block font-mono text-[11px] font-normal text-[#64748B] tabular-nums">
                              {emp.telefono}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3.5 text-xs font-medium text-[#0F172A] whitespace-nowrap">
                        {formatSucursalServicio(emp.sucursal_nombre, emp.servicio_nombre)}
                      </td>
                      <td className="px-3 py-3.5 text-xs text-[#64748B]">
                        <span className="block max-w-[175px] truncate" title={emp.correo}>
                          {emp.correo}
                        </span>
                      </td>
                      <td className="px-2.5 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-medium ${
                            emp.activo ? 'text-[#15803D]' : 'text-[#64748B]'
                          }`}
                        >
                          {emp.activo ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                          ) : (
                            <MinusCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                          )}
                          <span>{emp.activo ? 'Activo' : 'Inactivo'}</span>
                        </span>
                      </td>
                      <td className="px-2.5 py-3.5 whitespace-nowrap">
                        <EstadoContrasenaTexto estado={emp.estado_contrasena} />
                      </td>
                      <td className="py-3.5 pl-2.5 pr-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => abrirEdicion(emp)}
                            aria-label={`Editar a ${emp.nombre}`}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-slate-50"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Editar</span>
                          </button>
                          {emp.activo && (
                            <button
                              type="button"
                              onClick={() => {
                                setFeedback(null);
                                setEmpleadoParaBaja(emp);
                              }}
                              aria-label={`Dar de baja a ${emp.nombre}`}
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                            >
                              <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Dar de baja</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Formulario único para Nuevo empleado y Editar */}
      {formAbierto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-empleado-titulo"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4"
        >
          <form
            noValidate
            onSubmit={handleGuardarFormulario}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[18px] border border-[#E2E8F0] bg-white p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 id="modal-empleado-titulo" className="text-lg font-bold text-[#0F172A]">
                {empleadoEnEdicion ? 'Editar empleado' : 'Nuevo empleado'}
              </h2>
              <button
                type="button"
                onClick={cerrarFormulario}
                aria-label="Cerrar formulario de empleado"
                className="flex min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] items-center justify-center rounded-xl p-2 text-[#64748B] hover:bg-slate-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {formError && (
              <AlertMessage
                variant="error"
                message={formError}
                onDismiss={() => setFormError(null)}
              />
            )}

            {/* Bloque de foto de perfil */}
            <div className="flex flex-col items-center border-b border-[#E2E8F0] pb-4 text-center">
              <EmpleadoAvatar
                nombre={formNombre.trim() || empleadoEnEdicion?.nombre || 'Empleado'}
                fotoUrl={formFotoPreview}
                sizeClass="h-[120px] w-[120px]"
                textClass="text-3xl"
                testId="emp-form-avatar"
              />

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleSelectFoto}
                data-testid="emp-foto-input"
                className="sr-only"
              />

              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={procesandoFoto || guardandoForm}
                  aria-label="Cambiar foto del empleado"
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-semibold text-[#0F172A] transition-colors hover:border-[#3B82F6] hover:bg-blue-50/50 hover:text-[#1D4ED8] disabled:opacity-50"
                >
                  <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{procesandoFoto ? 'Procesando...' : 'Cambiar foto'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleQuitarFoto}
                  disabled={!formFotoPreview || procesandoFoto || guardandoForm}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm font-medium text-[#475569] transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Quitar foto</span>
                </button>
              </div>

              {formFotoError && (
                <p
                  role="alert"
                  data-testid="emp-foto-error"
                  className="mt-2.5 flex items-center justify-center gap-1.5 text-xs font-medium text-red-700"
                >
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{formFotoError}</span>
                </p>
              )}

              <p className="mt-2.5 max-w-xs text-xs leading-relaxed text-[#64748B]">
                Foto clara del rostro, de frente, con buena luz. Se usa para identificar al empleado
                en el panel.
              </p>
            </div>

            <div>
              <label htmlFor="emp-numero" className="block text-sm font-medium text-[#0F172A]">
                Número de empleado
              </label>
              <input
                id="emp-numero"
                type="text"
                value={formNumero}
                onChange={(e) => setFormNumero(e.target.value)}
                placeholder="Ej. EMP-1016"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] px-3 py-2 font-mono text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>

            <div>
              <label htmlFor="emp-nombre" className="block text-sm font-medium text-[#0F172A]">
                Nombre completo
              </label>
              <input
                id="emp-nombre"
                type="text"
                value={formNombre}
                onChange={(e) => setFormNombre(e.target.value)}
                placeholder="Ej. Paola Ramírez Vega"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>

            <div>
              <label htmlFor="emp-correo" className="block text-sm font-medium text-[#0F172A]">
                Correo electrónico
              </label>
              <input
                id="emp-correo"
                type="email"
                value={formCorreo}
                onChange={(e) => setFormCorreo(e.target.value)}
                placeholder="paola.ramirez@empresa.mx"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] px-3 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>

            <div>
              <label htmlFor="emp-telefono" className="block text-sm font-medium text-[#0F172A]">
                Teléfono
              </label>
              <input
                id="emp-telefono"
                type="tel"
                value={formTelefono}
                onChange={(e) => setFormTelefono(e.target.value)}
                placeholder="5512345678"
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] px-3 py-2 font-mono text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>

            {/* Selectores en cascada: Sucursal y Servicio */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="emp-sucursal"
                  className="block text-sm font-medium text-[#0F172A]"
                >
                  Sucursal
                </label>
                <select
                  id="emp-sucursal"
                  data-testid="emp-form-sucursal"
                  value={formSucursalId}
                  onChange={(e) => handleFormSucursalChange(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                >
                  <option value="">Sin asignar</option>
                  {sucursales.map((suc) => (
                    <option key={suc.id} value={suc.id}>
                      {suc.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="emp-servicio"
                  className="block text-sm font-medium text-[#0F172A]"
                >
                  Servicio
                </label>
                <select
                  id="emp-servicio"
                  data-testid="emp-form-servicio"
                  value={formServicioId}
                  disabled={!formSucursalId || serviciosFormOpciones.length === 0}
                  onChange={(e) => setFormServicioId(e.target.value)}
                  className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 disabled:bg-slate-50 disabled:text-[#64748B]"
                >
                  {!formSucursalId ? (
                    <option value="">Selecciona primero una sucursal</option>
                  ) : serviciosFormOpciones.length === 0 ? (
                    <option value="">Sin servicios en esta sucursal</option>
                  ) : (
                    serviciosFormOpciones.map((srv) => (
                      <option key={srv.id} value={srv.id}>
                        {srv.nombre}
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            {/* Casilla al dar de alta un nuevo empleado con correo */}
            {!empleadoEnEdicion && formCorreo.trim().length > 0 && (
              <label
                data-testid="emp-enviar-enlace-checkbox-label"
                className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl border border-[#E2E8F0] bg-slate-50/70 px-3.5 py-3 text-sm text-[#0F172A]"
              >
                <input
                  type="checkbox"
                  checked={enviarEnlaceAlCrear}
                  onChange={(e) => setEnviarEnlaceAlCrear(e.target.checked)}
                  data-testid="emp-enviar-enlace-checkbox"
                  className="mt-0.5 h-5 w-5 shrink-0 rounded border-[#CBD5E1] text-[#1D4ED8] focus:ring-[#1D4ED8]"
                />
                <span>Enviar enlace para crear contraseña al correo del empleado</span>
              </label>
            )}

            {/* Estado de contraseña y envío de enlace dentro de la ficha */}
            {empleadoEnEdicion && (
              <div
                data-testid="emp-ficha-contrasena"
                className="space-y-3 rounded-xl border border-[#E2E8F0] bg-slate-50/60 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#475569]">Contraseña</span>
                  <EstadoContrasenaTexto estado={empleadoEnEdicion.estado_contrasena} />
                </div>

                {enlaceFeedback && (
                  <div
                    role={enlaceFeedback.variant === 'error' ? 'alert' : 'status'}
                    data-testid="emp-ficha-enlace-feedback"
                    className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium ${
                      enlaceFeedback.variant === 'success'
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                        : 'border-red-300 bg-red-50 text-red-800'
                    }`}
                  >
                    {enlaceFeedback.variant === 'success' ? (
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]"
                        aria-hidden="true"
                      />
                    ) : (
                      <AlertTriangle
                        className="mt-0.5 h-4 w-4 shrink-0 text-red-700"
                        aria-hidden="true"
                      />
                    )}
                    <span>{enlaceFeedback.message}</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setEnlaceFeedback(null);
                    setConfirmarEnvioEnlace(true);
                  }}
                  disabled={
                    enviandoEnlace || guardandoForm || !empleadoEnEdicion.correo.trim()
                  }
                  data-testid="emp-enviar-enlace-btn"
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#1D4ED8] bg-white px-4 py-2 text-sm font-semibold text-[#1D4ED8] transition-colors hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {enviandoEnlace ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />
                      <span>Enviando…</span>
                    </>
                  ) : (
                    <>
                      <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        {(empleadoEnEdicion.estado_contrasena ?? 'sin_enlace') === 'creada'
                          ? 'Enviar nuevo enlace'
                          : 'Enviar enlace de contraseña'}
                      </span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Historial de sucursal y servicio dentro de la ficha */}
            {empleadoEnEdicion && (
              <HistorialAsignacionPanel
                empleado={empleadoEnEdicion}
                sucursales={sucursales}
                disabled={guardandoForm || enviandoEnlace}
                onAsignacionActualizada={handleAsignacionActualizada}
              />
            )}

            <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={cerrarFormulario}
                disabled={guardandoForm || enviandoEnlace}
                className="min-h-[44px] rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#0F172A] hover:bg-slate-50 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={guardandoForm || enviandoEnlace}
                className="min-h-[44px] rounded-xl bg-[#1D4ED8] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60"
              >
                {guardandoForm
                  ? 'Guardando...'
                  : empleadoEnEdicion
                    ? 'Guardar cambios'
                    : 'Guardar empleado'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirmación para enviar enlace de contraseña */}
      {confirmarEnvioEnlace && empleadoEnEdicion && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-confirmar-enlace-titulo"
          data-testid="confirmar-enlace-dialog"
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0F172A]/50 p-4"
        >
          <div className="w-full max-w-sm rounded-[18px] border border-[#E2E8F0] bg-white p-5 sm:p-6 space-y-4 shadow-sm">
            <h2
              id="modal-confirmar-enlace-titulo"
              className="text-base font-bold text-[#0F172A]"
            >
              Confirmar envío de enlace
            </h2>
            <p className="text-sm leading-relaxed text-[#475569]">
              Se enviará un enlace a{' '}
              <strong className="text-[#0F172A]">{empleadoEnEdicion.correo}</strong>. Los
              enlaces anteriores dejarán de funcionar.
            </p>
            <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setConfirmarEnvioEnlace(false)}
                className="min-h-[44px] rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#0F172A] hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmarEnvioEnlace()}
                className="min-h-[44px] rounded-xl bg-[#1D4ED8] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF]"
              >
                Enviar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Diálogo de confirmación para Dar de baja */}
      {empleadoParaBaja && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-baja-titulo"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4"
        >
          <div className="w-full max-w-md rounded-[18px] border border-[#E2E8F0] bg-white p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 id="modal-baja-titulo" className="text-lg font-bold text-[#0F172A]">
                Confirmar baja de empleado
              </h2>
              <button
                type="button"
                onClick={() => setEmpleadoParaBaja(null)}
                aria-label="Cerrar confirmación de baja"
                className="flex min-h-[44px] min-w-[44px] sm:min-h-[36px] sm:min-w-[36px] items-center justify-center rounded-xl p-2 text-[#64748B] hover:bg-slate-100"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <p className="text-sm leading-relaxed text-[#64748B]">
              ¿Deseas dar de baja a{' '}
              <strong className="text-[#0F172A]">{empleadoParaBaja.nombre}</strong> (
              <span className="font-mono text-[#0F172A]">{empleadoParaBaja.numero_empleado}</span>)?
              Su historial se conservará y su estado cambiará a <strong className="text-[#0F172A]">Inactivo</strong>.
            </p>

            <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setEmpleadoParaBaja(null)}
                disabled={procesandoBaja}
                className="min-h-[44px] rounded-xl border border-[#CBD5E1] bg-white px-4 py-2 text-sm font-medium text-[#0F172A] hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmarBaja}
                disabled={procesandoBaja}
                className="min-h-[44px] rounded-xl bg-red-600 px-5 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {procesandoBaja ? 'Procesando...' : 'Confirmar baja'}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
