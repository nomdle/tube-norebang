import os
import re
import json
import hashlib
import asyncio
from pathlib import Path
from typing import Dict, Any, Optional
from fastapi import FastAPI, HTTPException, Query, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from pipeline.downloader import extract_video_info, download_audio
from pipeline.separator import separate_vocals
from pipeline.pitch_extractor import extract_melody_notes
from pipeline.lyrics import fetch_lyrics

app = FastAPI(title="Tube-Norebang API", version="1.0.0")

# CORS 설정 (보안 강화: 와일드카드 Origin과 credentials=True 충돌 방지)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
CACHE_DIR = os.path.join(BASE_DIR, "cache")
os.makedirs(CACHE_DIR, exist_ok=True)

# 정적 파일(반주 mp3 등) 제공
app.mount("/cache", StaticFiles(directory=CACHE_DIR), name="cache")

# 진행 상태 추적
TASKS_STATUS: Dict[str, Dict[str, Any]] = {}

# URL 및 입력값 보안 검증 (SSRF 및 인젝션 방어)
YOUTUBE_URL_REGEX = re.compile(
    r"^(https?://)?(www\.|m\.|music\.)?(youtube\.com/(watch\?v=|shorts/|embed/)|youtu\.be/)[a-zA-Z0-9_-]{11}(.*)?$"
)

def validate_youtube_url(url: str) -> None:
    """유효한 YouTube 및 YouTube Music URL인지 엄격히 검증하여 SSRF 방어"""
    if not url or not isinstance(url, str):
        raise HTTPException(status_code=400, detail="유효한 URL을 입력해 주세요.")
    url_clean = url.strip()
    if not YOUTUBE_URL_REGEX.match(url_clean):
        raise HTTPException(
            status_code=400,
            detail="유효한 YouTube 또는 YouTube Music 링크만 지원합니다 (예: https://www.youtube.com/watch?v=...)"
        )

def validate_safe_id(identifier: str) -> str:
    """비디오 ID / 태스크 ID의 경로 탐색(Path Traversal) 공격 방어 검증"""
    if not identifier or not re.match(r"^[a-zA-Z0-9_-]{1,64}$", identifier):
        raise HTTPException(status_code=400, detail="유효하지 않은 식별자(ID) 형식입니다.")
    
    # Path Traversal 방어: 정규화된 절대 경로가 CACHE_DIR 내부인지 확인
    resolved = (Path(CACHE_DIR) / identifier).resolve()
    cache_resolved = Path(CACHE_DIR).resolve()
    if not str(resolved).startswith(str(cache_resolved)):
        raise HTTPException(status_code=400, detail="허용되지 않은 파일 경로 접근입니다.")
    return identifier

def get_video_id_from_url(url: str) -> str:
    """URL에서 즉시 YouTube Video ID를 파싱하거나 해시를 생성합니다 (0ms)."""
    match = re.search(r'(?:v=|\/|youtu\.be\/|shorts\/)([a-zA-Z0-9_-]{11})', url)
    if match:
        return match.group(1)
    # 매칭 실패 시 URL의 MD5 해시 사용
    return hashlib.md5(url.encode('utf-8')).hexdigest()[:12]

class ProcessRequest(BaseModel):
    url: str

@app.get("/")
def read_root():
    return {"status": "ok", "message": "Tube-Norebang Backend is running!"}

