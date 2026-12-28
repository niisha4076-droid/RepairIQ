# RepairIQ

> **Repair smarter. Replace less.**

RepairIQ is an academic decision-support application for assessing common
household appliance faults. It combines symptom-to-fault text matching,
illustrative repair and replacement cost ranges, an explicit repairability data
status, and rule-based repair-versus-replacement guidance.

The project is intended to help users organize information and consider next
steps. It is not a diagnostic service, a verified price source, or a substitute
for an inspection by a qualified technician.

> **Screenshots:** Screenshots are not currently included in the repository.
> Add verified captures of the home, assessment, and results screens here when
> they are available.

## Project overview

The React interface collects appliance and symptom information and sends an
assessment request to a FastAPI service. The backend uses a local JSON
knowledge base to find possible fault matches and cost ranges, reports
repairability as unavailable until verified criteria data is added, and
evaluates the available information with project-defined decision rules.

## Problem statement

When an appliance fails, users may have limited information for comparing a
repair with replacement. Fault symptoms can be unclear, repair costs vary, and
important repairability details may be unknown. RepairIQ brings these inputs
together as preliminary guidance while keeping uncertainty and safety concerns
visible.

## Project objectives

- Provide one place to describe a household appliance issue.
- Return possible fault matches from a small, maintained knowledge base.
- Show illustrative repair and replacement cost ranges for comparison.
- Keep the six-criterion weighted repairability service available for future
  integration with verified data.
- Preserve unknown values rather than treating missing information as zero.
- Offer explainable, rule-based decision support with safety overrides.
- Make the assumptions and limits of estimates clear to users.

## Key features

- **Appliance selection:** Loads supported appliance records from the backend.
- **Symptom assessment:** Ranks up to three possible faults using structured
  symptom/keyword overlap and TF-IDF text similarity.
- **Illustrative cost comparison:** Returns repair and replacement ranges in
  INR and potential savings derived from those ranges.
- **Repairability status:** Displays “Insufficient verified data” while the
  knowledge base has no verified criterion values. It does not invent scores
  or ask users to rate technical criteria.
- **Unknown-aware results:** Unknown criteria stay unknown and are not treated
  as zero; the scoring service remains available for future verified data.
- **Decision support:** Considers repair-cost ratio, estimated remaining life,
  appliance condition, repairability, fault severity, and safety signals.
- **Safety-first handling:** Safety indicators can override economic guidance
  and direct the user to stop using the appliance and contact a professional.
- **Results summary:** Presents fault matches, estimates, scoring, reasoning,
  warnings, and a printable report.

## Supported appliances

| Appliance | Knowledge-base ID |
| --- | --- |
| Ceiling Fan | `ceiling_fan` |
| Washing Machine | `washing_machine` |
| Refrigerator | `refrigerator` |
| Water Purifier | `water_purifier` |
| Television | `television` |

## System architecture

```text
Browser
   |
   v
React + Vite frontend
   |  GET appliance data / POST assessment
   v
FastAPI backend (backend/main.py)
   |
   v
Backend services
   |-- Fault matcher (structured matching + TF-IDF similarity)
   |-- Cost estimator (knowledge-base ranges)
   |-- Repairability scorer (six weighted inputs)
   `-- Decision engine (project-defined rules and safety overrides)
   |
   v
JSON knowledge base (backend/data/appliances.json)
```

The frontend uses the backend API for health status and appliance records, then
sends assessment submissions to the backend. The backend reads appliance,
fault, lifespan, and cost data from the JSON knowledge base; the assessment
logic runs in Python and returns a combined response.

## Technology stack

| Area | Technologies |
| --- | --- |
| Frontend | React, Vite, JavaScript, Tailwind CSS |
| Backend | Python, FastAPI, Pydantic, Uvicorn |
| Knowledge base | JSON |
| Backend testing | pytest, FastAPI TestClient, HTTPX |

Fault matching is implemented as deterministic structured matching combined
with TF-IDF text similarity. The repository does not contain a trained deep
learning model.

## Project structure

```text
RepairIQ/
|-- backend/
|   |-- data/
|   |   `-- appliances.json
|   |-- services/
|   |   |-- __init__.py
|   |   |-- cost_estimator.py
|   |   |-- decision_engine.py
|   |   |-- fault_matcher.py
|   |   `-- repairability.py
|   |-- main.py
|   |-- requirements.txt
|   `-- schemas.py
|-- frontend/
|   |-- src/
|   |   |-- components/
|   |   |   |-- ApplianceCard.jsx
|   |   |   |-- BackendStatus.jsx
|   |   |   |-- HowItWorks.jsx
|   |   |   `-- Navbar.jsx
|   |   |-- pages/
|   |   |   |-- AssessmentPage.jsx
|   |   |   |-- HomePage.jsx
|   |   |   `-- ResultsDashboard.jsx
|   |   |-- services/
|   |   |   `-- api.js
|   |   |-- App.jsx
|   |   |-- index.css
|   |   `-- main.jsx
|   |-- .env.example
|   |-- index.html
|   |-- package-lock.json
|   |-- package.json
|   `-- vite.config.js
|-- tests/
|   `-- test_assessment_unknown_repairability.py
|-- .gitignore
`-- README.md
```

## Installation and setup

### Prerequisites

- Windows with PowerShell
- Python installed and available as the `python` command
- Node.js and npm
- Git, if cloning the repository

### Get the project

To clone the project, run this from the parent directory where you want the
repository created:

```powershell
git clone https://github.com/niisha4076-droid/RepairIQ.git
Set-Location RepairIQ
```

If the repository is already open in PowerShell, run the dependency setup from
its root directory instead:

```powershell
python --version
node --version
npm --version

