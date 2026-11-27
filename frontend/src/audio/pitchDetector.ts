/**
 * 실시간 고정밀 YIN 피치 감지 알고리즘 및 마이크 분석기
 */

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function midiToNoteName(midiNumber: number): string {
  const roundMidi = Math.round(midiNumber);
  const note = NOTE_NAMES[((roundMidi % 12) + 12) % 12];
  const octave = Math.floor(roundMidi / 12) - 1;
  return `${note}${octave}`;
}

export class PitchDetector {
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private micStream: MediaStream | null = null;
  private buffer: Float32Array = new Float32Array(2048);
  private isRunning: boolean = false;

  private threshold: number = 0.15; // YIN threshold
  private minVolumeRms: number = 0.015; // 마이크 잡음 필터링 최소 음량

  async start(): Promise<void> {
    if (this.isRunning) return;

    this.micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false, // 피치 왜곡 방지를 위해 에코캔슬 해제
        noiseSuppression: false,
        autoGainControl: false,
      },
    });

    this.audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const source = this.audioCtx.createMediaStreamSource(this.micStream);

    this.analyser = this.audioCtx.createAnalyser();
    this.analyser.fftSize = 2048; // 약 43ms (44.1kHz 기준)
    source.connect(this.analyser);

    this.isRunning = true;
  }

  stop(): void {
    if (this.micStream) {
      this.micStream.getTracks().forEach((track) => track.stop());
      this.micStream = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close();
      this.audioCtx = null;
    }
    this.isRunning = false;
  }

  /**
   * 현재 마이크 프레임의 주파수(Hz)와 MIDI 노트를 감지합니다.
   * 소리가 너무 작거나 음정이 불분명하면 null을 반환합니다.
   */
  getPitch(): { freq: number; midi: number; volume: number; noteName: string } | null {
    if (!this.isRunning || !this.analyser || !this.audioCtx) return null;

    (this.analyser as any).getFloatTimeDomainData(this.buffer);

    // 1. RMS 볼륨 계산
    let sumSquares = 0;
    for (let i = 0; i < this.buffer.length; i++) {
      sumSquares += this.buffer[i] * this.buffer[i];
    }
    const rms = Math.sqrt(sumSquares / this.buffer.length);

    if (rms < this.minVolumeRms) {
      return null; // 숨소리나 배경 잡음 무시
    }

    // 2. YIN 알고리즘 실행
    const sampleRate = this.audioCtx.sampleRate;
    const freq = this.yinPitch(this.buffer as any, sampleRate);

    if (freq === null || freq < 65 || freq > 1200) {
      // 일반적인 인간 음역대(C2 ~ D6) 범위를 벗어나면 무시
      return null;
    }

    // 3. 주파수 -> MIDI 번호 (예: 440Hz -> 69.0)
    const midi = 69 + 12 * Math.log2(freq / 440);
    const noteName = midiToNoteName(midi);

    return { freq, midi, volume: rms, noteName };
  }

  /**
   * YIN 피치 감지 알고리즘
   */
  private yinPitch(buffer: any, sampleRate: number): number | null {
    const halfLen = Math.floor(buffer.length / 2);
    const yinBuffer = new Float32Array(halfLen);

    // Step 1: Difference function
    for (let tau = 0; tau < halfLen; tau++) {
      let sum = 0;
      for (let i = 0; i < halfLen; i++) {
        const delta = buffer[i] - buffer[i + tau];
        sum += delta * delta;
      }
      yinBuffer[tau] = sum;
    }

    // Step 2: Cumulative Mean Normalized Difference Function (CMNDF)
    yinBuffer[0] = 1;
    let runningSum = 0;
    for (let tau = 1; tau < halfLen; tau++) {
      runningSum += yinBuffer[tau];
      yinBuffer[tau] = runningSum === 0 ? 1 : (yinBuffer[tau] * tau) / runningSum;
    }

    // Step 3: Absolute threshold
    let tauEstimate = -1;
    for (let tau = 2; tau < halfLen; tau++) {
      if (yinBuffer[tau] < this.threshold) {
        while (tau + 1 < halfLen && yinBuffer[tau + 1] < yinBuffer[tau]) {
          tau++;
        }
        tauEstimate = tau;
        break;
      }
    }

    if (tauEstimate === -1) {
      return null;
    }

    // Step 4: Parabolic interpolation (정밀 보간)
    const x0 = tauEstimate < 1 ? tauEstimate : tauEstimate - 1;
    const x2 = tauEstimate + 1 < halfLen ? tauEstimate + 1 : tauEstimate;
    let betterTau = tauEstimate;

    if (x0 !== tauEstimate && x2 !== tauEstimate) {
      const s0 = yinBuffer[x0];
      const s1 = yinBuffer[tauEstimate];
      const s2 = yinBuffer[x2];
      const bottom = 2 * (2 * s1 - s2 - s0);
      if (bottom !== 0) {
        betterTau = tauEstimate + (s2 - s0) / bottom;
      }
    }

    const frequency = sampleRate / betterTau;
    return frequency;
  }
}

export interface PitchJudgeResult {
  judge: 'PERFECT' | 'GREAT' | 'GOOD' | 'MISS';
  centsDiff: number;    // 절댓값 오차 (0 ~ 600)
  centsOffset: number;  // 부호 있는 오차: +면 높음(♯), -면 낮음(♭)
  userNoteName: string;
  targetNoteName: string;
}

/**
 * 사용자 피치(userMidi)와 타겟 멜로디(targetMidi)를 비교하여 판정을 계산합니다.
 * 남녀 음역대 차이(옥타브 차이)를 자동 보정합니다.
 */
export function judgePitch(
  userMidi: number,
  targetMidi: number
): PitchJudgeResult {
  // 옥타브 정규화 (사용자가 1옥타브 낮게/높게 불러도 인정)
  let diff = userMidi - targetMidi;
  while (diff > 6) diff -= 12;
  while (diff < -6) diff += 12;

  const centsOffset = Math.round(diff * 100);
  const centsDiff = Math.abs(centsOffset);

  let judge: 'PERFECT' | 'GREAT' | 'GOOD' | 'MISS';
  if (centsDiff <= 45) {
    judge = 'PERFECT';
  } else if (centsDiff <= 90) {
    judge = 'GREAT';
  } else if (centsDiff <= 160) {
    judge = 'GOOD';
  } else {
    judge = 'MISS';
  }

  return {
    judge,
    centsDiff,
    centsOffset,
    userNoteName: midiToNoteName(userMidi),
    targetNoteName: midiToNoteName(targetMidi),
  };
}
