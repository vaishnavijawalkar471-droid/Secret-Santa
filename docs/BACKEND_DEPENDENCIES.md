# Backend Dependencies & AWS Integration Checklist

This document lists what is already wired in the existing serverless backend (`backend/` + `infrastructure/template.yaml`) and the exact items requiring teammate AWS setup before live production use.

## Already Implemented & Supported (No New Endpoints Needed)
- **Cognito Auth (`infrastructure/template.yaml`, `frontend/src/config/amplify.js`)**: User Pool + Web Client + API Gateway JWT authorizer. Frontend attaches `Authorization: Bearer <token>` automatically when `VITE_COGNITO_USER_POOL_ID`, `VITE_COGNITO_USER_POOL_CLIENT_ID`, and `VITE_API_BASE_URL` are set.
- **Smart Secret Draw (`POST /events/{eventId}/draw`)**: Server-side MRV backtracking with off-limits exclusions + historical pair avoidance, transactional DynamoDB write, zero-leak response (`repeatedPairCount`, `drawVersion`).
- **Santa's SOS Recovery Preview & Atomic Commit (`POST /events/{eventId}/dropout`)**:
  - Pass `"dryRun": true` to preview recovery without mutating DynamoDB (returns `feasible`, `preservedCount`, `changedCount`, `remainingCount`, `totalPrevious`, `drawVersion`, `alreadyRevealedNotice` — zero `from`/`to` mappings).
  - Pass `"expectedDrawVersion": <number>` when confirming to reject concurrent recovery races (`409 Conflict`).
- **Smart Wishlist (`POST /events/{eventId}/wishlist`)**: Persists `items[]` (with optional `tier`: `must-have` | `would-love` | `please-avoid`), `interests`, `dislikes`, `surpriseMe`, `preferredCategories[]`, and `budgetPreference` privately under `WISHLIST#<userSub>`.
- **Surprise Reveal (`GET /events/{eventId}/assignment`)**: Returns **only** the caller's drawn recipient (`displayName`, optional `city`), authorised wishlist preferences, budget, currency, drawVersion, and privacy-safe `fairness` verification summary.
- **Gift Compass (`POST /events/{eventId}/gift-suggestions`)**: Accepts recipient `interests`, `hobbies`, `favourites`, `dislikes`, `existingPossessions`, `categories`, and `budget`. Returns 3 ranked recommendations with `source: "rule-based"` honestly labeled (zero fake AI claims).
- **Gift Progress Tracker (`POST /events/{eventId}/gift-status`)**: Maps the 5 private UI stages to existing allowed statuses (`NOT_STARTED`, `SHOPPING`, `PACKED`, `SHIPPED`, `DELIVERED`).

## Items Requiring Teammate Backend / AWS Environment Work
1. **Live Event Listing & Metadata Endpoints (recommended)**:
   - `GET /events` — list authenticated caller's joined/organised events for `Dashboard`.
   - `GET /events/{eventId}` — fetch live event name, budget, date, status, participant list (`displayName`, `city`, readiness — **never** assignments), and `DRAW#META` version/fairness summary.
   - `GET /events/{eventId}/restrictions` — hydrate existing saved exclusions on `/restrictions`.
2. **Anonymous Santa Messages Endpoints (Priority 3)**:
   - `GET /events/{eventId}/messages?channel=as-santa|from-santa`
   - `POST /events/{eventId}/messages` — body `{ "channel": "as-santa" | "from-santa", "text": "..." }`
   - DynamoDB model suggestion: `PK=EVENT#<eventId>`, `SK=MSG#<threadId>#<isoTimestamp>`, deriving the sender strictly from Cognito `sub` and matching against `ASSIGNMENT#<sub` server-side so sender identity is never returned in API responses.
3. **Notification Centre & Amazon SES Email Alerts (Priority 3)**:
   - `GET /events/{eventId}/notifications` + `POST /events/{eventId}/notifications/read` backed by DynamoDB (`PK=USER#<sub>, SK=NOTIF#<isoTimestamp>`).
   - Enable **Amazon SES** verified sender identity & Lambda `ses:SendEmail` IAM permission to email only **affected** participants after Santa's SOS recovery, draw completion, invites, and anonymous messages.
4. **Amazon Bedrock Upgrade for Gift Compass (Optional)**:
   - Enable model access in your AWS region (e.g., Claude / Nova) and add `BEDROCK_MODEL_ID` env var + `bedrock:InvokeModel` IAM permission to `GiftSuggestionsFunction`.
   - Only switch API response `source` from `"rule-based"` to `"bedrock"` when Bedrock actually generated the response.
5. **AWS Deployment Outputs**:
   - Run `sam validate`, `sam build`, and `sam deploy` locally (with `AllowedOrigin` restricted to your Amplify domain).
   - Configure the Amplify Hosting environment variables from `frontend/.env.example`: `VITE_API_BASE_URL`, `VITE_COGNITO_USER_POOL_ID`, `VITE_COGNITO_USER_POOL_CLIENT_ID`, `VITE_AWS_REGION`.
6. **Hosted Cognito Auth UI Integration**:
   - Wire `@aws-amplify/ui-react` `<Authenticator>` (or custom email/password modal calling `signIn` / `signUp` from `aws-amplify/auth`) once the live User Pool ID and Client ID are provisioned.