@app.get("/api/cached-songs")
def get_cached_songs():
    """캐시된 곡 목록을 최신순으로 반환합니다."""
    songs = []
    if not os.path.exists(CACHE_DIR):
        return {"songs": []}

    for item in os.listdir(CACHE_DIR):
        folder_path = os.path.join(CACHE_DIR, item)
        if os.path.isdir(folder_path):
            meta_path = os.path.join(folder_path, "meta.json")
            if os.path.exists(meta_path):
                try:
                    with open(meta_path, "r", encoding="utf-8") as f:
                        meta = json.load(f)
                    mtime = os.path.getmtime(meta_path)
                    songs.append({
                        "id": meta.get("id", item),
                        "title": meta.get("title", "제목 없음"),
                        "artist": meta.get("artist", "알 수 없는 아티스트"),
                        "duration": meta.get("duration", 0),
                        "thumbnail": meta.get("thumbnail"),
                        "audio_url": meta.get("audio_url", f"/cache/{item}/instrumental.mp3"),
                        "updated_at": mtime
                    })
                except Exception as e:
                    print(f"Error reading meta for {item}: {e}")

    # 최신 등록순 정렬
    songs.sort(key=lambda x: x["updated_at"], reverse=True)
    return {"songs": songs}

@app.delete("/api/cached-songs/{video_id}")
def delete_cached_song(video_id: str):
    """특정 캐시 곡을 안전하게 삭제합니다 (Path Traversal 방지)."""
    safe_id = validate_safe_id(video_id)
    target_folder = os.path.join(CACHE_DIR, safe_id)
    if os.path.exists(target_folder):
        import shutil
        shutil.rmtree(target_folder, ignore_errors=True)
        if safe_id in TASKS_STATUS:
            del TASKS_STATUS[safe_id]
        return {"success": True, "message": f"{safe_id} 캐시가 삭제되었습니다."}
    raise HTTPException(status_code=404, detail="Song not found")

@app.get("/api/info")
def get_info(url: str = Query(..., description="YouTube URL")):
    validate_youtube_url(url)
    try:
        info = extract_video_info(url)
        video_id = info["id"]
        safe_id = validate_safe_id(video_id)
        meta_file = os.path.join(CACHE_DIR, safe_id, "meta.json")
        is_cached = os.path.exists(meta_file)
        return {"success": True, "info": info, "is_cached": is_cached}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to fetch video info: {str(e)}")

def run_pipeline_task(task_id: str, url: str, video_id: str):
    task_folder = os.path.join(CACHE_DIR, video_id)
    os.makedirs(task_folder, exist_ok=True)
    meta_path = os.path.join(task_folder, "meta.json")

    try:
        # 1. 이미 캐시가 존재하는지 확인
        if os.path.exists(meta_path):
            with open(meta_path, "r", encoding="utf-8") as f:
                meta = json.load(f)
            TASKS_STATUS[task_id] = {
                "status": "completed",
                "progress": 100,
                "step": "완료 (캐시됨)",
                "data": meta
            }
            return

        # 2. 비디오 정보 추출 (백그라운드에서 실행)
        TASKS_STATUS[task_id] = {"status": "processing", "progress": 15, "step": "유튜브 영상 정보 분석 중..."}
        info = extract_video_info(url)
        
        # 3. 오디오 다운로드
        TASKS_STATUS[task_id] = {"status": "processing", "progress": 30, "step": "고음질 오디오 다운로드 중..."}
        audio_path = download_audio(url, task_folder)

        # 4. 보컬 / 반주 분리 (Demucs)
        TASKS_STATUS[task_id] = {"status": "processing", "progress": 55, "step": "AI 보컬 제거 및 반주(MR) 분리 중..."}
        vocals_path, instrumental_path = separate_vocals(audio_path, task_folder)

        # 5. 싱크 가사 사전 조회 (노이즈 필터링 기준선 확보)
        TASKS_STATUS[task_id] = {"status": "processing", "progress": 70, "step": "실시간 싱크 가사 연동 중..."}
        lyrics = fetch_lyrics(info["title"], info.get("artist", ""), duration=info.get("duration", 0))
        lyrics_json_path = os.path.join(task_folder, "lyrics.json")
        with open(lyrics_json_path, "w", encoding="utf-8") as f:
            json.dump({"lyrics": lyrics}, f, ensure_ascii=False, indent=2)

        # 6. 보컬 멜로디 노트 추출 (Basic Pitch + 가사 구간 스마트 필터링)
        TASKS_STATUS[task_id] = {
            "status": "processing",
            "progress": 75,
            "step": "원곡 보컬 멜로디 정밀 음정 분석 중 (약 15초 소요)..."
        }

        stop_ticker = False
        def tick_progress():
            cur = 75
            while not stop_ticker and cur < 95:
                import time
                time.sleep(2)
                if stop_ticker:
                    break
                cur += 3
                if task_id in TASKS_STATUS and TASKS_STATUS[task_id]["status"] == "processing":
                    TASKS_STATUS[task_id]["progress"] = min(cur, 95)

        import threading
        ticker_thread = threading.Thread(target=tick_progress, daemon=True)
        ticker_thread.start()

        notes_json_path = os.path.join(task_folder, "notes.json")
        try:
            notes = extract_melody_notes(vocals_path, notes_json_path, lyrics=lyrics)
        finally:
            stop_ticker = True

        # 7. 전체 메타데이터 통합 저장
        result_data = {
            "id": video_id,
            "title": info["title"],
            "artist": info.get("artist", ""),
            "duration": info.get("duration", 0),
            "thumbnail": info.get("thumbnail"),
            "audio_url": f"/cache/{video_id}/instrumental.mp3",
            "notes": notes,
            "lyrics": lyrics
        }
        with open(meta_path, "w", encoding="utf-8") as f:
            json.dump(result_data, f, ensure_ascii=False, indent=2)

        TASKS_STATUS[task_id] = {
            "status": "completed",
            "progress": 100,
            "step": "모든 준비 완료!",
            "data": result_data
        }
        print(f"[Pipeline] Successfully processed {video_id} ({info['title']})")
    except Exception as e:
        print(f"[Pipeline Error] {e}")
        TASKS_STATUS[task_id] = {
            "status": "failed",
            "progress": 0,
            "step": f"오류 발생: {str(e)}",
            "error": str(e)
        }

