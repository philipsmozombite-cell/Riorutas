@echo off
cd /d "%~dp0"
if not exist backend\.env copy backend\.env.example backend\.env
if not exist frontend\.env copy frontend\.env.example frontend\.env
cd backend
call npm install || exit /b 1
cd ..\frontend
call npm install || exit /b 1
cd ..\riorutas-ml
if not exist .venv\Scripts\python.exe (
  py -3.12 -m venv .venv || exit /b 1
)
.venv\Scripts\python.exe -m pip install Django==5.2.8 djangorestframework==3.16.1 django-cors-headers==4.9.0 || exit /b 1
.venv\Scripts\python.exe manage.py migrate
