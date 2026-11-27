import re
import requests
from typing import List, Dict, Any, Optional

LRC_REGEX = re.compile(r'\[(\d{2}):(\d{2})(?:\.(\d{2,3}))?\](.*)')

def parse_lrc(lrc_text: str) -> List[Dict[str, Any]]:
    """LRC 문자열을 시간(초)과 텍스트 리스트로 변환합니다."""
    lines = []
    for line in lrc_text.splitlines():
        match = LRC_REGEX.match(line.strip())
        if match:
            minutes = int(match.group(1))
            seconds = int(match.group(2))
            fraction_str = match.group(3) or "0"
            fraction = float("0." + fraction_str)
            time_in_seconds = round(minutes * 60 + seconds + fraction, 2)
            text = match.group(4).strip()
            if text: # 빈 줄 제외
                lines.append({
                    "time": time_in_seconds,
                    "text": text
                })
    lines.sort(key=lambda x: x["time"])
    return lines

def fetch_lyrics(title: str, artist: str = "") -> List[Dict[str, Any]]:
    """
    LRCLIB (오픈소스 가사 DB API)로부터 싱크 가사(.lrc)를 조회합니다.
    """
    try:
        # 1차 시도: 곡명과 아티스트로 검색
        url = "https://lrclib.net/api/search"
        params = {"q": f"{artist} {title}".strip()}
        headers = {"User-Agent": "TubeNorebangApp/1.0"}
        resp = requests.get(url, params=params, headers=headers, timeout=5)
        
        if resp.status_code == 200:
            results = resp.json()
            for item in results:
                synced_lyrics = item.get("syncedLyrics")
                if synced_lyrics:
                    return parse_lrc(synced_lyrics)

        # 2차 시도: 곡명만으로 재검색 (괄호나 특수문자 제거 후)
        clean_title = re.sub(r'[\(\[].*?[\)\]]', '', title).strip()
        params = {"track_name": clean_title}
        resp = requests.get(url, params=params, headers=headers, timeout=5)
        if resp.status_code == 200:
            results = resp.json()
            for item in results:
                synced_lyrics = item.get("syncedLyrics")
                if synced_lyrics:
                    return parse_lrc(synced_lyrics)
                    
    except Exception as e:
        print(f"[LRCLIB] Warning: Failed to fetch lyrics: {e}")

    return []
