# Running the shopping Playwright tests

## Requirements

- Node.js and npm
- Run commands from the `playwright-framework` project root.
- Install dependencies once if needed: `npm.cmd install`
- Google Chrome installed; the Playwright configuration uses the installed Chrome browser

## Run the mocked shopping UI tests (no API server needed)

These tests open `html\shopping-mock.html` directly. Playwright intercepts its API requests and returns test-defined responses, so the local shopping API server does not need to be running.

Open PowerShell in the project root and run:

```powershell
npm.cmd test -- tests/shopping-mock.spec.ts
```

### What the mock test does0

The HTML page is the real browser UI, but its API is simulated by the Playwright test. When the page sends a request to `http://127.0.0.1:4174/api/v1/...`, the registered Playwright route handles it and returns a controlled response; the request never needs to reach `shopping-api-server.js`.

```text
+----------------------+      opens       +---------------------------+
| Playwright test      | ----------------> | html\shopping-mock.html   |
| (shopping-mock.spec) |                   | Real shopping UI in browser|
+----------------------+                   +-------------+-------------+
          |                                               |
          | registers route                               | fetch API request
          v                                               v
+----------------------+      intercepts     +-------------------------+
| Mock API handler     | <------------------- | http://127.0.0.1:4174   |
| in the test          |                      | /api/v1/...              |
|                      |                      +-------------------------+
| fake catalog, cart,  |      JSON + status
| coupon and order     | -------------------+
| responses/state      |                    |
+----------------------+                    v
          ^                       +---------------------------+
          |                       | UI renders returned data  |
          +-----------------------| and user-visible outcomes|
       Playwright assertions      +---------------------------+

     shopping-api-server.js is not started or contacted
```

**Why this is useful:** It checks the browser-facing shopping experience—rendering, user interactions, request shapes, and handling of success and error responses—without needing a running backend, network availability, or mutable server data. The test controls responses and mock state, so scenarios such as out-of-stock products, invalid coupons, and checkout validation can be repeated reliably and quickly.

**What it does not prove:** The mock handler is a test double. It cannot confirm that the real server implements the same rules, routes, persistence, or response formats. Run the live API tests as well when you need to verify the UI and actual backend work together.

## Run the live API integration tests (API server required)

These tests in `tests\shopping-api.spec.ts` send real requests to `http://127.0.0.1:4174`.

1. In a first PowerShell terminal, from the project root, start the API server:

```powershell
node shopping-api-server.js
```

Keep this terminal open. The server prints request and response details; checkout name, address, and PIN fields are redacted in its logs.

2. In a second PowerShell terminal, also from the project root, run:

```powershell
npm.cmd test -- tests/shopping-api.spec.ts
```

The tests expect the server on port `4174`.

## Run all Playwright tests

The full suite includes the live API tests, so start `shopping-api-server.js` first as described above. Then, from another terminal at the project root, run:

```powershell
npm.cmd test
```

## Type-check the project

This does not require the API server:

```powershell
npm.cmd run typecheck
```

Stop the API server with **Ctrl+C** in the terminal where it is running.

## Notes

- The mocked UI test group intercepts API calls from `html\shopping-mock.html`; those requests do not reach the live API server.
- The API stores products and cart state in memory. Restarting the server resets that state.
- The API test group empties the cart before and after each test. It does not reset product stock changed by successful orders.
