import React, { useState } from 'react';
import { TrendingUp, Scale } from 'lucide-react';
import { formatDate } from '../lib/formatters';

export default function WeightEvolutionChart({ consultas = [], pesoInicial = null }) {
  const [hoveredPoint, setHoveredPoint] = useState(null);

  // Build sorted data points (chronological: oldest to newest for evolution graph)
  const dataPoints = [];

  if (pesoInicial && parseFloat(pesoInicial) > 0) {
    // If we have initial weight without a consultation, we can include it as reference
    // But let's mainly build from consultations
  }

  // Filter consultations with valid weight and sort ascending by date
  const validConsultas = consultas
    .filter((c) => c.peso && parseFloat(c.peso) > 0 && c.data_consulta)
    .sort((a, b) => new Date(a.data_consulta) - new Date(b.data_consulta));

  if (validConsultas.length === 0) {
    return (
      <div className="weight-chart-container empty">
        <div className="weight-chart-header">
          <div className="weight-chart-title">
            <Scale size={18} className="chart-icon" />
            <span>Evolução do Peso</span>
          </div>
        </div>
        <div className="chart-empty-state">
          <TrendingUp size={36} color="var(--neutral-400)" />
          <p className="chart-empty-title">Nenhuma consulta registrada ainda</p>
          <p className="chart-empty-sub">
            Registre consultas para visualizar o gráfico de evolução de peso do paciente ao longo do tempo.
          </p>
        </div>
      </div>
    );
  }

  // Calculate coordinates for SVG chart
  const weights = validConsultas.map((c) => parseFloat(c.peso));
  const minWeight = Math.floor(Math.min(...weights) - 2);
  const maxWeight = Math.ceil(Math.max(...weights) + 2);
  const weightRange = maxWeight - minWeight || 1;

  const width = 640;
  const height = 240;
  const paddingX = 45;
  const paddingY = 35;
  const chartWidth = width - paddingX * 2;
  const chartHeight = height - paddingY * 2;

  const points = validConsultas.map((c, index) => {
    const x =
      validConsultas.length === 1
        ? width / 2
        : paddingX + (index / (validConsultas.length - 1)) * chartWidth;
    const y =
      paddingY + chartHeight - ((parseFloat(c.peso) - minWeight) / weightRange) * chartHeight;
    return {
      x,
      y,
      peso: parseFloat(c.peso),
      data: c.data_consulta,
      consulta: c,
    };
  });

  const pathD =
    points.length === 1
      ? `M ${points[0].x - 40} ${points[0].y} L ${points[0].x + 40} ${points[0].y}`
      : points.reduce(
          (acc, pt, i) => (i === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`),
          ''
        );

  const areaD =
    points.length === 1
      ? `M ${points[0].x - 40} ${paddingY + chartHeight} L ${points[0].x - 40} ${points[0].y} L ${points[0].x + 40} ${points[0].y} L ${points[0].x + 40} ${paddingY + chartHeight} Z`
      : `${pathD} L ${points[points.length - 1].x} ${paddingY + chartHeight} L ${points[0].x} ${paddingY + chartHeight} Z`;

  const formatDateLabel = (dVal) => {
    if (!dVal) return '';
    try {
      if (dVal instanceof Date && !isNaN(dVal.getTime())) {
        const d = String(dVal.getUTCDate()).padStart(2, '0');
        const m = String(dVal.getUTCMonth() + 1).padStart(2, '0');
        return `${d}/${m}`;
      }
      const str = String(dVal).trim();
      const datePart = str.split('T')[0];
      const parts = datePart.split('-');
      if (parts.length === 3) {
        return `${parts[2]}/${parts[1]}`;
      }
      return str;
    } catch {
      return '';
    }
  };

  const initialP = weights[0];
  const latestP = weights[weights.length - 1];
  const weightDiff = (latestP - initialP).toFixed(1);

  return (
    <div className="weight-chart-container">
      <div className="weight-chart-header">
        <div className="weight-chart-title">
          <div className="chart-icon-box">
            <TrendingUp size={18} />
          </div>
          <div>
            <h3>Evolução do Peso</h3>
            <span className="chart-subtitle">Histórico de pesagem ao longo das consultas</span>
          </div>
        </div>

        <div className="weight-chart-stats">
          <div className="chart-stat-item">
            <span className="stat-label">Atual</span>
            <span className="stat-val primary">{latestP} kg</span>
          </div>
          {validConsultas.length > 1 && (
            <div className="chart-stat-item">
              <span className="stat-label">Variação Total</span>
              <span
                className={`stat-val ${parseFloat(weightDiff) <= 0 ? 'success' : 'warning'}`}
              >
                {parseFloat(weightDiff) > 0 ? `+${weightDiff}` : weightDiff} kg
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="chart-svg-wrapper">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="chart-svg"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--primary-500)" stopOpacity="0.35" />
              <stop offset="100%" stopColor="var(--primary-500)" stopOpacity="0.0" />
            </linearGradient>
            <filter id="dotShadow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#15803d" floodOpacity="0.3" />
            </filter>
          </defs>

          {/* Grid lines horizontal */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
            const gridY = paddingY + chartHeight * ratio;
            const gridVal = (maxWeight - ratio * weightRange).toFixed(0);
            return (
              <g key={idx} className="chart-grid-line">
                <line
                  x1={paddingX}
                  y1={gridY}
                  x2={width - paddingX}
                  y2={gridY}
                  stroke="var(--neutral-200)"
                  strokeDasharray="4 4"
                  strokeWidth="1"
                />
                <text
                  x={paddingX - 8}
                  y={gridY + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill="var(--neutral-400)"
                  fontWeight="600"
                >
                  {gridVal} kg
                </text>
              </g>
            );
          })}

          {/* Area Fill */}
          <path d={areaD} fill="url(#weightAreaGrad)" />

          {/* Main Line */}
          <path
            d={pathD}
            fill="none"
            stroke="var(--primary-600)"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Data Points */}
          {points.map((pt, idx) => {
            const isHovered = hoveredPoint?.consulta?.id === pt.consulta?.id;
            return (
              <g
                key={idx}
                onMouseEnter={() => setHoveredPoint(pt)}
                onMouseLeave={() => setHoveredPoint(null)}
                style={{ cursor: 'pointer' }}
              >
                {/* Date label under the point */}
                <text
                  x={pt.x}
                  y={height - 8}
                  textAnchor="middle"
                  fontSize="11"
                  fill="var(--neutral-500)"
                  fontWeight="600"
                >
                  {formatDateLabel(pt.data)}
                </text>

                {/* Visible Circle */}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isHovered ? 7 : 5}
                  fill="#ffffff"
                  stroke="var(--primary-600)"
                  strokeWidth={isHovered ? 3.5 : 2.5}
                  filter="url(#dotShadow)"
                  style={{ transition: 'all 0.2s ease' }}
                />

                {/* Weight value above the point */}
                <text
                  x={pt.x}
                  y={pt.y - 12}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="700"
                  fill={isHovered ? 'var(--primary-700)' : 'var(--neutral-700)'}
                >
                  {pt.peso} kg
                </text>
              </g>
            );
          })}
        </svg>

        {hoveredPoint && (
          <div
            className="chart-tooltip-floating"
            style={{
              left: `${(hoveredPoint.x / width) * 100}%`,
              top: `${(hoveredPoint.y / height) * 100}%`,
            }}
          >
            <strong>{hoveredPoint.peso} kg</strong>
            <span>{formatDate(hoveredPoint.data)}</span>
          </div>
        )}
      </div>
    </div>
  );
}
