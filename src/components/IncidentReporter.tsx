import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Link2,
  Loader2,
  Mic,
  MicOff,
  Send,
} from 'lucide-react';
import { useMetroStore } from '../context/MetroStoreContext';
import { IncidentTicket, SeverityLevel } from '../types';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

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

const SAMPLE_REPORTS = [
  'There is water leaking near the ticket machine on platform 2',
  'Escalator E2 near the interchange bridge has stopped suddenly',
  'A luggage cart is blocking the tactile path near Exit B lift',
];

export const IncidentReporter: React.FC = () => {
  const { activeStation, incidents, addOrLinkIncident } = useMetroStore();

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      role: 'assistant',
      text: `Tell or speak what you noticed at ${activeStation.name}—for example, a spill, broken escalator, blocked walkway, or faulty gate. I will extract the details and alert station staff automatically.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [sending, setSending] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [dispatchedTicket, setDispatchedTicket] = useState<{
    ticket: IncidentTicket;
    duplicateNote?: string;
  } | null>(null);

  const handleVoiceReport = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setApiError('Speech recognition is not supported in this browser—please type your report below.');
      return;
    }

    setApiError(null);
    const recognition = new SpeechRec();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    setListening(true);

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript;
      if (transcript) setInput(transcript);
      setListening(false);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const submitMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    setApiError(null);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const res = await fetch('/api/incidents/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          stationName: activeStation.name,
          activeTickets: incidents.map((t) => ({
            id: t.id,
            issueType: t.issueType,
            location: t.location,
            summary: t.summary,
            reportedAt: t.reportedAt,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not parse incident report');
      }

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.assistantReply || 'Report processed.',
      };
      setMessages((prev) => [...prev, assistantMsg]);

      if (data.readyToDispatch) {
        const dupId = data.duplicateOfId ? String(data.duplicateOfId).trim() : undefined;
        const severity = (['High', 'Medium', 'Low'].includes(data.severity)
          ? data.severity
          : 'Medium') as SeverityLevel;

        const saved = addOrLinkIncident(
          {
            stationId: activeStation.id,
            stationName: activeStation.name,
            issueType: data.issueType || 'Station Issue',
            location: data.location || activeStation.name,
            severity,
            department: data.department || 'Station Operations',
            summary: data.summary || trimmed,
            reportedBy: 'Commuter Voice/Text',
          },
          dupId || undefined
        );

        setDispatchedTicket({
          ticket: saved,
          duplicateNote: data.duplicateNote || undefined,
        });
      }
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Failed to submit report');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left 7 Cols: Conversational Voice & Text Assistant */}
      <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col justify-between min-h-[480px]">
        <div className="space-y-4">
          <div className="pb-3 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Voice & Text Incident Assistant
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Natural reporting without forms · Syncs straight to the Operator Control Center
            </p>
          </div>

          {/* Quick-fill Sample Prompts */}
          <div className="flex flex-wrap gap-2">
            {SAMPLE_REPORTS.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setInput(sample)}
                className="text-left px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-teal-600 transition-colors cursor-pointer"
              >
                “{sample}”
              </button>
            ))}
          </div>

          {/* Chat Thread */}
          <div className="space-y-3 py-2 max-h-[290px] overflow-y-auto pr-1">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-slate-900 dark:bg-teal-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {sending && (
              <div className="flex justify-start">
                <div className="rounded-2xl px-4 py-3 text-sm bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-teal-600" />
                  <span>Analyzing report and checking active station tickets...</span>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
          {apiError && (
            <div className="p-3 rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 flex items-start gap-2.5 text-xs text-red-800 dark:text-red-200">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{apiError}</span>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitMessage(input);
            }}
            className="flex items-center gap-2.5"
          >
            <button
              type="button"
              onClick={handleVoiceReport}
              aria-label="Speak incident report"
              className={`min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl border transition-colors shrink-0 cursor-pointer ${
                listening
                  ? 'bg-red-600 text-white border-red-600'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:border-teal-600'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Describe the issue and location..."
              className="flex-1 min-h-[48px] px-4 py-2.5 text-sm bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-teal-600"
            />

            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="min-h-[48px] px-5 py-2.5 inline-flex items-center gap-2 text-sm font-medium rounded-xl bg-teal-600 text-white hover:bg-teal-700 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Send</span>
            </button>
          </form>
        </div>
      </div>

      {/* Right 5 Cols: Structured Ticket Output & Live Duplicate Link */}
      <div className="lg:col-span-5 space-y-5">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Structured Dispatch Receipt
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Automatically extracted by Gemini & routed to the station control queue
          </p>

          {!dispatchedTicket ? (
            <div className="mt-5 py-10 px-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-sm text-slate-500 dark:text-slate-400">
              Send a message or voice note on the left to generate a structured maintenance ticket.
            </div>
          ) : (
            <div className="mt-5 space-y-4">
              {dispatchedTicket.duplicateNote && (
                <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
                  <Link2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold">Similar Active Report Linked</div>
                    <div className="mt-0.5">{dispatchedTicket.duplicateNote}</div>
                  </div>
                </div>
              )}

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-teal-700 dark:text-teal-400">
                    {dispatchedTicket.ticket.id}
                  </span>
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Synced to Control Room
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-200 dark:border-slate-700">
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">Issue Type</div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      {dispatchedTicket.ticket.issueType}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">Severity</div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      {dispatchedTicket.ticket.severity}
                    </div>
                  </div>
                  <div className="col-span-2">
                    <div className="text-slate-500 dark:text-slate-400">Station & Location</div>
                    <div className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      {dispatchedTicket.ticket.stationName} · {dispatchedTicket.ticket.location}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">Department</div>
                    <div className="font-medium text-slate-800 dark:text-slate-200 mt-0.5">
                      {dispatchedTicket.ticket.department}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-slate-400">Linked Reports</div>
                    <div className="font-mono font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      {dispatchedTicket.ticket.linkedReportsCount}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
