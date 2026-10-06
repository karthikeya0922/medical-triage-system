# 🏥 AI-Powered Emergency Triage System

An emergency department triage assistant. It ranks incoming patients on the **Emergency Severity Index (ESI, levels 1–5)** using a machine-learning ensemble, keeps a live priority queue, raises alerts for critical patients, and supports **voice-based patient intake** through ElevenLabs.

Built with **FastAPI + MongoDB** on the backend, **React + Vite** on the frontend, and a **scikit-learn / XGBoost** model trained on synthetic patient data.

> ⚠️ **Disclaimer:** This is a personal / educational project. It is **not a medical device**, has not been clinically validated, and must not be used to make real patient-care decisions.

---

## 📑 Table of Contents

- [Features](#-features)
- [Screens](#-screens)
- [Architecture](#-architecture)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Configuration](#-configuration)
- [How Triage Works](#-how-triage-works)
- [Machine Learning Pipeline](#-machine-learning-pipeline)
- [Voice Intake (ElevenLabs)](#-voice-intake-elevenlabs)
- [API Reference](#-api-reference)
- [Database Collections](#-database-collections)
- [Helper & Test Scripts](#-helper--test-scripts)
- [Troubleshooting](#-troubleshooting)
- [Known Limitations](#-known-limitations)
- [Roadmap](#-roadmap)
- [License](#-license)

---

## ✨ Features

- **AI triage:** every new patient gets an ESI level (1–5), a confidence score and a list of reasons. The model is a soft-voting ensemble of Random Forest, XGBoost and Logistic Regression.
- **Rule-based fallback:** if the model files can't be loaded or a prediction fails, a rule-based ESI algorithm takes over, so triage always returns a result.
- **Priority queue:** patients are ordered by a priority score that combines ESI level, wait time, age and pain. Staff can move each patient through *waiting → in treatment → completed → discharged*.
- **Critical alerts:** ESI 1–2 patients automatically create alerts that staff can acknowledge.
- **Live updates:** WebSocket channels push dashboard, queue and alert updates every 5 seconds.
- **Voice intake:** a conversational flow collects patient details by voice, then runs triage on the result. A text-simulation endpoint lets you test it without a microphone.
- **Voice announcements:** spoken alerts for critical patients, queue status, mass-casualty events and staff calls (needs an ElevenLabs API key).
- **Dashboard:** patient counts, ESI distribution chart, wait times and recent alerts.
- **Demo scenarios:** a page with scripted presentation scenarios (mass casualty, pediatric emergency, overcrowded ER).
- **Sample data:** if the database is empty on first start, the backend seeds it with sample patients.

---

## 🖥 Screens

| Route | Page | What it does |
|---|---|---|
| `/` | **Dashboard** | Live stats, ESI distribution, wait times, alerts |
| `/intake` | **Patient Intake** | Form for demographics, vitals and symptoms; shows the triage result instantly |
| `/voice-intake` | **Voice Intake** | Record a spoken conversation; the extracted details are triaged automatically |
| `/queue` | **Queue Monitor** | Live, color-coded queue with auto-refresh and treatment / discharge actions |
| `/demo` | **Demo Scenarios** | Scripted simulations for presentations (front-end only, no API calls) |

---

## 🏗 Architecture

```mermaid
flowchart LR
    subgraph Frontend["React + Vite (localhost:5173)"]
        UI[Dashboard / Intake / Voice Intake / Queue / Demo]
    end

    subgraph Backend["FastAPI (localhost:8000) — app/main_mongo.py"]
        API[REST routers<br/>patients · triage · voice · voice-conversation]
        WS[WebSocket channels<br/>dashboard · queue · alerts]
        AI[AI triage engine<br/>ML ensemble + rule fallback]
        VOICE[ElevenLabs services]
    end

    DB[(MongoDB<br/>local or Atlas)]
    MODEL[[ml_pipeline/models/*.pkl]]
    ELEVEN[(ElevenLabs API)]

    UI -- HTTP / axios --> API
    UI -- WebSocket --> WS
    API --> AI
    AI --> MODEL
    API --> DB
    WS --> DB
    API --> VOICE
    VOICE --> ELEVEN
```

---

## 🧰 Tech Stack

| Layer | Technology |
|---|---|
| Backend | Python 3.10+, FastAPI, Uvicorn, Pydantic v2 |
| Database | MongoDB (local or Atlas) via Motor (async driver) and the Beanie ODM |
| Machine learning | scikit-learn, XGBoost, pandas, NumPy, joblib |
| Voice | ElevenLabs API (text-to-speech, conversational agent) |
| Real-time | FastAPI WebSockets |
| Frontend | React 19, Vite 7, React Router 7, Recharts, Lucide icons, axios |
| Styling | Tailwind CSS (loaded from CDN) plus custom CSS (`index.css`, `Glass.css`) |
| Training data | Synthetic patients generated with Faker |

---

## 📁 Project Structure

```
Health-Care/
├── backend/
│   └── app/
│       ├── main_mongo.py            # ✅ Main entry point (FastAPI + MongoDB)
│       ├── main.py                  # ⚠️ Legacy SQLite entry point (no longer runs)
│       ├── api/v1/
│       │   ├── patients_mongo.py    # Patient CRUD + automatic triage
│       │   ├── triage_mongo.py      # Queue, alerts, re-assessment, model info, performance
│       │   ├── voice_mongo.py       # Voice announcements (ElevenLabs TTS)
│       │   ├── voice_conversation.py# Voice-based patient intake sessions
│       │   └── websocket.py         # Live dashboard / queue / alert channels
│       ├── core/
│       │   ├── mongo_config.py      # MongoDB connection, indexes, sample data
│       │   └── config.py            # General settings (ESI levels, vital thresholds)
│       ├── models/mongo_models.py   # Beanie documents + request/response models
│       ├── schemas/                 # Pydantic schemas
│       └── services/
│           ├── ai_triage_simple.py  # ✅ Triage engine used by the API (ML + rules)
│           ├── ai_triage_engine.py  # Alternative ML engine
│           ├── triage_engine.py     # Pure rule-based ESI engine
│           ├── elevenlabs_service.py
│           ├── voice_conversation_service.py
│           ├── voice_service.py
│           └── realtime_service_mongo.py   # WebSocket connection manager
├── frontend-react/
│   ├── index.html
│   └── src/
│       ├── App.jsx                  # Routes
│       ├── components/              # Dashboard, PatientIntake, VoicePatientIntake,
│       │                            # QueueMonitor, DemoScenarios, Navigation
│       └── services/api.js          # axios client for the backend
├── ml_pipeline/
│   ├── training/
│   │   ├── data_generator.py        # Synthetic patient generator
│   │   └── train_model.py           # Trains + saves the ensemble
│   ├── data/                        # Generated CSVs (train / val / mass casualty)
│   └── models/                      # Trained model, scaler, feature list (.pkl)
├── data/                            # Copy of the generated CSVs
├── requirements.txt
├── .env.example                     # Copy to .env and fill in
├── run_backend.bat                  # Windows: start the API
├── run_frontend.bat                 # Windows: start the React app
├── setup.bat                        # Windows: install deps + regenerate data + retrain
├── database_setup.md / PRODUCTION_SETUP.md
└── test_*.py, inspect_db.py, ...    # Manual test & debug scripts (see below)
```

---

## 🚀 Getting Started

### Prerequisites

- **Python 3.10+**
- **Node.js 20.19+** (or 22.12+) and npm, as required by Vite 7
- **MongoDB**, either:
  - local: [MongoDB Community Server](https://www.mongodb.com/try/download/community) running on `localhost:27017`, or
  - cloud: a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster
- *(Optional)* an **ElevenLabs API key** for voice features

### 1. Clone

```bash
git clone https://github.com/karthikeya0922/medical-triage-system.git
cd medical-triage-system
```

### 2. Install backend dependencies

```bash
pip install -r requirements.txt
```

### 3. Configure the environment

```bash
cp .env.example .env        # Windows: copy .env.example .env
```

Then edit `.env`. At minimum, set `MONGO_URL` (see [Configuration](#-configuration)). If there is no `.env`, the backend connects to `mongodb://localhost:27017`.

### 4. Start the backend

```bash
cd backend
python -m uvicorn app.main_mongo:app --reload --port 8000
```

On Windows you can double-click **`run_backend.bat`** instead.

- API: http://localhost:8000
- Interactive API docs (Swagger): http://localhost:8000/docs
- Health check: http://localhost:8000/health

### 5. Start the frontend

```bash
cd frontend-react
npm install
npm run dev
```

On Windows you can double-click **`run_frontend.bat`** (run `npm install` once first).

Open **http://localhost:5173**.

### 6. Try it

1. Go to **Patient Intake**, fill in the form and submit. You'll see the ESI level, confidence and priority.
2. Open **Queue Monitor** to see the patient in the live queue.
3. ESI 1–2 patients create alerts on the **Dashboard**.

---

## ⚙ Configuration

Settings are read from a `.env` file in the project root (see `.env.example`).

| Variable | Default | Description |
|---|---|---|
| `MONGO_URL` | `mongodb://localhost:27017` | MongoDB connection string (local or Atlas `mongodb+srv://...`) |
| `MONGO_DATABASE` | `emergency_triage` | Database name |
| `MONGO_MAX_POOL_SIZE` | `100` | Max connections in the pool |
| `MONGO_MIN_POOL_SIZE` | `10` | Min connections in the pool |
| `MONGO_MAX_IDLE_TIME` | `30000` | Idle connection timeout (ms) |
| `ELEVENLABS_API_KEY` | *(none)* | Enables voice features; without it, voice alerts are disabled |
| `ELEVENLABS_VOICE_ID` | `21m00Tcm4TlvDq8ikWAM` (Rachel) | Voice used for announcements |

The frontend calls the API at `http://localhost:8000/api/v1`, set in `frontend-react/src/services/api.js`.

> 🔒 **Never commit your `.env` file.** It is already listed in `.gitignore`. If a key or password is ever pushed, revoke or change it immediately; deleting the file later does not remove it from git history.

---

## 🩺 How Triage Works

### ESI levels

| Level | Name | Meaning | Target wait |
|---|---|---|---|
| **1** | Resuscitation | Needs immediate life-saving intervention | 0 min |
| **2** | Emergent | High risk or severe pain/distress | ≤ 10 min |
| **3** | Urgent | Stable, needs several resources | ≤ 30 min |
| **4** | Less Urgent | Stable, needs one resource | ≤ 60 min |
| **5** | Non-Urgent | Needs no resources | ≤ 120 min |

### Pipeline

1. A patient is registered (form or voice) with demographics, vital signs, pain scale, consciousness level (Alert / Voice / Pain / Unresponsive) and flags for bleeding, breathing difficulty and trauma.
2. `ai_triage_simple.py` builds the model's 29 engineered features and asks the ML ensemble for an ESI level and confidence.
3. If the model is unavailable or errors, the **rule-based fallback** decides instead. For example, it assigns ESI 1 for unresponsiveness, systolic BP < 80 or > 200, heart rate < 40 or > 150, or SpO₂ < 85%.
4. A **priority score** is calculated for queue ordering:

   ```
   score = base[ESI]                    # 1→100, 2→80, 3→60, 4→40, 5→20
         + min(wait_minutes × 0.5, 20)  # longer wait → higher priority
         + 5  if age ≥ 65
         + 10 if age ≤ 2
         + pain_scale × 2
   ```

5. The patient is added to the queue, and ESI 1–2 patients trigger an **alert** (with an optional voice announcement).
6. Staff can **re-assess** a patient at any time (`POST /api/v1/triage/assess/{patient_id}`).

---

## 🧠 Machine Learning Pipeline

| Item | Detail |
|---|---|
| Model | `VotingClassifier` (soft voting) |
| Estimators | Random Forest (100 trees, weight 0.6), XGBoost (100 trees, weight 0.3), Logistic Regression (weight 0.1) |
| Features | 29 engineered features: vitals, abnormal-vital flags and counts, age groups, pain, consciousness, symptom flags, medical history |
| Training data | 5,000 synthetic patients; 1,000 for validation |
| Class mix | ESI 1: 2% · ESI 2: 8% · ESI 3: 35% · ESI 4: 40% · ESI 5: 15% |
| Artifacts | `ml_pipeline/models/triage_classifier.pkl`, `feature_processor.pkl`, `triage_classifier_features.pkl` |

The project reports about **94.7% accuracy**. This figure is measured on **synthetic data generated by the project's own rules**, so it shows how well the model learned those rules, not real-world clinical accuracy. The value returned by `/api/v1/triage/ai-model/info` is a stored constant, not recomputed live.

### Retraining the model

```bash
cd ml_pipeline/training
python data_generator.py    # writes ml_pipeline/data/*.csv
cp ../data/*.csv ../../data/ # train_model.py reads from the root data/ folder
                             # (Windows: copy ..\data\*.csv ..\..\data\)
python train_model.py       # trains and saves the .pkl files to ml_pipeline/models/
```

Restart the backend afterwards to load the new model. `setup.bat` runs `pip install`, the generator and the trainer on Windows, but it skips the copy step, so it trains on the existing `data/` CSVs.

> The bundled `.pkl` files were saved with **scikit-learn 1.7.2**. A newer scikit-learn will load them with an `InconsistentVersionWarning`. Retrain to remove it.

---

## 🎤 Voice Intake (ElevenLabs)

- **Voice announcements** (`/api/v1/voice/...`) use ElevenLabs text-to-speech for critical-patient alerts, queue status, mass-casualty alerts and staff calls.
- **Voice intake** (`/api/v1/voice-conversation/...`):
  1. `POST /conversations/start` opens a session.
  2. Send recorded audio with `POST /conversations/{session_id}/audio`, or text with `POST /conversations/{session_id}/simulate-audio` for testing without a microphone.
  3. `POST /conversations/{session_id}/complete` extracts the patient data, runs triage and adds the patient to the queue.
  4. A WebSocket at `/conversations/{session_id}/ws` streams the conversation in real time.
- The conversational agent ID is set in `backend/app/services/voice_conversation_service.py` (`self.agent_id`). Change it to use your own ElevenLabs agent.
- Without `ELEVENLABS_API_KEY`, the backend still starts, and voice alerts are simply disabled.

---

## 📡 API Reference

Base URL: `http://localhost:8000`. Full interactive docs are at **`/docs`**.

### System

| Method | Path | Description |
|---|---|---|
| GET | `/` | API info |
| GET | `/health` | Database and collection health check |
| GET | `/api/v1/dashboard/stats` | Dashboard statistics |
| GET | `/api/v1/system/info` | Version, database stats, model info |
| POST | `/api/v1/system/reset` | ⚠️ Clears all data and re-seeds sample data |

### Patients — `/api/v1/patients`

| Method | Path | Description |
|---|---|---|
| POST | `/` | Register a patient. Runs AI triage, adds to queue, creates an alert if critical |
| GET | `/` | List patients |
| GET | `/{patient_id}` | Patient details |
| PUT | `/{patient_id}/status` | Update queue status |
| DELETE | `/{patient_id}` | Delete a patient |
| GET | `/{patient_id}/history` | Triage assessment history |

Example request body for `POST /api/v1/patients/`:

```json
{
  "name": "Jane Doe",
  "age": 60,
  "gender": "Female",
  "chief_complaint": "chest pain",
  "bp_systolic": 150,
  "bp_diastolic": 90,
  "heart_rate": 110,
  "temperature": 37.2,
  "o2_saturation": 95,
  "respiratory_rate": 20,
  "pain_scale": 7,
  "consciousness_level": "Alert",
  "bleeding": false,
  "breathing_difficulty": false,
  "trauma_indicator": false
}
```

### Triage & Queue — `/api/v1/triage`

| Method | Path | Description |
|---|---|---|
| GET | `/queue` | Current queue, ordered by priority |
| GET | `/dashboard/stats` | Triage dashboard statistics |
| POST | `/assess/{patient_id}` | Re-run AI triage for a patient |
| GET | `/ai-model/info` | Model details |
| GET | `/alerts` | Active alerts (`?limit=`, max 50) |
| POST | `/alerts/{alert_id}/acknowledge` | Acknowledge an alert |
| GET | `/performance` | Performance metrics |
| POST | `/queue/{patient_id}/start-treatment` | Move patient to *in treatment* |
| POST | `/queue/{patient_id}/complete-treatment` | Mark treatment complete |
| POST | `/queue/{patient_id}/discharge` | Discharge patient |

### Voice announcements — `/api/v1/voice`

| Method | Path | Description |
|---|---|---|
| POST | `/alerts/critical-patient` | Announce a critical patient |
| POST | `/alerts/queue-status` | Announce queue status |
| POST | `/alerts/mass-casualty` | Mass-casualty announcement |
| POST | `/alerts/staff` | Staff call |
| POST | `/test` | Test the voice service |
| GET | `/status` | Voice service status |
| GET | `/history` | Recent announcements |
| GET | `/voices` | Available ElevenLabs voices |

### Voice intake — `/api/v1/voice-conversation`

| Method | Path | Description |
|---|---|---|
| POST | `/conversations/start` | Start a session |
| POST | `/conversations/{session_id}/audio` | Upload an audio chunk |
| POST | `/conversations/{session_id}/simulate-audio` | Send text instead of audio (testing) |
| GET | `/conversations/{session_id}/status` | Session status |
| GET | `/conversations/{session_id}/response` | Latest agent response |
| POST | `/conversations/{session_id}/complete` | Finish, triage and queue the patient |
| DELETE | `/conversations/{session_id}` | End a session |
| GET | `/conversations` | Active sessions |
| WS | `/conversations/{session_id}/ws` | Real-time conversation stream |

### WebSockets — `/api/v1/ws`

| Type | Path | Description |
|---|---|---|
| WS | `/dashboard` | Dashboard updates |
| WS | `/queue` | Queue updates |
| WS | `/alerts` | Alert updates |
| WS | `/all` | All of the above |
| GET | `/connections` | Connected client count |

All WebSocket channels accept an optional `?client_id=` and push updates every **5 seconds**.

---

## 🗄 Database Collections

| Collection | Contents |
|---|---|
| `patients` | Demographics, chief complaint, vitals, symptoms, history |
| `triage_assessments` | Each ESI assessment with confidence, reasons and assessor type |
| `queue_entries` | Queue status, priority score, ESI level, estimated wait |
| `alerts` | Critical-patient and system alerts, with acknowledgement state |
| `voice_announcements` | Log of spoken announcements |

Indexes are created automatically at startup.

---

## 🧪 Helper & Test Scripts

These are standalone scripts in the project root, run with `python <script>.py`. They are not a pytest suite.

| Script | Purpose |
|---|---|
| `test_ai_model.py`, `test_direct_model.py`, `test_final_ai.py`, `test_comprehensive_ai.py` | Run the ML model on sample patients |
| `test_your_patient.py` | Triage a custom patient you enter |
| `test_model_path.py`, `debug_model_load.py` | Check that the `.pkl` model files load |
| `simple_test.py` | Quick API smoke test |
| `inspect_db.py`, `simple_db_check.py`, `fix_queue.py` | Inspect / repair the legacy SQLite database |
| `demo_standalone.py` | Dependency-free console demo of ESI triage |
| `quickstart.py`, `start_system.py`, `setup.py` | Older setup / launcher helpers |

---

## 🛠 Troubleshooting

| Problem | Fix |
|---|---|
| Backend exits at startup with a MongoDB error | Make sure MongoDB is running and `MONGO_URL` in `.env` is correct. For Atlas, allow your IP under *Network Access*. |
| `ModuleNotFoundError: app.core.database` | You started the legacy `app.main`. Use `app.main_mongo:app`. |
| `InconsistentVersionWarning` from scikit-learn | Harmless. Retrain the model (see above) to remove it. |
| "11Labs API key not found" | Expected without `ELEVENLABS_API_KEY`; voice features are disabled. |
| `Port 5173 is already in use` | Another Vite server is running. Stop it, or run `npm run dev -- --port 5174`. |
| Frontend shows data but nothing changes | Check that the backend is reachable at `http://localhost:8000/health`. Some pages fall back to mock data when the API is down. |

---

## ⚠ Known Limitations

- **No authentication or authorization.** Anyone who can reach the API can read and change data, and CORS allows all origins. Don't expose it publicly.
- **Not HIPAA compliant.** There is no encryption at rest, access control or audit logging for real patient data.
- **The model is trained only on synthetic data**, and its accuracy figures don't reflect clinical performance.
- **Some dashboard values are placeholders**, e.g. `beds_available` and `staff_on_duty` are fixed numbers.
- **Some pages use mock data:** the Demo Scenarios page is fully scripted, and some components fall back to mock data if the API is unreachable.
- **Legacy SQLite code remains** (`backend/app/main.py`, `backend/emergency_triage.db` and some scripts) from before the MongoDB migration.

---

## 🗺 Roadmap

- Authentication and role-based access (nurse / physician / admin)
- Train and validate on real, de-identified ED data
- Live wait-time, bed and staff tracking
- EHR integration (HL7 / FHIR)
- Multi-language voice intake
- Automated test suite and CI
- Docker Compose setup for one-command start

---

## 📄 License

No license file has been added yet, so all rights are reserved by default. Add a `LICENSE` file (for example MIT) if you want others to reuse the code.

---

## 👤 Author

**Karthikeya Gupta** — [@karthikeya0922](https://github.com/karthikeya0922)

Contributions, issues and suggestions are welcome. Please open an issue or pull request.
