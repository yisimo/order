@echo off
chcp 65001 >nul
echo.
echo ========================================
echo   工单管理系统 - 一键启动
echo ========================================
echo.

echo [1/3] 安装前端依赖...
cd /d %~dp0
call npm install
if errorlevel 1 (
  echo 前端依赖安装失败！
  pause
  exit /b 1
)

echo.
echo [2/3] 安装后端依赖...
cd server
call npm install
if errorlevel 1 (
  echo 后端依赖安装失败！
  pause
  exit /b 1
)

echo.
echo [3/3] 启动服务...
echo.
echo 后端服务将在 http://localhost:3001 启动
echo 前端服务将在 http://localhost:3000 启动
echo.
echo 默认账号：
echo   管理员: admin / admin123
echo   普通用户: xieq / xq0000
echo.

start "工单系统-后端" cmd /k "node index.js"
cd ..
start "工单系统-前端" cmd /k "npm run dev"

echo 服务启动中，请稍候...
timeout /t 3 >nul
start http://localhost:3000

pause
