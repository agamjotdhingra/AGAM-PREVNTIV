@echo off
title Prevntiv Dashboard Server
echo Launching Prevntiv Patient Dashboard...
powershell -ExecutionPolicy Bypass -File "%~dp0server.ps1"
pause
