# Secret Santa, Sorted

Plan a Secret Santa exchange, collect private wishlists, and generate a fair draw without exposing who drew whom. Secret Santa, Sorted is a Christmas-themed React application backed by AWS serverless services.

**Live demo:** [secret-santa-sorted on AWS Amplify](https://main.d3sgrrmlde8ft3.amplifyapp.com/)

**Backend API:** `https://d5p3w404j7.execute-api.ap-south-1.amazonaws.com/prod`

**AWS region:** `ap-south-1`

The public demo is deployed. Its backend endpoints use Cognito authentication and persist supported operations in DynamoDB. Some screens still contain sample presentation data and are not yet a complete event-management client; see [Known limitations](#known-limitations).

## The problem

Secret Santa organizers often coordinate participants, exclusions, wishlists, and late changes across chats and spreadsheets. That makes it easy to repeat pairings, reveal assignments accidentally, or lose track of a dropout. This project explores a privacy-conscious, server-side workflow that makes those constraints explicit.

## Features

- Create an exchange and invite participants with a shareable link.
- Join an exchange and save wishlist preferences through authenticated API routes.
- Configure directed exclusions and generate a server-side draw that avoids self-assignments and repeated pairings where a valid match exists.
- Reveal only the signed-in participant's own assignment and the recipient's permitted wishlist.
- Preview and repair a draw after a participant drops out, preserving unaffected assignments when feasible.
- Send anonymous messages between matched participants.
- Request rule-based gift suggestions and update private gift progress.
- Sign in and register with Amazon Cognito; the API accepts Cognito-authorized requests.
- Use a responsive, holiday-themed interface with the illustrated Santa hero image and light/dark themes.

## Typical exchange flow

1. The organizer signs in and creates an exchange with a budget, currency, and date.
2. Invitees register or sign in, then use an exchange invitation ID/link to join.
3. Participants add wishlist items and preferences. The organizer configures any exclusions.
4. The organizer generates the draw. Lambda validates the constraints and stores assignments in DynamoDB.
5. Each participant requests their own assignment; the API does not return the full mapping to the organizer.
6. If someone drops out, the organizer can preview whether repair is possible and then confirm the repair.
7. Matched participants can exchange anonymous messages and use rule-based gift ideas.

The backend endpoints for these operations exist and are deployed. Some frontend forms still use example values and the UI does not yet load a user's complete event list or hydrate all saved exchange data. Refer to [Known limitations](#known-limitations) before treating every screen as a finished end-to-end workflow.

## Architecture

```mermaid
flowchart LR
    Browser[React + Vite app] -->|Hosted static assets| Amplify[AWS Amplify Hosting]
    Browser -->|Sign up / sign in| Cognito[Amazon Cognito User Pool]
    Browser -->|HTTPS + Cognito ID token| API[Amazon API Gateway]
    Cognito -->|Validates JWT| API
    API -->|Authenticated route| Lambda[AWS Lambda handlers]
    Lambda -->|Read / write| DDB[(Amazon DynamoDB single table)]
```

## Technology and AWS services

| Area | Technology | Role |
|---|---|---|
| Frontend | React 18, Vite 6, React Router | Exchange experience and client-side routes |
| Authentication | Amazon Cognito, AWS Amplify Auth/UI | Registration, sign-in, and user-pool tokens |
| API | Amazon API Gateway | HTTPS REST routes protected by a Cognito user-pool authorizer |
| Compute | AWS Lambda, Node.js 24 | Event, wishlist, draw, assignment, dropout, messaging, notification, and gift handlers |
| Database | Amazon DynamoDB | Single-table storage for events, participants, assignments, history, wishlists, messages, and notifications |
| Hosting | AWS Amplify Hosting | Public frontend deployment from the existing GitHub repository |
| Infrastructure | AWS SAM / CloudFormation | Defines Cognito, API Gateway, Lambda functions, DynamoDB, IAM policies, and outputs |

Gift Compass currently uses a small **rule-based sample catalogue**. It does not call Amazon Bedrock or a live retail/affiliate catalogue. Email delivery through Amazon SES is not configured.

## Deployed demo

| Resource | Current deployment |
|---|---|
| Amplify Hosting | [Open the public app](https://main.d3sgrrmlde8ft3.amplifyapp.com/) |
| API Gateway | `https://d5p3w404j7.execute-api.ap-south-1.amazonaws.com/prod` |
| Cognito | User Pool in `ap-south-1` |
| Lambda | 11 handlers defined and deployed from the SAM stack |
| DynamoDB | `secret-santa-sorted-SecretSantaTable-11238FO0PYG3T` |
| SAM stack | `secret-santa-sorted` |

The API routes and Lambda handlers are listed in [docs/API.md](docs/API.md). Resource names and endpoints are public configuration, not credentials. Never publish AWS access keys, Cognito user credentials, or real `.env` values.

## Getting started locally

Requirements: Node.js 24 (the Lambda runtime used by the SAM template), npm, and optionally Docker for DynamoDB Local integration testing.

### Frontend

```bash
cd frontend
npm ci
cp .env.example .env.local
# Set the VITE_* values from your own deployment before using authenticated API features.
npm run dev
```

The environment template contains placeholders only. Vite exposes `VITE_*` values to browser code, so put only public endpoint and Cognito client configuration there—never secrets.

### Backend tests

From the repository root:

```bash
npm --prefix backend ci
npm --prefix backend test
```

For the optional DynamoDB Local workflow, start a disposable local DynamoDB container, then follow the guarded setup in [docs/backend-testing-report.md](docs/backend-testing-report.md). The integration script rejects non-local DynamoDB endpoints.

## Environment variables

Copy [frontend/.env.example](frontend/.env.example) to `frontend/.env.local` and replace placeholders using outputs from your own deployment:

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | API Gateway stage URL |
| `VITE_COGNITO_USER_POOL_ID` | Cognito user-pool ID |
| `VITE_COGNITO_USER_POOL_CLIENT_ID` | Public Cognito app-client ID |
| `VITE_AWS_REGION` | AWS region containing the user pool |

The SAM template injects `TABLE_NAME` and `ALLOWED_ORIGIN` into Lambda functions. Configure the `AllowedOrigin` SAM parameter to match the deployed frontend origin; CORS is not an authorization mechanism.

## Deployment

The existing infrastructure is defined in [infrastructure/template.yaml](infrastructure/template.yaml), and Amplify Hosting uses [amplify.yml](amplify.yml).

1. Build and validate the SAM template with AWS SAM CLI and deploy it to the intended AWS account and region.
2. Set `AllowedOrigin` to the Amplify domain and record the stack outputs (`ApiUrl`, `UserPoolId`, `UserPoolClientId`, and `TableName`).
3. Configure the Amplify branch environment with the frontend variables above.
4. Connect or reuse the existing GitHub repository and deploy the `main` branch using the checked-in Amplify build configuration.
5. Verify Cognito sign-in, authenticated API routes, and the required workflows in the deployed environment.

Deployment requires an authorized AWS account and GitHub access. Do not commit credentials, local AWS profiles, generated deployment artifacts, or populated environment files. See [docs/AWS_ARCHITECTURE.md](docs/AWS_ARCHITECTURE.md) for deployment status and service notes.

## Project structure

```text
backend/
  functions/       Lambda handlers, one directory per function
  shared/          DynamoDB access, HTTP helpers, matching engine
  scripts/         Local DynamoDB integration workflow
docs/              API, architecture, dependency, and testing notes
frontend/
  public/          Static assets, including the Santa hero artwork
  src/             React app, pages, components, and API client
infrastructure/    AWS SAM template
amplify.yml        Amplify Hosting build and artifact configuration
```

## Tests and verification

- `npm --prefix backend test` runs the Node.js test suite for matching and dropout logic.
- `npm --prefix frontend run build` creates the production Vite bundle.
- `sam validate --template-file infrastructure/template.yaml --region ap-south-1` validates the SAM template when SAM CLI is installed.
- A live AWS verification run exercised Cognito sign-in and authenticated API workflows including event creation, joining, wishlist persistence, draw generation, private assignment retrieval, gift suggestions, messaging, notifications, and dropout recovery. See [docs/AWS_ARCHITECTURE.md](docs/AWS_ARCHITECTURE.md).

Local test results do not replace testing against the live AWS deployment. The test snapshot in [docs/backend-testing-report.md](docs/backend-testing-report.md) predates the current deployment and is explicitly marked historical.

## Screenshots and demo

The live application is the current interactive demo: [open Secret Santa, Sorted](https://main.d3sgrrmlde8ft3.amplifyapp.com/). No product screenshot is currently committed to this repository; the tracked [Santa hero artwork](frontend/public/santa-sleigh-night.jpg) is an application asset, not a screenshot.

## Known limitations

- The dashboard's exchange summary and several organizer/participant metrics use sample presentation data; there is no authenticated event-list or event-detail API to populate them.
- The client keeps the active event ID in in-memory app state, so refreshing the page does not restore the full exchange context. The join screen also displays sample event metadata.
- Wishlist and exclusion screens start with example entries. Existing saved values are not yet fetched to hydrate those screens, and the exclusions UI requires participant Cognito IDs for live persistence.
- The notification screen can read the notifications endpoint, but in-app action notices are session-local and there is no SES email delivery.
- Gift suggestions are rule-based sample catalogue matches, not AI-generated or verified live inventory/pricing.
- DynamoDB transaction size and historical-query pagination place limits on very large exchanges; review [docs/backend-testing-report.md](docs/backend-testing-report.md) before production-scale use.

## Contributors

The existing interface credits **MergeConflict** as its design team. Individual contributors are represented by the repository's commit history; no additional team roster is asserted here.
