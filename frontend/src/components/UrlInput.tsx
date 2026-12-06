import React, { useState, useEffect } from 'react';
import { Music, Sparkles, Video, Loader2, ArrowRight, Play, Trash2, Clock, Disc3, Globe } from 'lucide-react';
import { CachedSongItem } from '../types';
import { Language, translations } from '../i18n';

interface UrlInputProps {
  onStartProcess: (url: string) => void;
  onSelectCachedSong: (songId: string) => void;
  isLoading: boolean;
  progress: number;
  stepMessage: string;
  lang: Language;
  onLanguageChange: (lang: Language) => void;
}

export const UrlInput: React.FC<UrlInputProps> = ({
  onStartProcess,
  onSelectCachedSong,
  isLoading,
  progress,
  stepMessage,
  lang,
  onLanguageChange,
}) => {
  const [url, setUrl] = useState('');
  const [cachedSongs, setCachedSongs] = useState<CachedSongItem[]>([]);
  const [isFetchingCached, setIsFetchingCached] = useState(false);

  const t = translations[lang];

  // 캐시된 곡 목록 불러오기
  const loadCachedSongs = async () => {
    setIsFetchingCached(true);
    try {
      const resp = await fetch('/api/cached-songs');
      if (resp.ok) {
        const data = await resp.json();
        setCachedSongs(data.songs || []);
      }
    } catch (e) {
      console.error('Failed to load cached songs', e);
    } finally {
      setIsFetchingCached(false);
    }
  };

  useEffect(() => {
    loadCachedSongs();
  }, []);

  const handleDeleteCache = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm(t.deleteConfirm)) return;

    try {
      const resp = await fetch(`/api/cached-songs/${id}`, { method: 'DELETE' });
      if (resp.ok) {
        setCachedSongs((prev) => prev.filter((s) => s.id !== id));
      }
    } catch (err) {
      alert('Delete failed');
    }
  };

  const sampleTracks = lang === 'ko' ? [
    { name: '아이유 - 너랑 나', url: 'https://www.youtube.com/watch?v=NJR8Inf77Ac' },
    { name: '이적 - 하늘을 달리다', url: 'https://www.youtube.com/watch?v=Z4itGGZTrtQ' },
    { name: 'Shakira - Zoo', url: 'https://www.youtube.com/watch?v=Kw3935PH01E' },
  ] : [
    { name: 'YOASOBI - アイドル', url: 'https://www.youtube.com/watch?v=ZRtdQ81jPUQ' },
    { name: '米津玄師 - Lemon', url: 'https://www.youtube.com/watch?v=SX_ViT4Ra7k' },
    { name: 'Shakira - Zoo', url: 'https://www.youtube.com/watch?v=Kw3935PH01E' },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (url.trim()) {
      onStartProcess(url.trim());
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="w-full max-w-3xl mx-auto my-auto space-y-6 sm:space-y-8 animate-fade-in">
      {/* 상단 메인 카드: URL 입력 */}
      <div className="relative p-5 sm:p-8 bg-slate-900/90 backdrop-blur-xl border border-slate-700/80 rounded-3xl shadow-2xl">
        {/* 언어 선택 버튼 (우측 상단) */}
        <div className="absolute top-4 right-4 sm:top-6 sm:right-6 flex items-center gap-1 bg-slate-800/90 p-1 rounded-2xl border border-slate-700/80 shadow-md">
          <Globe className="w-3.5 h-3.5 text-slate-400 ml-1.5 mr-0.5" />
          <button
            type="button"
            onClick={() => onLanguageChange('ko')}
            className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all ${
              lang === 'ko'
                ? 'bg-gradient-to-r from-pink-500 to-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            🇰🇷 한국어
          </button>
          <button
            type="button"
            onClick={() => onLanguageChange('ja')}
            className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-all ${
              lang === 'ja'
                ? 'bg-gradient-to-r from-pink-500 to-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            🇯🇵 日本語
          </button>
        </div>

        <div className="text-center mb-8 pt-10 sm:pt-2">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-pink-500 to-indigo-600 mb-4 shadow-lg shadow-pink-500/20">
            <Music className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">
            {t.titlePrefix} <span className="text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-sky-400">{t.titleSuffix}</span> 🎤
          </h1>
          <p className="mt-2 text-slate-400 text-sm md:text-base max-w-lg mx-auto">
            {t.subtitle}
          </p>
        </div>

        {!isLoading ? (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                <Video className="w-5 h-5 text-red-500" />
              </div>
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder={t.urlPlaceholder}
                className="w-full pl-12 pr-4 py-4 bg-slate-800/80 border border-slate-600 rounded-2xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent text-sm md:text-base transition-all"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full py-4 px-6 bg-gradient-to-r from-pink-500 via-purple-600 to-sky-500 hover:from-pink-600 hover:to-sky-600 text-white font-bold rounded-2xl shadow-lg shadow-purple-500/25 flex items-center justify-center gap-2 transition-all transform active:scale-[0.98] cursor-pointer"
            >
              <Sparkles className="w-5 h-5" />
              {t.startButton}
              <ArrowRight className="w-5 h-5 ml-1" />
            </button>

            {/* 빠른 추천곡 */}
            <div className="pt-4 border-t border-slate-800">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-3">
                {t.sampleTitle}
              </span>
              <div className="flex flex-wrap gap-2">
                {sampleTracks.map((track) => (
                  <button
                    key={track.url}
                    type="button"
                    onClick={() => {
                      setUrl(track.url);
                      onStartProcess(track.url);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 transition-colors border border-slate-700 flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>🎵</span> {track.name}
                  </button>
                ))}
              </div>
            </div>
          </form>
        ) : (
          /* 로딩 프로그레스 */
          <div className="space-y-6 py-4">
            <div className="flex items-center justify-center gap-3 text-sky-400">
              <Loader2 className="w-8 h-8 animate-spin text-pink-400" />
              <span className="text-lg font-black tracking-wide text-white">{t.loadingTitle} ({progress}%)</span>
            </div>

            {/* 프로그레스 바 (Shimmer 이펙트 적용) */}
            <div className="relative w-full h-4 bg-slate-800 rounded-full overflow-hidden p-0.5 border border-slate-700 shadow-inner">
              <div
                className="h-full bg-gradient-to-r from-pink-500 via-purple-500 to-sky-400 rounded-full transition-all duration-500 shadow-lg relative"
                style={{ width: `${progress}%` }}
              >
                <div className="absolute inset-0 bg-white/20 animate-pulse rounded-full" />
              </div>
            </div>

            <div className="text-center text-sm font-semibold text-slate-200 bg-slate-800/80 py-3.5 px-5 rounded-2xl border border-slate-700/70 shadow-lg flex items-center justify-center gap-2">
              <span className="text-amber-400">⚡</span>
              <span>{stepMessage}</span>
            </div>
          </div>
        )}
      </div>

      {/* 하단 섹션: 캐시된 곡 목록 (내 노래방 보관함) */}
      <div className="p-5 sm:p-8 bg-slate-900/70 backdrop-blur-md border border-slate-800 rounded-3xl shadow-xl">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Disc3 className="w-5 h-5 text-pink-400 animate-spin-slow" />
            <h2 className="text-lg font-bold text-white tracking-wide">
              {t.storageTitle} <span className="text-xs text-sky-400 font-semibold ml-2">({cachedSongs.length}{t.storageCount})</span>
            </h2>
          </div>
          <span className="text-xs text-slate-500">{t.storageSub}</span>
        </div>

        {cachedSongs.length === 0 ? (
          <div className="py-8 text-center text-slate-500 text-sm border border-dashed border-slate-800 rounded-2xl">
            {isFetchingCached ? t.storageLoading : t.storageEmpty}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {cachedSongs.map((song) => (
              <div
                key={song.id}
                onClick={() => onSelectCachedSong(song.id)}
                className="group relative flex items-center gap-3.5 p-3 rounded-2xl bg-slate-800/50 hover:bg-slate-800 border border-slate-700/60 hover:border-sky-500/50 transition-all cursor-pointer shadow-sm hover:shadow-sky-500/10 active:scale-[0.99]"
              >
                {/* 썸네일 */}
                <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-slate-950 flex-shrink-0 border border-slate-700">
                  {song.thumbnail ? (
                    <img
                      src={song.thumbnail}
                      alt={song.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-600">
                      <Music className="w-6 h-6" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Play className="w-6 h-6 text-white drop-shadow" />
                  </div>
                </div>

                {/* 정보 */}
                <div className="flex-1 min-w-0 pr-2">
                  <h3 className="text-sm font-bold text-white truncate group-hover:text-sky-300 transition-colors">
                    {song.title}
                  </h3>
                  <p className="text-xs text-slate-400 truncate mt-0.5">{song.artist}</p>
                  {song.duration > 0 && (
                    <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-1">
                      <Clock className="w-3 h-3" />
                      <span>{formatDuration(song.duration)}</span>
                      <span className="ml-1 px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        {t.readyBadge}
                      </span>
                    </div>
                  )}
                </div>

                {/* 삭제 버튼 */}
                <button
                  type="button"
                  onClick={(e) => handleDeleteCache(e, song.id)}
                  title="Delete"
                  className="opacity-100 md:opacity-0 md:group-hover:opacity-100 p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-all cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
