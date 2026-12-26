@echo off
cd /d "%~dp0"
setlocal
set "PORT=8094"
title Portuganimado - Editor
echo Mantem esta janela aberta enquanto usas o editor.
node scripts/studio.mjs
if errorlevel 1 pause
