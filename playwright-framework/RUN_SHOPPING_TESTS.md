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
