import os
import json
import heapq
import itertools
from typing import List, Dict, Any, Optional, Tuple

import numpy as np
import soundfile as sf

NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]

def midi_to_note_name(midi_number: int) -> str:
    """MIDI 번호(예: 60)를 음계명(예: C4)으로 변환합니다."""
    note = NOTE_NAMES[midi_number % 12]
    octave = (midi_number // 12) - 1
    return f"{note}{octave}"

def midi_to_freq(midi_number: float) -> float:
    """MIDI 번호를 주파수(Hz)로 변환합니다."""
    return 440.0 * (2.0 ** ((midi_number - 69.0) / 12.0))

def _load_vocal_rms_profile(vocals_wav_path: str) -> Tuple[Optional[np.ndarray], int, float]:
    """보컬 WAV를 모노로 로드하고 적응형 RMS 노이즈 임계값을 계산합니다."""
    try:
        audio, sr = sf.read(vocals_wav_path, dtype="float32", always_2d=False)
        if audio.ndim > 1:
            audio = audio.mean(axis=1)
        if audio.size == 0 or sr <= 0:
            return None, 0, 0.005

        hop = max(1, int(0.1 * sr))
        usable = (audio.size // hop) * hop
        if usable > 0:
            frames = audio[:usable].reshape(-1, hop)
            frame_rms = np.sqrt(np.mean(frames * frames, axis=1))
            p95_rms = float(np.percentile(frame_rms, 95))
        else:
            p95_rms = float(np.sqrt(np.mean(audio * audio)))

        rms_floor = max(0.005, p95_rms * 0.05) if p95_rms > 0 else 0.005
        return audio, sr, rms_floor
    except Exception as e:
        print(f"[BasicPitch] Warning: Failed to load vocal RMS profile: {e}")
        return None, 0, 0.0

def _resolve_overlaps(notes: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """
    한 시점에 하나의 주선율만 남도록 겹치는 노트를 정리합니다.
    짧은 고조파/자음 피크가 긴 롱톤 노트를 자르더라도 뒷부분 꼬리를 보존합니다.
    """
    counter = itertools.count()
    heap = [(n["start"], next(counter), dict(n)) for n in notes]
    heapq.heapify(heap)

    cleaned: List[Dict[str, Any]] = []
    while heap:
        _, _, n = heapq.heappop(heap)
        if not cleaned or n["start"] >= cleaned[-1]["end"]:
            if n["duration"] > 0.05:
                cleaned.append(n)
            continue

        last = cleaned[-1]
        if n["amplitude"] > last["amplitude"]:
            orig_end = last["end"]
            last["end"] = n["start"]
            last["duration"] = round(last["end"] - last["start"], 3)
            if last["duration"] <= 0.05:
                cleaned.pop()
            if n["duration"] > 0.05:
                cleaned.append(n)
            if orig_end - n["end"] > 0.06:
                tail = dict(last)
                tail["start"] = n["end"]
                tail["end"] = orig_end
                tail["duration"] = round(orig_end - n["end"], 3)
                heapq.heappush(heap, (tail["start"], next(counter), tail))
        else:
            new_start = last["end"]
            new_dur = round(n["end"] - new_start, 3)
            if new_dur > 0.05:
                n["start"] = new_start
                n["duration"] = new_dur
                heapq.heappush(heap, (n["start"], next(counter), n))

    return cleaned

def extract_melody_notes(
    vocals_wav_path: str,
    output_json_path: Optional[str] = None,
    lyrics: Optional[List[Dict[str, Any]]] = None
) -> List[Dict[str, Any]]:
    """
    Spotify의 basic-pitch를 활용하여 보컬 트랙으로부터 멜로디 노트를 추출합니다.
    보컬 음원 자체의 RMS 에너지 게이팅으로 무음/반주 누음 노이즈를 제거하고
    부드러운 보컬과 롱톤 구간까지 빠짐없이 보존합니다.
    """
    from basic_pitch.inference import predict
    from basic_pitch import ICASSP_2022_MODEL_PATH

    print(f"[BasicPitch] Extracting clean melody notes from {vocals_wav_path}...")

    # 조용한 벌스/가성/롱톤 보컬 누락을 막기 위해 민감도를 균형 있게 설정
    model_output, midi_data, note_events = predict(
        vocals_wav_path,
        ICASSP_2022_MODEL_PATH,
        onset_threshold=0.42,
        frame_threshold=0.22,
        minimum_note_length=60,
        minimum_frequency=80.0,
        maximum_frequency=1200.0
    )

    audio, sr, rms_floor = _load_vocal_rms_profile(vocals_wav_path)

    notes = []
    for event in note_events:
        start_time, end_time, pitch_midi, amplitude, pitch_bends = event

        # 1. 극단적으로 짧은 지터 노이즈 및 미약한 신뢰도 제거
        if (end_time - start_time) < 0.06:
            continue
        if amplitude < 0.10:
            continue

        # 2. 보컬 트랙 실제 RMS 에너지 검증 (전주/간주/후주 반주 누음 필터링)
        if audio is not None and sr > 0:
            s0 = max(0, int(start_time * sr))
            s1 = min(audio.size, int(end_time * sr))
            if s1 > s0:
                seg = audio[s0:s1]
                note_rms = float(np.sqrt(np.mean(seg * seg)))
                if note_rms < rms_floor:
                    continue

        midi_round = int(round(pitch_midi))
        notes.append({
            "start": round(float(start_time), 3),
            "end": round(float(end_time), 3),
            "duration": round(float(end_time - start_time), 3),
            "midi": midi_round,
            "note_name": midi_to_note_name(midi_round),
            "freq": round(float(midi_to_freq(midi_round)), 2),
            "amplitude": round(float(amplitude), 3)
        })

    # 시간순 정렬 및 겹치는 노트 정리 (가사 타임스탬프 기반 파괴적 삭제는 수행하지 않음)
    notes.sort(key=lambda x: x["start"])
    cleaned_notes = _resolve_overlaps(notes)

    if output_json_path:
        os.makedirs(os.path.dirname(output_json_path), exist_ok=True)
        with open(output_json_path, "w", encoding="utf-8") as f:
            json.dump({"notes": cleaned_notes}, f, ensure_ascii=False, indent=2)

    return cleaned_notes
