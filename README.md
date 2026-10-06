# 🏥 AI-Powered Emergency Triage System

**An AI assistant for hospital emergency departments that decides, in under a second, how urgently each arriving patient needs care, and keeps everyone in a live priority queue.**

It ranks every patient on the **Emergency Severity Index (ESI, levels 1–5)** using a machine-learning model, raises alerts for critical patients, and lets patients be registered by **typing or by voice**.

`FastAPI` · `MongoDB` · `React` · `scikit-learn` · `XGBoost` · `ElevenLabs Voice AI` · `WebSockets`

> ⚠️ **Disclaimer:** This is a student / personal project built for learning and demonstration. It is **not a medical device**, has not been clinically validated, and must not be used for real patient-care decisions.

---

## 📑 Contents

**Part 1 — Project overview (for presentations)**
1. [The Problem](#1-the-problem)
2. [Our Solution](#2-our-solution)
3. [Key Features](#3-key-features)
4. [How It Works (Patient Journey)](#4-how-it-works-patient-journey)
5. [The ESI Triage Scale](#5-the-esi-triage-scale)
6. [The AI Model](#6-the-ai-model)
7. [Results](#7-results)
8. [System Architecture](#8-system-architecture)
9. [Technology Stack](#9-technology-stack)
10. [Application Screens](#10-application-screens)
11. [Live Demo Script](#11-live-demo-script)
12. [Challenges & How We Solved Them](#12-challenges--how-we-solved-them)
13. [Limitations](#13-limitations)
14. [Future Scope](#14-future-scope)
15. [Suggested PPT Slide Outline](#15-suggested-ppt-slide-outline)
16. [Likely Questions & Answers](#16-likely-questions--answers)
17. [Glossary](#17-glossary)

**Part 2 — Technical documentation (for developers)**
- [Getting Started](#-getting-started) · [Configuration](#-configuration) · [Project Structure](#-project-structure) · [API Reference](#-api-reference) · [Database](#-database-collections) · [Retraining the Model](#-retraining-the-model) · [Voice Intake Details](#-voice-intake-details) · [Helper Scripts](#-helper--test-scripts) · [Troubleshooting](#-troubleshooting)

---

# Part 1 — Project Overview

## 1. The Problem

When patients arrive at a hospital emergency department (ED), staff must quickly decide **who needs to be seen first**. This sorting process is called **triage**.

- **It is done manually.** A nurse checks vital signs, asks questions and assigns a priority, often under heavy pressure.
- **Crowding makes it harder.** During busy hours or mass-casualty events (accidents, disasters), dozens of patients can arrive at once.
- **Mistakes are costly.** If a critical patient is *under-triaged* (rated less urgent than they are), their treatment is delayed. If a minor case is *over-triaged*, scarce resources are wasted.
- **Information is scattered.** Waiting lists, alerts and patient details often live on paper or in separate systems, so the team lacks a single live view.

## 2. Our Solution

An AI-powered triage system that:

1. **Collects** patient details (age, vital signs, symptoms) through a form or a voice conversation.
2. **Assesses** the patient instantly with a machine-learning model and assigns an ESI level from 1 (most urgent) to 5 (least urgent), with a confidence score and reasons.
3. **Prioritises** everyone in a live queue ordered by urgency, waiting time, age and pain.
4. **Alerts** staff immediately when a critical patient (ESI 1 or 2) arrives.
5. **Displays** everything on a real-time dashboard that refreshes automatically.

The AI **supports** staff decisions; it does not replace them. Staff can re-assess any patient and move them through treatment.

## 3. Key Features

| Feature | What it does |
|---|---|
| 🤖 **AI triage** | An ensemble of 3 ML models (Random Forest, XGBoost, Logistic Regression) predicts the ESI level from 29 patient features |
| 🛡 **Safety fallback** | If the AI model is unavailable, a rule-based ESI algorithm takes over, so triage never stops |
| 📋 **Smart priority queue** | Orders patients by a score combining urgency, waiting time, age and pain |
| 🚨 **Critical alerts** | ESI 1–2 patients automatically raise alerts that staff acknowledge |
| 🎤 **Voice intake** | Patients describe their symptoms by speaking; the system extracts the details and triages them |
| 🔊 **Voice announcements** | Spoken alerts for critical patients, queue updates, mass-casualty events and staff calls (ElevenLabs) |
| ⚡ **Real-time updates** | WebSockets push dashboard, queue and alert changes every 5 seconds |
| 📊 **Dashboard** | Patient counts, ESI distribution chart, wait times and active alerts |
| 🔄 **Treatment workflow** | Move patients through *waiting → in treatment → completed → discharged* |
| 🎬 **Demo scenarios** | Built-in scripted scenarios (mass casualty, pediatric emergency, overcrowded ER) for presentations |

## 4. How It Works (Patient Journey)

```mermaid
flowchart TD
    A[🚑 Patient arrives] --> B{How is data entered?}
    B -->|Form| C[Staff fills in Patient Intake form<br/>age, vitals, pain, symptoms]
    B -->|Voice| D[Patient speaks to the voice assistant<br/>details extracted automatically]
    C --> E[🤖 AI triage engine]
    D --> E
    E -->|model available| F[ML ensemble predicts ESI 1-5<br/>+ confidence + reasons]
    E -->|model unavailable| G[Rule-based ESI fallback]
    F --> H[Priority score calculated]
    G --> H
    H --> I[📋 Added to live queue]
    H --> J{ESI 1 or 2?}
    J -->|Yes| K[🚨 Critical alert + voice announcement]
    J -->|No| L[Waits in queue by priority]
    I --> M[👩‍⚕️ Staff: start treatment → complete → discharge]
    K --> M
    L --> M
```

**In plain words:** the patient's data goes in, the AI decides how urgent they are within milliseconds, the patient is placed in the right spot in the queue, and if they are critical the whole team is alerted at once.

### How the queue order is decided

Each patient gets a **priority score**; the higher the score, the sooner they are seen.

| Factor | Points |
|---|---|
| ESI level | ESI 1 → 100 · ESI 2 → 80 · ESI 3 → 60 · ESI 4 → 40 · ESI 5 → 20 |
| Waiting time | +0.5 per minute waited (maximum +20) |
| Age | +10 if 2 years or younger · +5 if 65 or older |
| Pain | +2 per point on the 0–10 pain scale |

*Example:* a 67-year-old with breathing difficulty and pain 6 who is rated ESI 2 scores 80 + 5 + 12 = **97**. A 24-year-old with a sprained ankle (ESI 4, pain 4) scores 40 + 8 = **48**.

## 5. The ESI Triage Scale

The **Emergency Severity Index** is a widely used five-level emergency triage scale. Our system uses it as the output of the AI model.

| Level | Name | Meaning | Example | Target wait |
|---|---|---|---|---|
| 🔴 **1** | Resuscitation | Needs immediate life-saving intervention | Cardiac arrest, unresponsive | Immediately |
| 🟠 **2** | Emergent | High risk, confused, or in severe distress | Severe breathing difficulty | ≤ 10 min |
| 🟡 **3** | Urgent | Stable, but needs several resources (labs, scans) | Abdominal pain with fever | ≤ 30 min |
| 🟢 **4** | Less Urgent | Stable, needs one resource | Sprained ankle, small cut | ≤ 60 min |
| 🔵 **5** | Non-Urgent | Needs no resources | Prescription refill, mild rash | ≤ 120 min |

## 6. The AI Model

### Approach

We use an **ensemble**, meaning three different models vote and their answers are combined. This is usually more accurate and stable than a single model.

| Model | Vote weight | Why it's included |
|---|---|---|
| **Random Forest** (100 trees) | 60% | Strong on mixed medical data and easy to interpret (feature importance) |
| **XGBoost** (100 trees) | 30% | High-accuracy gradient boosting |
| **Logistic Regression** | 10% | Simple, stable baseline |

"Soft voting" means each model gives a probability for each ESI level, and the weighted average decides the final answer. The highest probability is reported as the **confidence**.

### Input features (29 in total)

| Group | Features |
|---|---|
| **Vital signs** (6) | Systolic BP, diastolic BP, heart rate, temperature, oxygen saturation (SpO₂), respiratory rate |
| **Demographics** (5) | Age, gender, infant (< 2), child (2–11), elderly (65+) |
| **Symptoms** (6) | Pain scale (0–10), unresponsive, altered consciousness, bleeding, breathing difficulty, trauma |
| **Medical history** (4) | Number of chronic conditions, number of medications, has allergies, previous admissions |
| **Calculated** (8) | Pulse pressure, shock index (HR ÷ SBP), abnormal flags for BP / HR / SpO₂ / temperature / respiration, total abnormal vitals |

### Training data

There is no public dataset of real ED patients we could use, so we **generated 6,000 realistic synthetic patients** with a custom data generator: 5,000 for training and 1,000 for a separate validation set. The ESI mix mirrors a typical ED:

| ESI 1 | ESI 2 | ESI 3 | ESI 4 | ESI 5 |
|---|---|---|---|---|
| 2% | 8% | 35% | 40% | 15% |

## 7. Results

All numbers below were **re-measured on the bundled model**. They reflect performance on synthetic data, not real hospital patients.

### Accuracy

| Test set | Patients | Accuracy |
|---|---|---|
| Held-out test split (20% of training data, never seen in training) | 1,000 | **94.7%** |
| Separate validation set (generated independently) | 1,000 | **93.5%** |

### Per-level performance (validation set)

| ESI level | Precision | Recall | F1-score |
|---|---|---|---|
| 1 — Resuscitation | 1.00 | **1.00** | 1.00 |
| 2 — Emergent | 1.00 | **1.00** | 1.00 |
| 3 — Urgent | 1.00 | 1.00 | 1.00 |
| 4 — Less Urgent | 0.94 | 0.90 | 0.92 |
| 5 — Non-Urgent | 0.76 | 0.83 | 0.79 |

### Confusion matrix (validation set)

Rows show the true level and columns the predicted level.

|  | Pred 1 | Pred 2 | Pred 3 | Pred 4 | Pred 5 |
|---|---|---|---|---|---|
| **True 1** | **20** | 0 | 0 | 0 | 0 |
| **True 2** | 0 | **80** | 0 | 0 | 0 |
| **True 3** | 0 | 0 | **350** | 0 | 0 |
| **True 4** | 0 | 0 | 0 | **360** | 40 |
| **True 5** | 0 | 0 | 0 | 25 | **125** |

### 🏆 Key takeaways for the slides

- ✅ **100% of critical patients (ESI 1 and 2) were correctly identified.** No critical patient was under-triaged in testing.
- ✅ **All errors were between ESI 4 and 5**, the two least urgent levels, where a mistake has the lowest clinical risk.
- ⚡ **About 18 ms per AI triage decision**, and **about 0.25 s** to register a patient end-to-end (save, triage and queue).

### What the model relies on most

Feature importance from the Random Forest:

| Rank | Feature | Importance |
|---|---|---|
| 1 | Oxygen saturation (SpO₂) | 19.9% |
| 2 | Pain scale | 18.9% |
| 3 | Respiratory rate | 12.2% |
| 4 | Number of abnormal vital signs | 9.6% |
| 5 | Abnormal temperature flag | 5.8% |
| 6 | Temperature | 5.2% |

This matches clinical intuition: breathing and oxygen levels, pain, and the overall number of abnormal vitals are the strongest signs of urgency.

## 8. System Architecture

```mermaid
flowchart LR
    subgraph Frontend["🖥 Frontend — React + Vite"]
        UI[Dashboard · Patient Intake · Voice Intake<br/>Queue Monitor · Demo Scenarios]
    end

    subgraph Backend["⚙ Backend — FastAPI"]
        API[REST API<br/>patients · triage · voice]
        WS[WebSocket channels<br/>dashboard · queue · alerts]
        AI[AI triage engine<br/>ML ensemble + rule fallback]
        VOICE[Voice services]
    end

    DB[(🗄 MongoDB)]
    MODEL[[🧠 Trained model files]]
    ELEVEN[(🔊 ElevenLabs API)]

    UI -- HTTP requests --> API
    UI -- live updates --> WS
    API --> AI --> MODEL
    API --> DB
    WS --> DB
    API --> VOICE --> ELEVEN
```

**Three layers:**
1. **Frontend:** the web app that staff use in the browser.
2. **Backend:** the server that stores data, runs the AI, sends alerts and pushes live updates.
3. **Data and AI:** a MongoDB database for patients, queue and alerts, plus the trained ML model files.

## 9. Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend** | React 19, Vite 7 | Fast, modern single-page web app |
| | React Router 7 | Navigation between pages |
| | Recharts | Charts on the dashboard |
| | Tailwind CSS, Lucide icons | Styling and icons |
| | axios | Talking to the backend |
| **Backend** | Python, FastAPI, Uvicorn | High-performance async REST API |
| | WebSockets | Real-time push updates |
| | Pydantic | Data validation |
| **Database** | MongoDB (local or Atlas cloud) | Stores patients, assessments, queue, alerts |
| | Motor + Beanie ODM | Async database access |
| **AI / ML** | scikit-learn, XGBoost | Ensemble triage model |
| | pandas, NumPy, joblib | Data processing and saving the model |
| | Faker | Generating synthetic training patients |
| **Voice** | ElevenLabs API | Text-to-speech announcements and the conversational voice agent |

**Project size:** about 6,400 lines of Python (backend and ML) and 2,000 lines of React/JavaScript (frontend).

## 10. Application Screens

| Page | Route | What you see |
|---|---|---|
| **Dashboard** | `/` | Total, waiting and critical patients, ESI distribution chart, wait times, recent alerts |
| **Patient Intake** | `/intake` | Form for demographics, vital signs and symptoms; shows the ESI result and priority instantly |
| **Voice Intake** | `/voice-intake` | Talk to the AI voice assistant; your answers are turned into a patient record and triaged |
| **Queue Monitor** | `/queue` | Color-coded live queue (red = ESI 1 … green = ESI 5), auto-refresh, treatment and discharge actions |
| **Demo Scenarios** | `/demo` | Scripted simulations: mass-casualty bus accident, pediatric anaphylaxis, overcrowded ER |

> 💡 **For the PPT:** run the app (see [Getting Started](#-getting-started)) and take screenshots of each page to add to the slides.

## 11. Live Demo Script

These test patients have been checked against the current model and produce the shown results. Enter them on the **Patient Intake** page in this order, then open **Queue Monitor** to show the queue sorting itself.

| # | Scenario | Age / Sex | BP | HR | Temp | SpO₂ | RR | Pain | Other inputs | Expected result |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Minor: prescription refill | 40 M | 118/80 | 72 | 37.0 | 99 | 14 | 0 | Alert | **ESI 5** (≈90% confidence) |
| 2 | Sprained ankle | 24 M | 120/80 | 78 | 37.0 | 99 | 16 | 4 | Alert | **ESI 4** (≈92%) |
| 3 | Abdominal pain with fever | 35 M | 125/80 | 95 | 38.2 | 97 | 18 | 6 | Alert | **ESI 3** |
| 4 | Severe breathing difficulty | 67 M | 165/80 | 118 | 37.0 | 90 | 28 | 6 | Alert, ☑ breathing difficulty | **ESI 2** (≈92%) + 🚨 alert |
| 5 | Collapsed, unresponsive | 58 M | 70/40 | 155 | 37.0 | 80 | 6 | 0 | **Unresponsive** | **ESI 1** + 🚨 alert |

**Talking points during the demo:**
1. Patients 1–3 enter the queue in *arrival* order but are *sorted by urgency*.
2. Patient 4 jumps straight to the top and triggers a critical alert on the Dashboard.
3. Patient 5 goes above everyone, because ESI 1 always comes first.
4. Show the **reasons** the AI gives (confidence and how the three models voted). This makes the decision explainable.
5. Finish by moving a patient through *Start treatment → Complete → Discharge*.

## 12. Challenges & How We Solved Them

| Challenge | Solution |
|---|---|
| **No real patient data available** (privacy laws protect medical records) | Built a synthetic data generator that creates realistic patients with a typical ED mix of ESI levels |
| **A single model can be unreliable** | Used a weighted ensemble of three different algorithms with soft voting |
| **The AI must never "go down" in an emergency** | Added an automatic rule-based ESI fallback whenever the model can't be used |
| **Staff need to trust the AI** | Every decision includes a confidence score and reasons, including each model's vote |
| **The data didn't fit neatly into fixed tables** (vitals, symptoms, history, voice transcripts) | Moved from SQLite to MongoDB, a flexible document database |
| **Staff need live information, not page refreshes** | WebSocket channels push updates every 5 seconds |
| **Typing is slow in a busy ED** | Added voice-based intake and spoken alerts with ElevenLabs |

## 13. Limitations

We want to be honest about what this project is and isn't:

- **Trained on synthetic data only**, so the accuracy figures do not show how it would perform on real patients.
- **The ML model does not read the chief-complaint text.** It uses vital signs and symptom flags. For example, "crushing chest pain" with only mildly abnormal vitals is rated ESI 3, whereas a nurse would usually rate it ESI 2.
- **Confidence can be low on extreme cases.** The unresponsive patient in the demo is correctly rated ESI 1, but with only about 44% confidence, because the three models disagree.
- **No login or user roles**, and not HIPAA-compliant. It is not ready for real patient data.
- **Some dashboard numbers are placeholders**, e.g. beds available and staff on duty.
- **Demo Scenarios are scripted** and don't use the live backend.

## 14. Future Scope

- 🧾 **Read the complaint text** with natural-language processing (NLP), so a phrase like "chest pain" raises urgency
- 🏥 **Train and validate on real, anonymised hospital data**, with doctors reviewing the results
- 🔐 **Login and roles** for nurses, doctors and admins, plus audit logs
- 🔗 **Hospital record integration** (EHR via HL7 / FHIR standards)
- 🛏 **Live bed and staff tracking** with predicted wait times
- 📈 **Deterioration prediction:** re-triage automatically when vital signs worsen
- 🌐 **Multi-language voice intake**
- 📱 **Mobile app** for paramedics to pre-triage in the ambulance
- 🐳 **Docker deployment** and automated tests

## 15. Suggested PPT Slide Outline

| Slide | Title | Content from this README |
|---|---|---|
| 1 | Title | Project name, team names, one-line description |
| 2 | The Problem | [Section 1](#1-the-problem) |
| 3 | Our Solution | [Section 2](#2-our-solution) |
| 4 | Key Features | [Section 3](#3-key-features) table (pick 6–8) |
| 5 | Patient Journey | Flowchart from [Section 4](#4-how-it-works-patient-journey) |
| 6 | ESI Triage Scale | Color-coded table from [Section 5](#5-the-esi-triage-scale) |
| 7 | System Architecture | Diagram from [Section 8](#8-system-architecture) |
| 8 | Technology Stack | Table from [Section 9](#9-technology-stack) |
| 9 | The AI Model | Ensemble and 29 features from [Section 6](#6-the-ai-model) |
| 10 | Results | 94.7% / 93.5%, 100% critical recall, confusion matrix, 18 ms ([Section 7](#7-results)) |
| 11 | What the AI Looks At | Feature-importance table |
| 12 | Screenshots / Live Demo | [Sections 10–11](#10-application-screens) |
| 13 | Challenges & Solutions | [Section 12](#12-challenges--how-we-solved-them) |
| 14 | Limitations & Future Scope | [Sections 13–14](#13-limitations) |
| 15 | Conclusion / Thank You | Summary and Q&A |

> 💡 The diagrams in this README render as images on GitHub. To use them in PowerPoint, take a screenshot of them on the GitHub page, or paste the diagram code into [mermaid.live](https://mermaid.live) and export it as PNG/SVG.

## 16. Likely Questions & Answers

**Q: Why use AI if nurses already triage?**
A: The AI gives an instant, consistent second opinion, and it can handle many patients at once during mass-casualty events. Staff stay in control and can re-assess at any time.

**Q: Where did the training data come from?**
A: Real patient data is protected by privacy laws, so we generated 6,000 synthetic patients with realistic vital signs and an ESI mix typical of an ED.

**Q: Is 94.7% accuracy good enough for hospitals?**
A: Not yet, and it shouldn't be used in hospitals. It's measured on synthetic data. The important result is that no critical patient was missed and all errors were between the two least urgent levels. Real deployment would need clinical validation.

**Q: What happens if the AI model fails?**
A: A rule-based ESI algorithm automatically takes over, so a triage result is always produced.

**Q: Why three models instead of one?**
A: Different algorithms make different mistakes. Weighted voting combines their strengths and gives a confidence score based on how strongly they agree.

**Q: Why MongoDB instead of SQL?**
A: Patient records contain varied, nested data (vitals, symptom lists, history, voice transcripts). A document database stores this naturally and scales easily, and MongoDB Atlas offers free cloud hosting.

**Q: How does voice intake work?**
A: The patient speaks, the speech is turned into text, the system extracts details such as age, symptoms and pain, and then runs the same AI triage.

**Q: How fast is it?**
A: About 18 milliseconds for the AI decision and about a quarter of a second to register and queue a patient.

**Q: How is the patient's position in the queue decided?**
A: By a priority score combining ESI level, waiting time, age and pain (see [Section 4](#how-the-queue-order-is-decided)).

## 17. Glossary

| Term | Meaning |
|---|---|
| **Triage** | Sorting patients by how urgently they need care |
| **ESI** | Emergency Severity Index, a 5-level triage scale (1 = most urgent) |
| **Under-triage / over-triage** | Rating a patient as less / more urgent than they really are |
| **SpO₂** | Blood oxygen saturation; normal is about 95–100% |
| **Shock index** | Heart rate ÷ systolic blood pressure; high values can signal shock |
| **Ensemble model** | Several ML models combined to make one prediction |
| **Soft voting** | Averaging each model's probabilities instead of counting votes |
| **Precision / Recall** | Of the patients predicted as a level, how many were right / of the patients truly at a level, how many were found |
| **Confusion matrix** | Table comparing true vs predicted levels |
| **Synthetic data** | Artificially generated but realistic data |
| **WebSocket** | A live connection that lets the server push updates to the browser |
| **API** | The interface the frontend uses to talk to the backend |

---

# Part 2 — Technical Documentation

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

Edit `.env` and set at least `MONGO_URL` (see [Configuration](#-configuration)). If there is no `.env`, the backend connects to `mongodb://localhost:27017`.

### 4. Start the backend

```bash
cd backend
python -m uvicorn app.main_mongo:app --reload --port 8000
```

On Windows you can double-click **`run_backend.bat`** instead.

- API: http://localhost:8000
- Interactive API docs (Swagger): http://localhost:8000/docs
- Health check: http://localhost:8000/health

If the database is empty, sample patients are created automatically on first start.

### 5. Start the frontend

```bash
cd frontend-react
npm install
npm run dev
```

On Windows you can double-click **`run_frontend.bat`** (run `npm install` once first). Then open **http://localhost:5173**.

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

> 🔒 **Never commit your `.env` file.** It is already in `.gitignore`. If a key or password is ever pushed, revoke or change it immediately; deleting the file later does not remove it from git history.

## 📁 Project Structure

```
medical-triage-system/
├── backend/
│   └── app/
│       ├── main_mongo.py             # ✅ Main entry point (FastAPI + MongoDB)
│       ├── main.py                   # ⚠️ Legacy SQLite entry point (no longer runs)
│       ├── api/v1/
│       │   ├── patients_mongo.py     # Patient CRUD + automatic triage
│       │   ├── triage_mongo.py       # Queue, alerts, re-assessment, model info, performance
│       │   ├── voice_mongo.py        # Voice announcements (ElevenLabs TTS)
│       │   ├── voice_conversation.py # Voice-based patient intake sessions
│       │   └── websocket.py          # Live dashboard / queue / alert channels
│       ├── core/
│       │   ├── mongo_config.py       # MongoDB connection, indexes, sample data
│       │   └── config.py             # ESI levels, vital-sign thresholds
│       ├── models/mongo_models.py    # Database documents + request/response models
│       ├── schemas/                  # Pydantic schemas
│       └── services/
│           ├── ai_triage_simple.py   # ✅ Triage engine used by the API (ML + rule fallback)
│           ├── ai_triage_engine.py   # Alternative ML engine
│           ├── triage_engine.py      # Pure rule-based ESI engine
│           ├── elevenlabs_service.py
│           ├── voice_conversation_service.py
│           ├── voice_service.py
│           └── realtime_service_mongo.py   # WebSocket connection manager
├── frontend-react/
│   ├── index.html
│   └── src/
│       ├── App.jsx                   # Routes
│       ├── components/               # Dashboard, PatientIntake, VoicePatientIntake,
│       │                             # QueueMonitor, DemoScenarios, Navigation
│       └── services/api.js           # axios client for the backend
├── ml_pipeline/
│   ├── training/
│   │   ├── data_generator.py         # Synthetic patient generator
│   │   └── train_model.py            # Trains + saves the ensemble
│   ├── data/                         # Generated CSVs (train / val / mass casualty)
│   └── models/                       # Trained model, scaler, feature list (.pkl)
├── data/                             # CSVs read by train_model.py
├── requirements.txt
├── .env.example                      # Copy to .env and fill in
├── run_backend.bat / run_frontend.bat / setup.bat   # Windows helpers
├── database_setup.md, PRODUCTION_SETUP.md
└── test_*.py, inspect_db.py, ...     # Manual test & debug scripts
```

## 📡 API Reference

Base URL: `http://localhost:8000`. Full interactive docs are at **`/docs`**.

### System

| Method | Path | Description |
|---|---|---|
| GET | `/` | API info |
| GET | `/health` | Database and collection health check |
| GET | `/api/v1/dashboard/stats` | Dashboard statistics |
| GET | `/api/v1/system/info` | Version, database stats, model info |
| POST | `/api/v1/system/reset` | ⚠️ Deletes all data and re-creates sample data |

### Patients — `/api/v1/patients`

| Method | Path | Description |
|---|---|---|
| POST | `/` | Register a patient. Runs AI triage, adds to queue, creates an alert if critical |
| GET | `/` | List patients (`?limit=`, max 100) |
| GET | `/{patient_id}` | Patient details |
| PUT | `/{patient_id}/status` | Update queue status |
| DELETE | `/{patient_id}` | Delete a patient |
| GET | `/{patient_id}/history` | Triage assessment history |

Example body for `POST /api/v1/patients/`:

```json
{
  "name": "Jane Doe",
  "age": 67,
  "gender": "Female",
  "chief_complaint": "severe shortness of breath",
  "bp_systolic": 165,
  "bp_diastolic": 80,
  "heart_rate": 118,
  "temperature": 37.0,
  "o2_saturation": 90,
  "respiratory_rate": 28,
  "pain_scale": 6,
  "consciousness_level": "Alert",
  "bleeding": false,
  "breathing_difficulty": true,
  "trauma_indicator": false
}
```

`consciousness_level` is one of `Alert`, `Voice`, `Pain` or `Unresponsive` (the AVPU scale).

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

All channels accept an optional `?client_id=` and push updates every **5 seconds**.

## 🗄 Database Collections

| Collection | Contents |
|---|---|
| `patients` | Demographics, chief complaint, vitals, symptoms, history |
| `triage_assessments` | Each ESI assessment with confidence, reasons and assessor type |
| `queue_entries` | Queue status, priority score, ESI level, estimated wait |
| `alerts` | Critical-patient and system alerts, with acknowledgement state |
| `voice_announcements` | Log of spoken announcements |

Indexes are created automatically at startup.

## 🧠 Retraining the Model

```bash
cd ml_pipeline/training
python data_generator.py     # writes ml_pipeline/data/*.csv
cp ../data/*.csv ../../data/ # train_model.py reads from the root data/ folder
                             # (Windows: copy ..\data\*.csv ..\..\data\)
python train_model.py        # trains, prints metrics, saves .pkl files to ml_pipeline/models/
```

Restart the backend afterwards to load the new model. `setup.bat` runs `pip install`, the generator and the trainer on Windows, but it skips the copy step, so it trains on the existing `data/` CSVs.

> The bundled `.pkl` files were saved with **scikit-learn 1.7.2**. A newer scikit-learn will load them with an `InconsistentVersionWarning`. Retrain to remove it.

## 🎤 Voice Intake Details

1. `POST /conversations/start` opens a session.
2. Send recorded audio with `POST /conversations/{id}/audio`, or text with `POST /conversations/{id}/simulate-audio` to test without a microphone.
3. `POST /conversations/{id}/complete` extracts the patient data, runs triage and adds the patient to the queue.
4. A WebSocket at `/conversations/{id}/ws` streams the conversation in real time.

The ElevenLabs agent ID is set in `backend/app/services/voice_conversation_service.py` (`self.agent_id`). Without `ELEVENLABS_API_KEY`, the backend still runs, and voice alerts are disabled.

## 🧪 Helper & Test Scripts

Standalone scripts in the project root, run with `python <script>.py`:

| Script | Purpose |
|---|---|
| `test_ai_model.py`, `test_direct_model.py`, `test_final_ai.py`, `test_comprehensive_ai.py` | Run the ML model on sample patients |
| `test_your_patient.py` | Triage a custom patient you enter |
| `test_model_path.py`, `debug_model_load.py` | Check that the model files load |
| `simple_test.py` | Quick API smoke test |
| `inspect_db.py`, `simple_db_check.py`, `fix_queue.py` | Inspect / repair the legacy SQLite database |
| `demo_standalone.py` | Dependency-free console demo of ESI triage |
| `quickstart.py`, `start_system.py`, `setup.py` | Older setup / launcher helpers |

## 🛠 Troubleshooting

| Problem | Fix |
|---|---|
| Backend exits at startup with a MongoDB error | Make sure MongoDB is running and `MONGO_URL` is correct. For Atlas, allow your IP under *Network Access*. |
| `ModuleNotFoundError: app.core.database` | You started the legacy `app.main`. Use `app.main_mongo:app`. |
| `InconsistentVersionWarning` from scikit-learn | Harmless. Retrain the model to remove it. |
| "11Labs API key not found" | Expected without `ELEVENLABS_API_KEY`; voice features are disabled. |
| `Port 5173 is already in use` | Stop the other Vite server, or run `npm run dev -- --port 5174`. |
| Frontend shows data but nothing changes | Check http://localhost:8000/health. Some pages fall back to mock data when the API is down. |

---

## 📄 License

No license file has been added yet, so all rights are reserved by default. Add a `LICENSE` file (for example MIT) to allow reuse.

## 👤 Author

**Karthikeya Gupta** — [@karthikeya0922](https://github.com/karthikeya0922)

Contributions, issues and suggestions are welcome. Please open an issue or pull request.
