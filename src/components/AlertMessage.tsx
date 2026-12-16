import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

interface AlertMessageProps {
  variant: 'error' | 'success' | 'info';
  title?: string;
  message: string;
  onDismiss?: () => void;
}

export function AlertMessage({ variant, title, message, onDismiss }: AlertMessageProps) {
  const styles =
    variant === 'error'
      ? 'border-red-300 bg-red-50 text-red-900'
      : variant === 'success'
        ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
        : 'border-blue-200 bg-blue-50 text-[#0F172A]';

  const iconColor =
    variant === 'error'
      ? 'text-red-700'
      : variant === 'success'
        ? 'text-emerald-700'
        : 'text-[#1D4ED8]';

  const defaultTitle =
    variant === 'error' ? 'Error' : variant === 'success' ? 'Operación exitosa' : 'Aviso';

  const Icon =
    variant === 'error' ? AlertCircle : variant === 'success' ? CheckCircle2 : Info;

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex items-start justify-between gap-3 rounded-[18px] border px-4 py-3.5 text-sm ${styles}`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${iconColor}`} aria-hidden="true" />
        <div className="min-w-0">
          <span className="font-semibold">{title || defaultTitle}: </span>
          <span className="break-words">{message}</span>
        </div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Cerrar mensaje"
          className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl p-1 hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-[#1D4ED8] sm:min-h-[36px] sm:min-w-[36px]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
