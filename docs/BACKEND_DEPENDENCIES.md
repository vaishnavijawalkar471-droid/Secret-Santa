# Backend and AWS integration status

The SAM stack is deployed in `ap-south-1`. The public frontend, Cognito-protected API, Lambda handlers, and DynamoDB-backed operations have been verified in the live environment. This document distinguishes implemented API behavior from remaining frontend and product gaps.

## Implemented API workflows

All API routes are defined in `infrastructure/template.yaml`; see [API.md](API.md) for request/response contracts.

- **Authentication:** Cognito User Pool, public web client, and API Gateway user-pool authorizer. The frontend API client attaches the signed-in user's ID token.
- **Exchange lifecycle:** `POST /events`, `POST /events/join`, wishlist and exclusion writes.
- **Draw:** `POST /events/{eventId}/draw` performs server-side matching with exclusions and historical directed-pair avoidance when a valid solution exists. The response contains counts/version metadata, not assignment pairs.
- **Private assignment:** `GET /events/{eventId}/assignment` returns only the caller's recipient and permitted wishlist.
- **Dropout recovery:** `POST /events/{eventId}/dropout` supports preview (`dryRun: true`) and version-checked repair without returning the full mapping.
- **Gift tools:** `POST /events/{eventId}/gift-suggestions` returns rule-based suggestions; `POST /events/{eventId}/gift-status` updates the caller's progress.
- **Messages:** `GET` and `POST /events/{eventId}/messages` enforce participant and assignment checks and store anonymous messages in DynamoDB.
- **Notifications:** `GET /events/{eventId}/notifications` reads the authenticated caller's notifications. Email delivery is not implemented.

## AWS resources and configuration

- **Amplify Hosting:** serves the React/Vite frontend from the existing repository's `main` branch.
- **API Gateway:** exposes the `prod` stage and uses Cognito authorization.
- **Lambda:** 11 Node.js 24 handlers, with DynamoDB table permissions scoped through SAM policies.
- **DynamoDB:** single-table design, on-demand billing, and point-in-time recovery in the SAM template.
- **Amplify environment:** configure `VITE_API_BASE_URL`, `VITE_COGNITO_USER_POOL_ID`, `VITE_COGNITO_USER_POOL_CLIENT_ID`, and `VITE_AWS_REGION`.
- **Lambda environment:** SAM injects `TABLE_NAME` and `ALLOWED_ORIGIN`.

The SAM template defaults `AllowedOrigin` to `*`; set it to the frontend origin when deploying. CORS is not an authorization control.

## Remaining work / limitations

1. Add authenticated event-list, event-detail, and restriction-read endpoints so the dashboard and existing forms can load live state.
2. Persist and restore the active event context in the frontend. It currently lives only in memory.
3. Replace sample dashboard/organizer metrics and default wishlist/exclusion entries with data from the API.
4. Provide a participant picker for exclusions; the current UI needs Cognito participant IDs for persistence.
5. Add notification creation/read-state lifecycle as needed. The current endpoint can retrieve notification records, while some UI notices are session-local.
6. Configure Amazon SES only if email notifications are desired. SES is not currently configured.
7. Gift Compass uses a small sample catalogue with rule-based ranking; it does not use Bedrock or verified live product inventory/prices.
8. For larger exchanges, address DynamoDB transaction-size limits and paginate historical-pair queries.

## Deploying changes

Validate/build/deploy the SAM stack, set `AllowedOrigin`, and configure Amplify environment values from the stack outputs. Deployment requires authorized AWS credentials; never commit credentials, local AWS profiles, or populated environment files.
