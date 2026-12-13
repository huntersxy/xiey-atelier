@echo off
chcp 65001 >nul
setlocal
title xiey.site - Dev Server
cd /d "%~dp0"

echo ============================================
echo   xiey.site  (React + Hono + Bun)
echo ============================================
echo.

where bun >nul 2>nul
if errorlevel 1 (
  echo [ERROR] 未检测到 Bun，请先安装 Bun 后重试。
  echo         https://bun.sh
  echo.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [INFO] 首次运行，正在执行 bun install 安装依赖...
  call bun install
  if errorlevel 1 (
    echo [ERROR] 依赖安装失败。
    pause
    exit /b 1
  )
)

powershell -NoProfile -Command "$a = Get-NetTCPConnection -LocalPort 3001 -State Listen -ErrorAction SilentlyContinue; $w = Get-NetTCPConnection -LocalPort 5173 -State Listen -ErrorAction SilentlyContinue; if ($a -and $w) { exit 10 } elseif ($a -or $w) { exit 20 } else { exit 0 }"
if %errorlevel%==10 (
  echo [INFO] 检测到服务已在运行 ^(3001 ^& 5173^)，直接打开浏览器...
  start "" "http://localhost:5173/"
  timeout /t 2 /nobreak >nul
  exit /b 0
)
if %errorlevel%==20 (
  echo [WARN] 检测到 3001 或 5173 端口已被占用，请先关闭占用该端口的旧窗口后重试。
  echo.
  pause
  exit /b 1
)

echo [INFO] 正在并行启动 Hono API ^(:3001^) 与 React Web ^(:5173^)...
echo [INFO] 服务就绪后将自动打开 http://localhost:5173/
echo [INFO] 按 Ctrl+C 可停止全部服务。
echo.

start "" /b powershell -NoProfile -Command "for ($i = 0; $i -lt 40; $i++) { try { $c = New-Object Net.Sockets.TcpClient('localhost', 5173); $c.Close(); Start-Process 'http://localhost:5173/'; break } catch { Start-Sleep -Milliseconds 500 } }"

call bun run dev
set "EXIT_CODE=%errorlevel%"

if not "%EXIT_CODE%"=="0" (
  echo.
  echo [ERROR] 开发服务异常退出 ^(code %EXIT_CODE%^)。
  pause
)

exit /b %EXIT_CODE%
