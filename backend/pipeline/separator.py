import os
import subprocess
import sys
import shutil
from typing import Tuple

def separate_vocals(audio_path: str, output_dir: str) -> Tuple[str, str]:
    """
    Demucs (htdemucs --two-stems=vocals)를 사용하여 오디오 파일에서
    보컬과 반주(MR)를 분리합니다.
    
    Returns:
        (vocals_path, instrumental_path)
    """
    os.makedirs(output_dir, exist_ok=True)
    vocals_target = os.path.join(output_dir, "vocals.wav")
    instrumental_target = os.path.join(output_dir, "instrumental.mp3")

    # 이미 처리된 캐시가 있으면 바로 반환
    if os.path.exists(vocals_target) and os.path.exists(instrumental_target):
        return vocals_target, instrumental_target

    # demucs는 기본적으로 <output_dir>/htdemucs/<filename>/ 경로에 출력함
    temp_demucs_dir = os.path.join(output_dir, "demucs_temp")
    os.makedirs(temp_demucs_dir, exist_ok=True)

    python_executable = sys.executable

    # --two-stems=vocals: vocals와 no_vocals 두 개만 빠르게 분리
    cmd = [
        python_executable, "-m", "demucs.separate",
        "-n", "htdemucs",
        "--two-stems", "vocals",
        "-o", temp_demucs_dir,
        audio_path
    ]

    print(f"[Demucs] Running separation on {audio_path}...")
    result = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"Demucs separation failed:\n{result.stderr}")

    # 생성된 파일 위치 찾기
    track_name = os.path.splitext(os.path.basename(audio_path))[0]
    result_folder = os.path.join(temp_demucs_dir, "htdemucs", track_name)
    
    gen_vocals = os.path.join(result_folder, "vocals.wav")
    gen_no_vocals = os.path.join(result_folder, "no_vocals.wav")

    if not os.path.exists(gen_vocals) or not os.path.exists(gen_no_vocals):
        raise FileNotFoundError(f"Separation output not found in {result_folder}")

    # vocals.wav 복사
    shutil.copy2(gen_vocals, vocals_target)

    # 브라우저 재생 및 빠른 전송을 위해 no_vocals(반주)를 MP3로 변환 (ffmpeg)
    ffmpeg_cmd = [
        "ffmpeg", "-y", "-i", gen_no_vocals,
        "-codec:a", "libmp3lame", "-qscale:a", "2",
        instrumental_target
    ]
    subprocess.run(ffmpeg_cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    # 임시 demucs 폴더 정리
    try:
        shutil.rmtree(temp_demucs_dir)
    except Exception as e:
        print(f"Warning: Failed to clean up temp demucs dir: {e}")

    return vocals_target, instrumental_target
