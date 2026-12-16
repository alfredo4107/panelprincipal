import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Coffee,
  LogOut,
  MinusCircle,
} from 'lucide-react';
import type { EstadoAjuste, EstadoAsistenciaDia } from '../types';
import { formatDiaEstadoLabel, formatEstadoAjuste } from '../utils/attendance';

export function DiaStatusIndicator({ estado }: { estado: EstadoAsistenciaDia }) {
  const label = formatDiaEstadoLabel(estado);

  switch (estado) {
    case 'presente':
      return (
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#15803D]">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </span>
      );
    case 'en_comida':
      return (
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#B45309]">
          <Coffee className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </span>
      );
    case 'salio':
      return (
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8]">
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </span>
      );
    case 'sin_registro':
      return (
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-700">
          <MinusCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </span>
      );
  }
}

export function AjusteStatusText({ estado }: { estado: EstadoAjuste }) {
  const label = formatEstadoAjuste(estado);

  switch (estado) {
    case 'autorizado':
      return (
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#15803D]">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </span>
      );
    case 'aceptado_empleado':
      return (
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1D4ED8]">
          <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </span>
      );
    case 'pendiente_empleado':
      return (
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#B45309]">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </span>
      );
    case 'rechazado_empleado':
      return (
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-red-700">
          <MinusCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{label}</span>
        </span>
      );
  }
}
