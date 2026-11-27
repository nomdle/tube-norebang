import React from 'react';
import { PitchJudgeResult } from '../audio/pitchDetector';
import { Target, ArrowUp, ArrowDown, CheckCircle2, Mic } from 'lucide-react';

interface PitchTunerProps {
  currentPitch: { freq: number; midi: number; volume: number; noteName?: string } | null;
  activeJudge: PitchJudgeResult | null;
  targetNoteName?: string;
  targetFreq?: number;
}

export const PitchTuner: React.FC<PitchTunerProps> = ({
  currentPitch,
  activeJudge,
  targetNoteName,
  targetFreq,
}) => {
  const hasVoice = currentPitch && currentPitch.volume > 0.015;
  const centsOffset = activeJudge?.centsOffset ?? 0;
  const judge = activeJudge?.judge ?? null;

  // 게이지 바늘 위치 (-100 ~ +100 cents -> 0% ~ 100%)
  const clampedCents = Math.max(-100, Math.min(100, centsOffset));
  const pointerPercent = ((clampedCents + 100) / 200) * 100;

  // 상태 메시지 및 스타일 결정
  let statusText = '노래를 부르면 음정이 실시간 표시됩니다';
  let statusColor = 'text-slate-400 bg-slate-800/60 border-slate-700/60';
  let badgeIcon = <Mic className="w-4 h-4 text-slate-400 animate-pulse" />;

  if (hasVoice) {
    if (activeJudge) {
      if (judge === 'PERFECT') {
        statusText = '완벽한 음정입니다! 🎯 (PERFECT)';
        statusColor = 'text-amber-300 bg-amber-500/20 border-amber-400/50 shadow-lg shadow-amber-500/20';
        badgeIcon = <CheckCircle2 className="w-4 h-4 text-amber-300 animate-bounce" />;
      } else if (judge === 'GREAT') {
        statusText = centsOffset > 0 ? '살짝 높지만 좋아요! ♯' : '살짝 낮지만 좋아요! ♭';
        statusColor = 'text-sky-300 bg-sky-500/20 border-sky-400/50 shadow-lg shadow-sky-500/20';
        badgeIcon = centsOffset > 0 ? <ArrowDown className="w-4 h-4 text-sky-300" /> : <ArrowUp className="w-4 h-4 text-sky-300" />;
      } else if (judge === 'GOOD') {
        statusText = centsOffset > 0 ? '조금 높아요! 음을 낮춰보세요 ♯' : '조금 낮아요! 음을 올려보세요 ♭';
        statusColor = 'text-indigo-300 bg-indigo-500/20 border-indigo-400/50';
        badgeIcon = centsOffset > 0 ? <ArrowDown className="w-4 h-4 text-indigo-300" /> : <ArrowUp className="w-4 h-4 text-indigo-300" />;
      } else {
        statusText = centsOffset > 0 ? '너무 높아요! ♯' : '너무 낮아요! ♭';
        statusColor = 'text-rose-400 bg-rose-500/20 border-rose-500/40';
        badgeIcon = centsOffset > 0 ? <ArrowDown className="w-4 h-4 text-rose-400" /> : <ArrowUp className="w-4 h-4 text-rose-400" />;
      }
    } else {
      statusText = '목표 멜로디가 없는 구간입니다 (자유 부르기)';
      statusColor = 'text-slate-300 bg-slate-800/80 border-slate-700';
      badgeIcon = <Mic className="w-4 h-4 text-emerald-400" />;
    }
  }

  return (
    <div className="w-full bg-slate-900/90 backdrop-blur-md rounded-2xl border border-slate-700/80 p-4 shadow-xl">
      {/* 상단: 상태 안내 배너 */}
      <div className="flex items-center justify-between gap-3 mb-3">
        <div className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl border text-xs md:text-sm font-bold tracking-wide transition-all ${statusColor}`}>
          {badgeIcon}
          <span>{statusText}</span>
        </div>

        {/* Cents 오차 수치 뱃지 */}
        {hasVoice && activeJudge && (
          <div className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-300">
            {centsOffset > 0 ? `+${centsOffset}¢ (높음)` : centsOffset < 0 ? `${centsOffset}¢ (낮음)` : '0¢ (일치)'}
          </div>
        )}
      </div>

      {/* 중앙: 실시간 피치 튜너 게이지 (Cents Meter) */}
      <div className="relative w-full h-8 bg-slate-950 rounded-xl overflow-hidden border border-slate-800 flex items-center px-2">
        {/* 중앙 적중 존 (Sweet Spot: -45 ~ +45 cents) */}
        <div
          className="absolute top-0 bottom-0 bg-emerald-500/25 border-x border-emerald-400/40"
          style={{ left: '27.5%', width: '45%' }}
        />

        {/* 센터 타겟 선 */}
        <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-0.5 bg-emerald-400 shadow-[0_0_8px_#34d399] z-10" />

        {/* 가이드 눈금들 */}
        <div className="absolute left-2 text-[10px] font-bold text-sky-400 select-none">♭ 낮음 (-100¢)</div>
        <div className="absolute left-1/2 -translate-x-1/2 text-[10px] font-black text-emerald-300 select-none flex items-center gap-0.5 z-20">
          <Target className="w-3 h-3" /> 0¢
        </div>
        <div className="absolute right-2 text-[10px] font-bold text-rose-400 select-none">높음 (+100¢) ♯</div>

        {/* 실시간 마이크 피치 바늘 (Pointer) */}
        {hasVoice && (
          <div
            className="absolute top-1 bottom-1 w-3.5 rounded-full shadow-lg transition-all duration-150 ease-out z-30 -translate-x-1/2 flex items-center justify-center"
            style={{
              left: `${pointerPercent}%`,
              backgroundColor: judge === 'PERFECT' ? '#facc15' : judge === 'GREAT' ? '#38bdf8' : judge === 'GOOD' ? '#818cf8' : '#f43f5e',
              boxShadow: `0 0 14px ${judge === 'PERFECT' ? '#facc15' : judge === 'GREAT' ? '#38bdf8' : '#f43f5e'}`,
            }}
          >
            <div className="w-1.5 h-4 bg-white rounded-full shadow" />
          </div>
        )}
      </div>

      {/* 하단: 타겟 음계 vs 내 음계 비교 카드 */}
      <div className="grid grid-cols-2 gap-3 mt-3 pt-3 border-t border-slate-800/80 text-xs">
        {/* 타겟 음정 */}
        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950/60 border border-slate-800">
          <span className="text-slate-400 font-semibold flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-indigo-400" />
            목표 음정
          </span>
          <span className="font-mono font-black text-base text-sky-400">
            {targetNoteName || '---'}
            {targetFreq ? <span className="text-[11px] font-normal text-slate-500 ml-1.5">({Math.round(targetFreq)}Hz)</span> : null}
          </span>
        </div>

        {/* 내 마이크 음정 */}
        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-950/60 border border-slate-800">
          <span className="text-slate-400 font-semibold flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${hasVoice ? 'bg-amber-400 animate-ping' : 'bg-slate-600'}`} />
            내 목소리
          </span>
          <span className={`font-mono font-black text-base ${hasVoice ? (judge === 'PERFECT' ? 'text-amber-300' : judge === 'GREAT' ? 'text-sky-300' : 'text-slate-200') : 'text-slate-600'}`}>
            {hasVoice && currentPitch ? currentPitch.noteName : '---'}
            {hasVoice && currentPitch ? (
              <span className="text-[11px] font-normal text-slate-500 ml-1.5">({Math.round(currentPitch.freq)}Hz)</span>
            ) : null}
          </span>
        </div>
      </div>
    </div>
  );
};
