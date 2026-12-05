@echo off
setlocal
title KELO TS - Instalador CPU
echo Instala KELO TS en tu perfil Windows. Descarga dependencias y modelos gratuitos.
echo Requiere Python 3.10 de 64 bits y aproximadamente 15 GB libres.
choice /M "Continuar"
if errorlevel 2 exit /b
set "ROOT=%LOCALAPPDATA%\KELO\TS"
if not exist "%ROOT%" mkdir "%ROOT%"
cd /d "%ROOT%" || goto fail
py -3.10 -c "import struct; assert struct.calcsize('P')==8" || goto pythonmissing
py -3.10 -m venv venv || goto fail
set "PY=%ROOT%\venv\Scripts\python.exe"
"%PY%" -m pip install --upgrade pip setuptools wheel || goto fail
"%PY%" -m pip install torch==2.5.1 torchaudio==2.5.1 --index-url https://download.pytorch.org/whl/cpu || goto fail
"%PY%" -m pip install "https://github.com/myshell-ai/OpenVoice/archive/74a1d147b17a8c3092dd5430504bd83ef6c7eb23.zip" "https://github.com/myshell-ai/MeloTTS/archive/209145371cff8fc3bd60d7be902ea69cbdb7965a.zip" || goto fail
"%PY%" -m unidic download || goto fail
curl.exe --fail --location --retry 3 "https://myshell-public-repo-host.s3.amazonaws.com/openvoice/checkpoints_v2_0417.zip" -o checkpoints.zip || goto fail
powershell -NoProfile -Command "Expand-Archive -LiteralPath 'checkpoints.zip' -DestinationPath '.' -Force" || goto fail
if not exist "checkpoints_v2\converter\checkpoint.pth" goto fail
if not exist "models\ES" mkdir "models\ES"
for %%F in (config.json checkpoint.pth) do (
 curl.exe --fail --location --retry 3 "https://myshell-public-repo-host.s3.amazonaws.com/openvoice/basespeakers/ES/%%F" -o "models\ES\%%F" || goto fail
)
curl.exe --fail --location "https://raw.githubusercontent.com/kelffren/KeloSoftware/0b12f6819c561354eb6132a080b32f28d9328ef0/modules/kelo-ts/engine.py" -o engine.py || goto fail
"%PY%" -c "from openvoice.api import ToneColorConverter; from melo.api import TTS; print('Imports OK')" || goto fail
echo Instalacion preparada. Selecciona un WAV propio de 3 a 20 segundos.
choice /M "Probar ahora con mi propia voz y consentimiento"
if errorlevel 2 goto done
set "REF="
set /p "REF=Ruta completa del WAV sin comillas: "
if not defined REF goto done
"%PY%" engine.py --checkpoints checkpoints_v2 --models models --reference "%REF%" --text "Hola, esta es una prueba de voz de KELO." --language ES --output "%ROOT%\prueba.wav" --speaker-consent || goto fail
start "" "%ROOT%\prueba.wav"
:done
echo Carpeta: %ROOT%
pause
exit /b 0
:pythonmissing
echo Instala Python 3.10 de 64 bits desde python.org y vuelve a ejecutar.
start "" "https://www.python.org/downloads/release/python-31011/"
pause
exit /b 1
:fail
echo Fallo de instalacion o prueba. Conserva el mensaje anterior para diagnostico.
pause
exit /b 1
