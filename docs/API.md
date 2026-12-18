# API contract (MVP)
All routes are behind API Gateway with a Cognito User Pool JWT authorizer. Send `Authorization: Bearer <Cognito access token>`. The backend derives the caller from the verified `sub` claim; never send a user ID to impersonate another participant.

| Method | Route | Purpose | Body |
|---|---|---|---|
| POST | `/events` | Create event | `{ "name":"Friends Exchange", "budget":1800, "currency":"INR", "exchangeDate":"2026-12-24" }` |
| POST | `/events/join` | Join event | `{ "eventId":"..." }` |
| POST | `/events/{eventId}/wishlist` | Save caller's wishlist | `{ "eventId":"...", "items":[{"title":"Reading lamp","url":"https://..."}] }` |
| POST | `/events/{eventId}/restrictions` | Organizer saves exclusions | `{ "eventId":"...", "exclusions":[{"giverId":"cognito-sub-a","recipientId":"cognito-sub-b"}] }` |
| POST | `/events/{eventId}/draw` | Organizer generates draw | `{ "eventId":"..." }` |
| GET | `/events/{eventId}/assignment` | Caller gets own recipient only | No body; eventId is path parameter |
| POST | `/events/{eventId}/dropout` | Organizer removes participant and repairs draw | `{ "eventId":"...", "dropoutId":"cognito-sub" }` |
| POST | `/events/{eventId}/gift-suggestions` | Gift ideas for caller's recipient | `{ "eventId":"...", "budget":1800, "category":"Books" }` |
| POST | `/events/{eventId}/gift-status` | Caller updates own status | `{ "eventId":"...", "status":"SHOPPING" }` |

## Response examples
- Create: `{ "eventId":"uuid", "status":"OPEN" }`
- Draw: `{ "status":"DRAWN", "participantCount":8, "usedHistoricalFallback":false, "repeatedPairs":[] }`
- Assignment: `{ "recipient":{ "userId":"...", "displayName":"..." }, "generatedAt":"..." }`
- Dropout: `{ "repaired":true, "changed":[{"giverId":"...","from":"...","to":"..."}], "preservedCount":6 }`
- Gift suggestions: `{ "recipientId":"...", "budget":1800, "suggestions":[{"title":"...","price":899,"url":"...","matchScore":1}] }`

## Pair history
The draw function writes each giver-to-recipient edge to `PK=USER#<giverSub>, SK=HISTORY#<eventId>`. This lets future events avoid the same directed pairing. A production version should define when a pairing becomes permanent (e.g. after the exchange is completed), and use an explicit event-completion workflow so cancelled or abandoned events do not pollute history.

## Gift suggestions
The starter catalogue is demonstration data. A real deployment should integrate a permitted product catalogue/affiliate feed and display its current price, availability, merchant, and URL. Filter first by `price <= budget`, then rank by overlap with recipient wishlist terms. Do not scrape or invent product links/prices.
