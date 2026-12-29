# Playwright Practice Framework

A Playwright and TypeScript test framework for practicing browser automation, page-object design, CSV-driven tests, network mocking, self-healing locators, and flaky-test detection.

## Prerequisites

- Node.js and npm
- Google Chrome, or Microsoft Edge if `BROWSER_CHANNEL=msedge` is configured
- PowerShell on Windows

## Installation

Run these commands from the `playwright-framework` project root:

```powershell
npm.cmd install
npx playwright install
```

If Playwright browser binaries are not required because Chrome or Edge is already installed, installation of the browsers above is optional.

## Quick start

The bundled demo app is started automatically by Playwright when `BASE_URL` is not set.

```powershell
npm.cmd test
```

To run the tests in an interactive browser:

```powershell
npm.cmd run test:headed
```

## NPM scripts

| Script | Command | Overview |
|---|---|---|
| `test` | `npm.cmd test` | Runs the complete Playwright suite in the configured `chromium` project. |
| `test:headed` | `npm.cmd run test:headed` | Runs tests with a visible browser so interactions can be observed. |
| `test:ui` | `npm.cmd run test:ui` | Opens Playwright UI Mode for interactive test selection and debugging. |
| `test:debug` | `npm.cmd run test:debug` | Runs tests in Playwright debug mode. |
| `test:smoke` | `npm.cmd run test:smoke` | Runs only tests tagged with `@smoke`. |
| `report` | `npm.cmd run report` | Opens the most recent HTML Playwright report. |
| `codegen` | `npm.cmd run codegen` | Opens Playwright Codegen for recording locators and test actions. |
| `typecheck` | `npm.cmd run typecheck` | Type-checks the TypeScript project without running tests. |
| `test:flaky` | `npm.cmd run test:flaky` | Shuffles and repeats the normal suite three times to expose order- or timing-dependent failures. |
| `test:flaky-demo` | `npm.cmd run test:flaky-demo` | Runs the intentionally flaky demo project five times in its dedicated project. |

Additional Playwright arguments can follow `npm.cmd test --`, for example:

```powershell
npm.cmd test -- tests/login.spec.ts
npm.cmd test -- tests/cart.spec.ts --headed
npm.cmd test -- --project=chromium --workers=1
npm.cmd test -- --grep "PG-01"
```

## Test suite overview

| Test file | Overview |
|---|---|
| `tests/login.spec.ts` | CSV-driven login scenarios, including success, invalid credentials, and validation cases. |
| `tests/cart.spec.ts` | Product selection, cart totals, item removal, checkout, and smoke coverage. |
| `tests/common-methods.spec.ts` | Dialog handling, multi-tab behavior, dropdowns, downloads, report attachments, and utility helpers. |
| `tests/browser-errors.spec.ts` | Detection of uncaught JavaScript and console errors, with allowed-error exceptions. |
| `tests/network-mocking.spec.ts` | Intercepts API requests to validate successful and error responses deterministically. |
| `tests/self-healing.spec.ts` | Verifies locator fallback, ambiguity checks, hidden elements, and delayed elements. |
| `tests/playground.spec.ts` | Covers common automation challenges from the UI Test Automation Playground. |
| `tests/shopping-mock.spec.ts` | Mocked shopping UI with product, cart, coupon, shipping, and checkout scenarios. |
| `tests/shopping-api.spec.ts` | Live API tests for catalog, cart, coupon, stock, order, and validation behavior. |
| `tests/seed.spec.ts` | Minimal login setup test for Playwright test generation. |
| `flaky-demo/flaky-demo.spec.ts` | Isolated demo test for validating flaky-test reporting. |

## Demo applications

### Bundled demo app

The Playwright configuration starts `demo-app/server.js` automatically at `http://127.0.0.1:4173` when `BASE_URL` is not set. It serves the bundled practice pages used by the normal test suite.

To start it manually:

```powershell
node demo-app/server.js
```

### Shopping API server

