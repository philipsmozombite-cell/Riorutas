@echo off
cd /d "%~dp0"
if not exist backend\.env copy backend\.env.example backend\.env
if not exist frontend\.env copy frontend\.env.example frontend\.env
cd backend
call npm install || goto error
cd ..\frontend
call npm install || goto error
cd ..\riorutas-ml
py -3.12 -m venv .venv || goto error
.venv\Scripts\python.exe -m pip install -r requirements.txt || goto error
.venv\Scripts\python.exe manage.py migrate || goto error
echo Instalacion completada.
pause
exit /b 0
:error
echo Error de instalacion. Revisar mensajes anteriores.
pause
exit /b 1
