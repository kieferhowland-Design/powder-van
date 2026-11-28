/** A point we can fetch a mountain forecast for. */
export interface Place {
  id: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
  /** Mid-mountain elevation in meters; the forecast is taken here. */
  elev: number;
}

/** How legal it is to sleep at a spot. */
export type SpotTag = "ok" | "rep" | "no" | "pay" | "mem";
/** Whether the resort itself allows overnight parking. */
export type ResortStatus = "yes" | "no" | "call" | "unknown";

export interface SleepOption {
  tag: SpotTag;
  name: string;
  details: string;
  /** Text for a Google Maps search. */
  mapQuery?: string;
}

export interface Amenities {
  power: string;
  water: string;
  shower: string;
  generator: string;
  dump: string;
  gym: string;
}

export interface StopDetails {
  status: ResortStatus;
  statusText: string;
  sleep: SleepOption & { phone?: string };
  amenities: Amenities;
  options: SleepOption[];
  notes: string[];
  /** Where the details came from. */
  source: "curated" | "ai" | "manual";
  sources?: string[];
  researchedAt?: string;
}

export interface Stop extends Place {
  details?: StopDetails;
}

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface Trip {
  id: string;
  name: string;
  stops: Stop[];
  /** Forecast-only places: ranked, but not part of the route. */
  watch: Place[];
  checklist: ChecklistItem[];
  updatedAt: string;
}

export type Units = "imperial" | "metric";

export interface DailySeries {
  snow: number[]; // cm per day
  tmax: number[]; // °C
  tmin: number[]; // °C
  wind: number[]; // km/h
}

export interface Forecast {
  fetchedAt: number;
  /** ISO dates; index PAST_DAYS is today. */
  days: string[];
  byKey: Record<string, DailySeries>;
}