`shopping-api.spec.ts` and the live shopping integration require `shopping-api-server.js` on port `4174`.

Start it in a separate terminal:

```powershell
node shopping-api-server.js
```

Then run the API tests from another terminal:

```powershell
npm.cmd test -- tests/shopping-api.spec.ts
```

Stop the server with `Ctrl+C`. The API stores state in memory, so restart it to reset products and cart state.

### Mocked shopping UI

The shopping mock tests do not require the API server. They open `html/shopping-mock.html` and intercept API requests with Playwright routes:

```powershell
npm.cmd test -- tests/shopping-mock.spec.ts
```

## Configuration

The framework uses `playwright.config.ts` for browser selection, retries, workers, timeouts, reporters, projects, and the bundled demo server.

Copy `.env.example` to `.env` to customize the environment:

```dotenv
# Leave unset to use the bundled demo app.
BASE_URL=https://your-app.example.com

# Browser channel: chrome (default) or msedge.
BROWSER_CHANNEL=msedge
```

- Default browser: Chrome
- Base URL: `http://127.0.0.1:4173`
- Retries: `1`
- Trace: recorded on the first retry
- Screenshot and video: retained for failures
- HTML report: `playwright-report/`
- Healing report: `healing-report/healing-report.md`

When `BASE_URL` points outside the demo app, Playwright does not start `demo-app/server.js`; the external application must be running and accessible.

## Framework features

### Page objects and fixtures

- Page objects are under `src/pages/`.
- Shared fixtures are in `src/fixtures/testFixtures.ts`.
- Common browser operations are in `src/common/commonMethods.ts`.
- Test data types and CSV readers are under `src/types/` and `src/common/csvReader.ts`.
- Reusable CSV files are in `data/`.

### Self-healing locators

Locators can provide a primary selector and ordered fallback locators. The framework tries fallbacks only for missing elements, ignores ambiguous or hidden matches, and records the healing event. See [FEATURES.md](FEATURES.md) for details.

### Flaky-test detection

The normal project retries failed tests once and reports failures that pass on retry as flaky. In CI, `failOnFlakyTests` makes flaky tests fail the build. The dedicated `test:flaky` and `test:flaky-demo` scripts help identify unstable tests.

### Network mocking

Tests can intercept and fulfill browser requests with Playwright routes, allowing predictable success and error scenarios without relying on a real service.

## Reports and diagnostics

After a test run:

```powershell
npm.cmd run report
```

This opens `playwright-report/index.html`.

The framework also produces:

- `test-results/` - Playwright result metadata and failure artifacts
- `playwright-report/` - HTML report
- `healing-report/healing-report.md` - Self-healing events collected by the custom reporter

## Project structure

```text
playwright-framework/
|-- data/                   CSV test data
|-- demo-app/               Bundled static practice application
|-- flaky-demo/             Dedicated intentionally flaky test project
|-- html/                   Standalone shopping mock page
|-- src/
|   |-- common/             Shared methods, CSV reading, and healing logic
|   |-- fixtures/           Playwright fixtures and page-object setup
|   |-- pages/              Page-object classes
|   |-- reporters/          Custom healing reporter
|   `-- types/              Test-data TypeScript types
|-- tests/                  Playwright test specifications
|-- playwright.config.ts    Playwright configuration
|-- shopping-api-server.js  Local shopping API used by integration tests
`-- package.json            npm scripts and dependencies
```

## Troubleshooting

### Browser cannot start

Confirm Chrome is installed, or set Edge in `.env`:

```dotenv
BROWSER_CHANNEL=msedge
```

### API tests fail with a connection error

Start `shopping-api-server.js` first and verify it is running at `http://127.0.0.1:4174`.

### Demo app tests fail with a connection error

Verify `demo-app/server.js` can start on port `4173`, or run `node demo-app/server.js` manually. If `BASE_URL` is set, confirm the external application is reachable.

### TypeScript errors

Run the type checker:

```powershell
npm.cmd run typecheck
```
