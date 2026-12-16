import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { PeriodoGrafica, PuntoGraficaSemanal } from '../../utils/dashboard';

interface WeeklyAttendanceChartProps {
  periodo: PeriodoGrafica;
  onPeriodoChange: (periodo: PeriodoGrafica) => void;
  datos: PuntoGraficaSemanal[];
}

const PERIODO_OPCIONES: Array<{ value: PeriodoGrafica; label: string }> = [
  { value: 'esta_semana', label: 'Esta semana' },
  { value: 'semana_pasada', label: 'Semana pasada' },
  { value: 'este_mes', label: 'Este mes' },
];

export function WeeklyAttendanceChart({
  periodo,
  onPeriodoChange,
  datos,
}: WeeklyAttendanceChartProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const width = 520;
  const height = 248;
  const padTop = 18;
  const padRight = 22;
  const padBottom = 36;
  const padLeft = 36;

  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const maxY = 16;
  const yTicks = [0, 4, 8, 12, 16];

  const getX = (idx: number) => {
    if (datos.length <= 1) return padLeft + innerW / 2;
    return padLeft + (idx / (datos.length - 1)) * innerW;
  };

  const getY = (val: number) => {
    const clamped = Math.max(0, Math.min(maxY, val));
    return padTop + innerH - (clamped / maxY) * innerH;
  };

  const buildPolyline = (getter: (d: PuntoGraficaSemanal) => number) =>
    datos.map((d, i) => `${getX(i).toFixed(1)},${getY(getter(d)).toFixed(1)}`).join(' ');

  const buildAreaPath = (getter: (d: PuntoGraficaSemanal) => number) => {
    if (datos.length === 0) return '';
    const linePts = datos
      .map((d, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(getter(d)).toFixed(1)}`)
      .join(' ');
    const lastX = getX(datos.length - 1).toFixed(1);
    const firstX = getX(0).toFixed(1);
    const baseY = (padTop + innerH).toFixed(1);
    return `${linePts} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;
  };

  const activeIdx =
    selectedIndex !== null && selectedIndex < datos.length
      ? selectedIndex
      : datos.length - 1;
  const puntoActivo = datos[activeIdx];

  return (
    <section
      aria-labelledby="grafica-semanal-titulo"
      className="flex h-full flex-col justify-between rounded-[18px] border border-[#E2E8F0] bg-white p-5 sm:p-6"
    >
      <div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="grafica-semanal-titulo"
              className="text-lg font-bold tracking-tight text-[#0F172A]"
            >
              Asistencia semanal
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Tendencia de presentes, retardos y faltas del periodo seleccionado.
            </p>
          </div>

          <div className="relative shrink-0">
            <label htmlFor="periodo-grafica" className="sr-only">
              Seleccionar periodo de la gráfica
            </label>
            <select
              id="periodo-grafica"
              value={periodo}
              onChange={(e) => {
                setSelectedIndex(null);
                onPeriodoChange(e.target.value as PeriodoGrafica);
              }}
              className="min-h-[44px] w-full appearance-none rounded-xl border border-[#CBD5E1] bg-white pl-3.5 pr-9 py-2 text-sm font-medium text-[#0F172A] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20 sm:w-auto"
            >
              {PERIODO_OPCIONES.map((op) => (
                <option key={op.value} value={op.value}>
                  {op.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Leyenda con línea y texto */}
        <div
          aria-label="Leyenda de la gráfica"
          className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#0F172A]"
        >
          <span className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block h-[3px] w-5 rounded-full bg-[#1D4ED8]"
            />
            <span>Presentes</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block h-[3px] w-5 rounded-full bg-[#0EA5E9]"
            />
            <span>Retardos</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block w-5 border-t-[3px] border-dashed border-[#DC2626]"
            />
            <span>Faltas</span>
          </span>
        </div>

        {/* Gráfica SVG responsiva */}
        <div className="mt-4 w-full">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={`Gráfica de asistencia semanal para ${
              PERIODO_OPCIONES.find((p) => p.value === periodo)?.label ?? ''
            }`}
            className="h-auto w-full overflow-visible"
          >
            <defs>
              <linearGradient id="presentesAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1D4ED8" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Líneas de cuadrícula horizontales */}
            {yTicks.map((tick) => {
              const y = getY(tick);
              return (
                <g key={tick}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke="#E2E8F0"
                    strokeWidth="1"
                  />
                  <text
                    x={padLeft - 10}
                    y={y + 4}
                    textAnchor="end"
                    fill="#64748B"
                    fontSize="12.5"
                    className="tabular-nums"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Guía vertical del punto activo */}
            {puntoActivo && (
              <line
                x1={getX(activeIdx)}
                y1={padTop}
                x2={getX(activeIdx)}
                y2={padTop + innerH}
                stroke="#CBD5E1"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
            )}

            {/* Área suave bajo Presentes */}
            <path d={buildAreaPath((d) => d.presentes)} fill="url(#presentesAreaGrad)" />

            {/* Serie 1: Presentes en azul (#1D4ED8) */}
            <polyline
              fill="none"
              stroke="#1D4ED8"
              strokeWidth="3"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={buildPolyline((d) => d.presentes)}
            />

            {/* Serie 2: Retardos en celeste (#0EA5E9) */}
            <polyline
              fill="none"
              stroke="#0EA5E9"
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={buildPolyline((d) => d.retardos)}
            />

            {/* Serie 3: Faltas en rojo punteado (#DC2626) */}
            <polyline
              fill="none"
              stroke="#DC2626"
              strokeWidth="2.5"
              strokeDasharray="6 4"
              strokeLinejoin="round"
              strokeLinecap="round"
              points={buildPolyline((d) => d.faltas)}
            />

            {/* Nodos y zonas interactivas por punto */}
            {datos.map((d, i) => {
              const cx = getX(i);
              const isFocused = i === activeIdx;
              return (
                <g
                  key={d.etiqueta}
                  onMouseEnter={() => setSelectedIndex(i)}
                  onClick={() => setSelectedIndex(i)}
                  className="cursor-pointer"
                >
                  <rect
                    x={cx - 26}
                    y={padTop}
                    width={52}
                    height={innerH + 28}
                    fill="transparent"
                  />
                  {/* Punto Presentes */}
                  <circle
                    cx={cx}
                    cy={getY(d.presentes)}
                    r={isFocused ? 5.5 : 4}
                    fill="#FFFFFF"
                    stroke="#1D4ED8"
                    strokeWidth={isFocused ? 3 : 2.5}
                  />
                  {/* Punto Retardos */}
                  <circle
                    cx={cx}
                    cy={getY(d.retardos)}
                    r={isFocused ? 5 : 3.5}
                    fill="#FFFFFF"
                    stroke="#0EA5E9"
                    strokeWidth={isFocused ? 2.8 : 2.2}
                  />
                  {/* Marcador Faltas (cuadrado rotado para distinguir forma además de color) */}
                  <rect
                    x={cx - (isFocused ? 4 : 3)}
                    y={getY(d.faltas) - (isFocused ? 4 : 3)}
                    width={isFocused ? 8 : 6}
                    height={isFocused ? 8 : 6}
                    fill="#FFFFFF"
                    stroke="#DC2626"
                    strokeWidth="2.2"
                  />
                  {/* Etiqueta eje X */}
                  <text
                    x={cx}
                    y={height - 8}
                    textAnchor="middle"
                    fill={isFocused ? '#0F172A' : '#64748B'}
                    fontWeight={isFocused ? '700' : '500'}
                    fontSize="13.5"
                  >
                    {d.etiqueta}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Detalle numérico accesible del punto seleccionado */}
      {puntoActivo && (
        <div
          aria-live="polite"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-3.5 text-xs"
        >
          <span className="font-semibold text-[#0F172A]">
            Detalle de {puntoActivo.etiqueta}:
          </span>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 tabular-nums">
            <span className="font-medium text-[#1D4ED8]">
              Presentes: <strong className="font-mono">{puntoActivo.presentes}</strong>
            </span>
            <span className="font-medium text-[#0284C7]">
              Retardos: <strong className="font-mono">{puntoActivo.retardos}</strong>
            </span>
            <span className="font-medium text-[#DC2626]">
              Faltas: <strong className="font-mono">{puntoActivo.faltas}</strong>
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