@app.post("/api/process")
def start_process(req: ProcessRequest, background_tasks: BackgroundTasks):
    validate_youtube_url(req.url)
    try:
        # URL에서 0ms 만에 즉시 video_id 파싱
        video_id = get_video_id_from_url(req.url)
        safe_id = validate_safe_id(video_id)
        task_id = safe_id

        # 이미 완료된 캐시가 있는지 즉시 확인
        meta_path = os.path.join(CACHE_DIR, safe_id, "meta.json")
        if os.path.exists(meta_path):
            with open(meta_path, "r", encoding="utf-8") as f:
                cached_data = json.load(f)
            return {
                "task_id": task_id,
                "status": "completed",
                "progress": 100,
                "step": "완료 (캐시)",
                "data": cached_data
            }

        # 백그라운드 태스크로 즉시 위임하고 0.01초 만에 응답 반환
        TASKS_STATUS[task_id] = {
            "status": "processing",
            "progress": 5,
            "step": "분석 작업이 등록되었습니다. 시작합니다..."
        }
        background_tasks.add_task(run_pipeline_task, task_id, req.url, safe_id)

        return {
            "task_id": task_id,
            "status": "processing",
            "progress": 5,
            "step": "작업이 등록되었습니다."
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/api/status/{task_id}")
def check_status(task_id: str):
    safe_id = validate_safe_id(task_id)
    if safe_id not in TASKS_STATUS:
        # 혹시 이미 디스크에 완료된 파일이 있는지 확인
        meta_path = os.path.join(CACHE_DIR, safe_id, "meta.json")
        if os.path.exists(meta_path):
            with open(meta_path, "r", encoding="utf-8") as f:
                cached_data = json.load(f)
            return {
                "status": "completed",
                "progress": 100,
                "step": "완료 (캐시)",
                "data": cached_data
            }
        raise HTTPException(status_code=404, detail="Task not found")

    return TASKS_STATUS[safe_id]
