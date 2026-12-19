# API contract (Secret Santa, Sorted)

All routes sit behind **API Gateway** with a **Cognito User Pool JWT authorizer**. Send `Authorization: Bearer <Cognito token>` (attached automatically by `frontend/src/services/api.js` via AWS Amplify Auth). Every **Lambda** handler derives the caller strictly from the verified `sub` claim — never trust a user ID from the request body.

## Core Privacy Guarantee
- Assignments are stored in **DynamoDB** (`PK=EVENT#<eventId>, SK=ASSIGNMENT#<giverSub>`).
- Organizers can run draws and trigger late dropout repair, **but neither endpoint ever returns assignment pairs** (`from`/`to`, `giverId -> recipientId`, or `repeatedPairs`).
- `GET /events/{eventId}/assignment` returns **only** the authenticated caller's own recipient (`displayName`, optional `city`) and that recipient's private wishlist (`items`, `interests`, `dislikes`).

| Method | Route | Purpose | Body |
|---|---|---|---|
| POST | `/events` | Create event with budget & date | `{ "name":"Friends Exchange", "budget":1800, "currency":"INR", "exchangeDate":"2026-12-24", "displayName":"Alex", "city":"Mumbai" }` |
| POST | `/events/join` | Join event (stores city/name) | `{ "eventId":"...", "displayName":"Priya", "city":"Bengaluru" }` |
| POST | `/events/{eventId}/wishlist` | Save caller's private wishlist | `{ "eventId":"...", "items":[{"title":"Reading lamp","url":"https://...","price":1499}], "interests":"Books, travel", "dislikes":"Strong perfumes" }` |
| POST | `/events/{eventId}/restrictions` | Organizer saves off-limits pairs | `{ "eventId":"...", "exclusions":[{"giverId":"cognito-sub-a","recipientId":"cognito-sub-b"}] }` |
| POST | `/events/{eventId}/draw` | Organizer generates draw atomically | `{ "eventId":"..." }` |
| GET | `/events/{eventId}/assignment` | Caller gets own recipient & private wishlist only | No body; `eventId` is path parameter |
| POST | `/events/{eventId}/dropout` | Organizer removes late dropout and repairs draw without revealing pairs | `{ "eventId":"...", "dropoutId":"cognito-sub" }` |
| POST | `/events/{eventId}/gift-suggestions` | Gift ideas for caller's recipient within budget | `{ "eventId":"...", "budget":1800, "category":"Books" }` |
| POST | `/events/{eventId}/gift-status` | Caller updates own status | `{ "eventId":"...", "status":"SHOPPING" }` |
| GET | `/events/{eventId}/messages` | Caller reads only their visible anonymous thread | No body |
| POST | `/events/{eventId}/messages` | Send an anonymous question or reply | `{ "eventId":"...", "direction":"to-recipient", "text":"Do you prefer practical gifts?" }` |
| GET | `/events/{eventId}/notifications` | Caller reads in-app notifications | No body |

## Response examples
- Create: `{ "eventId":"uuid", "status":"OPEN" }`
- Draw: `{ "status":"DRAWN", "participantCount":8, "drawVersion":1, "usedHistoricalFallback":false, "repeatedPairCount":0 }` *(never exposes assignment pairs)*
- Assignment: `{ "recipient":{ "userId":"...", "displayName":"Priya Shah", "city":"Bengaluru" }, "wishlist":{ "items":[...], "interests":"...", "dislikes":"..." }, "budget":1800, "currency":"INR", "drawVersion":1, "generatedAt":"..." }`
- Dropout: `{ "repaired":true, "drawVersion":2, "changedCount":2, "preservedCount":5, "remainingCount":7, "usedHistoricalFallback":false, "repeatedPairCount":0 }` *(never exposes `from`/`to` pairs)*
- Gift suggestions: `{ "recipientId":"...", "budget":1800, "suggestions":[{"title":"...","price":899,"url":"...","matchScore":1}] }`

## Pair history
The draw and dropout handlers update `PK=USER#<giverSub>, SK=HISTORY#<eventId>` inside the same DynamoDB transaction so future exchanges avoid repeated directed pairings whenever a valid draw exists.

## Stack
- **Amplify**: Hosting & Auth client (`amplify.yml`, `frontend/src/config/amplify.js`)
- **Cognito**: User Pool + JWT Authorizer (`infrastructure/template.yaml`)
- **Lambda**: 11 serverless Node.js 24 handlers (`backend/functions/*`)
- **DynamoDB**: Single-table design with PAY_PER_REQUEST, Point-in-Time Recovery, and transactional draw/dropout repair
