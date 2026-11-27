import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Note } from '../types';
import { judgePitch, PitchJudgeResult } from '../audio/pitchDetector';
import { Language, translations } from '../i18n';

interface PitchVisualizerProps {
  currentTime: number;
  notes: Note[];
  currentPitch: { freq: number; midi: number; volume: number; noteName?: string } | null;
  onJudgeUpdate: (result: PitchJudgeResult | null, targetNote: Note | null) => void;
  isPlaying: boolean;
  lang?: Language;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
}

export const PitchVisualizer: React.FC<PitchVisualizerProps> = ({
  currentTime,
  notes,
  currentPitch,
  onJudgeUpdate,
  isPlaying,
  lang = 'ko',
}) => {
  const t = translations[lang];
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const shockwavesRef = useRef<Shockwave[]>([]);
  const pitchHistoryRef = useRef<{ time: number; midi: number }[]>([]);

  // 부드러운 음정 렌더링을 위한 보간(Lerp) 참조값들
  const smoothedMidiRef = useRef<number | null>(null);
  const smoothUserYRef = useRef<number | null>(null);

  // 반응형 크기 상태
  const [dimensions, setDimensions] = useState({ width: 1280, height: 440 });

  // 뷰포트 설정
  const TIME_WINDOW_PAST = 1.8; // 과거 1.8초
  const TIME_WINDOW_FUTURE = 4.2; // 미래 4.2초
  const TOTAL_TIME_WINDOW = TIME_WINDOW_PAST + TIME_WINDOW_FUTURE;

  // [핵심 1] 곡의 실제 음정에 맞춘 동적 MIDI 범위 계산 (위아래 노트 잘림 완전 방지)
  const { minMidi, maxMidi, midiRange } = useMemo(() => {
    if (!notes || notes.length === 0) {
      return { minMidi: 48, maxMidi: 84, midiRange: 36 };
    }
    let min = Infinity;
    let max = -Infinity;
    for (const n of notes) {
      if (n.midi < min) min = n.midi;
      if (n.midi > max) max = n.midi;
    }
    // 상하 여유 버퍼 3반음씩 추가하여 노드가 화면 경계에 닿지 않도록 함
    const paddedMin = Math.max(36, min - 3); // 최저 C2(36)
    const paddedMax = Math.min(96, max + 3); // 최고 C7(96)
    const range = Math.max(24, paddedMax - paddedMin); // 최소 2옥타브 보장
    return {
      minMidi: paddedMin,
      maxMidi: paddedMin + range,
      midiRange: range,
    };
  }, [notes]);

  // 컨테이너 크기 변화 감지 (화면 크기에 맞춰 캔버스 해상도 자동 확장)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setDimensions({
          width: Math.floor(rect.width),
          height: Math.floor(rect.height),
        });
      }
    };

    updateSize();
    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(container);

    return () => resizeObserver.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;

      // [핵심 2] 상하단 안전 여백 (노트 두께 24px + 그림자 + 라벨이 잘리지 않도록 30px 보장)
      const PADDING_Y = 32;
      const usableHeight = Math.max(100, height - PADDING_Y * 2);

      // MIDI 번호를 Y 픽셀 좌표로 변환하는 안전 함수
      const midiToY = (midi: number): number => {
        const ratio = (midi - minMidi) / midiRange;
        const clampedRatio = Math.max(0, Math.min(1, ratio));
        return height - PADDING_Y - clampedRatio * usableHeight;
      };

      // 1. 캔버스 초기화 (다크 네온 그라데이션)
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, '#080c16');
      bgGrad.addColorStop(1, '#03060c');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // 판정선 X 좌표 (전체 너비의 약 28% 지점)
      const judgeX = (TIME_WINDOW_PAST / TOTAL_TIME_WINDOW) * width;

      // 2. 음계 가이드 격자선 그리기 (동적 범위에 맞춰 렌더링)
      for (let m = minMidi; m <= maxMidi; m++) {
        const y = midiToY(m);
        const isC = m % 12 === 0;
        const isWhiteKey = [0, 2, 4, 5, 7, 9, 11].includes(m % 12);

        ctx.lineWidth = isC ? 1.5 : 1;
        ctx.strokeStyle = isC
          ? 'rgba(255, 255, 255, 0.22)'
          : isWhiteKey
          ? 'rgba(255, 255, 255, 0.05)'
          : 'rgba(255, 255, 255, 0.02)';
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();

        if (isC) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
          ctx.font = 'bold 11px Inter, sans-serif';
          const octave = m / 12 - 1;
          ctx.fillText(`C${octave}`, 14, y - 5);
        }
      }

      // 3. 판정 수직 레이저 빔 (Hit Line)
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
      ctx.lineWidth = 2.5;
      ctx.shadowBlur = 10;
      ctx.shadowColor = 'rgba(56, 189, 248, 0.8)';
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.moveTo(judgeX, 0);
      ctx.lineTo(judgeX, height);
      ctx.stroke();
      ctx.restore();

      // 4. 타겟 멜로디 노트 바 렌더링 (절대 잘리지 않는 noteY)
      const visibleStart = currentTime - TIME_WINDOW_PAST;
      const visibleEnd = currentTime + TIME_WINDOW_FUTURE;

      let activeTargetNote: Note | null = null;
      let activeJudgeResult: PitchJudgeResult | null = null;

      const hasVoice = currentPitch && currentPitch.volume > 0.015 && isPlaying;

      for (const note of notes) {
        if (note.end < visibleStart || note.start > visibleEnd) continue;

        const noteStartX = ((note.start - visibleStart) / TOTAL_TIME_WINDOW) * width;
        const noteEndX = ((note.end - visibleStart) / TOTAL_TIME_WINDOW) * width;
        const noteWidth = Math.max(noteEndX - noteStartX, 12);

        const noteHeight = 22; // 컴팩트하고 또렷한 바 두께
        const noteY = midiToY(note.midi) - noteHeight / 2;

        const isCurrent = currentTime >= note.start && currentTime <= note.end;
        if (isCurrent) {
          activeTargetNote = note;
        }

        ctx.save();
        if (isCurrent) {
          ctx.shadowBlur = 22;
          ctx.shadowColor = '#38bdf8';
          ctx.fillStyle = '#38bdf8';
        } else {
          ctx.shadowBlur = 6;
          ctx.shadowColor = '#6366f1';
          ctx.fillStyle = '#4f46e5';
        }

        ctx.beginPath();
        ctx.roundRect(noteStartX, noteY, noteWidth, noteHeight, 6);
        ctx.fill();

        // 노트 내부 텍스트
        if (noteWidth > 26) {
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 11px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(note.note_name, noteStartX + noteWidth / 2, noteY + noteHeight / 2);
        }
        ctx.restore();
      }

      // 5. 마이크 피치 지수 스무딩(Exponential Smoothing) 및 판정
      let targetCenterY = 0;
      let rawUserCenterY = 0;

      if (hasVoice) {
        if (smoothedMidiRef.current === null) {
          smoothedMidiRef.current = currentPitch.midi;
        } else {
          smoothedMidiRef.current = smoothedMidiRef.current * 0.72 + currentPitch.midi * 0.28;
        }

        const smoothMidi = smoothedMidiRef.current;

        pitchHistoryRef.current.push({
          time: currentTime,
          midi: smoothMidi,
        });

        if (activeTargetNote) {
          activeJudgeResult = judgePitch(smoothMidi, activeTargetNote.midi);
          onJudgeUpdate(activeJudgeResult, activeTargetNote);

          targetCenterY = midiToY(activeTargetNote.midi);

          // 옥타브 정규화
          let displayMidi = smoothMidi;
          while (displayMidi - activeTargetNote.midi > 6) displayMidi -= 12;
          while (displayMidi - activeTargetNote.midi < -6) displayMidi += 12;
          rawUserCenterY = midiToY(displayMidi);

          // 맞았을 때: 충격파 링 및 화려한 파티클 (HIT EFFECT)
          if (activeJudgeResult.judge === 'PERFECT' || activeJudgeResult.judge === 'GREAT') {
            const hitColor = activeJudgeResult.judge === 'PERFECT' ? '#facc15' : '#38bdf8';

            if (Math.random() < 0.4) {
              shockwavesRef.current.push({
                x: judgeX,
                y: targetCenterY,
                radius: 10,
                maxRadius: 40,
                color: hitColor,
                alpha: 1.0,
              });
            }

            for (let i = 0; i < 3; i++) {
              particlesRef.current.push({
                x: judgeX,
                y: targetCenterY,
                vx: (Math.random() - 0.5) * 8,
                vy: (Math.random() - 0.5) * 8,
                color: hitColor,
                size: Math.random() * 4 + 2,
                alpha: 1.0,
              });
            }
          }
        } else {
          onJudgeUpdate(null, null);
        }
      } else {
        smoothedMidiRef.current = null;
        onJudgeUpdate(null, activeTargetNote);
      }

      // Y 좌표 부드러운 Easing (Lerp)
      if (hasVoice) {
        if (smoothUserYRef.current === null) {
          smoothUserYRef.current = rawUserCenterY;
        } else {
          smoothUserYRef.current += (rawUserCenterY - smoothUserYRef.current) * 0.35;
        }
      } else {
        smoothUserYRef.current = null;
      }

      const currentRenderY = smoothUserYRef.current ?? rawUserCenterY;

      // 과거 궤적 정리
      pitchHistoryRef.current = pitchHistoryRef.current.filter(
        (p) => currentTime - p.time < TIME_WINDOW_PAST
      );

      // 6. 플레이어 마이크 피치 궤적 - 유려한 베지어 곡선 렌더링
      if (pitchHistoryRef.current.length > 1) {
        ctx.save();
        const traceColor = activeJudgeResult?.judge === 'PERFECT' ? '#facc15' : activeJudgeResult?.judge === 'GREAT' ? '#38bdf8' : '#818cf8';
        ctx.strokeStyle = traceColor;
        ctx.lineWidth = 3.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.shadowBlur = 12;
        ctx.shadowColor = traceColor;

        const points: { x: number; y: number }[] = [];
        for (let i = 0; i < pitchHistoryRef.current.length; i++) {
          const pt = pitchHistoryRef.current[i];
          const ptX = ((pt.time - visibleStart) / TOTAL_TIME_WINDOW) * width;
          let displayMidi = pt.midi;
          if (activeTargetNote) {
            while (displayMidi - activeTargetNote.midi > 6) displayMidi -= 12;
            while (displayMidi - activeTargetNote.midi < -6) displayMidi += 12;
          }
          const ptY = midiToY(displayMidi);
          points.push({ x: ptX, y: ptY });
        }

        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);
        for (let i = 0; i < points.length - 1; i++) {
          const xc = (points[i].x + points[i + 1].x) / 2;
          const yc = (points[i].y + points[i + 1].y) / 2;
          ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc);
        }
        ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
        ctx.stroke();
        ctx.restore();
      }

      // 7. 목표 음정 자리 앵커 (Target Anchor Slot)
      if (activeTargetNote) {
        ctx.save();
        ctx.shadowBlur = 16;
        ctx.shadowColor = '#38bdf8';
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
        ctx.lineWidth = 2.5;

        // 판정선 위의 목표 앵커 조준점
        ctx.beginPath();
        ctx.arc(judgeX, targetCenterY, 11, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(judgeX, targetCenterY, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 8. 마이크 음정이 찍히는 자리 (Hit Marker & Off-Pitch Guide)
      if (hasVoice && currentRenderY > 0) {
        const isHit = activeJudgeResult?.judge === 'PERFECT' || activeJudgeResult?.judge === 'GREAT';
        const diff = activeJudgeResult?.centsOffset ?? 0;
        const absDiff = Math.abs(diff);

        ctx.save();

        if (isHit && activeTargetNote) {
          // 🎯 [맞았을 때: 화려한 HIT 효과]
          const hitColor = activeJudgeResult?.judge === 'PERFECT' ? '#facc15' : '#38bdf8';

          ctx.shadowBlur = 26;
          ctx.shadowColor = hitColor;
          ctx.fillStyle = hitColor;
          ctx.beginPath();
          ctx.arc(judgeX, currentRenderY, 12, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(judgeX, currentRenderY, 6, 0, Math.PI * 2);
          ctx.fill();

          ctx.font = 'black 14px Inter, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillStyle = hitColor;
          ctx.shadowBlur = 12;
          ctx.shadowColor = hitColor;
          ctx.fillText(`★ HIT! ${activeJudgeResult?.judge}`, judgeX + 18, currentRenderY - 6);

        } else if (activeTargetNote) {
          // ❌ [맞지 않을 때: 찍히는 자리를 알기 쉽게 표시]
          const isHigher = diff > 0;
          const markerColor = isHigher ? '#f43f5e' : '#06b6d4';

          // 1) 목표 자리와 찍힌 자리 사이 거리 측정 레이저 빔
          ctx.strokeStyle = markerColor;
          ctx.lineWidth = 2.5;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(judgeX, currentRenderY);
          ctx.lineTo(judgeX, targetCenterY);
          ctx.stroke();
          ctx.setLineDash([]);

          // 2) 지금 내가 찍고 있는 자리의 뚜렷한 십자선 마커 (Crosshair)
          ctx.shadowBlur = 18;
          ctx.shadowColor = markerColor;
          ctx.strokeStyle = markerColor;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(judgeX - 14, currentRenderY);
          ctx.lineTo(judgeX + 14, currentRenderY);
          ctx.moveTo(judgeX, currentRenderY - 14);
          ctx.lineTo(judgeX, currentRenderY + 14);
          ctx.stroke();

          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(judgeX, currentRenderY, 5, 0, Math.PI * 2);
          ctx.fill();

          // 3) 직관적인 오차 안내 뱃지
          const semitoneDiff = (absDiff / 100).toFixed(1);
          const directionMsg = isHigher
            ? `${t.guideLower} (${semitoneDiff}${t.semitoneHigh})`
            : `${t.guideHigher} (${semitoneDiff}${t.semitoneLow})`;

          ctx.fillStyle = isHigher ? 'rgba(244, 63, 94, 0.92)' : 'rgba(6, 182, 212, 0.92)';
          ctx.shadowBlur = 10;
          ctx.shadowColor = markerColor;
          ctx.beginPath();
          ctx.roundRect(judgeX + 20, currentRenderY - 12, 175, 24, 6);
          ctx.fill();

          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 11px Inter, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(directionMsg, judgeX + 28, currentRenderY);

        } else {
          ctx.shadowBlur = 14;
          ctx.shadowColor = '#38bdf8';
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(judgeX, currentRenderY, 6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 9. 충격파 링 애니메이션
      for (let i = shockwavesRef.current.length - 1; i >= 0; i--) {
        const sw = shockwavesRef.current[i];
        sw.radius += 2.2;
        sw.alpha -= 0.05;

        if (sw.alpha <= 0 || sw.radius >= sw.maxRadius) {
          shockwavesRef.current.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = sw.alpha;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 2.5;
        ctx.shadowBlur = 12;
        ctx.shadowColor = sw.color;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 10. 파티클 애니메이션
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.04;

        if (p.alpha <= 0) {
          particlesRef.current.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      animationId = requestAnimationFrame(render);
    };

    animationId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animationId);
  }, [currentTime, notes, currentPitch, isPlaying, dimensions, minMidi, maxMidi, midiRange]);

  return (
    <div
      ref={containerRef}
      className="relative w-full flex-1 min-h-[300px] bg-slate-900 rounded-2xl overflow-hidden border border-slate-700/80 shadow-2xl transition-all"
    >
      <canvas
        ref={canvasRef}
        width={dimensions.width}
        height={dimensions.height}
        className="w-full h-full object-fill block"
      />
      <div className="absolute top-3 left-4 text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2 select-none bg-slate-900/70 px-3 py-1 rounded-lg border border-slate-700/60 backdrop-blur-md shadow-md">
        <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse"></span>
        Pitch Roll & Real-time Hit Tracker
      </div>
    </div>
  );
};
