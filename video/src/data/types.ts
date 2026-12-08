export type Cue = { t: number; tc: string; frame: number };

export type Chapter = Cue & { id: string; title: string; end: Cue; duration_s: number };

export type Rating = "green" | "yellow" | "orange";

export type MeterCue = Cue & {
  section: string;
  rating: Rating;
  kind?: "legend" | "verdict";
  spoken_at?: Cue; // when "Evidence Meter" is said (all entries carry it now, but stay defensive)
  label?: string; // sub-verdict label (Hezekiah: seal vs tunnel)
  legend?: Array<Cue & { rating: Rating; text: string }>;
};

export type ScriptureCue = { section: string; ref: string; text?: string; text_ref?: string; start: Cue; end: Cue };

export type QuoteCue = {
  section: string;
  source: string;
  stone_room_fx: boolean;
  text: string;
  start: Cue;
  end: Cue;
};

export type Timeline = {
  fps: number;
  duration: Cue;
  chapters: Chapter[];
  evidence_meter: MeterCue[];
  scripture: ScriptureCue[];
  quotes: QuoteCue[];
};

export type Word = { w: string; s: string; p: number; t0: number; t1: number };

export type Asset = {
  src: string;
  w: number;
  h: number;
  chapters: string[];
  caption: string;
  kind: "photo" | "replica" | "drawing" | "transcription";
  note: string;
  commons_file: string;
  commons_page: string;
  author: string;
  license: string;
  credit: string;
};
