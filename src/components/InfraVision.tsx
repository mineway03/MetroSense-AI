import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  CheckCircle2,
  Eye,
  Loader2,
  ShieldCheck,
  Upload,
  XCircle,
} from 'lucide-react';
import { useMetroStore } from '../context/MetroStoreContext';
import { CCTV_ASSETS } from '../data/puneMetroData';
import { InfraAlert, SeverityLevel } from '../types';

async function imageUrlToBase64(url: string): Promise<{ base64: string; mimeType: string }> {
  const res = await fetch(url);
  const blob = await res.blob();
  const mimeType = blob.type || 'image/jpeg';
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve({ base64, mimeType });
    };
    reader.onerror = () => reject(new Error('Failed to read image bytes'));
    reader.readAsDataURL(blob);
  });
}

function fileToBase64(file: File): Promise<{ base64: string; mimeType: string; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = String(reader.result || '');
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      resolve({ base64, mimeType: file.type || 'image/jpeg', dataUrl });
    };
    reader.onerror = () => reject(new Error('Failed to read uploaded image'));
    reader.readAsDataURL(file);
  });
}

export const InfraVision: React.FC = () => {
  const { infraAlerts, activeStation, verifyInfraAlert, dismissInfraAlert, addInfraAlert } =
    useMetroStore();

  const [selectedAlertId, setSelectedAlertId] = useState<string>(infraAlerts[0]?.id || '');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'verified'>('all');
  const [analyzing, setAnalyzing] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [lastInspectionNote, setLastInspectionNote] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredAlerts = infraAlerts.filter((a) => {
    if (statusFilter === 'pending') return a.status === 'Pending Verification';
    if (statusFilter === 'verified') return a.status === 'Verified & Dispatched';
    return a.status !== 'Dismissed';
  });

  const selectedAlert: InfraAlert | undefined =
    infraAlerts.find((a) => a.id === selectedAlertId) || filteredAlerts[0] || infraAlerts[0];

  const runGeminiVision = async (
    base64: string,
    mimeType: string,
    previewUrl: string,
    cameraLabel: string
  ) => {
    setAnalyzing(true);
    setApiError(null);
    setLastInspectionNote(null);

    try {
      const res = await fetch('/api/vision/inspect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType,
          stationName: activeStation.name,
          cameraLabel,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Vision inspection failed');
      }

      const newAlert: InfraAlert = {
        id: `INF-${410 + infraAlerts.length}`,
        stationId: activeStation.id,
        stationName: activeStation.name,
        cameraId: 'GEMINI-SCAN',
        cameraLocation: data.locationHint || cameraLabel,
        imageUrl: previewUrl,
        category: data.category || 'Structural Wear',
        title: data.title || 'AI Vision Detection',
        summary: data.summary || 'Inspection complete.',
        recommendedAction: data.recommendedAction || 'Assign station engineer for verification.',
        severity: (['High', 'Medium', 'Low'].includes(data.severity)
          ? data.severity
          : 'Medium') as SeverityLevel,
        confidence: typeof data.confidence === 'number' ? data.confidence : 90,
        detectedAt: 'Just now',
        status: data.hazardDetected ? 'Pending Verification' : 'Dismissed',
        boundingBox: data.boundingBox || { xPct: 30, yPct: 35, wPct: 35, hPct: 30 },
        source: 'Gemini Vision Upload',
      };

      addInfraAlert(newAlert);
      setSelectedAlertId(newAlert.id);
      setLastInspectionNote(
        data.hazardDetected
          ? `Detected ${newAlert.category} (${newAlert.severity} priority) — added to Verification Queue.`
          : 'Area inspected: Nominal / No hazard detected.'
      );
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Unable to analyze image');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const { base64, mimeType, dataUrl } = await fileToBase64(file);
    await runGeminiVision(base64, mimeType, dataUrl, `Uploaded Frame · ${file.name}`);
    e.target.value = '';
  };

  const handlePresetScan = async (label: string, url: string) => {
    try {
      const { base64, mimeType } = await imageUrlToBase64(url);
      await runGeminiVision(base64, mimeType, url, label);
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Could not load preset frame');
    }
  };

  const getSeverityTextColor = (sev: SeverityLevel) => {
    if (sev === 'High') return 'text-red-600 dark:text-red-400';
    if (sev === 'Medium') return 'text-amber-600 dark:text-amber-400';
    return 'text-teal-600 dark:text-teal-400';
  };

  return (
    <div className="space-y-6">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 text-balance">
            Infrastructure & Safety Condition Vision Inspector
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Automated CCTV defect detection with human-in-the-loop verification and Gemini Vision image analysis
          </p>
        </div>

        {/* Interactive Filter Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg self-start">
          {(
            [
              { id: 'all', label: 'All Feeds' },
              { id: 'pending', label: 'Pending Review' },
              { id: 'verified', label: 'Dispatched' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {apiError && (
        <div className="p-4 rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 flex items-start gap-3 text-sm text-red-800 dark:text-red-200">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{apiError}</span>
        </div>
      )}

      {lastInspectionNote && (
        <div className="p-4 rounded-lg border border-teal-300 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/30 flex items-start gap-3 text-sm text-teal-900 dark:text-teal-200">
          <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{lastInspectionNote}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: CCTV Bounding-Box Viewport + Gemini Vision Upload */}
        <div className="xl:col-span-7 space-y-6">
          {selectedAlert && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  <Camera className="w-4 h-4 text-teal-600" />
                  <span>{selectedAlert.cameraId}</span>
                  <span className="text-slate-400 font-normal">·</span>
                  <span className="font-normal text-slate-600 dark:text-slate-300">
                    {selectedAlert.stationName} — {selectedAlert.cameraLocation}
                  </span>
                </div>
                <div className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  Confidence {selectedAlert.confidence}% · {selectedAlert.detectedAt}
                </div>
              </div>

              {/* Camera Viewport with AI Bounding Box Overlay */}
              <div className="relative aspect-video bg-slate-900 overflow-hidden">
                <img
                  src={selectedAlert.imageUrl}
                  alt={selectedAlert.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                {/* AI Detection Bounding Box */}
                <div
                  style={{
                    left: `${selectedAlert.boundingBox.xPct}%`,
                    top: `${selectedAlert.boundingBox.yPct}%`,
                    width: `${selectedAlert.boundingBox.wPct}%`,
                    height: `${selectedAlert.boundingBox.hPct}%`,
                  }}
                  className={`absolute border-2 rounded-sm pointer-events-none ${
                    selectedAlert.severity === 'High'
                      ? 'border-red-500 bg-red-500/10'
                      : 'border-amber-400 bg-amber-400/10'
                  }`}
                >
                  <div
                    className={`absolute -top-6 left-0 px-2 py-0.5 text-[11px] font-mono font-medium text-white whitespace-nowrap rounded-xs ${
                      selectedAlert.severity === 'High' ? 'bg-red-600' : 'bg-amber-600'
                    }`}
                  >
                    {selectedAlert.category} · {selectedAlert.confidence}%
                  </div>
                </div>

                {/* Measured Scrim Footer on Image */}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-4 text-white flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <div className="text-xs font-mono text-slate-300">
                      {selectedAlert.id} · {selectedAlert.source}
                    </div>
                    <div className="text-base font-semibold mt-0.5">{selectedAlert.title}</div>
                  </div>
                  <div className="text-xs font-medium text-slate-200">
                    Status: {selectedAlert.status}
                  </div>
                </div>
              </div>

              {/* Details & Human-in-the-Loop Action Row */}
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Detected Condition
                    </div>
                    <p className="text-sm text-slate-800 dark:text-slate-200 mt-1 leading-relaxed">
                      {selectedAlert.summary}
                    </p>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Recommended Staff Action
                    </div>
                    <p className="text-sm text-slate-800 dark:text-slate-200 mt-1 leading-relaxed">
                      {selectedAlert.recommendedAction}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-medium">
                    <AlertTriangle className={`w-4 h-4 ${getSeverityTextColor(selectedAlert.severity)}`} />
                    <span className={getSeverityTextColor(selectedAlert.severity)}>
                      {selectedAlert.severity} Inspection Priority
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => dismissInfraAlert(selectedAlert.id)}
                      disabled={selectedAlert.status === 'Dismissed'}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Dismiss False Alarm</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => verifyInfraAlert(selectedAlert.id)}
                      disabled={selectedAlert.status === 'Verified & Dispatched'}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-teal-600 text-white hover:bg-teal-700 disabled:bg-emerald-600 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>
                        {selectedAlert.status === 'Verified & Dispatched'
                          ? 'Verified & Dispatched'
                          : 'Verify & Dispatch'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Test AI Vision Detection Upload Box */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Test AI Vision Detection
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Upload any station photograph or run live Gemini Vision on a sample CCTV frame
                </p>
              </div>
              <button
                type="button"
                disabled={analyzing}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-teal-600 text-white hover:bg-slate-800 dark:hover:bg-teal-700 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {analyzing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                <span>{analyzing ? 'Inspecting Frame...' : 'Upload Hazard Image'}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Water Spill Gate 3', url: CCTV_ASSETS.waterLeakage },
                { label: 'Escalator E2 Fault', url: CCTV_ASSETS.escalatorFault },
                { label: 'Blocked Corridor', url: CCTV_ASSETS.blockedPathway },
                { label: 'Tilted Signage', url: CCTV_ASSETS.damagedSignage },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  disabled={analyzing}
                  onClick={() => handlePresetScan(preset.label, preset.url)}
                  className="group text-left border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden hover:border-teal-600 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <div className="aspect-video bg-slate-800 overflow-hidden">
                    <img
                      src={preset.url}
                      alt={preset.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    />
                  </div>
                  <div className="px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 flex items-center justify-between gap-1">
                    <span className="truncate">{preset.label}</span>
                    <Eye className="w-3 h-3 text-teal-600 shrink-0" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Human-in-the-Loop Verification Queue */}
        <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Verification Queue
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Staff review ensures zero false dispatches before maintenance routing
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {filteredAlerts.length} items
            </span>
          </div>

          {filteredAlerts.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              No infrastructure alerts match this filter.
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredAlerts.map((alert) => {
                const isSelected = selectedAlert?.id === alert.id;
                return (
                  <div
                    key={alert.id}
                    onClick={() => setSelectedAlertId(alert.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedAlertId(alert.id);
                      }
                    }}
                    className={`py-3.5 px-3 -mx-3 rounded-lg transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-slate-100 dark:bg-slate-800/80'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                          <span className="font-mono">{alert.id}</span>
                          <span>·</span>
                          <span className="truncate">{alert.stationName}</span>
                          <span>·</span>
                          <span>{alert.detectedAt}</span>
                        </div>
                        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1">
                          {alert.title}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-400 mt-1 truncate">
                          {alert.cameraLocation}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className={`text-xs font-semibold ${getSeverityTextColor(alert.severity)}`}>
                          {alert.severity}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                          {alert.status}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
