# AWS architecture status

## Implemented and verified locally

- React 18 + Vite 6 frontend.
- AWS Amplify client configuration and Cognito-hosted Authenticator UI.
- AWS SAM infrastructure template for Cognito, API Gateway, Lambda, and DynamoDB.
- Node.js Lambda handlers for events, joining, wishlists, restrictions, draws, assignment reveal,
  dropout recovery, gift suggestions, gift progress, anonymous messages, and notifications.
- DynamoDB single-table design with pay-per-request billing and point-in-time recovery.
- Server-side matching and privacy-safe assignment responses.
- Rule-based Gift Compass fallback with honest `source: rule-based` labeling.
- Matching unit tests and a DynamoDB local integration script.

## Configured but not deployed

- Cognito User Pool and Web Client.
- API Gateway Cognito JWT authorizer.
- Lambda functions and routes.
- DynamoDB table.
- Amplify Hosting build configuration.

The repository does not contain a deployment record or confirmed AWS resource IDs.
AWS CLI and SAM CLI availability could not be verified in this environment:
the AWS CLI command was unavailable.

## Deployment commands

```bash
sam build --template infrastructure/template.yaml
sam deploy --guided --template-file infrastructure/template.yaml
npm --prefix frontend ci
npm --prefix frontend run build
```

Amplify should use `frontend` as `appRoot`, `npm ci` as pre-build, `npm run build`, and
`frontend/dist` as the artifact directory.

## Bedrock and SES

Amazon Bedrock is not enabled because model access and a live region account could not be
verified. Gift Compass therefore uses the transparent rule-based fallback. SES is not
configured in the infrastructure template.

## Environment variables

- `TABLE_NAME`: DynamoDB table name, injected by SAM.
- `ALLOWED_ORIGIN`: allowed API origin, passed at deployment.
- `VITE_API_BASE_URL`: deployed API Gateway prod URL.
- `VITE_COGNITO_USER_POOL_ID`: deployed Cognito User Pool ID.
- `VITE_COGNITO_USER_POOL_CLIENT_ID`: deployed Cognito Web Client ID.