python -m venv venv
.\venv\Scripts\python.exe -m pip install -r backend\requirements.txt

Set-Location frontend
npm ci
Set-Location ..
```

### Start the backend

In a PowerShell terminal at the repository root:

```powershell
.\venv\Scripts\python.exe -m uvicorn backend.main:app --reload
```

The API is available at `http://127.0.0.1:8000`.

### Start the frontend

Open a second PowerShell terminal at the repository root:

```powershell
Set-Location frontend
npm run dev
```

Open the Vite URL shown in the terminal (the configured development URL is
`http://localhost:5173`). Keep both terminals running while using the app.

The frontend defaults to the API base URL `http://127.0.0.1:8000`. To use a
different backend URL, set `VITE_API_BASE_URL` in `frontend\.env` before
starting Vite. The repository includes `frontend\.env.example` as a reference.

## Configure CORS for Render

When `REPAIRIQ_ALLOWED_ORIGINS` is not set, the backend allows the local Vite
origins `http://localhost:5173` and `http://127.0.0.1:5173`. To allow a deployed
frontend, configure the backend Web Service in Render:

1. Open the backend service in the Render Dashboard and select **Environment**.
2. Add an environment variable named `REPAIRIQ_ALLOWED_ORIGINS`.
3. Set its value to the exact frontend origin or origins, separated by commas.
   For example:

   ```text
   https://repairiq-frontend.onrender.com,https://www.example.com
   ```

   Replace these example origins with the actual frontend URL(s). Include the
   scheme and host, but no trailing slash.
4. Save the environment variable and redeploy or restart the backend service.

The backend trims whitespace and ignores empty comma-separated entries. Do not
set the value to `*`; wildcard origins are rejected. The allowed methods and
headers remain unchanged, and credentials remain disabled.

## How the application works

1. **Check the connection.** The home page requests the backend health status
   and appliance list.
2. **Choose an appliance.** Select one of the five records returned by the
   appliance service.
3. **Enter appliance details.** Provide the appliance age and condition.
   Expected useful life is prefilled from the selected appliance's JSON record
   and can be edited. It is not the appliance's warranty period. Brand is
   optional in the interface.
4. **Describe the problem.** Enter symptoms in your own words. Include useful
   details such as sounds, leaks, operating changes, or when the issue began.
5. **Review repairability data status.** RepairIQ displays “Insufficient
   verified data” because the current knowledge base does not contain verified
   values for the repairability criteria. It calculates no score.
6. **Report immediate safety concerns.** Indicate concerns such as smoke,
   sparks, a burning smell, electric shock, or exposed wiring.
7. **Submit the assessment.** The frontend sends the appliance ID, symptoms,
   age, expected useful life, condition, and safety flag to `POST /api/assess`.
8. **Review the result.** The response may include possible text matches,
   illustrative cost ranges, an explicit repairability data status, a
   decision-support outcome, explanations, and warnings. No reliable fault
   match may instead produce an assessment-required result.
9. **Verify before acting.** Use a qualified technician to confirm diagnosis
   and all cost estimates. A safety override takes priority over cost guidance.

Assessment results are kept in the current browser page session; they are not
saved to a database.

## Repairability scoring methodology

The retained scoring service defines six criteria, each rated from **0 to 10**
when verified data becomes available. Higher ratings represent greater ease or
availability of repair. The project-defined weights are:

| Criterion | Weight | Contribution to total |
| --- | ---: | --- |
| Spare part availability | 25% | Rating × 0.25 |
| Ease of repair | 20% | Rating × 0.20 |
| Spare part affordability | 20% | Rating × 0.20 |
| Repair documentation | 15% | Rating × 0.15 |
| Service accessibility | 10% | Rating × 0.10 |
| Long-term support | 10% | Rating × 0.10 |
| **Total** | **100%** | **1.00** |

The scoring service can calculate a weighted score when verified values for all
six criteria are supplied:

```text
repairability score = Σ (criterion rating × criterion weight)
```

The result is on a 0–10 scale. The project-defined rating bands are:

| Score | Rating |
| ---: | --- |
| 8.0–10.0 | Highly Repairable |
| 6.0–7.99 | Moderately Repairable |
| 4.0–5.99 | Difficult to Repair |
| 0–3.99 | Poor Repairability |

