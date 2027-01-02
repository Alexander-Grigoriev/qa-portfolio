# Test strategy

The app sells self-guided city quests: pay, get a code by email, unlock, play.
Tests run only against a local copy with invented data, never the live site.

## Risks, most important first

| # | Risk | Why it matters | How we test it |
|---|------|----------------|----------------|
| 1 | Customer pays but gets no access | Lost trust, refunds | API: payment event, repeated event, email failure |
| 2 | Customer can't buy | Lost sales, often unreported | UI: buy flow. API: checkout |
| 3 | Someone plays without paying | Lost income, never reported | API: fake or unpaid events, seat limit, wrong quest, changed cookie |
| 4 | Private data leaks | Privacy and legal risk | API: database access as an anonymous user |
| 5 | Sale without required consent | Legal risk | API: checkout without consent |
| 6 | Refunded customer keeps access | Lost income | API: refund event |

## Approach

- Most tests are at API level: fast, stable and close to the money logic.
- A few UI tests cover the main customer journeys.
- Each test creates its own data and can run alone or in parallel.
- A test is kept only after we have seen it fail for the right reason.

## Not covered yet

Load testing, the creator dashboard, and browsers other than Chromium.

Status: planned. Tests are being added in risk order.
