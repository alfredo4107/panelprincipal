import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  Clock,
  FileBarChart2,
  LayoutDashboard,
  LogOut,
  MapPin,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import {
  clearAdminToken,
  getAdminPerfil,
  getEmpleados,
  getSospechosos,
} from '../../api';
import { APP_NAME } from '../../config/brand';
import type { AdminPerfil, Empleado } from '../../types';
import { parseSucursalDetailId } from '../../utils/sucursales';
import { AdminHeader } from './AdminHeader';
import { AjustesSection } from './AjustesSection';
import { AlertasSection } from './AlertasSection';
import { AsistenciaHoySection } from './AsistenciaHoySection';
import { CalendarioSection } from './CalendarioSection';
import { ConfiguracionSection } from './ConfiguracionSection';
import { EmpleadosSection } from './EmpleadosSection';
import { ReportesSection } from './ReportesSection';
import { SitiosSection } from './SitiosSection';
import { SucursalDetalleSection } from './SucursalDetalleSection';

type AdminSection =
  | 'dashboard'
  | 'empleados'
  | 'sucursales'
  | 'calendario'
  | 'alertas'
  | 'correcciones'
  | 'reportes'
  | 'configuracion';

const NAV_ITEMS: Array<{
  id: AdminSection;
  label: string;
  route:
    | '/admin'
    | '/admin/empleados'
    | '/admin/sucursales'
    | '/admin/calendario'
    | '/admin/alertas'
    | '/admin/correcciones'
    | '/admin/reportes';
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', route: '/admin', icon: LayoutDashboard },
  { id: 'empleados', label: 'Empleados', route: '/admin/empleados', icon: Users },
  { id: 'sucursales', label: 'Sucursales', route: '/admin/sucursales', icon: MapPin },
  { id: 'calendario', label: 'Calendario', route: '/admin/calendario', icon: CalendarDays },
  { id: 'alertas', label: 'Alertas', route: '/admin/alertas', icon: AlertTriangle },
  { id: 'correcciones', label: 'Correcciones', route: '/admin/correcciones', icon: SlidersHorizontal },
  { id: 'reportes', label: 'Reportes', route: '/admin/reportes', icon: FileBarChart2 },
];

const MOBILE_NAV_ITEMS: Array<{
  id: AdminSection;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'empleados', label: 'Empleados', icon: Users },
  { id: 'sucursales', label: 'Sucursales', icon: MapPin },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'calendario', label: 'Calendario', icon: CalendarDays },
  { id: 'reportes', label: 'Reportes', icon: FileBarChart2 },
];

const SECTION_TITLES: Record<AdminSection, string> = {
  dashboard: 'Dashboard',
  empleados: 'Empleados',
  sucursales: 'Sucursales',
  calendario: 'Calendario',
  alertas: 'Alertas',
  correcciones: 'Correcciones de asistencia',
  reportes: 'Reportes',
  configuracion: 'Configuración',
};

type AdminPanelRoute =
  | '/admin'
  | '/admin/calendario'
  | '/admin/empleados'
  | '/admin/sucursales'
  | `/admin/sucursales/${number}`
  | '/admin/alertas'
  | '/admin/correcciones'
  | '/admin/reportes'
  | '/admin/configuracion';

interface AdminPanelProps {
  activeRoute: AdminPanelRoute;
  onNavigate: (route: AdminPanelRoute) => void;
  onLogout: () => void;
}

