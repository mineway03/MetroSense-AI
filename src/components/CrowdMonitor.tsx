import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  TrendingUp,
  Users,
  Zap,
} from 'lucide-react';
import { useMetroStore } from '../context/MetroStoreContext';
import { DensityLevel, StationZone } from '../types';

function getDensityLevel(pct: number): DensityLevel {
  if (pct >= 88) return 'Critical';
  if (pct >= 72) return 'High';
  if (pct >= 50) return 'Moderate';
  return 'Low';
}

function getZoneSvgColors(level: DensityLevel, darkMode: boolean) {
  switch (level) {
    case 'Critical':
      return {
        fill: darkMode ? '#45121B' : '#FEF2F2',
        stroke: '#EF4444',
        text: darkMode ? '#FCA5A5' : '#B91C1C',
      };
    case 'High':
      return {
        fill: darkMode ? '#42280B' : '#FFFBEB',
        stroke: '#F59E0B',
        text: darkMode ? '#FCD34D' : '#B45309',
      };
    case 'Moderate':
      return {
        fill: darkMode ? '#0F3635' : '#F0FDFA',
        stroke: '#0D9488',
        text: darkMode ? '#5EEAD4' : '#0F766E',
      };
    case 'Low':
    default:
      return {
        fill: darkMode ? '#142921' : '#F0FDF4',
        stroke: '#16A34A',
        text: darkMode ? '#86EFAC' : '#15803D',
      };
  }
}

