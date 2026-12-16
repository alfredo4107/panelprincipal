import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  FileText,
  LogOut,
  Search,
  Settings,
  SlidersHorizontal,
  User,
  X,
} from 'lucide-react';
import { APP_NAME } from '../../config/brand';
import type { AdminPerfil, Empleado } from '../../types';
import { formatRolAdminLabel } from '../../utils/legal';

interface AdminHeaderProps {
  title: string;
  perfil: AdminPerfil;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  empleados: Empleado[];
  alertasCount: number;
  isDashboardOrEmpleados: boolean;
  isAlertasActive: boolean;
  isCorreccionesActive: boolean;
  isReportesActive: boolean;
  isConfiguracionActive: boolean;
  onSelectEmpleadoSearch: (nombre: string) => void;
  onOpenAlertas: () => void;
  onOpenCorrecciones: () => void;
  onOpenReportes: () => void;
  onOpenConfiguracion: () => void;
  onLogout: () => void;
}

export function AdminHeader({
  title,
  perfil,
  searchQuery,
  onSearchChange,
  empleados,
  alertasCount,
  isDashboardOrEmpleados,
  isAlertasActive,
  isCorreccionesActive,
  isReportesActive,
  isConfiguracionActive,
  onSelectEmpleadoSearch,
  onOpenAlertas,
  onOpenCorrecciones,
  onOpenReportes,
  onOpenConfiguracion,
  onLogout,
}: AdminHeaderProps) {
  const [perfilAbierto, setPerfilAbierto] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const perfilRef = useRef<HTMLDivElement>(null);
  const desktopSearchRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (perfilRef.current && !perfilRef.current.contains(target)) {
        setPerfilAbierto(false);
      }
      const inDesktopSearch = desktopSearchRef.current?.contains(target) ?? false;
      const inMobileSearch = mobileSearchRef.current?.contains(target) ?? false;
      if (!inDesktopSearch && !inMobileSearch) {
        setSearchFocused(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPerfilAbierto(false);
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const resultadosRapidos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return empleados
      .filter(
        (e) =>
          e.nombre.toLowerCase().includes(q) ||
          e.numero_empleado.toLowerCase().includes(q),
      )
      .slice(0, 5);
  }, [empleados, searchQuery]);

  const renderSearchDropdown = () => {
    if (!searchFocused || searchQuery.trim().length === 0 || isDashboardOrEmpleados) {
      return null;
    }
    return (
      <div
        role="listbox"
        aria-label="Coincidencias de empleados"
        className="absolute left-0 right-0 top-[calc(100%+6px)] z-40 rounded-[18px] border border-[#E2E8F0] bg-white p-2 shadow-sm"
      >
        {resultadosRapidos.length === 0 ? (
          <p className="px-3 py-2 text-xs text-[#64748B]">
            Sin coincidencias para "{searchQuery.trim()}".
          </p>
        ) : (
          <ul className="space-y-1">
            {resultadosRapidos.map((emp) => (
              <li key={emp.id}>
                <button
                  type="button"
                  onClick={() => {
                    setSearchFocused(false);
                    onSelectEmpleadoSearch(emp.nombre);
                  }}
                  className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm hover:bg-blue-50"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#0F172A]">{emp.nombre}</p>
                    <p className="font-mono text-xs text-[#64748B] tabular-nums">
                      {emp.numero_empleado}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-medium text-[#1D4ED8]">Ver</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-[#E2E8F0] bg-white print:hidden">
        <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8 min-[761px]:flex-wrap min-[761px]:py-3.5">
          {/* Título de pantalla */}
          <div className="flex min-w-0 flex-col justify-center">
            <span
              data-testid="mobile-header-brand"
              className="text-[11px] font-bold leading-none tracking-wide text-[#1D4ED8] min-[761px]:hidden"
            >
              {APP_NAME}
            </span>
            <h1 className="truncate text-[20px] font-bold leading-tight tracking-tight text-[#0F172A] min-[761px]:text-[26px]">
              {title}
            </h1>
          </div>

          {/* Controles en celular (<= 760px): Alertas con contador, Correcciones y Configuración (engranaje) */}
          <div
            data-testid="mobile-header-actions"
            className="flex shrink-0 items-center gap-1.5 min-[761px]:hidden"
          >
            <button
              type="button"
              onClick={onOpenAlertas}
              aria-label={
                alertasCount > 0 ? `Alertas (${alertasCount} pendientes)` : 'Alertas'
              }
              aria-current={isAlertasActive ? 'page' : undefined}
              title="Alertas"
              data-testid="mobile-header-alertas-btn"
              className={`relative inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[14px] border transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8] ${
                isAlertasActive
                  ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white shadow-sm'
                  : 'border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#3B82F6] hover:bg-blue-50/60 hover:text-[#1D4ED8]'
              }`}
            >
              <Bell
                className={`h-5 w-5 shrink-0 ${
                  isAlertasActive ? 'text-white' : 'text-[#0F172A]'
                }`}
                aria-hidden="true"
              />
              {alertasCount > 0 && (
                <span
                  data-testid="mobile-header-alertas-count"
                  aria-hidden="true"
                  className={`absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full px-1 text-[11px] font-bold tabular-nums ${
                    isAlertasActive
                      ? 'border border-[#1D4ED8] bg-white text-[#1D4ED8]'
                      : 'bg-[#1D4ED8] text-white'
                  }`}
                >
                  {alertasCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenCorrecciones}
              aria-label="Correcciones"
              aria-current={isCorreccionesActive ? 'page' : undefined}
              title="Correcciones"
              data-testid="mobile-header-correcciones-btn"
              className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[14px] border transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8] ${
                isCorreccionesActive
                  ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white shadow-sm'
                  : 'border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#3B82F6] hover:bg-blue-50/60 hover:text-[#1D4ED8]'
              }`}
            >
              <SlidersHorizontal
                className={`h-5 w-5 shrink-0 ${
                  isCorreccionesActive ? 'text-white' : 'text-[#0F172A]'
                }`}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={onOpenConfiguracion}
              aria-label="Configuración"
              aria-current={isConfiguracionActive ? 'page' : undefined}
              title="Configuración"
              data-testid="mobile-header-configuracion-btn"
              className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[14px] border transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8] ${
                isConfiguracionActive
                  ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white shadow-sm'
                  : 'border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#3B82F6] hover:bg-blue-50/60 hover:text-[#1D4ED8]'
              }`}
            >
              <Settings
                className={`h-5 w-5 shrink-0 ${
                  isConfiguracionActive ? 'text-white' : 'text-[#0F172A]'
                }`}
                aria-hidden="true"
              />
            </button>
          </div>

          {/* Controles en computadora y tableta (> 760px): Buscador, Reportes, Configuración (engranaje) y Avatar */}
          <div className="hidden w-full items-center justify-end gap-2.5 min-[761px]:flex min-[1100px]:w-auto lg:gap-3">
            <div
              ref={desktopSearchRef}
              className="relative min-w-0 flex-1 min-[1100px]:w-60 min-[1100px]:flex-none xl:w-72"
            >
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Buscar empleados"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder="Buscar empleado"
                className={`min-h-[44px] w-full rounded-[14px] border border-[#E2E8F0] bg-white py-2 pl-10 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 ${
                  searchQuery ? 'pr-9' : 'pr-3'
                }`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Limpiar búsqueda de empleados"
                  className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
              {renderSearchDropdown()}
            </div>

            {/* Acceso fijo a Reportes */}
            <button
              type="button"
              onClick={() => {
                setPerfilAbierto(false);
                onOpenReportes();
              }}
              aria-label="Reportes"
              aria-current={isReportesActive ? 'page' : undefined}
              title="Reportes"
              data-testid="header-reportes-btn"
              className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-2 rounded-[14px] border px-3.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8] ${
                isReportesActive
                  ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white shadow-sm'
                  : 'border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#3B82F6] hover:bg-blue-50/60 hover:text-[#1D4ED8]'
              }`}
            >
              <FileText
                className={`h-[18px] w-[18px] shrink-0 ${
                  isReportesActive ? 'text-white' : 'text-[#1D4ED8]'
                }`}
                aria-hidden="true"
              />
              <span className="whitespace-nowrap">Reportes</span>
            </button>

            {/* Acceso único a Configuración (engranaje) */}
            <button
              type="button"
              onClick={() => {
                setPerfilAbierto(false);
                onOpenConfiguracion();
              }}
              aria-label="Configuración"
              aria-current={isConfiguracionActive ? 'page' : undefined}
              title="Configuración"
              data-testid="header-configuracion-btn"
              className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[14px] border transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8] ${
                isConfiguracionActive
                  ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white shadow-sm'
                  : 'border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#3B82F6] hover:bg-blue-50/60 hover:text-[#1D4ED8]'
              }`}
            >
              <Settings
                className={`h-[19px] w-[19px] shrink-0 ${
                  isConfiguracionActive ? 'text-white' : 'text-[#0F172A]'
                }`}
                aria-hidden="true"
              />
            </button>

            {/* Avatar del administrador */}
            <div ref={perfilRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setPerfilAbierto((v) => !v)}
                aria-label="Perfil de administrador"
                aria-expanded={perfilAbierto}
                data-testid="header-avatar-btn"
                className="flex min-h-[44px] items-center gap-2 rounded-[14px] border border-[#E2E8F0] bg-white px-2 py-1.5 transition-colors hover:border-[#3B82F6] hover:bg-blue-50/50 focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
              >
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1D4ED8] text-xs font-bold text-white"
                >
                  {perfil.rol === 'superadministrador' ? 'SA' : 'RH'}
                </span>
                <span className="hidden pr-1 text-left text-xs leading-tight sm:block">
                  <span className="block font-semibold text-[#0F172A]">{perfil.nombre}</span>
                  <span className="block text-[11px] text-[#64748B]">
                    {formatRolAdminLabel(perfil.rol)}
                  </span>
                </span>
              </button>

              {perfilAbierto && (
                <div
                  role="menu"
                  aria-label="Opciones de cuenta"
                  className="absolute right-0 top-[calc(100%+8px)] z-40 w-64 rounded-[18px] border border-[#E2E8F0] bg-white p-3 shadow-sm"
                >
                  <div className="flex items-center gap-2.5 border-b border-[#E2E8F0] pb-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[#1D4ED8]">
                      <User className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#0F172A]">
                        {perfil.nombre}
                      </p>
                      <p className="truncate text-xs text-[#64748B]">{perfil.correo}</p>
                      <p className="truncate text-[11px] font-medium text-[#1D4ED8]">
                        {formatRolAdminLabel(perfil.rol)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setPerfilAbierto(false);
                      onLogout();
                    }}
                    className="mt-2 flex min-h-[44px] w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-[#0F172A] hover:bg-slate-100"
                  >
                    <LogOut className="h-4 w-4 text-[#64748B]" aria-hidden="true" />
                    <span>Cerrar sesión</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Buscador de empleados a todo el ancho debajo del encabezado en celular (<= 760px) */}
      <div
        data-testid="mobile-search-bar"
        className="border-b border-[#E2E8F0] bg-white px-4 py-2.5 min-[761px]:hidden print:hidden"
      >
        <div ref={mobileSearchRef} className="relative w-full">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Buscar empleados"
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => {
              onSearchChange(e.target.value);
              setSearchFocused(true);
            }}
            placeholder="Buscar empleado..."
            className={`min-h-[44px] w-full rounded-[14px] border border-[#E2E8F0] bg-white py-2 pl-10 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 ${
              searchQuery ? 'pr-9' : 'pr-3'
            }`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Limpiar búsqueda de empleados"
              className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          {renderSearchDropdown()}
        </div>
      </div>
    </>
  );
}
