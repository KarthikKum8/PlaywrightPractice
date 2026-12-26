# Framework features: self-healing locators, flaky test detection, and network mocking

## 1. Self-healing locators

**What it does.** Locators that are likely to change are written as one primary locator plus one or more
backups. If the primary no longer finds the element, the framework tries the backups in order and uses the
first one that works, so the test still passes. Every time that happens it is logged, so an outdated
locator gets fixed in its page object instead of being silently hidden.

**How it works**
- `common.heal(name, primary, ...backups)` in `src/common/commonMethods.ts` is the call page objects use.
- `resolveLocator()` in `src/common/selfHealing.ts` waits until the primary or any backup shows a visible
  element. It then picks the first one, in order, that matches **exactly one** visible element.
- Safety rules: it skips a backup that matches more than one element, so it never clicks the wrong element.
  It never heals to a hidden element. If nothing matches, the test fails with a clear "Self-healing failed"
  message.
- Each heal adds a `SELF-HEALED ...` line to the test's report and attaches a healing record.
- The custom reporter `src/reporters/healingReporter.ts` gathers those records and writes
  `healing-report/healing-report.md`. That file is a table of each outdated locator, the backup used
  instead, and the tests affected. Only the final attempt of a retried test counts.

**Tested on:** <http://uitestingplayground.com> — the **Dynamic ID** page (test `PG-01` in
`tests/playground.spec.ts`). The button's ID changes on every page load, so the recorded ID always fails
and the button is found by the role-and-name backup. `tests/self-healing.spec.ts` also covers the edge
cases (primary works, backups tried in order, ambiguous backup skipped, hidden element refused, late
element waited for) using inline HTML.

## 2. Flaky test detection

**What it does.** A flaky test fails and then passes on retry with no code change. The framework reports
it as **flaky** rather than letting the retry hide it, and in CI it fails the run.

**How it works** (`playwright.config.ts`, `package.json`)
- `retries: 1` together with `retryStrategy: 'isolated'`: retries run after all other tests, in one worker,
  so a busy machine is less likely to be the cause of a failure.
- `failOnFlakyTests` is on in CI, so a flaky test fails the build.
- `trace: 'on-first-retry'` records a trace of the retried attempt, and video and screenshots are kept on
  failure, so you can see why the test failed.
- `npm run test:flaky` runs the suite in random order, three times per test, with `--fail-on-flaky-tests`,
  to find tests that depend on order or timing.
- Project rule: don't raise `retries` to hide a flaky test.

**Tested on:** <https://the-internet.herokuapp.com/disappearing_elements> — a public practice page
whose "Gallery" link appears on some page loads only. Test `FLAKY-01` in `flaky-demo/flaky-demo.spec.ts`
(page object `src/pages/FlakyDemoPage.ts`) checks that the link is visible. It runs only in the separate
`flaky-demo` project (`default: false`, `retries: 10`), via `npm run test:flaky-demo` (5 repeats), so it
never affects normal runs. The HTML report then shows the test as flaky.

## 3. Network mocking

**What it does.** Playwright intercepts a browser request and fulfills it with a controlled response.
Tests can validate normal data and API error states without relying on a live API.

**How it works**
- `tests/network-mocking.spec.ts` uses `page.route('**/api/products', ...)` to return test data or a
  service-unavailable response.
- The demo UI in `demo-app/public/network.html` requests that endpoint and renders the response or an
  error message. The endpoint does not need to exist on the demo server because the test intercepts it.
- The mocked product data is in `data/network-products.csv`.

**Run it:** `npx playwright test tests/network-mocking.spec.ts`.
