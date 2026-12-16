import { useState } from 'react';
import { Clock, Eye, EyeOff } from 'lucide-react';
import { adminLogin } from '../../api';
import { APP_NAME } from '../../config/brand';
import { AlertMessage } from '../AlertMessage';

interface AdminLoginProps {
  onSuccess: () => void;
}

export function AdminLogin({ onSuccess }: AdminLoginProps) {
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setCargando(true);
    try {
      await adminLogin(correo, password);
      onSuccess();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'No fue posible iniciar sesión.',
      );
    } finally {
      setCargando(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-white px-4 py-10">
      <div className="w-full max-w-md rounded-[18px] border border-[#E2E8F0] bg-white p-6 sm:p-8">
        <div className="mb-6">
          <div className="mb-4 inline-flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-[#1D4ED8] text-white">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-lg font-bold tracking-tight text-[#0F172A]">
              {APP_NAME}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
            Acceso de Administración
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Ingresa tus credenciales para gestionar personal, sucursales y asistencia en {APP_NAME}.
          </p>
        </div>

        {error && (
          <div className="mb-5">
            <AlertMessage variant="error" message={error} onDismiss={() => setError(null)} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="admin-correo"
              className="block text-sm font-medium text-[#0F172A]"
            >
              Correo electrónico
            </label>
            <input
              id="admin-correo"
              type="email"
              required
              autoComplete="email"
              value={correo}
              onChange={(e) => setCorreo(e.target.value)}
              placeholder="admin@empresa.mx"
              className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-base text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-sm font-medium text-[#0F172A]"
            >
              Contraseña
            </label>
            <div className="relative mt-1.5">
              <input
                id="admin-password"
                type={mostrarPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Ingresa tu contraseña"
                className="min-h-[46px] w-full rounded-xl border border-[#CBD5E1] bg-white py-2.5 pl-3.5 pr-12 text-base text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
              <button
                type="button"
                onClick={() => setMostrarPassword((prev) => !prev)}
                aria-label={mostrarPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                aria-pressed={mostrarPassword}
                className="absolute right-0.5 top-1/2 flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-lg text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
              >
                {mostrarPassword ? (
                  <EyeOff className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Eye className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={cargando}
            className="mt-2 flex min-h-[48px] w-full items-center justify-center rounded-xl bg-[#1D4ED8] px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            {cargando ? 'Verificando...' : 'Entrar'}
          </button>
        </form>
      </div>
    </main>
  );
}
