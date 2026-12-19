# AWS architecture and deployment status

## Current deployment

The existing application is deployed in `ap-south-1`.

| Component | Status / role |
|---|---|
| AWS Amplify Hosting | Public React app: https://main.d3sgrrmlde8ft3.amplifyapp.com/ |
| API Gateway | Authenticated API: `https://d5p3w404j7.execute-api.ap-south-1.amazonaws.com/prod` |
| Amazon Cognito | User Pool and web client; API Gateway authorizer validates signed-in users |
| AWS Lambda | 11 Node.js 24 handlers for event and participant workflows |
| Amazon DynamoDB | Deployed single table; the SAM template specifies on-demand billing and point-in-time recovery |
| AWS SAM | Infrastructure source of truth in `infrastructure/template.yaml` |

The frontend is built from the existing GitHub repository's `main` branch using `amplify.yml`. The site, API, Cognito sign-in, and live API workflows were verified in the deployed environment.

## Request and data flow

1. Amplify serves the React/Vite client.
2. AWS Amplify Auth signs users in through the Cognito User Pool.
3. The client sends its Cognito ID token as a bearer token to API Gateway.
4. The Cognito authorizer protects API routes; Lambda handlers derive the caller from verified claims.
5. Lambda reads and writes event records in the DynamoDB single table.

Assignments are generated server-side. The assignment endpoint returns only the authenticated participant's own match; draw and dropout responses do not disclose the full mapping.

## Implemented service behavior

- Cognito registration/sign-in and API Gateway user-pool authorization.
- Lambda routes for event creation and joining, wishlists, exclusions, draw generation, assignment reveal, dropout recovery, gift suggestions/status, anonymous messages, and notifications.
- DynamoDB persistence for event data, assignments, history, wishlists, messages, and notification records.
- `PAY_PER_REQUEST` billing and point-in-time recovery are specified in the SAM template.
- Gift Compass is rule-based and reports `source: rule-based`; Bedrock is not configured.
- SES is not configured; email notifications are not sent.

## Live verification recorded

The deployed application was exercised with authenticated users. Verified workflows included sign-in, event creation, joining, wishlist persistence, draw generation, participant-only assignment retrieval, rule-based gift suggestions, anonymous messaging, notification retrieval, and dropout preview/repair. The frontend build, backend tests, and SAM template validation have also been run. These checks do not imply that every frontend screen is fully data-hydrated; see the limitations below.

## Environment and deployment notes

Frontend values are provided via `frontend/.env.example`:

- `VITE_API_BASE_URL`
- `VITE_COGNITO_USER_POOL_ID`
- `VITE_COGNITO_USER_POOL_CLIENT_ID`
- `VITE_AWS_REGION`

SAM injects `TABLE_NAME` and `ALLOWED_ORIGIN` into Lambda. The template's `AllowedOrigin` default is `*`; set it to the Amplify origin for a deployment. CORS is not an authorization boundary.

Typical deployment sequence:

```bash
sam validate --template-file infrastructure/template.yaml --region ap-south-1
sam build --template-file infrastructure/template.yaml
sam deploy --guided --template-file .aws-sam/build/template.yaml --region ap-south-1
npm --prefix frontend ci
npm --prefix frontend run build
```

Configure Amplify branch variables from the SAM outputs (`ApiUrl`, `UserPoolId`, `UserPoolClientId`, and `TableName` where needed). Never store credentials or populated environment files in Git.

## Known limitations

- The dashboard has no event-list endpoint to load live events; some event summary values remain sample presentation data.
- The active event ID is held in in-memory frontend state and is not restored after a page refresh.
- Wishlist and exclusion forms start with sample entries and do not load saved values on page entry. Exclusion persistence requires participant Cognito IDs.
- Notifications have a read endpoint, but UI action notices are session-local; no email service is configured.
- Gift suggestions use a sample rule-based catalogue, not live pricing or an AI model.
- Draw and dropout transactions have DynamoDB transaction-size constraints; historical pairing queries do not paginate all possible result pages. See `docs/backend-testing-report.md`.
