# RepairIQ

RepairIQ is a B.Tech CSE AI/ML project for household appliance fault assessment,
illustrative repair-cost estimation, and repair-or-replacement decision support.
It supports Ceiling Fan, Washing Machine, Refrigerator, Water Purifier, and
Television using a React + Vite frontend, a Python + FastAPI backend, and a JSON
knowledge base.

The homepage loads supported appliances from the API. The assessment form
collects appliance details, symptoms, safety concerns, and optional user
estimates for six repairability criteria, then submits them to `POST /api/assess`.
Unknown repairability criteria remain unknown; a complete repairability score
is only returned when all six criteria are supplied. Assessment and cost
estimates are decision support and require professional verification.

## Run locally

From the project root, start the API:

```powershell
.\venv\Scripts\python.exe -m uvicorn backend.main:app --reload
```

In another terminal, start the frontend:

```powershell
Set-Location frontend
npm run dev
```