export const CrowdMonitor: React.FC = () => {
  const { activeStation, peakSurgeEnabled, setPeakSurgeEnabled, darkMode } = useMetroStore();
  const [selectedZoneId, setSelectedZoneId] = useState<string>(activeStation.zones[0].id);
  const [deployedActions, setDeployedActions] = useState<Record<string, boolean>>({});

  const selectedZone: StationZone =
    activeStation.zones.find((z) => z.id === selectedZoneId) || activeStation.zones[0];

  const getOccupancy = (zone: StationZone) =>
    peakSurgeEnabled ? zone.surgeOccupancyPct : zone.baseOccupancyPct;

  const selectedOccupancy = getOccupancy(selectedZone);
  const selectedLevel = getDensityLevel(selectedOccupancy);
  const selectedPassengers = Math.round((selectedOccupancy / 100) * selectedZone.capacity);

  const chartData = activeStation.forecast.map((pt) => ({
    horizon: pt.horizon,
    baseline: pt.baselinePassengers,
    predicted: peakSurgeEnabled ? pt.surgePassengers : pt.predictedPassengers,
    capacity: pt.thresholdCapacity,
  }));

  const toggleActionDeploy = (action: string) => {
    setDeployedActions((prev) => ({
      ...prev,
      [action]: !prev[action],
    }));
  };

  const peakPredicted = Math.max(...chartData.map((d) => d.predicted));
  const capacityLimit = chartData[0]?.capacity || 1800;

  return (
    <div className="space-y-6">
      {/* Control Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 text-balance">
            Station Crowd Density & 30-Minute Forecast
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            {activeStation.name} · {activeStation.line} · Click any zone on the schematic to inspect camera counts
          </p>
        </div>

        <button
          type="button"
          onClick={() => setPeakSurgeEnabled(!peakSurgeEnabled)}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            peakSurgeEnabled
              ? 'bg-red-600 text-white border-red-600 hover:bg-red-700'
              : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:border-teal-600 dark:hover:border-teal-500'
          }`}
        >
          <Zap className="w-4 h-4" />
          <span>{peakSurgeEnabled ? 'Reset to Normal Load' : 'Simulate Peak Surge'}</span>
        </button>
      </div>

      {/* Main 2-Column Operational Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Left 7 Cols: Interactive Station Zone Schematic */}
        <div className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Multi-Level Station Zone Heatmap
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Live vision headcount estimation across 6 concourse & platform zones
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 inline-block" /> Low &lt;50%
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-teal-600 inline-block" /> Moderate 50–71%
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block" /> High 72–87%
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-red-500 inline-block" /> Critical 88%+
              </span>
            </div>
          </div>

          {/* Interactive SVG Station Map */}
          <div className="w-full overflow-x-auto">
            <svg
              viewBox="0 0 820 236"
              className="w-full min-w-[600px] h-auto select-none"
              role="img"
              aria-label={`Interactive crowd heatmap for ${activeStation.name}`}
            >
              {/* Station Blueprint Grid Backdrop */}
              <rect
                x="4"
                y="4"
                width="812"
                height="228"
                rx="10"
                fill={darkMode ? '#0F172A' : '#F8FAFC'}
                stroke={darkMode ? '#1E293B' : '#E2E8F0'}
                strokeWidth="1.5"
              />
              {/* Track lines along left edge */}
              <line
                x1="14"
                y1="26"
                x2="250"
                y2="26"
                stroke={darkMode ? '#334155' : '#CBD5E1'}
                strokeWidth="3"
                strokeDasharray="8 6"
              />
              <line
                x1="14"
                y1="212"
                x2="250"
                y2="212"
                stroke={darkMode ? '#334155' : '#CBD5E1'}
                strokeWidth="3"
                strokeDasharray="8 6"
              />
              {/* Pedestrian Connector Corridors */}
              <line
                x1="244"
                y1="72"
                x2="268"
                y2="72"
                stroke={darkMode ? '#475569' : '#94A3B8'}
                strokeWidth="2"
              />
              <line
                x1="244"
                y1="164"
                x2="268"
                y2="164"
                stroke={darkMode ? '#475569' : '#94A3B8'}
                strokeWidth="2"
              />
              <line
                x1="452"
                y1="72"
                x2="476"
                y2="72"
                stroke={darkMode ? '#475569' : '#94A3B8'}
                strokeWidth="2"
              />
              <line
                x1="452"
                y1="164"
                x2="476"
                y2="164"
                stroke={darkMode ? '#475569' : '#94A3B8'}
                strokeWidth="2"
              />
              <line
                x1="626"
                y1="118"
                x2="650"
                y2="118"
                stroke={darkMode ? '#475569' : '#94A3B8'}
                strokeWidth="2"
              />

              {activeStation.zones.map((zone) => {
                const occ = getOccupancy(zone);
                const level = getDensityLevel(occ);
                const colors = getZoneSvgColors(level, darkMode);
                const isSelected = zone.id === selectedZone.id;
                const pax = Math.round((occ / 100) * zone.capacity);

                return (
                  <g
                    key={zone.id}
                    onClick={() => setSelectedZoneId(zone.id)}
                    className="cursor-pointer"
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedZoneId(zone.id);
                      }
                    }}
                  >
                    <rect
                      x={zone.x}
                      y={zone.y}
                      width={zone.w}
                      height={zone.h}
                      rx="8"
                      fill={colors.fill}
                      stroke={colors.stroke}
                      strokeWidth={isSelected ? 2.5 : 1.5}
                    />
                    {isSelected && (
                      <rect
                        x={zone.x - 3}
                        y={zone.y - 3}
                        width={zone.w + 6}
                        height={zone.h + 6}
                        rx="10"
                        fill="none"
                        stroke={darkMode ? '#F8FAFC' : '#0F172A'}
                        strokeWidth="1"
                        strokeDasharray="4 3"
                      />
                    )}
                    <text
                      x={zone.x + 12}
                      y={zone.y + 24}
                      fontSize="12"
                      fontWeight="600"
                      fill={darkMode ? '#F1F5F9' : '#0F172A'}
                    >
                      {zone.shortLabel}
                    </text>
                    <text
                      x={zone.x + 12}
                      y={zone.y + 42}
                      fontSize="10.5"
                      fill={darkMode ? '#94A3B8' : '#64748B'}
                    >
                      {zone.levelLabel}
                    </text>
                    <text
                      x={zone.x + 12}
                      y={zone.y + zone.h - 12}
                      fontSize="12.5"
                      fontWeight="700"
                      fontFamily="IBM Plex Mono, monospace"
                      fill={colors.text}
                    >
                      {occ}% · {level} ({pax})
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Selected Zone Readout Strip */}
          <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Selected Zone</div>
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5 truncate">
                {selectedZone.name}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Density Status</div>
              <div className="text-sm font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5 flex items-center gap-1.5">
                {selectedLevel === 'Critical' || selectedLevel === 'High' ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                ) : (
                  <Users className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                )}
                <span>
                  {selectedOccupancy}% · {selectedLevel}
                </span>
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Estimated Headcount</div>
              <div className="text-sm font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                {selectedPassengers} / {selectedZone.capacity} pax
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">Active Vision Feeds</div>
              <div className="text-sm font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                {selectedZone.sensorCount} cameras
              </div>
            </div>
          </div>
        </div>

        {/* Right 5 Cols: 5–30 Minute Forecast Chart */}
        <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  5–30 Minute Congestion Forecast
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Current baseline vs. ML-predicted passenger volume
                </p>
              </div>
              <div className="text-right font-mono tabular-nums">
                <div className="text-xs text-slate-500 dark:text-slate-400">Peak Horizon</div>
                <div
                  className={`text-sm font-semibold ${
                    peakPredicted > capacityLimit
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-teal-700 dark:text-teal-400'
                  }`}
                >
                  {peakPredicted.toLocaleString()} pax
                </div>
              </div>
            </div>

            <div className="h-[245px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="predictedFill" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="5%"
                        stopColor={peakSurgeEnabled ? '#EF4444' : '#0D9488'}
                        stopOpacity={0.28}
                      />
                      <stop
                        offset="95%"
                        stopColor={peakSurgeEnabled ? '#EF4444' : '#0D9488'}
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={darkMode ? '#1E293B' : '#E2E8F0'}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="horizon"
                    tick={{ fontSize: 11, fill: darkMode ? '#94A3B8' : '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: darkMode ? '#94A3B8' : '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: darkMode ? '#0F172A' : '#FFFFFF',
                      borderColor: darkMode ? '#334155' : '#E2E8F0',
                      borderRadius: '8px',
                      fontSize: '12px',
                      color: darkMode ? '#F1F5F9' : '#0F172A',
                    }}
                  />
                  <ReferenceLine
                    y={capacityLimit}
                    stroke="#F59E0B"
                    strokeDasharray="4 4"
                    label={{
                      value: 'Comfort Cap',
                      position: 'insideTopRight',
                      fill: '#F59E0B',
                      fontSize: 10,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="baseline"
                    name="Baseline Load"
                    stroke={darkMode ? '#64748B' : '#94A3B8'}
                    strokeWidth={1.75}
                    fill="none"
                  />
                  <Area
                    type="monotone"
                    dataKey="predicted"
                    name={peakSurgeEnabled ? 'Surge Prediction' : 'ML Forecast'}
                    stroke={peakSurgeEnabled ? '#EF4444' : '#0D9488'}
                    strokeWidth={2.5}
                    fill="url(#predictedFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-teal-600" />
              Train arrival cadence: every {activeStation.nextTrainMinutes + 3} mins
            </span>
            <span className="font-mono tabular-nums">Threshold: {capacityLimit} pax</span>
          </div>
        </div>
      </div>

      {/* Preventive Action Recommendations */}
      <div
        className={`rounded-xl border p-5 transition-colors ${
          peakSurgeEnabled
            ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800'
            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5">
            {peakSurgeEnabled ? (
              <ShieldAlert className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0" />
            ) : (
              <Activity className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
            )}
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {peakSurgeEnabled
                  ? 'Peak Surge Alert — AI Preventive Crowd Actions Triggered'
                  : 'Proactive Crowd-Management Recommendations'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {peakSurgeEnabled
                  ? 'Predicted interchange density exceeds 90% in +15m window. Dispatch station team immediately.'
                  : 'Standby recommendations generated from scheduled train arrivals and gate throughput.'}
              </p>
            </div>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {Object.values(deployedActions).filter(Boolean).length} / {activeStation.surgeActions.length} deployed
          </span>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {activeStation.surgeActions.map((action, idx) => {
            const isDeployed = Boolean(deployedActions[action]);
            return (
              <div
                key={idx}
                className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="text-sm text-slate-800 dark:text-slate-200">
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400 mr-2.5">
                    0{idx + 1}
                  </span>
                  {action}
                </div>
                <button
                  type="button"
                  onClick={() => toggleActionDeploy(action)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isDeployed
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:border-teal-600'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isDeployed ? 'Dispatched to Staff' : 'Authorize Action'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
