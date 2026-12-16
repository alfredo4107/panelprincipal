import { useEffect, useState } from 'react';
import { getAdminToken } from './api';
import { AdminLogin } from './components/admin/AdminLogin';
import { AdminPanel } from './components/admin/AdminPanel';
import { APP_NAME } from './config/brand';
import { parseSucursalDetailId } from './utils/sucursales';

export type AdminRoute =
  | '/admin'
  | '/admin/login'
  | '/admin/calendario'
  | '/admin/empleados'
  | '/admin/sucursales'
  | `/admin/sucursales/${number}`
  | '/admin/alertas'
  | '/admin/correcciones'
  | '/admin/reportes'
  | '/admin/configuracion';

function resolveRoute(pathname: string): AdminRoute {
  const loggedIn = Boolean(getAdminToken());
  if (pathname === '/admin/login' || pathname.startsWith('/admin/login/')) {
    return loggedIn ? '/admin' : '/admin/login';
  }
  if (!loggedIn) {
    return '/admin/login';
  }
  if (pathname === '/admin/calendario' || pathname.startsWith('/admin/calendario/')) {
    return '/admin/calendario';
  }
  if (pathname === '/admin/empleados' || pathname.startsWith('/admin/empleados/')) {
    return '/admin/empleados';
  }
  const sucursalDetailId = parseSucursalDetailId(pathname);
  if (sucursalDetailId !== null) {
    return `/admin/sucursales/${sucursalDetailId}`;
  }
  if (
    pathname === '/admin/sucursales' ||
    pathname.startsWith('/admin/sucursales/') ||
    pathname === '/admin/sitios' ||
    pathname.startsWith('/admin/sitios/')
  ) {
    return '/admin/sucursales';
  }
  if (pathname === '/admin/alertas' || pathname.startsWith('/admin/alertas/')) {
    return '/admin/alertas';
  }
  if (
    pathname === '/admin/correcciones' ||
    pathname.startsWith('/admin/correcciones/') ||
    pathname === '/admin/ajustes' ||
    pathname.startsWith('/admin/ajustes/')
  ) {
    return '/admin/correcciones';
  }
  if (pathname === '/admin/reportes' || pathname.startsWith('/admin/reportes/')) {
    return '/admin/reportes';
  }
  if (pathname === '/admin/configuracion' || pathname.startsWith('/admin/configuracion/')) {
    return '/admin/configuracion';
  }
  return '/admin';
}

export default function App() {
  const [route, setRoute] = useState<AdminRoute>(() => {
    const resolved = resolveRoute(window.location.pathname);
    if (window.location.pathname !== resolved) {
      window.history.replaceState(null, '', resolved);
    }
    return resolved;
  });

  useEffect(() => {
    const handlePopState = () => {
      const next = resolveRoute(window.location.pathname);
      if (window.location.pathname !== next) {
        window.history.replaceState(null, '', next);
      }
      setRoute(next);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    document.title = APP_NAME;
  }, [route]);

  const navigate = (target: AdminRoute) => {
    const resolved = resolveRoute(target);
    if (window.location.pathname !== resolved) {
      window.history.pushState(null, '', resolved);
    }
    setRoute(resolved);
  };

  return (
    <div className="min-h-screen bg-white text-[#0F172A] print:bg-white">
      {route === '/admin/login' ? (
        <AdminLogin onSuccess={() => navigate('/admin')} />
      ) : (
        <AdminPanel
          activeRoute={route}
          onNavigate={(target) => navigate(target)}
          onLogout={() => navigate('/admin/login')}
        />
      )}
    </div>
  );
}
