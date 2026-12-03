import React, { useState } from 'react';
import {
  Accessibility,
  AlertTriangle,
  CheckCircle2,
  Megaphone,
  MessageSquarePlus,
  Navigation,
  TrainFront,
} from 'lucide-react';
import { useMetroStore } from '../context/MetroStoreContext';
import { ExitNavigator } from './ExitNavigator';
import { IncidentReporter } from './IncidentReporter';

export const CommuterView: React.FC = () => {
  const {
    activeStation,
    stations,
    setSelectedStationId,
    commuterTab,
    setCommuterTab,
    publishedCampaign,
    peakSurgeEnabled,
  } = useMetroStore();

  const [bannerLang, setBannerLang] = useState<'en' | 'mr'>('en');

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Live Published Safety Awareness Banner (Synced from Module 5) */}
      <div className="rounded-2xl bg-slate-900 dark:bg-slate-900 border border-slate-800 text-white p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-teal-600/20 border border-teal-500/30 flex items-center justify-center shrink-0 mt-0.5">
            <Megaphone className="w-5 h-5 text-teal-400" />
          </div>
          <div>
            <div className="text-xs font-mono text-teal-300">
              Live Station Safety Display · {publishedCampaign.stationName}
            </div>
            <div className="text-base font-semibold mt-0.5">
              {bannerLang === 'en'
                ? publishedCampaign.englishHeadline
                : publishedCampaign.marathiHeadline}
            </div>
            <p className="text-xs text-slate-300 mt-1 max-w-3xl leading-relaxed">
              {bannerLang === 'en' ? publishedCampaign.englishBody : publishedCampaign.marathiBody}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-800 rounded-lg self-start md:self-center shrink-0">
          <button
            type="button"
            onClick={() => setBannerLang('en')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
              bannerLang === 'en' ? 'bg-teal-600 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setBannerLang('mr')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
              bannerLang === 'mr' ? 'bg-teal-600 text-white' : 'text-slate-300 hover:text-white'
            }`}
          >
            मराठी
          </button>
        </div>
      </div>

      {/* Station Switcher & Quick Commuter Tab Strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <TrainFront className="w-4 h-4 text-teal-600" />
            <span>Current Station:</span>
          </div>
          <select
            value={activeStation.id}
            onChange={(e) => setSelectedStationId(e.target.value)}
            aria-label="Select current metro station"
            className="min-h-[44px] px-3 py-2 text-sm font-medium bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-600"
          >
            {stations.map((st) => (
              <option key={st.id} value={st.id}>
                {st.name} ({st.line})
              </option>
            ))}
          </select>
          <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            Next train in {activeStation.nextTrainMinutes} min · {activeStation.nextTrainDestination}
          </span>
        </div>

        {/* Commuter Navigation Tabs (44px+ touch targets) */}
        <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          <button
            type="button"
            onClick={() => setCommuterTab('navigate')}
            className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              commuterTab === 'navigate'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <Navigation className="w-4 h-4" />
            <span>Exit Finder</span>
          </button>

          <button
            type="button"
            onClick={() => setCommuterTab('report')}
            className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              commuterTab === 'report'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <MessageSquarePlus className="w-4 h-4" />
            <span>Report Issue</span>
          </button>

          <button
            type="button"
            onClick={() => setCommuterTab('advisories')}
            className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              commuterTab === 'advisories'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
            <span>Live Exits</span>
          </button>
        </div>
      </div>

      {/* Active Tab Content */}
      {commuterTab === 'navigate' && <ExitNavigator />}
      {commuterTab === 'report' && <IncidentReporter />}
      {commuterTab === 'advisories' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {activeStation.name} — Live Exit Gates & Crowd Comfort
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Real-time lift availability, temporary closures, and platform crowd guidance
              </p>
            </div>
            {peakSurgeEnabled && (
              <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                Peak Surge Advisory: Allow +3 mins at interchange escalators
              </span>
            )}
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {activeStation.exits.map((exit) => (
              <div
                key={exit.id}
                className="py-4 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    <span>
                      {exit.code} — {exit.name}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Landmarks: {exit.landmarks.join(' · ')}
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300">
                    {exit.roadSide}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs shrink-0">
                  <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300">
                    <Accessibility className="w-3.5 h-3.5 text-teal-600" />
                    {exit.hasLift ? 'Lift Available' : 'Stairs/Escalator'}
                  </span>
                  <span className="font-mono text-slate-600 dark:text-slate-400">
                    Crowd: {exit.crowdLevel}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      exit.status === 'Open'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {exit.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
