import os
import json
import math
from typing import List, Dict, Any, Optional

NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]

def midi_to_note_name(midi_number: int) -> str:
    """MIDI 번호(예: 60)를 음계명(예: C4)으로 변환합니다."""
    note = NOTE_NAMES[midi_number % 12]
    octave = (midi_number // 12) - 1
    return f"{note}{octave}"

def midi_to_freq(midi_number: float) -> float:
    """MIDI 번호를 주파수(Hz)로 변환합니다."""
    return 440.0 * (2.0 ** ((midi_number - 69.0) / 12.0))

def extract_melody_notes(
    vocals_wav_path: str,
    output_json_path: Optional[str] = None,
    lyrics: Optional[List[Dict[str, Any]]] = None
) -> List[Dict[str, Any]]:
    """
    Spotify의 basic-pitch를 활용하여 보컬 트랙으로부터 멜로디 노트를 추출합니다.
    잔여 악기 소리 및 가사 외 구간(전주/간주/후주) 잡음 노트를 스마트 필터링합니다.
    """
    from basic_pitch.inference import predict
    from basic_pitch import ICASSP_2022_MODEL_PATH

    print(f"[BasicPitch] Extracting clean melody notes from {vocals_wav_path}...")
    
    # onset_threshold, frame_threshold 상향으로 또렷한 보컬만 감지
    model_output, midi_data, note_events = predict(
        vocals_wav_path,
        ICASSP_2022_MODEL_PATH,
        onset_threshold=0.6,
        frame_threshold=0.45,
        minimum_note_length=90, # 90ms 미만의 미세 지터 노이즈 제거
        minimum_frequency=80.0,
        maximum_frequency=1200.0
    )

    notes = []
    for event in note_events:
        start_time, end_time, pitch_midi, amplitude, pitch_bends = event
        
        # 1. 지속시간이 너무 짧거나 진폭이 미약한 잔여 악기 노이즈 필터링
        if (end_time - start_time) < 0.09:
            continue
        if amplitude < 0.22: # 미세 반주 누음 및 잔향 컷오프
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

    # 시간순 정렬
    notes.sort(key=lambda x: x["start"])

    # 2. 가사 타임스탬프 기반 전주/간주/후주 유령 노트 필터링
    if lyrics and len(lyrics) > 0:
        first_time = lyrics[0]["time"]
        last_time = lyrics[-1]["time"]
        filtered_by_lyrics = []

        for n in notes:
            # 첫 가사 시작 1.5초 전(전주) 제외
            if n["end"] < first_time - 1.5:
                continue
            # 마지막 가사 6초 후(후주) 제외
            if n["start"] > last_time + 6.0:
                continue

            # 개별 가사 라인 매칭 확인
            in_range = False
            for i, line in enumerate(lyrics):
                c_time = line["time"]
                n_time = lyrics[i + 1]["time"] if i + 1 < len(lyrics) else c_time + 6.0
                valid_start = c_time - 1.0
                valid_end = min(n_time, c_time + 5.5)

                if n["start"] <= valid_end and n["end"] >= valid_start:
                    in_range = True
                    break

            if in_range:
                filtered_by_lyrics.append(n)
        
        notes = filtered_by_lyrics

    # 3. 겹치는 노트 정리: 한 시점에 한 음만 부를 수 있도록 진폭이 큰 노트 우선 유지
    cleaned_notes = []
    for n in notes:
        if not cleaned_notes:
            cleaned_notes.append(n)
            continue
        last = cleaned_notes[-1]
        if n["start"] < last["end"]:
            if n["amplitude"] > last["amplitude"]:
                last["end"] = n["start"]
                last["duration"] = round(last["end"] - last["start"], 3)
                if last["duration"] > 0.05:
                    cleaned_notes.append(n)
                else:
                    cleaned_notes[-1] = n
            else:
                n["start"] = last["end"]
                n["duration"] = round(n["end"] - n["start"], 3)
                if n["duration"] > 0.05:
                    cleaned_notes.append(n)
        else:
            cleaned_notes.append(n)

    if output_json_path:
        os.makedirs(os.path.dirname(output_json_path), exist_ok=True)
        with open(output_json_path, "w", encoding="utf-8") as f:
            json.dump({"notes": cleaned_notes}, f, ensure_ascii=False, indent=2)

    return cleaned_notes
