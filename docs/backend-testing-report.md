# Backend testing and verification report

> **Historical snapshot:** This report records a local test run before the current AWS deployment and later code changes. Its statements that AWS deployment was unverified, that the runtime was `nodejs20.x`, and that five tests passed describe that snapshot only. The current SAM template uses Node.js 24; use the commands in the repository README and current deployment notes for present status.

**Run date:** 2026-12-18  
**Environment:** AWS SAM CLI 1.175.0, Node.js 24.18.0 on host, DynamoDB Local 3.3.2  
**Scope:** Backend and SAM configuration only. No AWS deployment, production resource, real user data, or AWS credentials were used.

## Executive summary

The SAM template builds and validates. All nine handlers passed a valid synthetic-data workflow against an in-memory DynamoDB Local table; matching, duplicate draw protection, assignment privacy, and dropout repair were checked against persisted records. The Node test suite passes 5/5 tests.

The backend is **not yet production-ready**: SAM Local skips the configured Cognito authorizer, so valid Cognito-authenticated HTTP requests and the deployed API Gateway/Cognito integration were not verified. SAM lint also flags the existing `nodejs20.x` runtime as deprecated.

## Commands and results

| Command/check | Result |
|---|---|
| `cd backend && sam build -t ../infrastructure/template.yaml` | **Passed**; all nine functions built. |
| `cd backend && sam validate --region us-east-1 -t ../infrastructure/template.yaml` | **Passed.** |
| `cd backend && sam validate --lint --region us-east-1 -t ../infrastructure/template.yaml` | **Failed lint only on W2531:** `nodejs20.x` is deprecated; runtime creation is scheduled to be disabled 2027-02-01. |
| `cd backend && npm test` | **Passed 5/5**, including matching and dropout repair. |
| `DYNAMODB_ENDPOINT=http://127.0.0.1:8000 TABLE_NAME=SecretSantaTable AWS_REGION=us-east-1 node scripts/local-e2e.mjs` (from `backend/`) | **Passed** against DynamoDB Local; all nine handlers exercised and records queried. |
| Node `fetch` calls to all nine SAM Local routes without credentials | **401 on all nine routes.** These responses are handler-level unauthorized responses; SAM Local logged that it skipped Cognito authorization. |
| `OPTIONS` preflight checks on all nine SAM Local routes | **200 on all nine**, with `Access-Control-Allow-Origin: *`, the expected methods, and `Authorization,Content-Type` headers. |
| Create-event request against a deliberately nonexistent **local** table | **500**, with the response sanitized to `Internal server error`. |

The API was run locally with `sam local start-api`. SAM Local logged `Authorizer 'CognitoAuthorizer' ... was not found, skipping`; it does not provide a valid Cognito identity for these requests. Therefore **valid HTTP API calls through SAM Local were not claimed as passed**. Valid handler flows were instead invoked directly with synthetic claims and the actual DynamoDB SDK against the isolated local table. No request was sent to AWS.

## API route and result summary

All valid statuses below were returned by the handler integration run; the unauthenticated statuses were separately verified over HTTP through SAM Local. API success bodies are JSON.

| Method and route | Request body used | Valid handler result | Unauthenticated SAM HTTP |
|---|---|---:|---:|
| `POST /events` | `name`, positive `budget`, `exchangeDate` | 200 `{eventId,status}` | 401 |
| `POST /events/join` | `eventId` | 200 `{eventId,joined}` | 401 |
| `POST /events/{eventId}/wishlist` | `eventId`, `items[]` | 200 `{saved,count}` | 401 |
| `POST /events/{eventId}/restrictions` | `eventId`, `exclusions[]` | 200 `{saved,count}` | 401 |
| `POST /events/{eventId}/draw` | `eventId` | 200 with draw status/count/history fields | 401 |
| `GET /events/{eventId}/assignment` | No body | 200 with caller's recipient and draw time | 401 |
| `POST /events/{eventId}/dropout` | `eventId`, `dropoutId` | 200 with repair/change/preservation fields | 401 |
| `POST /events/{eventId}/gift-status` | `eventId`, allowed `status` | 200 `{saved,status}` | 401 |
| `POST /events/{eventId}/gift-suggestions` | `eventId`, optional budget/category | 200 with recipient, budget, suggestions | 401 |

The handlers also returned 400 for missing required fields across all nine routes. Additional invalid-input checks returned 400 for invalid budget, event ID type, wishlist item, exclusion member, path/body event-ID mismatch, missing assignment event ID, unknown dropout participant, invalid gift status, and zero gift budget. A join to a nonexistent event returned 404; non-participant and non-organizer actions returned 403; a duplicate join returned 409.

## Business logic and database assertions

