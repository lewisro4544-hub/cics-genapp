# GenApp modernized

Spring Boot + React replacement for the CICS/COBOL/Db2 GenApp in `base/`.
The behaviour is specified in [`docs/TECHNICAL_ANALYSIS.md`](../docs/TECHNICAL_ANALYSIS.md).

| Folder | Contents | Run |
| --- | --- | --- |
| `backend/` | Spring Boot 3 (Java 21) REST API, H2 database seeded from `base/cntl/db2cre.jcl` | `mvn spring-boot:run` (port 8080) |
| `frontend/` | React + TypeScript + Vite UI built from the Figma "Insurance" file | `npm ci && npm run dev` (port 5173, proxies `/api`) |
| `functional-tests/` | 50 functional test cases against the API | `API_URL=http://localhost:8080 node run.mjs` |
| `e2e/` | 20 Playwright post-deployment scripts (AS-01 to AS-20 of the analysis) | `BASE_URL=<frontend url> npx playwright test` |

## Deployment

`.github/workflows/ci.yml` builds and tests on pull requests and on `main`.
`.github/workflows/cd.yml` runs after CI succeeds on `main`: it publishes both images to Artifact Registry,
deploys `genapp-backend` and `genapp-frontend` to Cloud Run, checks health, runs the Playwright suite against
the deployed frontend and fails below a 90% pass rate.

Configuration: secret `GCP_SA_KEY` (service-account key). Optional repository variables: `GCP_PROJECT_ID`
(defaults to the key's project), `GCP_REGION` (default `us-central1`), `GAR_REPOSITORY` (default `genapp`).

The database is in memory: data added through the application is lost when the backend instance restarts.
