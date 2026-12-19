# Secret Santa, Sorted

A hackathon MVP scaffold using React + Vite and AWS serverless services (**Amplify, Cognito, Lambda, DynamoDB**).

*Designed by **MergeConflict***

## Core backend guarantees
- One giver gets exactly one recipient; no self-assignment.
- Restricted directed pairs are excluded.
- Historical giver -> recipient pairs are avoided whenever a valid draw exists.
- Draws are generated server-side; participants can retrieve only their own assignment.
- Dropout repair keeps unaffected assignments fixed where possible and reports infeasibility instead of silently invalidating the draw.
- Gift suggestions are filtered against the recipient's wishlist and the giver's budget.

## Run frontend
```bash
cd frontend
npm install
npm run dev
```
Copy `frontend/.env.example` to `frontend/.env.local` and set `VITE_API_BASE_URL`,
`VITE_COGNITO_USER_POOL_ID`, and `VITE_COGNITO_USER_POOL_CLIENT_ID` after deployment.
The React app displays the Cognito sign-in/sign-up UI only when Cognito values are configured.
It does not substitute demo event creation or demo assignments for a live API.

## Backend
```bash
cd backend
npm install
```
Each folder under `backend/functions` is a separate Lambda handler. API Gateway should use a Cognito User Pool authorizer. The handler reads the authenticated user from API Gateway JWT claims; never accept a user ID from the request body as proof of identity.

## Deploy
The `infrastructure/template.yaml` is an AWS SAM starter. Review IAM permissions, environment variables, and API routes before deploying. Do not commit AWS credentials or `.env` files.

## Important MVP notes
- `matchingEngine.js` is pure logic and can be unit-tested without AWS.
- Historical pairing data must be retained between events. The starter stores it as event history records; production deployment should query a dedicated history index/table efficiently.
- Product suggestions use a small sample catalogue to demonstrate budget/wishlist filtering. Connect a permitted product catalogue or affiliate API for live product inventory, prices, and links. Never invent current prices.
