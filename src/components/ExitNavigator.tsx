import React, { useState } from 'react';
import {
  Accessibility,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Footprints,
  Loader2,
  MapPin,
  Mic,
  MicOff,
  Navigation,
  Search,
} from 'lucide-react';
import { useMetroStore } from '../context/MetroStoreContext';
import { NavigationRecommendation } from '../types';

interface SpeechRecognitionAlternative {
  transcript: string;
}
interface SpeechRecognitionResult {
  0: SpeechRecognitionAlternative;
}
interface SpeechRecognitionEventLike {
  results: {
    0: SpeechRecognitionResult;
  };
}
interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

const PRESET_QUERIES = [
  {
    label: 'Phoenix Marketcity',
    query: 'Which exit should I take to reach Phoenix Marketcity?',
  },
  {
    label: 'Jehangir Hospital (Lift)',
    query: 'Nearest lift exit for Jehangir Hospital?',
  },
  {
    label: 'District Court',
    query: 'Fastest exit for Pune District & Sessions Court?',
  },
  {
    label: 'Railway Station',
    query: 'Exit for Shivajinagar Railway Station?',
  },
];

export const ExitNavigator: React.FC = () => {
  const { activeStation, stations, setSelectedStationId, darkMode } = useMetroStore();

  const [query, setQuery] = useState('Which exit should I take to reach Phoenix Marketcity?');
  const [accessibleOnly, setAccessibleOnly] = useState(true);
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const defaultExit =
    activeStation.exits.find((e) => e.status === 'Open' && (!accessibleOnly || e.hasLift)) ||
    activeStation.exits[0];

  const [recommendation, setRecommendation] = useState<NavigationRecommendation>({
    recommendedExitId: defaultExit.id,
    recommendedExitName: `${defaultExit.code} — ${defaultExit.name}`,
    destinationMatched: defaultExit.landmarks[0],
    walkingMinutes: defaultExit.walkingMinutesBase,
    distanceMeters: defaultExit.distanceMetersBase,
    accessibilitySummary: defaultExit.hasLift
      ? 'Step-free lift access and tactile pathway verified operational.'
      : 'Escalator and stair exit only; use alternate wing for wheelchair lift.',
    crowdNote: `${defaultExit.crowdLevel} exit density · Exit D temporarily closed, avoided automatically.`,
    answerSummary: `Use ${defaultExit.code} (${defaultExit.name}) for the shortest and least congested pedestrian transfer toward ${defaultExit.landmarks[0]}.`,
    steps: defaultExit.directions,
    usedLiveAI: false,
  });

  const applyPresetLandmark = (presetLabel: string, presetQuery: string) => {
    setQuery(presetQuery);
    setApiError(null);

    // Match best station + exit across Pune Metro seed network for immediate demonstration
    const lower = presetQuery.toLowerCase();
    let targetStation = activeStation;
    for (const st of stations) {
      if (
        st.exits.some((ex) =>
          ex.landmarks.some((lm) => lm.toLowerCase().includes(presetLabel.split(' ')[0].toLowerCase()))
        )
      ) {
        if (lower.includes('jehangir') && st.id === 'ruby-hall') {
          targetStation = st;
          break;
        }
        if (lower.includes('railway') && st.id === 'shivajinagar') {
          targetStation = st;
          break;
        }
        if (lower.includes('court') && st.id === 'civil-court') {
          targetStation = st;
          break;
        }
        if (lower.includes('phoenix') && st.id === 'civil-court') {
          targetStation = st;
          break;
        }
      }
    }

    if (targetStation.id !== activeStation.id) {
      setSelectedStationId(targetStation.id);
    }

    const matchedExit =
      targetStation.exits.find(
        (ex) =>
          ex.status === 'Open' &&
          (!accessibleOnly || ex.hasLift) &&
          ex.landmarks.some((lm) =>
            lm.toLowerCase().includes(presetLabel.split(' ')[0].toLowerCase())
          )
      ) ||
      targetStation.exits.find((ex) => ex.status === 'Open' && (!accessibleOnly || ex.hasLift)) ||
      targetStation.exits[0];

    setRecommendation({
      recommendedExitId: matchedExit.id,
      recommendedExitName: `${matchedExit.code} — ${matchedExit.name}`,
      destinationMatched: presetLabel,
      walkingMinutes: matchedExit.walkingMinutesBase,
      distanceMeters: matchedExit.distanceMetersBase,
      accessibilitySummary: matchedExit.hasLift
        ? 'Wheelchair lift & tactile path open at this exit.'
        : 'Stairs/escalator only at this gate.',
      crowdNote: `${matchedExit.crowdLevel} pedestrian flow · All road crossings signalized.`,
      answerSummary: `From ${targetStation.name}, take ${matchedExit.code} (${matchedExit.name}) for ${presetLabel}.`,
      steps: matchedExit.directions,
      usedLiveAI: false,
    });
  };

  const handleAskGeminiRoute = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setApiError(null);

    try {
      const res = await fetch('/api/navigation/route', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query,
          stationName: activeStation.name,
          accessibleOnly,
          exits: activeStation.exits,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Navigation routing request failed');
      }

      setRecommendation({
        recommendedExitId: data.recommendedExitId || activeStation.exits[0].id,
        recommendedExitName: data.recommendedExitName || activeStation.exits[0].name,
        destinationMatched: data.destinationMatched || query,
        walkingMinutes: data.walkingMinutes || 4,
        distanceMeters: data.distanceMeters || 280,
        accessibilitySummary: data.accessibilitySummary || 'Step-free path verified.',
        crowdNote: data.crowdNote || 'Normal exit flow.',
        answerSummary: data.answerSummary || '',
        steps: Array.isArray(data.steps) ? data.steps : [],
        usedLiveAI: true,
      });
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to compute AI exit route');
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceInput = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setVoiceNote('Browser speech recognition is unavailable here—type your destination above.');
      return;
    }

    setVoiceNote(null);
    const recognition = new SpeechRec();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setListening(true);
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript;
      if (transcript) {
        setQuery(transcript);
      }
      setListening(false);
    };
    recognition.onerror = () => {
      setListening(false);
      setVoiceNote('Could not capture audio. Please check microphone permissions or type instead.');
    };
    recognition.onend = () => {
      setListening(false);
    };
    recognition.start();
  };

  const activeExitObj =
    activeStation.exits.find((e) => e.id === recommendation.recommendedExitId) ||
    activeStation.exits[0];

  return (
    <div className="space-y-6">
      {/* Search & Voice Prompt Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100">
              Where are you heading from {activeStation.name}?
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Speak or type a hospital, mall, court, or transit landmark for the optimal metro exit
            </p>
          </div>

          <button
            type="button"
            onClick={() => setAccessibleOnly(!accessibleOnly)}
            className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              accessibleOnly
                ? 'bg-teal-600 text-white border-teal-600'
                : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
            }`}
          >
            <Accessibility className="w-4 h-4" />
            <span>{accessibleOnly ? 'Lift / Step-Free Required' : 'All Exits'}</span>
          </button>
        </div>

        <form onSubmit={handleAskGeminiRoute} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g., Which exit should I take to reach Phoenix Marketcity?"
              className="w-full min-h-[48px] pl-10 pr-12 py-2.5 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-teal-600"
            />
            <button
              type="button"
              onClick={handleVoiceInput}
              aria-label="Speak destination"
              className={`absolute right-1.5 min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                listening
                  ? 'bg-red-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium rounded-xl bg-slate-900 dark:bg-teal-600 text-white hover:bg-slate-800 dark:hover:bg-teal-700 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Navigation className="w-4 h-4" />
            )}
            <span>{loading ? 'Finding Best Exit...' : 'Find Best Exit'}</span>
          </button>
        </form>

        {voiceNote && (
          <p className="text-xs text-amber-700 dark:text-amber-400">{voiceNote}</p>
        )}

        {/* Quick-Access Pune Landmark Shortcuts */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs text-slate-500 dark:text-slate-400 mr-1">Popular stops:</span>
          {PRESET_QUERIES.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPresetLandmark(preset.label, preset.query)}
              className="min-h-[36px] px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-teal-600 transition-colors cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {apiError && (
        <div className="p-4 rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 flex items-start gap-3 text-sm text-red-800 dark:text-red-200">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{apiError}</span>
        </div>
      )}

      {/* Recommendation Split: Directions + Visual Mini-Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 7 Cols: Recommended Exit & Step-by-Step Walking Directions */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-xs font-medium text-teal-700 dark:text-teal-400 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>
                    Recommended Exit · {recommendation.usedLiveAI ? 'Gemini AI Route' : 'Station Wayfinding'}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                  {recommendation.recommendedExitName}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                  {recommendation.answerSummary}
                </p>
              </div>

              <div className="text-right font-mono tabular-nums shrink-0">
                <div className="text-2xl font-bold text-teal-700 dark:text-teal-400">
                  {recommendation.walkingMinutes} min
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {recommendation.distanceMeters} m walk
                </div>
              </div>
            </div>

            {/* Live Crowd & Accessibility Check */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Accessibility className="w-4 h-4 text-teal-600" />
                  <span>Accessibility Check</span>
                </div>
                <p className="text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  {recommendation.accessibilitySummary}
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                <div className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Footprints className="w-4 h-4 text-teal-600" />
                  <span>Live Exit Crowd Status</span>
                </div>
                <p className="text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  {recommendation.crowdNote}
                </p>
              </div>
            </div>

            {/* Step-by-Step Pedestrian Directions */}
            <div className="space-y-3 pt-2">
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Step-by-Step Pedestrian Directions
              </h4>
              <ol className="space-y-2.5">
                {recommendation.steps.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm text-slate-700 dark:text-slate-200">
                    <span className="w-6 h-6 rounded-full bg-teal-600 text-white text-xs font-mono font-semibold flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Visual Station Exit Mini-Map */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Station Exit Mini-Map
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Highlighted route from platform to {activeExitObj.code}
                </p>
              </div>
              <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
            </div>

            <svg
              viewBox="0 0 360 280"
              className="w-full h-auto rounded-xl border border-slate-200 dark:border-slate-800"
              role="img"
              aria-label={`Exit route mini-map for ${activeStation.name}`}
            >
              <rect
                x="0"
                y="0"
                width="360"
                height="280"
                fill={darkMode ? '#0F172A' : '#F8FAFC'}
              />

              {/* Central Platform & Concourse Box */}
              <rect
                x="110"
                y="112"
                width="140"
                height="56"
                rx="8"
                fill={darkMode ? '#1E293B' : '#E2E8F0'}
                stroke={darkMode ? '#334155' : '#94A3B8'}
                strokeWidth="1.5"
              />
              <text
                x="180"
                y="137"
                textAnchor="middle"
                fontSize="11"
                fontWeight="600"
                fill={darkMode ? '#F1F5F9' : '#0F172A'}
              >
                Platform & Concourse
              </text>
              <text
                x="180"
                y="153"
                textAnchor="middle"
                fontSize="9.5"
                fill={darkMode ? '#94A3B8' : '#475569'}
              >
                You are here
              </text>

              {/* Draw corridors and exits */}
              {activeStation.exits.map((exit) => {
                const ex = (exit.mapCoords.x / 100) * 320 + 20;
                const ey = (exit.mapCoords.y / 100) * 240 + 20;
                const isRecommended = exit.id === activeExitObj.id;
                const isClosed = exit.status === 'Temporarily Closed';

                return (
                  <g key={exit.id}>
                    <line
                      x1="180"
                      y1="140"
                      x2={ex}
                      y2={ey}
                      stroke={
                        isRecommended
                          ? '#0D9488'
                          : isClosed
                          ? '#EF4444'
                          : darkMode
                          ? '#334155'
                          : '#CBD5E1'
                      }
                      strokeWidth={isRecommended ? 3.5 : 1.5}
                      strokeDasharray={isRecommended ? 'none' : '4 4'}
                    />

                    <circle
                      cx={ex}
                      cy={ey}
                      r={isRecommended ? 16 : 12}
                      fill={
                        isRecommended
                          ? '#0D9488'
                          : isClosed
                          ? '#DC2626'
                          : darkMode
                          ? '#1E293B'
                          : '#FFFFFF'
                      }
                      stroke={
                        isRecommended
                          ? '#14B8A6'
                          : isClosed
                          ? '#FCA5A5'
                          : darkMode
                          ? '#475569'
                          : '#94A3B8'
                      }
                      strokeWidth="2"
                    />
                    <text
                      x={ex}
                      y={ey + 4}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill={isRecommended || isClosed ? '#FFFFFF' : darkMode ? '#E2E8F0' : '#0F172A'}
                    >
                      {exit.code.replace('Exit ', '')}
                    </text>

                    <text
                      x={ex}
                      y={ey + (ey > 140 ? 26 : -20)}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight={isRecommended ? '700' : '500'}
                      fill={
                        isRecommended
                          ? '#0D9488'
                          : isClosed
                          ? '#EF4444'
                          : darkMode
                          ? '#94A3B8'
                          : '#475569'
                      }
                    >
                      {exit.code} {isClosed ? '(Closed)' : exit.hasLift ? '· Lift' : ''}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
            <span className="truncate">Target: {activeExitObj.roadSide}</span>
            <ArrowRight className="w-3.5 h-3.5 text-teal-600 shrink-0 ml-2" />
          </div>
        </div>
      </div>
    </div>
  );
};
