# Tube Norebang - One-click Launcher
$ErrorActionPreference = "Stop"

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "  Tube Norebang - AI Karaoke & Pitch Game Launcher" -ForegroundColor Yellow
Write-Host "========================================================" -ForegroundColor Cyan

# 1. 포트 8000 및 3000 점유 중인 기존 잔여 프로세스 자동 정리
@(8000, 3000) | ForEach-Object {
    $port = $_
    $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    foreach ($conn in $conns) {
        if ($conn.OwningProcess -gt 0) {
            Write-Host "Releasing busy port $port (Killing PID: $($conn.OwningProcess))..." -ForegroundColor Yellow
            Stop-Process -Id $conn.OwningProcess -Force -ErrorAction SilentlyContinue
        }
    }
}
Start-Sleep -Milliseconds 600

$ProjectRoot = $PSScriptRoot
$BackendDir = Join-Path $ProjectRoot "backend"
$FrontendDir = Join-Path $ProjectRoot "frontend"
$BackendPython = Join-Path $BackendDir "venv\Scripts\python.exe"

# 로컬 IP 감지
$LocalIP = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notmatch 'Loopback|vEthernet' -and $_.IPAddress -match '^(192\.168\.|10\.|172\.)' } | Select-Object -ExpandProperty IPAddress -First 1)

Write-Host "`n[1/2] Starting Backend Server (FastAPI :8000)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$BackendDir'; & '$BackendPython' -m uvicorn main:app --host 0.0.0.0 --port 8000"

Write-Host "[2/2] Starting Frontend Server (Vite HTTPS :3000)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$FrontendDir'; npm run dev"

Start-Sleep -Seconds 3
Write-Host "`n[PC 접속 주소]      : https://localhost:3000" -ForegroundColor Cyan
if ($LocalIP) {
    Write-Host "[태블릿/모바일 주소]: https://$($LocalIP):3000" -ForegroundColor Magenta
}
Start-Process "https://localhost:3000"
