# 🎤 Tube Norebang (YouTube AI Karaoke & Pitch Rhythm Game)

<div align="center">

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Python](https://img.shields.io/badge/Python-3.10%2B-blue.svg)
![PyTorch](https://img.shields.io/badge/PyTorch-2.0%2B%20CUDA-ee4c2c.svg)
![React](https://img.shields.io/badge/React-19-61dafb.svg)
![Vite](https://img.shields.io/badge/Vite-8-646cff.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5%2B-3178c6.svg)
![FastAPI](https://img.shields.io/badge/FastAPI-0.110%2B-009688.svg)

**[ 🇰🇷 한국어 ](#-tube-norebang---한국어)** | **[ 🇺🇸 English ](#-tube-norebang---english)** | **[ 🇯🇵 日本語 ](#-tube-norebang---日本語)**

</div>

---

## 🇰🇷 Tube Norebang - 한국어

유튜브 또는 유튜브 뮤직의 URL만 입력하면, **AI가 고품질 반주(MR)와 보컬을 즉시 분리**하고 **원곡의 멜로디 피치(음정) 및 싱크 가사를 추출**하여, 플레이어의 **마이크 음성을 60FPS로 실시간 채점**하는 차세대 인터랙티브 AI 노래방 & 피치 리듬게임 플랫폼입니다.

### 🌟 주요 기능

1. **Meta Demucs v4 기반 고음질 보컬 분리 (MR 추출)**
   - 최신 하이브리드 트랜스포머(`htdemucs`) 모델을 적용하여 원곡의 음질 훼손 없이 선명한 반주(MR)와 보컬 음원을 초고속 분리합니다 (NVIDIA RTX GPU 가속 지원).
2. **Spotify Basic Pitch AI 기반 정밀 멜로디 추출**
   - 분리된 보컬 트랙에서 프레임별 주파수(Hz), MIDI 노트 번호, 음표 지속시간을 완벽 분석합니다.
   - 전주, 간주, 후주 등 가사가 없는 구간의 잡음 노트를 스마트하게 필터링하는 음정 정제 엔진이 탑재되어 있습니다.
3. **타임스탬프 기반 싱크 가사 실시간 연동**
   - LRCLIB API와 연동하여 음악 재생 시간에 맞춰 한 줄 가사 하이라이트 및 다음 소절 미리보기를 제공합니다.
4. **초저지연 60FPS 마이크 피치 감지 (YIN 알고리즘)**
   - Web Audio API 기반의 고정밀 YIN 피치 디텍터를 통해 사용자의 마이크 입력을 실시간 분석합니다.
   - 남녀 음역대 차이를 자동으로 인식하여 올바른 옥타브로 보정해 주는 **옥타브 불변성(Octave Invariance)**을 지원합니다.
5. **화려한 리듬게임 스타일 피치 롤 & 타격 판정**
   - 실시간 곡 음역대에 맞춰 캔버스 상하단이 잘리지 않는 **동적 MIDI 범위 자동 최적화**.
   - `PERFECT`, `GREAT`, `GOOD`, `MISS` 4단계 리얼타임 판정 시스템, 콤보 및 스코어 누적.
   - **적중 시**: 캔버스 쇽웨이브(Shockwave) 충격파 파티클 및 HIT 효과.
   - **음정 오차 시**: 뚜렷한 십자선 마커(Crosshair), 실시간 오차 거리 레이저 빔 및 `▲/▼` 반음 단위 오차 안내 뱃지 제공.
6. **글로벌 다국어 지원 (한국어 / 日本語)**
   - 랜딩 페이지 및 상단 네비게이션에서 한국어와 일본어를 즉시 전환할 수 있습니다.
   - 로컬 스토리지에 언어 설정이 저장되어 브라우저 새로고침이나 태블릿 접속 시에도 유지됩니다.
7. **태블릿 & 스마트폰 무선 마이크 접속 (HTTPS)**
   - Vite HTTPS 환경을 통해 로컬 네트워크 내의 아이패드, 갤럭시 탭, 스마트폰 크롬 브라우저에서 마이크 권한 차단 없이 무선 노래방으로 즐길 수 있습니다.

### 📋 시스템 요구사항
- **OS**: Windows 10/11, macOS, Linux
- **Python**: 3.10 이상 (NVIDIA GPU 및 CUDA 환경 강력 권장)
- **Node.js**: 18.0 이상
- **FFmpeg**: 시스템 PATH 등록 필수 (`demucs` 및 오디오 추출에 필요)

### 🚀 빠른 시작

#### 1. 레포지토리 클론 및 의존성 설치
```bash
git clone https://github.com/nomdle/tube-norebang.git
cd tube-norebang

# 백엔드 가상환경 설정 및 패키지 설치
cd backend
python -m venv venv
# Windows:
.\venv\Scripts\activate
# Linux/macOS:
# source venv/bin/activate
pip install -r requirements.txt

# 프론트엔드 패키지 설치
cd ../frontend
npm install
```

#### 2. 원클릭 실행 (Windows)
프로젝트 루트 디렉토리에서 아래 스크립트를 실행합니다:
```powershell
# PowerShell 실행
.\run.ps1

# 또는 배치 파일 더블 클릭
start.bat
```
- **PC 브라우저 접속**: `https://localhost:3000`
- **태블릿 / 모바일 접속**: 터미널에 표시되는 로컬 IP 주소(예: `https://192.168.0.x:3000`)로 접속

---

## 🇺🇸 Tube Norebang - English

**Tube Norebang** is an interactive AI-powered karaoke & pitch-hit rhythm game platform. Simply paste any YouTube or YouTube Music link, and the system **instantly isolates vocal and instrumental (MR) tracks**, **extracts vocal melody notes and synchronized lyrics**, and **grades your microphone pitch in real time at 60 FPS**.

### 🌟 Key Features

1. **Meta Demucs v4 Vocal Separation (High-Fidelity Instrumental Extraction)**
   - Employs the latest hybrid transformer (`htdemucs`) model with GPU acceleration (NVIDIA CUDA) to separate crisp instrumental audio without quality degradation.
2. **Spotify Basic Pitch AI for Note Extraction**
   - Transcribes frame-by-frame pitch (Hz), MIDI note numbers, and durations from separated vocal stems.
   - Features a smart lyric-boundary filter to eliminate background ghost notes during instrumental solos.
3. **Real-time Synchronized Lyrics**
   - Automatically fetches synced LRC lyrics via LRCLIB API with real-time highlighted current lines and next-line previews.
4. **Ultra Low-Latency 60 FPS Pitch Detection (YIN Algorithm)**
   - Web Audio API implementation of the high-accuracy YIN pitch detector.
   - Built-in **Octave Invariance** to comfortably accommodate both male and female vocal ranges.
5. **Arcade-Style Pitch Visualizer & Dynamic Judgement**
   - **Dynamic MIDI Range**: Dynamically scales the canvas based on song pitch ranges to eliminate vertical clipping.
   - Real-time judgment tiers: `PERFECT`, `GREAT`, `GOOD`, and `MISS` with combo multipliers.
   - **On Hit**: Shockwave ring ripples and spark explosions.
   - **Off Pitch**: Crosshair targeting reticle, distance laser beam, and semitone offset direction indicators (`▲ Higher` / `▼ Lower`).
6. **Bilingual Support (Korean & Japanese)**
   - Instant language switching between Korean and Japanese with persisted settings via localStorage.
7. **Mobile & Tablet Ready over Local HTTPS**
   - Fully accessible on iPads, Android tablets, and smartphones over local LAN with microphone security compliance.

### 📋 Prerequisites
- **Python**: 3.10+ (NVIDIA GPU with CUDA recommended)
- **Node.js**: 18.0+
- **FFmpeg**: Installed and added to system PATH

### 🚀 Getting Started

#### 1. Clone & Install
```bash
git clone https://github.com/nomdle/tube-norebang.git
cd tube-norebang

# Backend setup
cd backend
python -m venv venv
# Windows:
.\venv\Scripts\activate
# Linux/macOS:
# source venv/bin/activate
pip install -r requirements.txt

# Frontend setup
cd ../frontend
npm install
```

#### 2. Launch (Windows One-Click)
```powershell
.\run.ps1
# or double-click start.bat
```
- Open `https://localhost:3000` on your desktop browser.
- Open `https://<YOUR_LOCAL_IP>:3000` on your mobile device or tablet.

---

## 🇯🇵 Tube Norebang - 日本語

**Tube Norebang（チューブカラオケ）**は、YouTubeまたはYouTube MusicのURLを入力するだけで、**AIが高精度にボーカルを除去（伴奏/オケ音源抽出）**し、**原曲のボーカルメロディ音程と同期歌詞を自動抽出**して、プレイヤーの**マイク音程を60FPSでリアルタイム採点**する次世代型インタラクティブカラオケ＆リズムゲームです。

### 🌟 主な機能

1. **Meta Demucs v4 による高音質ボーカル分離（カラオケ伴奏抽出）**
   - 最新のハイブリッドトランスフォーマーモデル（`htdemucs`）とCUDA GPUアクセラレーションにより、音質劣化を抑えながら高速にボーカルと伴奏を分離します。
2. **Spotify Basic Pitch AI による高精度メロディノート抽出**
   - 分離したボーカル音源からフレーム単位で周波数（Hz）、MIDIノート番号、音長を自動解析。
   - 前奏・間奏・後奏など歌唱のない区間のノイズノートを歌詞タイムスタンプに基づいて自動除外するスマートフィルタを搭載。
3. **同期歌詞のリアルタイム表示**
   - LRCLIB APIと連動し、再生位置に合わせた現在行のハイライトおよび次行のプレビューを表示。
4. **超低遅延60FPSマイク音程検出（YINアルゴリズム）**
   - Web Audio APIによる高精度なYINピッチ検出器を採用。
   - 男女の音域の違い（オクターブ差）を自動補正する**オクターブ不変性（Octave Invariance）**に対応。
5. **アーケードゲームスタイルのピッチロール＆ヒットエフェクト**
   - 楽曲の音域に合わせて描画範囲を自動調整する**動的MIDIレンジスケーリング**（上下の音符切れを完全に防止）。
   - `PERFECT`、`GREAT`、`GOOD`、`MISS` の4段階リアルタイム判定とコンボ・スコア集計。
   - **ヒット時**：衝撃波（Shockwave）リングとスパークパーティクルエフェクト。
   - **ズレ時**：照準クロスヘア、目標音程との距離レーザービーム、半音単位のガイドバッジ（`▲ 上げてください！` / `▼ 下げてください！`）を表示。
6. **多言語対応（韓国語・日本語の即時切り替え）**
   - ランディングページおよびヘッダーから韓国語と日本語をワンクリックで切り替え可能。
   - 設定はローカルストレージに保存され、再アクセス時にも保持されます。
7. **タブレット・スマホ対応（ローカルHTTPS）**
   - iPadやAndroidタブレットのChromeブラウザから安全なマイク入力（Secure Context）で利用可能です。

### 📋 必要環境
- **Python**: 3.10以上（NVIDIA GPU + CUDA推奨）
- **Node.js**: 18.0以上
- **FFmpeg**: インストールおよびPATH登録必須

### 🚀 クイックスタート

#### 1. リポジトリのクローンとインストール
```bash
git clone https://github.com/nomdle/tube-norebang.git
cd tube-norebang

# バックエンド環境構築
cd backend
python -m venv venv
# Windows:
.\venv\Scripts\activate
# Linux/macOS:
# source venv/bin/activate
pip install -r requirements.txt

# フロントエンド環境構築
cd ../frontend
npm install
```

#### 2. ワンクリック起動（Windows）
```powershell
.\run.ps1
# または start.bat をダブルクリック
```
- PCブラウザ：`https://localhost:3000`
- タブレット/スマホ：コンソールに表示されるLAN IP（例：`https://192.168.0.x:3000`）

---

## 🛠️ Tech Stack

| 영역 (Layer) | 기술 (Technologies) |
|---|---|
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS, HTML5 Canvas, Web Audio API, Lucide Icons, Canvas Confetti |
| **Backend** | FastAPI, Uvicorn, Python 3.11, PyTorch (CUDA), Demucs v4, Basic Pitch, yt-dlp, SciPy, NumPy, SoundFile |
| **External APIs** | YouTube / YouTube Music, LRCLIB API |

---

## 📄 License
This project is licensed under the [MIT License](LICENSE).
