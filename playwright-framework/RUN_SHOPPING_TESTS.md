# Running the shopping API and Playwright tests

## Requirements

- Node.js and npm
- Project dependencies installed (`npm.cmd install` from the project root if needed)
- Google Chrome installed; the Playwright configuration uses the installed Chrome browser

## Start the shopping API server

Open a PowerShell terminal in the project root:

```powershell
cd "C:\Users\DELL\Desktop\BACKUP\Claude\playwright-framework"
node shopping-api-server.js
```

The API listens at `http://127.0.0.1:4174`. Keep this terminal open while using the shopping page or running the API tests. Request and response details are printed in this terminal. Checkout name, address, and PIN fields are redacted in the logs.

The default port can be changed before starting the server:

```powershell
$env:SHOPPING_API_PORT = "4175"
node shopping-api-server.js
```

The Playwright shopping API tests use port `4174`, so keep the default port when running them.

## Open the interactive shopping page

With the API server running, open `html\shopping-mock.html` in a browser. In PowerShell, from the project root:

```powershell
Start-Process .\html\shopping-mock.html
```

The page calls the API server directly. Browser requests use CORS, which is enabled by the server.

## Run the shopping Playwright tests

Open a **second** PowerShell terminal in the project root and run:

```powershell
npm.cmd test -- tests/shopping-mock.spec.ts
```

This runs the shopping UI tests and live API tests. The Playwright configuration starts the demo app on `http://127.0.0.1:4173` automatically for the UI tests; the live API tests require the server on port `4174` to already be running.

To run the full Playwright suite:

```powershell
npm.cmd test
```

To run the TypeScript check:

```powershell
npm.cmd run typecheck
```

Stop the API server with **Ctrl+C** in its terminal.

## Notes

- The API stores products and cart state in memory. Restarting the server resets that state.
- The API test group empties the cart before and after each test. It does not reset product stock changed by successful orders.
- The browser UI tests in `tests/shopping-mock.spec.ts` currently use the demo app's `demo-app\public\shopping-mock.html`; the interactive, API-connected page is `html\shopping-mock.html`.
