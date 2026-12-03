@echo off
cd /d "%~dp0"
start "Node CRUD" /D "%~dp0backend" cmd /k node server.js
start "Django ML" /D "%~dp0riorutas-ml" cmd /k .venv\Scripts\python.exe manage.py runserver 8000
start "React" /D "%~dp0frontend" cmd /k npm run dev