These weights and rating bands are **project assumptions**, not an official
industry standard. The current appliance JSON does not contain verified values
for these criteria, so the normal assessment flow does not ask users to provide
them and does not calculate an automatic score. It returns status
`insufficient_data`, a `null` score and rating, and a list of missing criteria.
Missing information is not imputed as zero, weights are not renormalized, and
the decision engine does not count unavailable repairability as evidence for
replacement. It can still use the available fault, cost, lifespan, condition,
and safety information.

## API documentation

Interactive API documentation is served by FastAPI at
`http://127.0.0.1:8000/api/docs`; ReDoc is at
`http://127.0.0.1:8000/api/redoc`. The OpenAPI document is at
`http://127.0.0.1:8000/api/openapi.json`.

### Available API routes

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Return API status and project name. |
| `GET` | `/api/appliances` | List supported appliances and summary data. |
| `GET` | `/api/appliances/{appliance_id}` | Return one appliance's details and possible faults. |
| `POST` | `/api/assess` | Match symptoms and return assessment, estimates, scoring, and decision support. |

### Assessment request

`POST /api/assess` accepts JSON like the following. The expected lifespan is
optional for older clients; when omitted, the backend uses the JSON appliance
default.

```json
{
  "appliance_id": "ceiling_fan",
  "symptoms": "Fan hums but does not start",
  "appliance_age_years": 2,
  "expected_lifespan_years": 10,
  "appliance_condition": "good",
  "safety_concern": false
}
```

`appliance_condition` must be `excellent`, `good`, `fair`, or `poor`.
`expected_lifespan_years`, when supplied, must be greater than 0 and no more
than 100. `safety_concern` must be a boolean. For backward compatibility, the
API accepts the legacy `repairability_criteria` object but does not use
user-supplied ratings to create a score.

### Assessment response

The response includes:

- `status`, `appliance_id`, the `expected_lifespan_years` actually used, and a
  human-readable `message`
- `fault_assessment`, including up to three possible fault matches and their
  text-matching scores
- `cost_estimation` when a fault match is available, including repair and
  replacement cost ranges, currency, estimated repair time, and potential
  savings
- `repairability_assessment`, including current data status, missing criteria,
  and scoring metadata; the score and rating are `null` until verified data is
  available
- `decision`, including the decision category, reasoning, warnings, and
  decision-support note
- `disclaimers` describing the limits of fault matching, cost estimates, and
  scoring

Possible decision categories include `repair`, `replace`, and
`professional_assessment`. Safety signals can return a `safety_override`.
Request validation failures return HTTP `422`; unknown appliance IDs return
HTTP `404`; unavailable or invalid knowledge-base/service data can return
HTTP `503`. If the symptom matcher finds no reliable match, the response may
omit `cost_estimation` and recommend professional assessment instead.

Fault similarity scores are ranking signals, **not probabilities or confirmed
diagnoses**. Cost values are static, illustrative INR data in the repository's
JSON knowledge base; they are not live market quotes.

## Testing instructions

Run backend tests from the repository root:

```powershell
.\venv\Scripts\python.exe -m pytest -q
```

The current pytest suite is in
`tests\test_assessment_unknown_repairability.py`. It covers supported appliance
assessments without manual repairability ratings, unknown and legacy
repairability inputs, safety overrides, invalid assessment inputs, and default
and custom expected-lifespan calculations and validation.

Build the frontend from the `frontend` directory:

```powershell
Set-Location frontend
npm run build
```

The frontend package currently defines development, build, and preview scripts;
it does not define a frontend test script.

## Limitations

- Fault matching uses a finite local knowledge base and text similarity. It
  does not confirm diagnoses or return validated fault probabilities.
- Appliance, fault, and cost data are limited to the records in
  `backend\data\appliances.json`.
- Cost estimates are illustrative INR ranges, not live market prices, and
  require verification by a qualified professional.
- Repairability data for the six weighted criteria is not yet verified in the
  current knowledge base, so the normal workflow returns no score. The weights
  and bands are project-defined assumptions.
- Repair-versus-replacement thresholds and remaining-life guidance are also
  project-defined assumptions, not universal standards.
- Safety detection is based on user input and implemented text/safety rules; it
  cannot guarantee that every hazard will be detected.
- The optional brand field is collected by the frontend but is not included in
  the assessment API request or used to verify a manufacturer or model.
- Results are held in page memory only. There is no persistent assessment
  history or database in the current project.
- The current automated test suite covers backend behavior; no frontend test
  command is configured.

## Future enhancements

- Expand and curate appliance, symptom, fault, and repair-cost records with
  clear provenance and review dates.
- Add persistent assessment history with appropriate privacy controls.
- Add frontend tests for form validation, submission, and result rendering.
- Evaluate matching quality against reviewed examples before changing the
  current deterministic matching approach.
- Integrate verified appliance repairability data with the retained scoring
  service and preserve explicit unknown values.
- Revisit project-defined decision thresholds with domain-expert input.
- Add verified screenshots and deployment guidance when those resources are
  available.
