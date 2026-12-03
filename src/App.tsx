import React from 'react';
import {
  Activity,
  AlertTriangle,
  Camera,
  ClipboardList,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  TrainFront,
} from 'lucide-react';
import { MetroStoreProvider, useMetroStore } from './context/MetroStoreContext';
import { CrowdMonitor } from './components/CrowdMonitor';
import { InfraVision } from './components/InfraVision';
import { IncidentQueue } from './components/IncidentQueue';
import { AwarenessStudio } from './components/AwarenessStudio';
import { CommuterView } from './components/CommuterView';
import { OperatorTab } from './types';

const MetroSenseWorkspace: React.FC = () => {
  const {
    viewMode,
    setViewMode,
    operatorTab,
    setOperatorTab,
    commuterTab,
    setCommuterTab,
    stations,
    activeStation,
    setSelectedStationId,
    peakSurgeEnabled,
    darkMode,
    toggleDarkMode,
    infraAlerts,
    incidents,
    resetDemoData,
  } = useMetroStore();

  const avgCrowdPct = Math.round(
    activeStation.zones.reduce(
      (acc, z) => acc + (peakSurgeEnabled ? z.surgeOccupancyPct : z.baseOccupancyPct),
      0
    ) / activeStation.zones.length
  );

  const pendingInfraCount = infraAlerts.filter(
    (a) => a.status === 'Pending Verification'
  ).length;
  const openIncidentCount = incidents.filter((i) => i.status !== 'Resolved').length;

  const operatorNavItems: Array<{ id: OperatorTab; label: string; icon: React.ReactNode }> = [
    { id: 'crowd', label: 'Crowd Monitor', icon: <Activity className="w-4 h-4" /> },
    { id: 'vision', label: 'Infra Vision', icon: <Camera className="w-4 h-4" /> },
    { id: 'incidents', label: 'Incident Queue', icon: <ClipboardList className="w-4 h-4" /> },
    { id: 'awareness', label: 'Safety Studio', icon: <Sparkles className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => e.preventDefault()}
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 font-display"
          >
            MetroSense AI
          </a>

          {/* Zone 2: Concise Single-Line Text Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            {viewMode === 'operator' ? (
              operatorNavItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setOperatorTab(item.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    operatorTab === item.id
                      ? 'border-teal-600 text-slate-900 dark:text-white'
                      : 'border-transparent hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setCommuterTab('navigate')}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    commuterTab === 'navigate'
                      ? 'border-teal-600 text-slate-900 dark:text-white'
                      : 'border-transparent hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Exit Finder
                </button>
                <button
                  type="button"
                  onClick={() => setCommuterTab('report')}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    commuterTab === 'report'
                      ? 'border-teal-600 text-slate-900 dark:text-white'
                      : 'border-transparent hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Report Issue
                </button>
                <button
                  type="button"
                  onClick={() => setCommuterTab('advisories')}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    commuterTab === 'advisories'
                      ? 'border-teal-600 text-slate-900 dark:text-white'
                      : 'border-transparent hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Live Exits
                </button>
              </>
            )}
          </nav>

          {/* Zone 3: Single Primary Dual-Mode Switcher Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'operator' ? 'commuter' : 'operator')}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-teal-600 text-white hover:bg-slate-800 dark:hover:bg-teal-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {viewMode === 'operator' ? 'Switch to Commuter App' : 'Switch to Operations Center'}
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Control Toolbar */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
            <span className="font-medium text-slate-900 dark:text-slate-200">
              {viewMode === 'operator'
                ? '1. Station Operations Control Center'
                : '2. Commuter Companion App'}
            </span>
            <span aria-hidden="true">·</span>
            <span>Pune Metro Network</span>
            <span aria-hidden="true">·</span>
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-md">
              <button
                type="button"
                onClick={() => setViewMode('operator')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'operator'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Operations View
              </button>
              <button
                type="button"
                onClick={() => setViewMode('commuter')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  viewMode === 'commuter'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Commuter View
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {viewMode === 'operator' && (
              <select
                value={activeStation.id}
                onChange={(e) => setSelectedStationId(e.target.value)}
                aria-label="Active Pune Metro Station"
                className="px-3 py-1.5 text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-600"
              >
                {stations.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={resetDemoData}
              title="Reset station seed data"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset Demo</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
        {viewMode === 'operator' ? (
          <>
            {/* Top Operational KPI Ribbon */}
            <section
              aria-label="Station key performance indicators"
              className="grid grid-cols-2 lg:grid-cols-5 gap-4"
            >
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                <div className="text-xs text-slate-500 dark:text-slate-400">Active Station</div>
                <div className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-1 truncate">
                  {activeStation.name}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
                  {activeStation.line}
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                <div className="text-xs text-slate-500 dark:text-slate-400">Overall Crowd Load</div>
                <div
                  className={`text-2xl font-bold font-mono tabular-nums mt-1 ${
                    avgCrowdPct >= 80
                      ? 'text-red-600 dark:text-red-400'
                      : avgCrowdPct >= 65
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-teal-700 dark:text-teal-400'
                  }`}
                >
                  {avgCrowdPct}%
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {peakSurgeEnabled ? 'Surge simulation active' : 'Normal headway flow'}
                </div>
              </div>

              <div
                onClick={() => setOperatorTab('vision')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setOperatorTab('vision');
                }}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 hover:border-teal-600 transition-colors cursor-pointer"
              >
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Pending Infra Alerts
                </div>
                <div className="text-2xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-1 flex items-center gap-2">
                  <span>{pendingInfraCount}</span>
                  {pendingInfraCount > 0 && <AlertTriangle className="w-4 h-4" />}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Awaiting staff verification
                </div>
              </div>

              <div
                onClick={() => setOperatorTab('incidents')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setOperatorTab('incidents');
                }}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 hover:border-teal-600 transition-colors cursor-pointer"
              >
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Open Incident Tickets
                </div>
                <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
                  {openIncidentCount}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Synced with Commuter App
                </div>
              </div>

              <div className="col-span-2 lg:col-span-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                <div className="text-xs text-slate-500 dark:text-slate-400">Next Train Arrival</div>
                <div className="text-2xl font-bold font-mono tabular-nums text-teal-700 dark:text-teal-400 mt-1 flex items-center gap-2">
                  <span>{activeStation.nextTrainMinutes} min</span>
                  <TrainFront className="w-4 h-4" />
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
                  {activeStation.nextTrainDestination}
                </div>
              </div>
            </section>

            {/* Mobile Module Switcher */}
            <div className="flex md:hidden items-center gap-1.5 overflow-x-auto pb-1">
              {operatorNavItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setOperatorTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border whitespace-nowrap shrink-0 cursor-pointer ${
                    operatorTab === item.id
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>

            {/* Active Operator Module */}
            {operatorTab === 'crowd' && <CrowdMonitor />}
            {operatorTab === 'vision' && <InfraVision />}
            {operatorTab === 'incidents' && <IncidentQueue />}
            {operatorTab === 'awareness' && <AwarenessStudio />}
          </>
        ) : (
          <CommuterView />
        )}
      </main>
    </div>
  );
};

export default function App() {
  return (
    <MetroStoreProvider>
      <MetroSenseWorkspace />
    </MetroStoreProvider>
  );
}
