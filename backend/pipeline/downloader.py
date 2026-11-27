import os
import re
import json
import yt_dlp
from typing import Dict, Any, Optional

COMMON_YDL_OPTS = {
    'no_color': True,
    'quiet': False,
    'no_warnings': True,
    'extractor_args': {
        'youtube': {
            'player_client': ['android', 'web', 'mweb']
        }
    }
}

def clean_error_message(err_msg: str) -> str:
    """yt-dlp 에러 메시지를 한국어 친화적으로 변환합니다."""
    # ANSI escape code 제거
    clean = re.sub(r'\x1b\[[0-9;]*m', '', str(err_msg))
    clean = re.sub(r'\[0;[0-9]*m', '', clean)

    if "This video is not available" in clean:
        return "해당 유튜브 영상은 삭제되었거나 비공개, 또는 국가 제한으로 인해 다운로드할 수 없습니다. 다른 영상 링크를 입력해 주세요."
    if "Private video" in clean:
        return "비공개 영상입니다. 공개 영상 링크를 입력해 주세요."
    if "Sign in to confirm your age" in clean or "login" in clean.lower():
        return "연령 제한(성인 인증)이 설정된 영상입니다. 전체 공개 영상 링크를 이용해 주세요."
    if "Video unavailable" in clean:
        return "동영상을 재생할 수 없습니다. 정상 작동하는 유튜브 링크인지 확인해 주세요."

    return clean

def extract_video_info(url: str) -> Dict[str, Any]:
    """유튜브 URL로부터 메타데이터(제목, 채널, 길이, 썸네일 등)를 추출합니다."""
    ydl_opts = {
        **COMMON_YDL_OPTS,
        'extract_flat': False,
    }
    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=False)
            if not info:
                raise ValueError("영상 정보를 불러올 수 없습니다.")
            return {
                'id': info.get('id'),
                'title': info.get('title'),
                'artist': info.get('artist') or info.get('uploader') or info.get('channel', 'Unknown'),
                'duration': info.get('duration', 0),
                'thumbnail': info.get('thumbnail'),
                'url': url
            }
    except Exception as e:
        raise RuntimeError(clean_error_message(str(e)))

def download_audio(url: str, output_dir: str) -> str:
    """
    유튜브 URL에서 오디오를 최고 음질의 WAV 파일로 다운로드합니다.
    저장 경로: output_dir/audio.wav
    """
    os.makedirs(output_dir, exist_ok=True)
    target_path = os.path.join(output_dir, "audio.wav")
    
    if os.path.exists(target_path):
        return target_path

    ydl_opts = {
        **COMMON_YDL_OPTS,
        'format': 'bestaudio/best',
        'outtmpl': os.path.join(output_dir, 'audio.%(ext)s'),
        'postprocessors': [{
            'key': 'FFmpegExtractAudio',
            'preferredcodec': 'wav',
            'preferredquality': '192',
        }],
    }

    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            ydl.download([url])
    except Exception as e:
        raise RuntimeError(clean_error_message(str(e)))

    return target_path
