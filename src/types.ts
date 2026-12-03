export type ViewMode = 'operator' | 'commuter';

export type OperatorTab = 'crowd' | 'vision' | 'incidents' | 'awareness';
export type CommuterTab = 'navigate' | 'report' | 'advisories';

export type DensityLevel = 'Low' | 'Moderate' | 'High' | 'Critical';
export type SeverityLevel = 'High' | 'Medium' | 'Low';

export interface StationZone {
  id: string;
  name: string;
  shortLabel: string;
  levelLabel: string;
  baseOccupancyPct: number;
  surgeOccupancyPct: number;
  capacity: number;
  sensorCount: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ForecastPoint {
  horizon: string;
  baselinePassengers: number;
  predictedPassengers: number;
  surgePassengers: number;
  thresholdCapacity: number;
}

export interface StationExit {
  id: string;
  code: string;
  name: string;
  landmarks: string[];
  hasLift: boolean;
  hasEscalator: boolean;
  status: 'Open' | 'Temporarily Closed';
  crowdLevel: DensityLevel;
  roadSide: string;
  walkingMinutesBase: number;
  distanceMetersBase: number;
  directions: string[];
  mapCoords: { x: number; y: number };
}

export interface MetroStation {
  id: string;
  name: string;
  line: string;
  nextTrainMinutes: number;
  nextTrainDestination: string;
  zones: StationZone[];
  forecast: ForecastPoint[];
  surgeActions: string[];
  exits: StationExit[];
}

export interface InfraAlert {
  id: string;
  stationId: string;
  stationName: string;
  cameraId: string;
  cameraLocation: string;
  imageUrl: string;
  category: string;
  title: string;
  summary: string;
  recommendedAction: string;
  severity: SeverityLevel;
  confidence: number;
  detectedAt: string;
  status: 'Pending Verification' | 'Verified & Dispatched' | 'Dismissed';
  boundingBox: {
    xPct: number;
    yPct: number;
    wPct: number;
    hPct: number;
  };
  source: 'CCTV Auto-Scan' | 'Gemini Vision Upload';
}

export interface IncidentTicket {
  id: string;
  stationId: string;
  stationName: string;
  issueType: string;
  location: string;
  severity: SeverityLevel;
  department: string;
  summary: string;
  reportedBy: 'Commuter Voice/Text' | 'Station Staff' | 'Vision AI';
  reportedAt: string;
  status: 'Open' | 'In Progress' | 'Resolved';
  linkedReportsCount: number;
  duplicateOfId?: string;
}

export interface StoryboardPanel {
  panelNumber: number;
  timeWindow: string;
  sceneDescription: string;
  onScreenCaption: string;
  illustrationPrompt: string;
}

export interface AwarenessCampaign {
  id: string;
  stationName: string;
  campaignTitle: string;
  targetBehavior: string;
  englishHeadline: string;
  englishBody: string;
  marathiHeadline: string;
  marathiBody: string;
  hindiHeadline: string;
  hindiBody: string;
  videoScript15s: string;
  storyboard: StoryboardPanel[];
  createdAt: string;
  status: 'Draft' | 'Published';
}

export interface NavigationRecommendation {
  recommendedExitId: string;
  recommendedExitName: string;
  destinationMatched: string;
  walkingMinutes: number;
  distanceMeters: number;
  accessibilitySummary: string;
  crowdNote: string;
  answerSummary: string;
  steps: string[];
  usedLiveAI: boolean;
}