- Created an event and organizer participant; joined three synthetic participants.
- Queried DynamoDB Local and confirmed event/participant records use the configured `PK`/`SK` structure.
- Saved wishlists and organizer restrictions; generated a complete draw and confirmed each participant gives once, receives once, no one draws themselves, and the restriction is respected.
- Repeated the draw; it returned 400 and left the four assignments and `DRAW#META` unchanged.
- Requested an assignment as its owner and included another participant’s ID in the body; the response still returned only the caller’s assignment. A non-participant could not retrieve an assignment.
- Queried gift status, assignments, dropout marker, and history records after updates.
- Repaired a four-person draw after a dropout. The repaired assignments covered exactly the remaining participants, remained one-to-one with no self-assignment, removed the dropout’s participant/assignment/history records, and updated the remaining history records.
- Raced a new join against a draw; the resulting state was either a complete draw including the new member or an open event with no assignments that could be drawn again. A join was not left unassigned in a completed draw.
- Attempted an impossible two-person draw. It returned 400 and left the event `OPEN` with no assignment or draw metadata writes.
- Exercised a database service error; it returned 500 without exposing the underlying error text.

## Bugs fixed during this verification

- Quoted API Gateway `Path` values, including all `{eventId}` paths, in [template.yaml](../infrastructure/template.yaml).
- Added API Gateway CORS preflight configuration and prevented the Cognito default authorizer from being applied to `OPTIONS`.
- Made event creation a DynamoDB transaction and tightened name, positive-budget, and date validation in [createEvent/index.js](../backend/functions/createEvent/index.js).
- Added a participant version updated transactionally on join and checked when committing a draw, preventing a concurrent join from being omitted from an otherwise completed assignment set. The membership and version update now commit together in [joinEvent/index.js](../backend/functions/joinEvent/index.js) and [generateDraw/index.js](../backend/functions/generateDraw/index.js).
- Required a real event and participant before saving a wishlist; validated wishlist items and path/body event IDs in [saveWishlist/index.js](../backend/functions/saveWishlist/index.js).
- Validated restriction entries and confirmed both IDs are event participants in [saveRestrictions/index.js](../backend/functions/saveRestrictions/index.js).
- Fixed dropout transactions that previously deleted and put the same history key in one transaction (DynamoDB rejects that). Dropout now requires a drawn event and removes the dropout’s stale assignment/history entries in [handleDropout/index.js](../backend/functions/handleDropout/index.js).
- Fixed repair behavior when pinning every unaffected assignment made a valid draw impossible; the matcher now releases pins until it finds a valid repair in [matchingEngine.js](../backend/shared/matchingEngine.js).
- Added required-ID/path consistency checks to draw, assignment, gift-status, and gift-suggestion handlers. Gift suggestions now treat an explicitly supplied zero budget as invalid rather than silently falling back to the event budget.
- Mapped database/service errors to sanitized 500 responses and conditional-write conflicts to 409 in [http.js](../backend/shared/http.js).
- Added an opt-in `DYNAMODB_ENDPOINT` for isolated local testing in [db.js](../backend/shared/db.js); without it, the existing default AWS SDK configuration is unchanged.
- Added the local integration runner [local-e2e.mjs](../backend/scripts/local-e2e.mjs), local SAM environment settings [sam-local-env.json](../backend/sam-local-env.json), and a dropout regression test in [matchingEngine.test.js](../backend/shared/matchingEngine.test.js).

No frontend files were changed.

## Remaining risks and unverified areas

1. **Cognito and deployed API Gateway:** No real Cognito token validation or AWS API Gateway request was performed. SAM Local skips this authorizer; production identity propagation still needs a non-production AWS integration test.
2. **Runtime lifecycle:** SAM lint fails because `nodejs20.x` is deprecated. Update to a supported Lambda runtime (SAM lint recommends `nodejs24.x`) before deploying.
3. **Transaction size:** Draw and dropout use approximately `2N + 2` DynamoDB transaction actions, so DynamoDB’s 100-action limit constrains these flows to at most 49 participants. The application does not currently enforce that cap.
4. **History pagination:** Historical pair queries do not paginate DynamoDB query results. A large history partition can exceed the 1 MB query page and omit older pairs.
5. **Production resilience:** The table template does not enable point-in-time recovery or deletion protection. Consider these before production use.
6. **Origin policy:** CORS currently allows `*`. Restrict it to the deployed frontend origin when the production origin is known; CORS is not an authorization control.
7. **Error policy:** Expected validation/auth errors and database errors now have distinct responses, but the handlers still use generic `Error` values for application errors rather than a typed error contract.
8. **Suggestions:** Gift suggestions use a demo catalogue, not live verified inventory or pricing.

## Local test setup

From the project root, start a disposable in-memory database:

```bash
docker run --rm --name secret-santa-dynamodb-local -p 8000:8000 \
  amazon/dynamodb-local:latest -jar DynamoDBLocal.jar -sharedDb -inMemory
```

In another terminal, from the project root, run the integration checks (the script creates the table if needed and rejects non-local endpoints):

```bash
cd backend
DYNAMODB_ENDPOINT=http://127.0.0.1:8000 \
TABLE_NAME=SecretSantaTable \
AWS_REGION=us-east-1 \
node scripts/local-e2e.mjs
```

To run the HTTP emulator locally, start it from the project root with the local environment file and a placeholder Cognito ARN:

```bash
cd backend
sam local start-api -t ../infrastructure/template.yaml \
  --region us-east-1 \
  --parameter-overrides UserPoolArn=arn:aws:cognito-idp:us-east-1:123456789012:userpool/us-east-1_000000000 \
  --env-vars sam-local-env.json
```

The placeholder ARN is only for local template resolution. SAM Local does not validate real Cognito tokens in this setup.
