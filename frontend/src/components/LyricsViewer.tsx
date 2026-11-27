import React, { useMemo } from 'react';
import { LyricLine } from '../types';
import { Language, translations } from '../i18n';

interface LyricsViewerProps {
  currentTime: number;
  lyrics: LyricLine[];
  lang?: Language;
}

export const LyricsViewer: React.FC<LyricsViewerProps> = ({ currentTime, lyrics, lang = 'ko' }) => {
  const t = translations[lang];
  const activeIndex = useMemo(() => {
    if (!lyrics || lyrics.length === 0) return -1;
    let idx = -1;
    for (let i = 0; i < lyrics.length; i++) {
      if (lyrics[i].time <= currentTime) {
        idx = i;
      } else {
        break;
      }
    }
    return idx;
  }, [currentTime, lyrics]);

  if (!lyrics || lyrics.length === 0) {
    return (
      <div className="w-full py-1 text-center text-slate-500 text-xs font-medium italic">
        {t.noLyrics}
      </div>
    );
  }

  const currentLine = activeIndex >= 0 ? lyrics[activeIndex].text : lyrics[0].text;
  const nextLine = activeIndex + 1 < lyrics.length ? lyrics[activeIndex + 1].text : '';

  return (
    <div className="w-full py-1.5 flex flex-col items-center justify-center text-center select-none">
      {/* 현재 가사 (노래방 하이라이트) */}
      <div className="text-xl md:text-2xl lg:text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-pink-400 to-sky-400 tracking-wide drop-shadow animate-fade-in line-clamp-1">
        {currentLine}
      </div>

      {/* 다음 가사 미리보기 (슬림) */}
      {nextLine && (
        <div className="text-xs text-slate-400 font-medium tracking-wide mt-0.5 line-clamp-1 opacity-80">
          {t.nextLyricsPrefix}{nextLine}
        </div>
      )}
    </div>
  );
};