export function AdminPanel({ activeRoute, onNavigate, onLogout }: AdminPanelProps) {
  const [busquedaGlobal, setBusquedaGlobal] = useState('');
  const [empleadosHeader, setEmpleadosHeader] = useState<Empleado[]>([]);
  const [alertasCount, setAlertasCount] = useState(0);
  const [perfil] = useState<AdminPerfil>(() => getAdminPerfil());

  const sucursalDetalleId = parseSucursalDetailId(activeRoute);

  const seccion: AdminSection =
    activeRoute === '/admin/empleados'
      ? 'empleados'
      : activeRoute === '/admin/sucursales' || sucursalDetalleId !== null
        ? 'sucursales'
        : activeRoute === '/admin/calendario'
          ? 'calendario'
          : activeRoute === '/admin/alertas'
            ? 'alertas'
            : activeRoute === '/admin/correcciones'
              ? 'correcciones'
              : activeRoute === '/admin/reportes'
                ? 'reportes'
                : activeRoute === '/admin/configuracion'
                  ? 'configuracion'
                  : 'dashboard';

  useEffect(() => {
    let active = true;
    const cargarEncabezado = async () => {
      try {
        const [emps, alertas] = await Promise.all([getEmpleados(), getSospechosos()]);
        if (!active) return;
        setEmpleadosHeader(emps);
        setAlertasCount(alertas.length);
      } catch {
        // Las secciones individuales muestran su propio manejo de error
      }
    };
    void cargarEncabezado();
    return () => {
      active = false;
    };
  }, [seccion, sucursalDetalleId]);

  const selectSection = (next: AdminSection) => {
    if (next === 'configuracion') {
      onNavigate('/admin/configuracion');
      return;
    }
    const found = NAV_ITEMS.find((item) => item.id === next);
    onNavigate(found ? found.route : '/admin');
  };

  const handleLogout = () => {
    clearAdminToken();
    onLogout();
  };

  return (
    <div className="min-h-screen w-full bg-white text-[#0F172A]">
      {/* Menú lateral fijo en computadora y tableta (ancho > 760px) */}
      <aside
        aria-label={`Menú principal de ${APP_NAME}`}
        data-testid="admin-sidebar"
        className="admin-sidebar-gradient fixed inset-y-0 left-0 z-30 hidden w-[230px] flex-col justify-between px-4 py-5 text-white min-[761px]:flex print:hidden"
      >
        <div className="space-y-6">
          {/* Logo superior */}
          <a
            href="/admin"
            onClick={(e) => {
              e.preventDefault();
              selectSection('dashboard');
            }}
            className="flex items-center gap-3 rounded-xl px-2 py-1.5 text-white focus-visible:outline-2 focus-visible:outline-white"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-white/15">
              <Clock className="h-5 w-5 text-white" aria-hidden="true" />
            </span>
            <div className="min-w-0 leading-tight">
              <span className="block text-[17px] font-bold tracking-tight text-white">
                {APP_NAME}
              </span>
            </div>
          </a>

          {/* 7 elementos en el orden exacto */}
          <nav aria-label="Secciones" className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = seccion === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectSection(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[44px] w-full items-center gap-3 rounded-[14px] px-3.5 py-2.5 text-left text-sm transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white ${
                    active
                      ? 'bg-white font-semibold text-[#1D4ED8] shadow-sm'
                      : 'font-medium text-white/90 hover:bg-white/12 hover:text-white'
                  }`}
                >
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 ${
                      active ? 'text-[#1D4ED8]' : 'text-blue-100'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-white/15 pt-4">
          <button
            type="button"
            onClick={handleLogout}
            className="flex min-h-[44px] w-full items-center gap-3 rounded-[14px] px-3.5 py-2.5 text-left text-sm font-medium text-white/90 transition-colors hover:bg-white/12 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
          >
            <LogOut className="h-[18px] w-[18px] shrink-0 text-blue-100" aria-hidden="true" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      {/* Área principal (desplazada 230px cuando hay menú lateral) */}
      <div className="flex min-h-screen flex-col bg-white min-[761px]:pl-[230px] print:pl-0">
        <AdminHeader
          title={SECTION_TITLES[seccion]}
          perfil={perfil}
          searchQuery={busquedaGlobal}
          onSearchChange={setBusquedaGlobal}
          empleados={empleadosHeader}
          alertasCount={alertasCount}
          isDashboardOrEmpleados={seccion === 'dashboard' || seccion === 'empleados'}
          isAlertasActive={seccion === 'alertas'}
          isCorreccionesActive={seccion === 'correcciones'}
          isReportesActive={seccion === 'reportes'}
          isConfiguracionActive={seccion === 'configuracion'}
          onSelectEmpleadoSearch={(nombre) => {
            setBusquedaGlobal(nombre);
            selectSection('empleados');
          }}
          onOpenAlertas={() => selectSection('alertas')}
          onOpenCorrecciones={() => selectSection('correcciones')}
          onOpenReportes={() => selectSection('reportes')}
          onOpenConfiguracion={() => selectSection('configuracion')}
          onLogout={handleLogout}
        />

        <main className="admin-main-mobile-pad flex-1 bg-white px-4 pt-5 sm:px-6 lg:px-8 print:p-0">
          <div className="mx-auto w-full max-w-[1280px] print:max-w-none">
            {seccion === 'dashboard' && (
              <AsistenciaHoySection
                searchQuery={busquedaGlobal}
                onOpenSospechosos={() => selectSection('alertas')}
                onOpenSitios={() => selectSection('sucursales')}
                onOpenSucursal={(id) => onNavigate(`/admin/sucursales/${id}`)}
                onOpenEmpleados={() => selectSection('empleados')}
                onOpenCalendario={() => selectSection('calendario')}
              />
            )}
            {seccion === 'empleados' && (
              <EmpleadosSection
                externalSearch={busquedaGlobal}
                onExternalSearchChange={setBusquedaGlobal}
              />
            )}
            {seccion === 'sucursales' &&
              (sucursalDetalleId !== null ? (
                <SucursalDetalleSection
                  sucursalId={sucursalDetalleId}
                  onVolver={() => onNavigate('/admin/sucursales')}
                />
              ) : (
                <SitiosSection
                  onOpenSucursal={(id) => onNavigate(`/admin/sucursales/${id}`)}
                />
              ))}
            {seccion === 'calendario' && <CalendarioSection />}
            {seccion === 'alertas' && <AlertasSection />}
            {seccion === 'correcciones' && <AjustesSection />}
            {seccion === 'reportes' && <ReportesSection />}
            {seccion === 'configuracion' && (
              <ConfiguracionSection
                perfil={perfil}
                onBackToPanel={() => selectSection('dashboard')}
              />
            )}
          </div>
        </main>
      </div>

      {/* Barra inferior fija azul (#1D4ED8) en teléfono (ancho <= 760px) con 5 opciones del mismo tamaño */}
      <nav
        aria-label={`Navegación móvil de ${APP_NAME}`}
        data-testid="admin-bottom-nav"
        className="admin-bottom-bar fixed bottom-0 left-0 right-0 z-40 grid min-h-[56px] grid-cols-5 items-stretch gap-0.5 border-t border-white/20 px-0.5 pt-1.5 text-white shadow-[0_-4px_16px_rgba(15,23,42,0.14)] min-[761px]:hidden print:hidden"
      >
        {MOBILE_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = seccion === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectSection(item.id)}
              aria-current={active ? 'page' : undefined}
              data-testid={`mobile-nav-${item.id}`}
              className={`flex min-h-[44px] w-full min-w-0 flex-col items-center justify-center gap-0.5 rounded-[12px] px-0 py-1 transition-colors focus-visible:outline-2 focus-visible:outline-white ${
                active
                  ? 'bg-white font-semibold text-[#1D4ED8] shadow-xs'
                  : 'bg-transparent font-medium text-white hover:bg-white/12'
              }`}
            >
              <Icon
                className={`h-[18px] w-[18px] shrink-0 ${
                  active ? 'text-[#1D4ED8]' : 'text-white'
                }`}
                aria-hidden="true"
              />
              <span className="whitespace-nowrap text-[11px] leading-[1.15] tracking-[-0.01em]">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
