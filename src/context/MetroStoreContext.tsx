import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  INITIAL_CAMPAIGN,
  INITIAL_INCIDENTS,
  INITIAL_INFRA_ALERTS,
  PUNE_STATIONS,
} from '../data/puneMetroData';
import {
  AwarenessCampaign,
  CommuterTab,
  IncidentTicket,
  InfraAlert,
  MetroStation,
  OperatorTab,
  ViewMode,
} from '../types';

interface PersistedState {
  viewMode: ViewMode;
  operatorTab: OperatorTab;
  commuterTab: CommuterTab;
  selectedStationId: string;
  peakSurgeEnabled: boolean;
  darkMode: boolean;
  infraAlerts: InfraAlert[];
  incidents: IncidentTicket[];
  campaigns: AwarenessCampaign[];
  publishedCampaignId: string;
}

const STORAGE_KEY = 'metrosense_pune_state_v1';

const DEFAULT_STATE: PersistedState = {
  viewMode: 'operator',
  operatorTab: 'crowd',
  commuterTab: 'navigate',
  selectedStationId: PUNE_STATIONS[0].id,
  peakSurgeEnabled: false,
  darkMode: false,
  infraAlerts: INITIAL_INFRA_ALERTS,
  incidents: INITIAL_INCIDENTS,
  campaigns: [INITIAL_CAMPAIGN],
  publishedCampaignId: INITIAL_CAMPAIGN.id,
};

interface MetroStoreContextValue extends PersistedState {
  stations: MetroStation[];
  activeStation: MetroStation;
  publishedCampaign: AwarenessCampaign;
  geminiConfigured: boolean | null;
  setViewMode: (mode: ViewMode) => void;
  setOperatorTab: (tab: OperatorTab) => void;
  setCommuterTab: (tab: CommuterTab) => void;
  setSelectedStationId: (id: string) => void;
  setPeakSurgeEnabled: (enabled: boolean) => void;
  toggleDarkMode: () => void;
  verifyInfraAlert: (id: string) => void;
  dismissInfraAlert: (id: string) => void;
  addInfraAlert: (alert: InfraAlert) => void;
  addOrLinkIncident: (ticket: Omit<IncidentTicket, 'id' | 'reportedAt' | 'status' | 'linkedReportsCount'>, duplicateOfId?: string) => IncidentTicket;
  updateIncidentStatus: (id: string, status: IncidentTicket['status']) => void;
  addCampaign: (campaign: AwarenessCampaign) => void;
  publishCampaign: (id: string) => void;
  resetDemoData: () => void;
}

const MetroStoreContext = createContext<MetroStoreContextValue | null>(null);

