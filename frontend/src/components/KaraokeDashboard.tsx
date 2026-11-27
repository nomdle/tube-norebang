import React from 'react';
import { PitchJudgeResult } from '../audio/pitchDetector';
import { JudgeType } from '../types';
import { Language, translations } from '../i18n';
import { Target, ArrowUp, ArrowDown, CheckCircle2, Mic, Filter } from 'lucide-react';

interface KaraokeDashboardProps {
  score: number;
  combo: number;
  maxCombo: number;
  lastJudge: JudgeType;
  currentPitch: { freq: number; midi: number; volume: number; noteName?: string } | null;
  activeJudge: PitchJudgeResult | null;
  targetNoteName?: string;
  targetFreq?: number;
  filterVocalOnly: boolean;
  onToggleFilterVocalOnly: () => void;
  lang?: Language;
}

export const KaraokeDashboard: React.FC<KaraokeDashboardProps> = ({
  score,
  combo,
  maxCombo,
  lastJudge,
  currentPitch,
  activeJudge,
  targetNoteName,
  targetFreq,
  filterVocalOnly,
  onToggleFilterVocalOnly,
  lang = 'ko',
}) => {
  const t = translations[lang];
  const hasVoice = currentPitch && currentPitch.volume > 0.015;
  const centsOffset = activeJudge?.centsOffset ?? 0;
  const judge = activeJudge?.judge ?? null;

  // 게이지 바늘 위치 (-100 ~ +100 cents -> 0% ~ 100%)
  const clampedCents = Math.max(-100, Math.min(100, centsOffset));
  const pointerPercent = ((clampedCents + 100) / 200) * 100;

  // 상태 메시지 및 스타일 결정
  let statusText = t.tunerStandby;
  let statusColor = 'text-slate-400 bg-slate-800/60 border-slate-700/60';
  let badgeIcon = <Mic className="w-3.5 h-3.5 text-slate-400" />;

  if (hasVoice) {
    if (activeJudge) {
      if (judge === 'PERFECT') {
        statusText = t.tunerPerfect;
        statusColor = 'text-amber-300 bg-amber-500/20 border-amber-400/50 shadow-md shadow-amber-500/20';
        badgeIcon = <CheckCircle2 className="w-3.5 h-3.5 text-amber-300 animate-bounce" />;
      } else if (judge === 'GREAT') {
        statusText = centsOffset > 0 ? t.tunerGreatHigh : t.tunerGreatLow;
        statusColor = 'text-sky-300 bg-sky-500/20 border-sky-400/50 shadow-md shadow-sky-500/20';
        badgeIcon = centsOffset > 0 ? <ArrowDown className="w-3.5 h-3.5 text-sky-300" /> : <ArrowUp className="w-3.5 h-3.5 text-sky-300" />;
      } else if (judge === 'GOOD') {
        statusText = centsOffset > 0 ? t.tunerGoodHigh : t.tunerGoodLow;
        statusColor = 'text-indigo-300 bg-indigo-500/20 border-indigo-400/50';
        badgeIcon = centsOffset > 0 ? <ArrowDown className="w-3.5 h-3.5 text-indigo-300" /> : <ArrowUp className="w-3.5 h-3.5 text-indigo-300" />;
      } else {
        statusText = centsOffset > 0 ? t.tunerMissHigh : t.tunerMissLow;
        statusColor = 'text-rose-400 bg-rose-500/20 border-rose-500/40';
        badgeIcon = centsOffset > 0 ? <ArrowDown className="w-3.5 h-3.5 text-rose-400" /> : <ArrowUp className="w-3.5 h-3.5 text-rose-400" />;
      }
    } else {
      statusText = t.tunerFree;
      statusColor = 'text-slate-300 bg-slate-800/80 border-slate-700';
      badgeIcon = <Mic className="w-3.5 h-3.5 text-emerald-400" />;
    }
  }

  const getJudgeBadge = (j: JudgeType) => {
    switch (j) {
      case 'PERFECT':
        return 'text-amber-400 border-amber-400 bg-amber-400/15 shadow-amber-400/30';
      case 'GREAT':
        return 'text-sky-400 border-sky-400 bg-sky-400/15 shadow-sky-400/30';
      case 'GOOD':
        return 'text-emerald-400 border-emerald-400 bg-emerald-400/15 shadow-emerald-400/30';
      case 'MISS':
        return 'text-rose-500 border-rose-500 bg-rose-500/15 shadow-rose-500/30';
      default:
        return 'opacity-0';
    }
  };

  return (
    <div className="w-full bg-slate-900/90 backdrop-blur-xl border border-slate-700/80 rounded-2xl px-4 py-2 shadow-xl grid grid-cols-12 gap-3 items-center">
      {/* 1. 좌측: 스코어 & 콤보 & 판정 뱃지 (3.5컬럼) */}
      <div className="col-span-12 md:col-span-3 flex items-center justify-between md:justify-start gap-4 border-b md:border-b-0 md:border-r border-slate-800 pb-2 md:pb-0 pr-0 md:pr-4">
        <div>
          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">{t.scoreLabel}</span>
          <div className="text-2xl font-black text-white tabular-nums tracking-tight leading-none mt-0.5">
            {score.toLocaleString()}
            <span className="text-xs font-normal text-slate-400 ml-1">pts</span>
          </div>
        </div>

        <div className="flex flex-col items-center min-w-20">
          {lastJudge ? (
            <div className={`px-2.5 py-0.5 rounded-full border text-xs font-black tracking-widest uppercase shadow-md transition-all ${getJudgeBadge(lastJudge)}`}>
              {lastJudge}
            </div>
          ) : (
            <span className="text-[11px] text-slate-500 font-semibold tracking-wider">{t.readyLabel}</span>
          )}

          {combo > 1 ? (
            <span className="text-[11px] font-black text-amber-300 tracking-wider animate-pulse mt-0.5">
              {combo} {t.comboLabel}
            </span>
          ) : (
            <span className="text-[10px] text-slate-500">{t.maxLabel} {maxCombo}</span>
          )}
        </div>
      </div>

      {/* 2. 중앙: 센트 튜너 게이지 & 실시간 가이드 (5컬럼) */}
      <div className="col-span-12 md:col-span-5 flex flex-col justify-center gap-1.5 px-0 md:px-2">
        {/* 상태 배너 & Cents 오차 */}
        <div className="flex items-center justify-between gap-2">
          <div className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg border text-xs font-bold transition-all ${statusColor}`}>
            {badgeIcon}
            <span className="truncate">{statusText}</span>
          </div>

          {hasVoice && activeJudge && (
            <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 flex-shrink-0">
              {centsOffset > 0 ? `+${centsOffset}¢ (${t.centsHigh})` : centsOffset < 0 ? `${centsOffset}¢ (${t.centsLow})` : `0¢ (${t.centsHit})`}
            </span>
          )}
        </div>

        {/* Cents Meter 슬림 게이지 */}
        <div className="relative w-full h-5 bg-slate-950 rounded-lg overflow-hidden border border-slate-800 flex items-center px-2">
          {/* 중앙 적중 존 (-45 ~ +45 cents) */}
          <div
            className="absolute top-0 bottom-0 bg-emerald-500/25 border-x border-emerald-400/40"
            style={{ left: '27.5%', width: '45%' }}
          />

          {/* 센터 타겟 선 */}
          <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-0.5 bg-emerald-400 shadow-[0_0_8px_#34d399] z-10" />

          {/* 가이드 라벨 */}
          <div className="absolute left-2 text-[9px] font-bold text-sky-400 select-none">{t.pitchLow}</div>
          <div className="absolute left-1/2 -translate-x-1/2 text-[9px] font-black text-emerald-300 select-none flex items-center gap-0.5 z-20">
            <Target className="w-2.5 h-2.5" /> 0¢
          </div>
          <div className="absolute right-2 text-[9px] font-bold text-rose-400 select-none">{t.pitchHigh}</div>

          {/* 실시간 마이크 피치 바늘 */}
          {hasVoice && (
            <div
              className="absolute top-0.5 bottom-0.5 w-2.5 rounded-full shadow-md transition-all duration-150 ease-out z-30 -translate-x-1/2 flex items-center justify-center"
              style={{
                left: `${pointerPercent}%`,
                backgroundColor: judge === 'PERFECT' ? '#facc15' : judge === 'GREAT' ? '#38bdf8' : judge === 'GOOD' ? '#818cf8' : '#f43f5e',
                boxShadow: `0 0 10px ${judge === 'PERFECT' ? '#facc15' : judge === 'GREAT' ? '#38bdf8' : '#f43f5e'}`,
              }}
            >
              <div className="w-0.5 h-3 bg-white rounded-full shadow" />
            </div>
          )}
        </div>
      </div>

      {/* 3. 우측: 목표 음정 vs 내 목소리 & 필터 토글 & 마이크 볼륨 (4컬럼) */}
      <div className="col-span-12 md:col-span-4 flex items-center justify-between gap-2 border-t md:border-t-0 md:border-l border-slate-800 pt-2 md:pt-0 pl-0 md:pl-3">
        {/* 목표 음정 */}
        <div className="flex-1 px-2 py-1 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col items-center">
          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{t.targetNote}</span>
          <span className="font-mono font-black text-base text-sky-400 leading-tight">
            {targetNoteName || '---'}
            {targetFreq ? <span className="text-[10px] font-normal text-slate-500 ml-1">({Math.round(targetFreq)})</span> : null}
          </span>
        </div>

        {/* 내 목소리 */}
        <div className="flex-1 px-2 py-1 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col items-center">
          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">{t.myVoice}</span>
          <span className={`font-mono font-black text-base leading-tight ${hasVoice ? (judge === 'PERFECT' ? 'text-amber-300' : judge === 'GREAT' ? 'text-sky-300' : 'text-slate-200') : 'text-slate-600'}`}>
            {hasVoice && currentPitch ? currentPitch.noteName : '---'}
            {hasVoice && currentPitch ? (
              <span className="text-[10px] font-normal text-slate-500 ml-1">({Math.round(currentPitch.freq)})</span>
            ) : null}
          </span>
        </div>

        {/* 가사 구간만 표시 필터 토글 버튼 */}
        <button
          type="button"
          onClick={onToggleFilterVocalOnly}
          title={
            filterVocalOnly
              ? lang === 'ja'
                ? '歌詞区間のみ表示中 (クリックで全ノート表示)'
                : '가사 구간만 표시 중 (클릭 시 전체 노트 표시)'
              : lang === 'ja'
              ? '全ノート表示中 (クリックで歌詞区間のみ表示)'
              : '모든 노트 표시 중 (클릭 시 가사 구간만 표시)'
          }
          className={`flex flex-col items-center justify-center px-2 py-1 rounded-xl border text-[9px] font-bold transition-all cursor-pointer ${
            filterVocalOnly
              ? 'bg-pink-500/20 border-pink-400/50 text-pink-300 shadow-sm shadow-pink-500/20'
              : 'bg-slate-800/80 border-slate-700 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Filter className={`w-3.5 h-3.5 mb-0.5 ${filterVocalOnly ? 'text-pink-400' : 'text-slate-400'}`} />
          <span>{filterVocalOnly ? t.vocalOnly : t.allNotes}</span>
        </button>

        {/* 마이크 입력 레벨 */}
        <div className="flex flex-col items-center pl-0.5">
          <span className="text-[9px] font-bold text-slate-400 flex items-center gap-1">
            <span className={`w-1.5 h-1.5 rounded-full ${hasVoice ? 'bg-emerald-400 animate-ping' : 'bg-slate-600'}`} />
            Mic
          </span>
          <div className="w-10 h-2 bg-slate-950 rounded-full overflow-hidden mt-1 border border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 via-sky-400 to-pink-500 transition-all duration-75"
              style={{ width: `${Math.min((currentPitch?.volume || 0) * 400, 100)}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
