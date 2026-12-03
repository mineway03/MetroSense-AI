import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Link2,
  Search,
  Wrench,
} from 'lucide-react';
import { useMetroStore } from '../context/MetroStoreContext';
import { IncidentTicket, SeverityLevel } from '../types';

export const IncidentQueue: React.FC = () => {
  const { incidents, updateIncidentStatus } = useMetroStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | IncidentTicket['status']>('all');

  const filtered = incidents.filter((inc) => {
    const matchesStatus = statusFilter === 'all' || inc.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      inc.issueType.toLowerCase().includes(q) ||
      inc.location.toLowerCase().includes(q) ||
      inc.stationName.toLowerCase().includes(q) ||
      inc.summary.toLowerCase().includes(q) ||
      inc.id.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const severityColor = (sev: SeverityLevel) => {
    if (sev === 'High') return 'text-red-600 dark:text-red-400';
    if (sev === 'Medium') return 'text-amber-600 dark:text-amber-400';
    return 'text-teal-600 dark:text-teal-400';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 text-balance">
            Live Incident & Maintenance Ticket Queue
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Synced in real time with Commuter Voice/Text Reports and verified Vision AI alerts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter tickets or locations..."
              className="pl-9 pr-3 py-1.5 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-teal-600 w-56"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
            {(['all', 'Open', 'In Progress', 'Resolved'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === tab
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {tab === 'all' ? 'All Tickets' : tab}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-14 text-center text-sm text-slate-500 dark:text-slate-400">
            No incident tickets match your current filter.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {filtered.map((ticket) => (
              <div
                key={ticket.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                      {ticket.id}
                    </span>
                    <span>·</span>
                    <span>{ticket.stationName}</span>
                    <span>·</span>
                    <span>{ticket.department}</span>
                    <span>·</span>
                    <span>{ticket.reportedBy}</span>
                    <span>·</span>
                    <span className="font-mono">{ticket.reportedAt}</span>
                    {ticket.linkedReportsCount > 1 && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1 font-medium text-teal-700 dark:text-teal-400">
                          <Link2 className="w-3 h-3" />
                          {ticket.linkedReportsCount} linked reports
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {ticket.issueType} — {ticket.location}
                    </h3>
                  </div>

                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {ticket.summary}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 shrink-0">
                  <div className="text-right mr-2">
                    <div
                      className={`text-xs font-semibold flex items-center gap-1 justify-end ${severityColor(
                        ticket.severity
                      )}`}
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>{ticket.severity} Priority</span>
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1 justify-end">
                      <Clock className="w-3 h-3" />
                      <span>Status: {ticket.status}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {ticket.status === 'Open' && (
                      <button
                        type="button"
                        onClick={() => updateIncidentStatus(ticket.id, 'In Progress')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-teal-600 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        <span>Dispatch Crew</span>
                      </button>
                    )}
                    {ticket.status !== 'Resolved' && (
                      <button
                        type="button"
                        onClick={() => updateIncidentStatus(ticket.id, 'Resolved')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-teal-600 text-white hover:bg-teal-700 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Mark Resolved</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
