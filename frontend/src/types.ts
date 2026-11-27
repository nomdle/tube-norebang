export interface Note {
  start: number;
  end: number;
  duration: number;
  midi: number;
  note_name: string;
  freq: number;
  amplitude?: number;
}

export interface LyricLine {
  time: number;
  text: string;
}

export interface SongData {
  id: string;
  title: string;
  artist: string;
  duration: number;
  thumbnail?: string;
  audio_url: string;
  notes: Note[];
  lyrics: LyricLine[];
}

export interface CachedSongItem {
  id: string;
  title: string;
  artist: string;
  duration: number;
  thumbnail?: string;
  audio_url: string;
  updated_at?: number;
}

export type JudgeType = 'PERFECT' | 'GREAT' | 'GOOD' | 'MISS' | null;

export interface HitEffect {
  x: number;
  y: number;
  judge: JudgeType;
  color: string;
  opacity: number;
}
