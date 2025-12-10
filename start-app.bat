@echo off
setlocal
cd /d "C:\Users\Usuario\OneDrive\Documentos\Escritorio\AppTurismo"
rem Levanta el servidor en una consola aparte
start "AppTurismo Server" powershell -NoExit -Command "cd -- 'C:\Users\Usuario\OneDrive\Documentos\Escritorio\AppTurismo'; npm run dev"
rem Espera 3 segundos y abre el navegador
ping 127.0.0.1 -n 3 >nul
start "" "http://localhost:4000"
endlocal
