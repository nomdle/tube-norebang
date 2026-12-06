import React, { useState, useEffect, useRef, useMemo } from 'react';
import { UrlInput } from './components/UrlInput';
import { PitchVisualizer } from './components/PitchVisualizer';
import { KaraokeDashboard } from './components/KaraokeDashboard';
import { LyricsViewer } from './components/LyricsViewer';
import { PitchDetector, PitchJudgeResult } from './audio/pitchDetector';
import { filterNotesByLyrics } from './audio/pitchFilter';
import { SongData, JudgeType, Note } from './types';
import { Language, translations } from './i18n';
import { Play, Pause, RotateCcw, ArrowLeft, Globe } from 'lucide-react';
import confetti from 'canvas-confetti';

export function App() {
  const [screen, setScreen] = useState<'input' | 'karaoke' | 'result'>('input');
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stepMessage, setStepMessage] = useState('');
  const [songData, setSongData] = useState<SongData | null>(null);

  // 언어 설정 (localStorage 연동, 기본값 'ko')
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('tube_norebang_lang');
    return saved === 'ko' || saved === 'ja' ? saved : 'ko';
  });

  const handleLanguageChange = (newLang: Language) => {
    setLang(newLang);
    localStorage.setItem('tube_norebang_lang', newLang);
  };

  const t = translations[lang];

  // 오디오 재생 상태
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // 마이크 피치 감지 상태
  const pitchDetectorRef = useRef<PitchDetector>(new PitchDetector());
  const [currentPitch, setCurrentPitch] = useState<{ freq: number; midi: number; volume: number; noteName?: string } | null>(null);

  // 점수 및 판정 상태
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [lastJudge, setLastJudge] = useState<JudgeType>(null);
  const [centsDiff, setCentsDiff] = useState(0);
  const [activeJudge, setActiveJudge] = useState<PitchJudgeResult | null>(null);
  const [activeTargetNote, setActiveTargetNote] = useState<Note | null>(null);
  const [judgeStats, setJudgeStats] = useState({ perfect: 0, great: 0, good: 0, miss: 0 });

  // 가사 외 구간(전주/간주/후주) 잡음 노트 숨김 필터 (기본 ON)
  const [filterVocalOnly, setFilterVocalOnly] = useState<boolean>(true);

  // 필터링 적용된 최종 표시 노트 목록
  const displayedNotes = useMemo(() => {
    if (!songData?.notes) return [];
    if (filterVocalOnly && songData.lyrics && songData.lyrics.length > 0) {
      return filterNotesByLyrics(songData.notes, songData.lyrics);
    }
    return songData.notes;
  }, [songData, filterVocalOnly]);

  // 1. 백엔드 처리 요청 및 상태 폴링
  const handleStartProcess = async (url: string) => {
    setIsLoading(true);
    setProgress(5);
    setStepMessage('백엔드에 요청을 등록하는 중...');

    try {
      const resp = await fetch('/api/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });

      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({}));
        throw new Error(errData.detail || '백엔드 요청 실패');
      }

      const resJson = await resp.json();

      // 만약 이미 캐시된 곡이라면 즉시 완료
      if (resJson.status === 'completed' && resJson.data) {
        setSongData(resJson.data);
        setIsLoading(false);
        setScreen('karaoke');
        return;
      }

      const taskId = resJson.task_id;
      setProgress(resJson.progress || 10);
      setStepMessage(resJson.step || '작업이 등록되었습니다...');

      // 작업 상태 폴링
      const interval = setInterval(async () => {
        try {
          const statusResp = await fetch(`/api/status/${taskId}`);
          if (statusResp.ok) {
            const statusData = await statusResp.json();
            setProgress(statusData.progress || 10);
            setStepMessage(statusData.step || '처리 중...');

            if (statusData.status === 'completed' && statusData.data) {
              clearInterval(interval);
              setSongData(statusData.data);
              setIsLoading(false);
              setScreen('karaoke');
            } else if (statusData.status === 'failed') {
              clearInterval(interval);
              setIsLoading(false);
              alert(`처리 중 오류가 발생했습니다: ${statusData.error}`);
            }
          }
        } catch (e) {
          console.error('Polling error', e);
        }
      }, 1000);
    } catch (err: any) {
      setIsLoading(false);
      alert(`오류: ${err.message || '백엔드 서버에 연결할 수 없습니다.'}`);
    }
  };

  // 1-2. 캐시된 곡 즉시 재생
  const handleSelectCachedSong = async (songId: string) => {
    setIsLoading(true);
    setProgress(100);
    setStepMessage('보관된 곡 로드 중...');

    try {
      const resp = await fetch(`/api/status/${songId}`);
      if (resp.ok) {
        const resJson = await resp.json();
        if (resJson.data) {
          setSongData(resJson.data);
          setIsLoading(false);
          setScreen('karaoke');
          return;
        }
      }
      throw new Error('곡 데이터를 불러오지 못했습니다.');
    } catch (err: any) {
      setIsLoading(false);
      alert(err.message || '오류 발생');
    }
  };

  // 2. 노래방 화면 진입 시 마이크 초기화 및 오디오 로드
  useEffect(() => {
    if (screen === 'karaoke') {
      // 마이크 시작
      pitchDetectorRef.current.start().catch((err) => {
        console.warn('Microphone permission denied or not available:', err);
      });

      // 점수 초기화
      setScore(0);
      setCombo(0);
      setMaxCombo(0);
      setJudgeStats({ perfect: 0, great: 0, good: 0, miss: 0 });

      return () => {
        pitchDetectorRef.current.stop();
      };
    }
  }, [screen]);

  // 3. 실시간 마이크 피치 감지 루프
  useEffect(() => {
    if (screen !== 'karaoke') return;

    let animId: number;
    const loop = () => {
      const pitch = pitchDetectorRef.current.getPitch();
      setCurrentPitch(pitch);
      animId = requestAnimationFrame(loop);
    };
    animId = requestAnimationFrame(loop);

    return () => cancelAnimationFrame(animId);
  }, [screen]);

  // 4. 오디오 재생 동기화 루프
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };

    const onLoadedMetadata = () => {
      setDuration(audio.duration);
    };

    const onEnded = () => {
      setIsPlaying(false);
      // 노래 완료 시 결과 화면 및 축하 콘페티
      confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
      setScreen('result');
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
    };
  }, [screen]);

  // 재생 / 일시정지 토글
  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  // 5. 판정 업데이트 콜백
  const handleJudgeUpdate = (result: PitchJudgeResult | null, targetNote: Note | null) => {
    setActiveJudge(result);
    setActiveTargetNote(targetNote);

    const judge = result?.judge ?? null;
    const diff = result?.centsDiff ?? 0;
    setLastJudge(judge);
    setCentsDiff(diff);

    if (!judge) return;

    if (judge === 'PERFECT') {
      setScore((s) => s + 25);
      setCombo((c) => {
        const next = c + 1;
        setMaxCombo((m) => Math.max(m, next));
        return next;
      });
      setJudgeStats((prev) => ({ ...prev, perfect: prev.perfect + 1 }));
    } else if (judge === 'GREAT') {
      setScore((s) => s + 15);
      setCombo((c) => {
        const next = c + 1;
        setMaxCombo((m) => Math.max(m, next));
        return next;
      });
      setJudgeStats((prev) => ({ ...prev, great: prev.great + 1 }));
    } else if (judge === 'GOOD') {
      setScore((s) => s + 8);
      setJudgeStats((prev) => ({ ...prev, good: prev.good + 1 }));
    } else if (judge === 'MISS') {
      setCombo(0);
      setJudgeStats((prev) => ({ ...prev, miss: prev.miss + 1 }));
    }
  };

  return (
    <div className={`${
      screen === 'karaoke' ? 'h-[100dvh] overflow-hidden' : 'min-h-[100dvh]'
    } w-full bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-pink-500 selection:text-white`}>
      {/* 상단 슬림 네비게이션 */}
      <header className="sticky top-0 z-30 w-full border-b border-slate-800/80 bg-slate-900/60 backdrop-blur-md px-5 py-2 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-3">
          {screen !== 'input' && (
            <button
              onClick={() => {
                if (audioRef.current) audioRef.current.pause();
                setIsPlaying(false);
                setScreen('input');
              }}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          )}
          <span className="text-lg font-black tracking-tight text-white flex items-center gap-2">
            🎤 Tube <span className="text-sky-400">{t.titleSuffix}</span>
          </span>
        </div>

        {songData && screen === 'karaoke' && (
          <div className="text-center truncate max-w-xs md:max-w-md">
            <h2 className="text-sm font-bold text-white truncate">{songData.title}</h2>
            <p className="text-[11px] text-slate-400 truncate">{songData.artist}</p>
          </div>
        )}

        <div className="flex items-center gap-3">
          {/* 상단 미니 언어 전환 버튼 */}
          <div className="flex items-center gap-1 bg-slate-800/80 p-0.5 rounded-xl border border-slate-700/60 text-xs">
            <button
              type="button"
              onClick={() => handleLanguageChange('ko')}
              className={`px-2 py-0.5 rounded-lg font-bold transition-all ${
                lang === 'ko' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              KO
            </button>
            <button
              type="button"
              onClick={() => handleLanguageChange('ja')}
              className={`px-2 py-0.5 rounded-lg font-bold transition-all ${
                lang === 'ja' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
              }`}
            >
              JA
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            {t.headerSubtitle}
          </div>
        </div>
      </header>

      {/* 메인 뷰 (노래방 모드 시 스크롤 없는 전체 화면 플렉스 구조) */}
      <main className={`flex-1 min-h-0 w-full mx-auto flex flex-col transition-all ${
        screen === 'karaoke'
          ? 'max-w-[98vw] 2xl:max-w-[1760px] p-2 md:p-3 gap-2 overflow-hidden'
          : 'max-w-4xl p-4 md:p-8 items-center'
      }`}>
        {screen === 'input' && (
          <UrlInput
            onStartProcess={handleStartProcess}
            onSelectCachedSong={handleSelectCachedSong}
            isLoading={isLoading}
            progress={progress}
            stepMessage={stepMessage}
            lang={lang}
            onLanguageChange={handleLanguageChange}
          />
        )}

        {screen === 'karaoke' && songData && (
          <div className="w-full flex-1 min-h-0 flex flex-col gap-2 animate-fade-in overflow-hidden">
            {/* 오디오 엘리먼트 (숨김) */}
            <audio
              ref={audioRef}
              src={songData.audio_url}
              preload="auto"
            />

            {/* [통합] 스코어 + 목표음정/내목소리 + 튜너 통합 대시보드 */}
            <KaraokeDashboard
              score={score}
              combo={combo}
              maxCombo={maxCombo}
              lastJudge={lastJudge}
              currentPitch={currentPitch}
              activeJudge={activeJudge}
              targetNoteName={activeTargetNote?.note_name}
              targetFreq={activeTargetNote?.freq}
              filterVocalOnly={filterVocalOnly}
              onToggleFilterVocalOnly={() => setFilterVocalOnly((v) => !v)}
              lang={lang}
            />

            {/* 슬림 싱크 가사 영역 */}
            <LyricsViewer currentTime={currentTime} lyrics={songData.lyrics} lang={lang} />

            {/* 60FPS 피치 롤 캔버스 (화면 남은 공간을 100% 꽉 채움) */}
            <PitchVisualizer
              currentTime={currentTime}
              notes={displayedNotes}
              currentPitch={currentPitch}
              onJudgeUpdate={handleJudgeUpdate}
              isPlaying={isPlaying}
              lang={lang}
            />

            {/* 하단 슬림 컨트롤 바 */}
            <div className="flex items-center justify-between px-4 py-1.5 bg-slate-900/90 rounded-xl border border-slate-800 flex-shrink-0">
              <div className="flex items-center gap-3">
                <button
                  onClick={togglePlay}
                  className="w-9 h-9 rounded-xl bg-gradient-to-tr from-pink-500 to-indigo-600 hover:from-pink-600 hover:to-indigo-700 text-white flex items-center justify-center shadow-md transition-transform active:scale-95 cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                </button>
                <button
                  onClick={() => {
                    if (audioRef.current) {
                      audioRef.current.currentTime = 0;
                      setCurrentTime(0);
                    }
                  }}
                  className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>

              {/* 진행 시간 */}
              <div className="text-xs font-semibold text-slate-300 tabular-nums">
                {Math.floor(currentTime / 60)}:
                {Math.floor(currentTime % 60).toString().padStart(2, '0')} /{' '}
                {Math.floor(duration / 60)}:
                {Math.floor(duration % 60).toString().padStart(2, '0')}
              </div>
            </div>
          </div>
        )}

        {screen === 'result' && songData && (
          <div className="w-full max-w-lg my-auto p-8 bg-slate-900/90 backdrop-blur-xl border border-slate-700 rounded-3xl shadow-2xl text-center space-y-6 animate-scale-up">
            <h2 className="text-3xl font-black text-white">{t.resultTitle}</h2>
            <p className="text-slate-400">{songData.title}</p>

            <div className="py-6 border-y border-slate-800">
              <div className="text-xs uppercase font-bold text-slate-400 tracking-wider">{t.finalScoreLabel}</div>
              <div className="text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-pink-400 to-sky-400 mt-2">
                {score.toLocaleString()}
              </div>
              <div className="text-sm font-semibold text-slate-400 mt-2">{t.maxComboLabel}: {maxCombo}</div>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center text-xs font-bold">
              <div className="p-3 rounded-xl bg-amber-400/10 text-amber-400 border border-amber-400/30">
                PERFECT
                <div className="text-lg font-black mt-1">{judgeStats.perfect}</div>
              </div>
              <div className="p-3 rounded-xl bg-sky-400/10 text-sky-400 border border-sky-400/30">
                GREAT
                <div className="text-lg font-black mt-1">{judgeStats.great}</div>
              </div>
              <div className="p-3 rounded-xl bg-emerald-400/10 text-emerald-400 border border-emerald-400/30">
                GOOD
                <div className="text-lg font-black mt-1">{judgeStats.good}</div>
              </div>
              <div className="p-3 rounded-xl bg-rose-500/10 text-rose-500 border border-rose-500/30">
                MISS
                <div className="text-lg font-black mt-1">{judgeStats.miss}</div>
              </div>
            </div>

            <button
              onClick={() => setScreen('input')}
              className="w-full py-4 bg-sky-500 hover:bg-sky-600 text-white font-bold rounded-2xl shadow-lg transition-transform active:scale-95 cursor-pointer"
            >
              {t.backToHome}
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
