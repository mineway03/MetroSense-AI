import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Film,
  Loader2,
  MonitorPlay,
  Sparkles,
  Tv,
} from 'lucide-react';
import { useMetroStore } from '../context/MetroStoreContext';
import { AwarenessCampaign } from '../types';

const FOCUS_TOPICS = [
  'Safe Escalator Usage & Handrail Etiquette',
  'Calm Train-Door Boarding (No Rushing)',
  'Balanced Platform Spacing & Yellow Line Safety',
  'Keeping Emergency & Tactile Pathways Clear',
];

export const AwarenessStudio: React.FC = () => {
  const {
    activeStation,
    infraAlerts,
    incidents,
    campaigns,
    publishedCampaignId,
    addCampaign,
    publishCampaign,
  } = useMetroStore();

  const [selectedCampaignId, setSelectedCampaignId] = useState<string>(campaigns[0]?.id || '');
  const [focusTopic, setFocusTopic] = useState<string>(FOCUS_TOPICS[0]);
  const [previewLang, setPreviewLang] = useState<'en' | 'mr' | 'hi'>('en');
  const [generating, setGenerating] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const activeCampaign: AwarenessCampaign =
    campaigns.find((c) => c.id === selectedCampaignId) || campaigns[0];

  const verifiedAlertsCount = infraAlerts.filter(
    (a) => a.status === 'Verified & Dispatched'
  ).length;
  const escalatorCount =
    infraAlerts.filter((a) => a.category.toLowerCase().includes('escalator')).length +
    incidents.filter((i) => i.issueType.toLowerCase().includes('escalator')).length;
  const crowdAndDoorCount =
    incidents.filter((i) => i.issueType.toLowerCase().includes('crowd')).length + 2;

  const recurringSummary = `${escalatorCount} escalator safety events, ${crowdAndDoorCount} platform boarding rush incidents, and ${verifiedAlertsCount} verified infrastructure maintenance logs recorded across Pune Metro stations.`;

  const handleGenerateCampaign = async () => {
    setGenerating(true);
    setApiError(null);
    try {
      const res = await fetch('/api/awareness/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stationName: activeStation.name,
          recurringSummary,
          focusTopic,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate awareness campaign');
      }

      const fresh: AwarenessCampaign = {
        id: `CMP-${102 + campaigns.length}`,
        stationName: activeStation.name,
        campaignTitle: data.campaignTitle || focusTopic,
        targetBehavior: data.targetBehavior || focusTopic,
        englishHeadline: data.englishHeadline || '',
        englishBody: data.englishBody || '',
        marathiHeadline: data.marathiHeadline || '',
        marathiBody: data.marathiBody || '',
        hindiHeadline: data.hindiHeadline || '',
        hindiBody: data.hindiBody || '',
        videoScript15s: data.videoScript15s || '',
        storyboard: Array.isArray(data.storyboard) ? data.storyboard : [],
        createdAt: 'Generated just now · Draft',
        status: 'Draft',
      };

      addCampaign(fresh);
      setSelectedCampaignId(fresh.id);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to generate awareness content');
    } finally {
      setGenerating(false);
    }
  };

  const getSignageContent = () => {
    if (previewLang === 'mr') {
      return {
        headline: activeCampaign.marathiHeadline,
        body: activeCampaign.marathiBody,
        langLabel: 'मराठी · Pune Metro Display',
      };
    }
    if (previewLang === 'hi') {
      return {
        headline: activeCampaign.hindiHeadline,
        body: activeCampaign.hindiBody,
        langLabel: 'हिन्दी · Pune Metro Display',
      };
    }
    return {
      headline: activeCampaign.englishHeadline,
      body: activeCampaign.englishBody,
      langLabel: 'English · Pune Metro Display',
    };
  };

  const signage = getSignageContent();
  const isPublished = activeCampaign.id === publishedCampaignId;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 text-balance">
            AI Safety Awareness & Educational Content Studio
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Converts verified station incidents into positive, multilingual train signage and 15-second animated storyboards
          </p>
        </div>

        <button
          type="button"
          disabled={generating}
          onClick={handleGenerateCampaign}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-teal-600 text-white hover:bg-teal-700 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {generating ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4" />
          )}
          <span>{generating ? 'Generating with Gemini...' : 'Generate Awareness Campaign'}</span>
        </button>
      </div>

      {apiError && (
        <div className="p-4 rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 flex items-start gap-3 text-sm text-red-800 dark:text-red-200">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{apiError}</span>
        </div>
      )}

      {/* Incident-to-Content Pipeline Strip */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-medium text-teal-700 dark:text-teal-400">
            Incident-to-Content Pipeline Signal
          </div>
          <p className="text-sm text-slate-800 dark:text-slate-200">{recurringSummary}</p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <label htmlFor="focus-topic" className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
            Campaign Theme
          </label>
          <select
            id="focus-topic"
            value={focusTopic}
            onChange={(e) => setFocusTopic(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-teal-600"
          >
            {FOCUS_TOPICS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Studio Split: Live Digital Signage Mockup + Script/Storyboard */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left 6 Cols: Live Digital Metro Screen Preview & Approval */}
        <div className="xl:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Tv className="w-4 h-4 text-teal-600" />
                <span>Platform & In-Train Digital Screen Mockup</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {activeCampaign.campaignTitle} · {activeCampaign.createdAt}
              </p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(
                [
                  { id: 'en', label: 'English' },
                  { id: 'mr', label: 'मराठी' },
                  { id: 'hi', label: 'हिन्दी' },
                ] as const
              ).map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => setPreviewLang(lang.id)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    previewLang === lang.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>

          {/* Physical Metro Digital Display Bezel */}
          <div className="rounded-xl bg-slate-950 p-3 border-4 border-slate-800">
            <div className="rounded-lg bg-gradient-to-br from-slate-900 via-slate-900 to-teal-950 p-6 min-h-[230px] flex flex-col justify-between text-white">
              <div className="flex items-center justify-between text-xs text-teal-300 font-mono">
                <span>PUNE METRO · {activeCampaign.stationName}</span>
                <span>{signage.langLabel}</span>
              </div>

              <div className="my-5 space-y-2.5">
                <h4 className="text-xl sm:text-2xl font-semibold leading-snug text-white text-balance">
                  {signage.headline}
                </h4>
                <p className="text-sm text-slate-200 leading-relaxed max-w-xl">{signage.body}</p>
              </div>

              <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-slate-300">
                <span>MetroSense Public Safety Initiative</span>
                <span className="font-mono tabular-nums">Next Train · {activeStation.nextTrainMinutes} min</span>
              </div>
            </div>
          </div>

          {/* Approval Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs text-slate-600 dark:text-slate-400">
              {isPublished
                ? 'Active on Commuter Companion Safety Banner & Station Displays'
                : 'Draft ready for human editorial review'}
            </div>

            <button
              type="button"
              onClick={() => publishCampaign(activeCampaign.id)}
              disabled={isPublished}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-teal-600 text-white hover:bg-slate-800 dark:hover:bg-teal-700 disabled:bg-emerald-600 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                {isPublished ? 'Published to Station Screens' : 'Approve & Publish to Station Screens'}
              </span>
            </button>
          </div>

          {campaigns.length > 1 && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                Saved Campaigns
              </div>
              <div className="flex flex-wrap gap-2">
                {campaigns.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCampaignId(c.id)}
                    className={`px-3 py-1.5 text-xs rounded-md border transition-colors cursor-pointer ${
                      c.id === activeCampaign.id
                        ? 'bg-teal-50 dark:bg-teal-950/40 border-teal-600 text-teal-800 dark:text-teal-300 font-medium'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {c.campaignTitle}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right 6 Cols: 15-Second Video Script & 4-Panel Storyboard */}
        <div className="xl:col-span-6 space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center gap-2 mb-3">
              <Film className="w-4 h-4 text-teal-600" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                15-Second Animated Video Script
              </h3>
            </div>
            <pre className="whitespace-pre-wrap font-sans text-sm text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/50 p-4 rounded-lg border border-slate-200 dark:border-slate-800">
              {activeCampaign.videoScript15s}
            </pre>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <MonitorPlay className="w-4 h-4 text-teal-600" />
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  4-Panel Visual Storyboard
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                Positive Tone · 16:9 Format
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {activeCampaign.storyboard.map((panel) => (
                <div
                  key={panel.panelNumber}
                  className="border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 flex flex-col justify-between bg-slate-50/70 dark:bg-slate-800/30"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs font-mono text-teal-700 dark:text-teal-400 mb-2">
                      <span>Frame 0{panel.panelNumber}</span>
                      <span>{panel.timeWindow}</span>
                    </div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      “{panel.onScreenCaption}”
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                      {panel.sceneDescription}
                    </p>
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-700/70 text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-slate-700 dark:text-slate-300">Visual Prompt: </span>
                    {panel.illustrationPrompt}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