export const MetroStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return DEFAULT_STATE;
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        ...DEFAULT_STATE,
        ...parsed,
        infraAlerts: parsed.infraAlerts?.length ? parsed.infraAlerts : DEFAULT_STATE.infraAlerts,
        incidents: parsed.incidents?.length ? parsed.incidents : DEFAULT_STATE.incidents,
        campaigns: parsed.campaigns?.length ? parsed.campaigns : DEFAULT_STATE.campaigns,
      };
    } catch {
      return DEFAULT_STATE;
    }
  });

  const [geminiConfigured, setGeminiConfigured] = useState<boolean | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.darkMode]);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((data: { geminiConfigured?: boolean }) => {
        setGeminiConfigured(Boolean(data.geminiConfigured));
      })
      .catch(() => {
        setGeminiConfigured(false);
      });
  }, []);

  const activeStation =
    PUNE_STATIONS.find((s) => s.id === state.selectedStationId) || PUNE_STATIONS[0];

  const publishedCampaign =
    state.campaigns.find((c) => c.id === state.publishedCampaignId) ||
    state.campaigns[0] ||
    INITIAL_CAMPAIGN;

  const verifyInfraAlert = (id: string) => {
    setState((prev) => {
      const target = prev.infraAlerts.find((a) => a.id === id);
      const updatedAlerts = prev.infraAlerts.map((a) =>
        a.id === id ? { ...a, status: 'Verified & Dispatched' as const } : a
      );

      let updatedIncidents = prev.incidents;
      if (target && !prev.incidents.some((inc) => inc.summary.includes(target.title))) {
        const newTicket: IncidentTicket = {
          id: `INC-${2085 + prev.incidents.length}`,
          stationId: target.stationId,
          stationName: target.stationName,
          issueType: target.category,
          location: target.cameraLocation,
          severity: target.severity,
          department:
            target.category === 'Escalator Fault'
              ? 'Electrical & Escalators'
              : target.category === 'Water Leakage'
              ? 'Housekeeping & Plumbing'
              : 'Civil & Station Safety',
          summary: `${target.title}: ${target.summary}`,
          reportedBy: 'Vision AI',
          reportedAt: 'Just now',
          status: 'In Progress',
          linkedReportsCount: 1,
        };
        updatedIncidents = [newTicket, ...prev.incidents];
      }

      return {
        ...prev,
        infraAlerts: updatedAlerts,
        incidents: updatedIncidents,
      };
    });
  };

  const dismissInfraAlert = (id: string) => {
    setState((prev) => ({
      ...prev,
      infraAlerts: prev.infraAlerts.map((a) =>
        a.id === id ? { ...a, status: 'Dismissed' as const } : a
      ),
    }));
  };

  const addInfraAlert = (alert: InfraAlert) => {
    setState((prev) => ({
      ...prev,
      infraAlerts: [alert, ...prev.infraAlerts],
    }));
  };

  const addOrLinkIncident = (
    ticketInput: Omit<IncidentTicket, 'id' | 'reportedAt' | 'status' | 'linkedReportsCount'>,
    duplicateOfId?: string
  ): IncidentTicket => {
    let createdOrLinked: IncidentTicket = {
      ...ticketInput,
      id: `INC-${2085 + state.incidents.length}`,
      reportedAt: 'Just now',
      status: 'Open',
      linkedReportsCount: 1,
      duplicateOfId,
    };

    setState((prev) => {
      if (duplicateOfId) {
        const existing = prev.incidents.find((t) => t.id === duplicateOfId);
        if (existing) {
          const bumped: IncidentTicket = {
            ...existing,
            linkedReportsCount: existing.linkedReportsCount + 1,
            reportedAt: 'Updated just now',
            severity:
              ticketInput.severity === 'High' || existing.severity === 'High'
                ? 'High'
                : existing.severity,
          };
          createdOrLinked = bumped;
          return {
            ...prev,
            incidents: prev.incidents.map((t) => (t.id === duplicateOfId ? bumped : t)),
          };
        }
      }

      const fresh: IncidentTicket = {
        ...ticketInput,
        id: `INC-${2085 + prev.incidents.length}`,
        reportedAt: 'Just now',
        status: 'Open',
        linkedReportsCount: 1,
      };
      createdOrLinked = fresh;
      return {
        ...prev,
        incidents: [fresh, ...prev.incidents],
      };
    });

    return createdOrLinked;
  };

  const updateIncidentStatus = (id: string, status: IncidentTicket['status']) => {
    setState((prev) => ({
      ...prev,
      incidents: prev.incidents.map((t) => (t.id === id ? { ...t, status } : t)),
    }));
  };

  const addCampaign = (campaign: AwarenessCampaign) => {
    setState((prev) => ({
      ...prev,
      campaigns: [campaign, ...prev.campaigns],
    }));
  };

  const publishCampaign = (id: string) => {
    setState((prev) => ({
      ...prev,
      publishedCampaignId: id,
      campaigns: prev.campaigns.map((c) =>
        c.id === id
          ? { ...c, status: 'Published' as const, createdAt: 'Published live to station screens' }
          : { ...c, status: 'Draft' as const }
      ),
    }));
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState((prev) => ({
      ...DEFAULT_STATE,
      darkMode: prev.darkMode,
    }));
  };

  return (
    <MetroStoreContext.Provider
      value={{
        ...state,
        stations: PUNE_STATIONS,
        activeStation,
        publishedCampaign,
        geminiConfigured,
        setViewMode: (viewMode) => setState((prev) => ({ ...prev, viewMode })),
        setOperatorTab: (operatorTab) => setState((prev) => ({ ...prev, operatorTab })),
        setCommuterTab: (commuterTab) => setState((prev) => ({ ...prev, commuterTab })),
        setSelectedStationId: (selectedStationId) =>
          setState((prev) => ({ ...prev, selectedStationId })),
        setPeakSurgeEnabled: (peakSurgeEnabled) =>
          setState((prev) => ({ ...prev, peakSurgeEnabled })),
        toggleDarkMode: () => setState((prev) => ({ ...prev, darkMode: !prev.darkMode })),
        verifyInfraAlert,
        dismissInfraAlert,
        addInfraAlert,
        addOrLinkIncident,
        updateIncidentStatus,
        addCampaign,
        publishCampaign,
        resetDemoData,
      }}
    >
      {children}
    </MetroStoreContext.Provider>
  );
};

export function useMetroStore() {
  const ctx = useContext(MetroStoreContext);
  if (!ctx) {
    throw new Error('useMetroStore must be used inside MetroStoreProvider');
  }
  return ctx;
}
