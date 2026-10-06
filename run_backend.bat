@echo off
echo Starting Emergency Triage System Backend...
echo.

cd backend
python -m uvicorn app.main_mongo:app --reload --host 0.0.0.0 --port 8000

pause