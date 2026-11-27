import React from 'react';
import { JudgeType } from '../types';

interface ScoreBoardProps {
  score: number;
  combo: number;
  maxCombo: number;
  lastJudge: JudgeType;
  centsDiff: number;
  micVolume: number;
}

export const ScoreBoard: React.FC<ScoreBoardProps> = ({
  score,
  combo,
  maxCombo,
  lastJudge,
  centsDiff,
  micVolume,
}) => {
  const getJudgeColor = (judge: JudgeType) => {
    switch (judge) {
      case 'PERFECT':
        return 'text-amber-400 border-amber-400 bg-amber-400/10 shadow-amber-400/30';
      case 'GREAT':
        return 'text-sky-400 border-sky-400 bg-sky-400/10 shadow-sky-400/30';
      case 'GOOD':
        return 'text-emerald-400 border-emerald-400 bg-emerald-400/10 shadow-emerald-400/30';
      case 'MISS':
        return 'text-rose-500 border-rose-500 bg-rose-500/10 shadow-rose-500/30';
      default:
        return 'opacity-0';
    }
  };

  return (
    <div className="w-full flex items-center justify-between px-6 py-4 bg-slate-900/80 backdrop-blur-md rounded-2xl border border-slate-700/80 shadow-xl">
      {/* 점수 & 최대 콤보 */}
      <div className="flex flex-col">
        <span className="text-xs uppercase font-bold text-slate-400 tracking-wider">Score</span>
        <div className="text-3xl md:text-4xl font-black text-white tabular-nums tracking-tight">
          {score.toLocaleString()}
          <span className="text-sm font-normal text-slate-400 ml-1">pts</span>
        </div>
      </div>

      {/* 실시간 판정 & 콤보 이펙트 (중앙) */}
      <div className="flex flex-col items-center justify-center min-w-32">
        {lastJudge ? (
          <div
            className={`px-4 py-1 rounded-full border text-lg md:text-xl font-black tracking-widest uppercase shadow-lg transition-all duration-100 animate-bounce ${getJudgeColor(
              lastJudge
            )}`}
          >
            {lastJudge}
          </div>
        ) : (
          <div className="h-8 flex items-center text-xs text-slate-500 font-semibold tracking-wider">
            READY
          </div>
        )}

        {combo > 1 && (
          <div className="mt-1 text-sm md:text-base font-black text-amber-300 tracking-widest animate-pulse">
            {combo} COMBO!
          </div>
        )}
      </div>

      {/* 마이크 입력 레벨 & 튜너 가이드 */}
      <div className="flex flex-col items-end">
        <span className="text-xs uppercase font-bold text-slate-400 tracking-wider flex items-center gap-1.5">
          <span
            className={`w-2 h-2 rounded-full ${
              micVolume > 0.02 ? 'bg-emerald-400 animate-ping' : 'bg-slate-600'
            }`}
          />
          Mic Input
        </span>
        <div className="w-24 md:w-32 h-2.5 bg-slate-800 rounded-full overflow-hidden mt-2 border border-slate-700">
          <div
            className="h-full bg-gradient-to-r from-emerald-500 via-sky-400 to-pink-500 transition-all duration-75"
            style={{ width: `${Math.min(micVolume * 400, 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
};
