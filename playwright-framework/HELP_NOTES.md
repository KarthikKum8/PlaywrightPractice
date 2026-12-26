# Playwright Help Notes (for Java Selenium users)

## 1. Run it first

Open a terminal in the `playwright-framework` folder.

```bash
npm test                # all tests, no visible browser
npm run test:headed     # all tests, browser visible
npm run test:ui         # interactive runner: start here, it is the best way to learn
npm run test:smoke      # only tests tagged @smoke
npm run test:flaky      # find unreliable tests: every test 3 times, in random order
npm run test:flaky-demo # try the flaky check on a test that is unreliable on purpose
npm run test:debug      # step through a test line by line
npm run report          # open the HTML report of the last run
npm run codegen         # click around a site and Playwright writes the code
npm run typecheck       # check TypeScript without running tests
```

The sample tests run against a small practice shop in `demo-app/`. Playwright starts it automatically.

To run only the UI Test Automation Playground tests (see section 13):

```bash
npx playwright test tests/playground.spec.ts
```

On a new machine, run `npm install` and then `npx playwright install ffmpeg` (the video recorder). Tests use the Google Chrome installed on the PC, so Chrome must be installed. To use Edge instead, set `BROWSER_CHANNEL=msedge` in `.env`.

## 2. Where everything lives

| Folder / file | What it holds | Selenium / Java equivalent |
|---|---|---|
| `tests/*.spec.ts` | Test scripts | TestNG / JUnit test classes |
| `src/pages/` | Page objects (`BasePage` is the parent) | Page Object classes |
| `src/common/commonMethods.ts` | Reusable helpers | `CommonUtils` / `SeleniumHelper` |
| `src/common/csvReader.ts` | Reads the CSV files | Apache POI / OpenCSV utility |
| `data/*.csv` | Test data | Excel / CSV data files |
| `src/types/testData.ts` | One type per CSV file | POJO for a data row |
| `src/fixtures/testFixtures.ts` | Creates page objects for each test | `@BeforeMethod` setup + `BaseTest` |
| `playwright.config.ts` | Browser, URL, timeouts, retries, reports | `testng.xml` + `config.properties` |
| `package.json` | Dependencies and run commands | `pom.xml` |
| `.env` (copy from `.env.example`) | Environment settings | `config.properties` |
| `.claude/agents/`, `.mcp.json`, `specs/` | Playwright agents and their test plans | No equivalent |

## 3. Five differences that matter most

**1. Always write `await`.** Almost every Playwright call is asynchronous. This is the number one beginner bug:

```ts
loginPage.open();        // WRONG: moves on without waiting, causes random failures
await loginPage.open();  // RIGHT
```

A method that uses `await` must be marked `async` and returns `Promise<...>`.

**2. No explicit waits.** `click()`, `fill()` and the like wait automatically until the element is visible, enabled and stable. You can drop `WebDriverWait`, `ExpectedConditions` and `Thread.sleep`. Never use `page.waitForTimeout()` to fix a flaky test.

**3. Assertions retry too.** `expect(locator)` keeps checking until it passes or times out (5 seconds here).

```ts
await expect(cartPage.total).toHaveText('$9.99');          // RIGHT: retries
expect(await cartPage.total.innerText()).toBe('$9.99');    // WRONG: checks once, can be flaky
```

**4. A locator is not an element.** A `WebElement` is found once and can go stale. A `Locator` is a recipe that is looked up again on each use, so there is no `StaleElementReferenceException`. You can define locators in the constructor before the page has loaded, and no `PageFactory` is needed.

**5. No driver setup or teardown.** Each test automatically gets a clean, isolated browser context (like a new incognito window), so cookies and logins never leak between tests. There is no `WebDriverManager` and no `driver.quit()`, and tests run in parallel without a Grid.

## 4. Selenium to Playwright cheat sheet

### Browser and navigation

| Selenium (Java) | Playwright (TypeScript) |
|---|---|
| `driver.get(url)` | `await page.goto(url)` |
| `driver.getTitle()` | `await page.title()` |
| `driver.getCurrentUrl()` | `page.url()` |
| `driver.navigate().back()` | `await page.goBack()` |
| `driver.navigate().refresh()` | `await page.reload()` |
| `driver.manage().window().maximize()` | `viewport` setting in `playwright.config.ts` |
| `((JavascriptExecutor) driver).executeScript(...)` | `await page.evaluate(() => ...)` |
| `driver.manage().getCookies()` | `await page.context().cookies()` |

### Finding elements

| Selenium | Playwright |
|---|---|
| `By.id("save")` | `page.locator('#save')` |
| `By.cssSelector(".item")` | `page.locator('.item')` |
| `By.xpath("//a")` | `page.locator('xpath=//a')` (avoid if you can) |
| `By.linkText("Help")` | `page.getByRole('link', { name: 'Help' })` |
| Button with some text | `page.getByRole('button', { name: 'Save' })` |
| Input with a label | `page.getByLabel('Username')` |
| `data-testid` attribute | `page.getByTestId('cart-count')` |
| `findElements(...)` | `page.locator('.item')`, then `.count()`, `.nth(i)`, `.all()` |
| `parent.findElement(...)` | `parent.locator('.child')` |
| Row containing some text | `page.getByRole('row').filter({ hasText: 'Backpack' })` |

Prefer this order: `getByRole`, `getByLabel`, `getByText`, `getByTestId`, then CSS. These match what the user sees and survive HTML changes better than XPath.

### Actions

| Selenium | Playwright |
|---|---|
| `el.click()` | `await el.click()` |
| `el.clear(); el.sendKeys("x")` | `await el.fill('x')` |
| `el.sendKeys(Keys.ENTER)` | `await el.press('Enter')` |
| `el.getText()` | `await el.innerText()` |
| `el.getAttribute("href")` | `await el.getAttribute('href')` |
| `new Select(el).selectByVisibleText("A")` | `await el.selectOption({ label: 'A' })` |
| `new Actions(d).moveToElement(el).perform()` | `await el.hover()` |
| `new Actions(d).dragAndDrop(a, b).perform()` | `await a.dragTo(b)` |
| Checkbox click | `await el.check()` / `await el.uncheck()` |
| Upload with `sendKeys(path)` | `await el.setInputFiles(path)` |
| Scroll with JavaScript | `await el.scrollIntoViewIfNeeded()` (usually automatic) |
| Screenshot | `await page.screenshot({ path: 'a.png' })` |

### Alerts, windows, frames

| Selenium | Playwright |
|---|---|
| `driver.switchTo().alert().accept()` | `await common.acceptDialog(() => button.click())` |
| `driver.switchTo().alert().dismiss()` | `await common.dismissDialog(() => button.click())` |
| `driver.switchTo().window(handle)` | `const tab = await common.openNewTab(() => link.click())`, then use `tab` directly |
| `driver.switchTo().frame("f")` | `page.frameLocator('#f').getByRole(...)` (no switching back needed) |

Dialogs are the one surprise: Playwright dismisses them automatically unless a handler is set **before** the action. That is why the helpers take the action as a function.

### Assertions

| TestNG | Playwright |
|---|---|
| `assertTrue(el.isDisplayed())` | `await expect(el).toBeVisible()` |
| `assertEquals(el.getText(), "x")` | `await expect(el).toHaveText('x')` |
| Text contains | `await expect(el).toContainText('x')` |
| `assertEquals(list.size(), 3)` | `await expect(list).toHaveCount(3)` |
| URL check | `await expect(page).toHaveURL(/cart/)` |
| `SoftAssert` | `await expect.soft(el).toBeVisible()` |
| Plain values | `expect(value).toBe(5)` (no `await` needed) |

### TestNG to Playwright Test

| TestNG | Playwright |
|---|---|
| `@Test` | `test('name', async ({ page }) => { ... })` |
| Test class | `test.describe('name', () => { ... })` |
| `@BeforeMethod` / `@AfterMethod` | `test.beforeEach` / `test.afterEach`, or a fixture |
| `@BeforeClass` / `@AfterClass` | `test.beforeAll` / `test.afterAll` |
| `@DataProvider` | a `for` loop over `readCsv(...)` |
| `groups = "smoke"` | `{ tag: '@smoke' }`, run with `--grep @smoke` |
| `enabled = false` | `test.skip(...)` |
| Run only one test | `test.only(...)` (remove before committing) |
| `IRetryAnalyzer` | `retries` in `playwright.config.ts` |
| `mvn test` | `npm test` |
| Extent Reports | `npm run report` (built in) |

## 5. TypeScript for a Java developer

| Java | TypeScript |
|---|---|
| `String name = "a";` | `const name: string = 'a';` (or `let` if it changes) |
| `int` / `double` | `number` |
| `List<String>` | `string[]` |
| `void login(String u) throws ...` | `async login(u: string): Promise<void>` |
| `for (String p : list)` | `for (const p of list)` (`of`, not `in`) |
| `"Hi " + name` | `` `Hi ${name}` `` (backticks) |
| `a.equals(b)` | `a === b` |
| `public final Locator x;` | `readonly x: Locator;` (public by default) |
| `import com.x.LoginPage;` | `import { LoginPage } from '../pages/LoginPage';` |
| `x -> x * 2` | `(x) => x * 2` |

**Fixtures** are the one new idea. In the test signature below, Playwright sees that you asked for `loginPage`, creates it, passes it in, and cleans up afterwards. Think of it as dependency injection in place of `new LoginPage(driver)` in `@BeforeMethod`:

```ts
test('example', async ({ loginPage }) => { ... });
```

Use `loggedInProductsPage` in place of `productsPage` when a test should start already logged in.

## 6. Adding your own test, step by step

Example: a test for a Profile page.

**Step 1: add the data** in `data/profile.csv`:

```csv
testId,description,displayName,expectedMessage
PROF-01,valid name is saved,Asha,Profile saved
PROF-02,blank name is rejected,,Name is required
```

**Step 2: add a type** in `src/types/testData.ts`. Field names must match the header exactly:

```ts
export type ProfileRow = {
  testId: string;
  description: string;
  displayName: string;
  expectedMessage: string;
};
```

**Step 3: create the page object** `src/pages/ProfilePage.ts`:

```ts
import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class ProfilePage extends BasePage {
  protected readonly path = '/profile';
  readonly displayNameInput: Locator;
  readonly saveButton: Locator;
  readonly message: Locator;

  constructor(page: Page) {
    super(page);
    this.displayNameInput = page.getByLabel('Display name');
    this.saveButton = page.getByRole('button', { name: 'Save' });
    this.message = page.getByRole('status');
  }

  async saveDisplayName(name: string): Promise<void> {
    await this.displayNameInput.fill(name);
    await this.saveButton.click();
  }
}
```

**Step 4: register it** in `src/fixtures/testFixtures.ts`:

```ts
// in the Fixtures type
profilePage: ProfilePage;

// inside base.extend
profilePage: async ({ page }, use) => {
  await use(new ProfilePage(page));
},
```

**Step 5: write the script** `tests/profile.spec.ts`:

```ts
import { readCsv } from '../src/common/csvReader';
import { expect, test } from '../src/fixtures/testFixtures';
import type { ProfileRow } from '../src/types/testData';

test.describe('Profile', () => {
  for (const row of readCsv<ProfileRow>('profile.csv')) {
    test(`${row.testId}: ${row.description}`, async ({ loggedInProductsPage, profilePage }) => {
      await profilePage.open();
      await profilePage.saveDisplayName(row.displayName);
      await expect(profilePage.message).toHaveText(row.expectedMessage);
    });
  }
});
```

**Step 6: run it:**

```bash
npx playwright test tests/profile.spec.ts --headed
```

The framework's rule of thumb: locators and actions go in the page object, assertions go in the script, and data goes in the CSV.

## 7. CSV rules

- The first line is the header. Each later row is one test.
- Every value is read as **text**. Convert when needed: `Number(row.expectedCount)`.
- A blank value becomes an empty string (see `LOGIN-04`).
- Spaces around values are removed.
- If a value contains a comma, wrap it in double quotes: `"Doe, John"`.
- For a list inside one cell, use a separator and split it, as `cart.csv` does: `row.products.split(';')`.
- In Excel, save as **CSV UTF-8**.
- Keep `testId` unique, because Playwright refuses duplicate test titles in a file.
- A missing or empty CSV file throws an error, so tests are never silently skipped.
- These files are plain text. Do not commit real passwords.

## 8. Common methods

`src/common/commonMethods.ts` holds the reusable helpers. Every page object has it as `.common`. There is no `clickElement()` or `waitAndClick()` wrapper, because Playwright already does that waiting.

**Textbox**

| Method | Use |
|---|---|
| `enterText(textbox, text)` | Replace the content and check it was accepted (`clear` + `sendKeys`) |
| `typeText(textbox, text)` | Type one key at a time, for fields that react to each key |
| `appendText(textbox, text)` | Add to the end of the existing text |
| `clearText(textbox)` | Empty an input, textarea or editable div and check it is empty |
| `getTextValue(textbox)` | Read the current value (`getAttribute("value")`) |

**Select (dropdown)**

| Method | Selenium equivalent |
|---|---|
| `selectByLabel(dropdown, label)` | `selectByVisibleText` |
| `selectByValue(dropdown, value)` | `selectByValue` |
| `selectByIndex(dropdown, index)` | `selectByIndex` |
| `selectByPattern(dropdown, regex)` | No equivalent: first option whose text matches |
| `selectMultiple(dropdown, labels)` | Several `selectByVisibleText` calls |
| `addToSelection(dropdown, label)` | `selectByVisibleText` on a multi-select |
| `removeFromSelection(dropdown, label)` | `deselectByVisibleText` |
| `getSelectOptions(dropdown)` | `getOptions` |
| `getSelectedLabels(dropdown)` | `getAllSelectedOptions` |

**Reporting.** Ask for the `report` fixture in a test and call it straight after a validation:

```ts
test('example', async ({ playground, report }) => {
  await expect(playground.ajax.label).toHaveText('Data loaded with AJAX get request.');
  report('Label appeared after the AJAX request finished');
});
```

The statement appears on the test's page in the HTML report (`npm run report`) and in the console. If the validation fails, the test stops first, so a report statement always means the check above it passed.

**Everything else**

| Method | Use |
|---|---|
| `heal(name, primary, ...backups)` | Use the first locator that works and record any healing (see section 14) |
| `collectDialogs(promptAnswer)` | Accept every dialog from now on and list their messages, for one action that opens several |
| `acceptDialog(action)` | Accept an alert or confirm, returns its message |
| `dismissDialog(action)` | Dismiss an alert or confirm, returns its message |
| `openNewTab(action)` | Get the tab that a click opens |
| `downloadFile(action, saveDir)` | Save a download, returns its path and name |
| `getTexts(locator)` | Trimmed text of all matching elements |
| `attachScreenshot(testInfo, name)` | Add a screenshot to the HTML report |
| `CommonMethods.parsePrice(text)` | `"$1,234.50"` to `1234.5` |
| `CommonMethods.uniqueValue(prefix)` | A value unique to each run |

`tests/common-methods.spec.ts` has a working example of each one.

## 9. Debugging

| Need | Do this |
|---|---|
| Watch and re-run tests | `npm run test:ui` |
| Step through a test | `npm run test:debug` |
| One file | `npx playwright test tests/login.spec.ts` |
| One test by name | `npx playwright test -g "LOGIN-02"` |
| Pause at a line | Add `await page.pause();` |
| Find a good locator | `npm run codegen`, or the locator picker in UI mode |
| See why a test failed | `npm run report`: screenshot and video are kept on failure |
| Time-travel a failure | Add `--trace on`, then open the trace from the report |

Failed-test output is written to `test-results/`, and the report to `playwright-report/`.

## 10. The built-in agents

Playwright ships three AI agents. They are installed here for Claude Code. All three drive a real browser through the `playwright-test` MCP server set up in `.mcp.json`.

| Agent | Input | Output |
|---|---|---|
| `playwright-test-planner` | A feature description and the seed test | A Markdown test plan in `specs/` |
| `playwright-test-generator` | A scenario from that plan | A spec file in `tests/` |
| `playwright-test-healer` | Failing tests | Fixed tests (or marked `test.fixme()` with a comment if it cannot fix them) |

**To use them:**

1. Start Claude Code **from the `playwright-framework` folder**, otherwise it will not find the agents.
2. Approve the `playwright-test` MCP server when asked.
3. Ask in plain English, for example:

```text
Use the playwright-test-planner agent to create a test plan for the cart page.
Seed file: tests/seed.spec.ts. Save it to specs/cart.plan.md.
```

```text
Use the playwright-test-generator agent to generate the tests in specs/cart.plan.md.
```

```text
Use the playwright-test-healer agent to run all tests and fix the failing ones.
```

`.claude/prompts/` has more example prompts, including `playwright-test-coverage.md`, which runs all three in sequence. They are templates to copy from, not slash commands.

**Good to know:**

- `tests/seed.spec.ts` is the agents' starting point. It logs in first, so they begin on the Products page. Change it when your application changes.
- The generator writes **raw `page` calls**, not page objects. `CLAUDE.md` tells Claude to refactor them into this framework's structure afterwards. Check that this happened, and ask for it if not.
- Always read what the agents produce. The healer can make a test pass by weakening it, so review its changes, especially any removed assertion.
- If an agent cannot reach the demo app, run `node demo-app/server.js` in a second terminal.
- Use agents only on test environments with test accounts, because they really click things in the browser.
- Agents use your Claude Code usage. For other tools, `npx playwright init-agents --loop=vscode` (or `copilot`, `codex`, `opencode`) generates their versions.
- After upgrading Playwright, re-run `npx playwright init-agents --loop=claude --prompts`, then check that `tests/seed.spec.ts` was not replaced.

## 11. Pointing the framework at your own application

1. Copy `.env.example` to `.env` and set `BASE_URL=https://your-app.example.com`. The demo app then stops being started.
2. Replace the classes in `src/pages/` with your own pages, keeping `BasePage`.
3. Replace the CSV files, types, and specs.
4. Update the `loggedInProductsPage` fixture and `tests/seed.spec.ts` for your login.
5. Delete `demo-app/`, and remove the `webServer` block from `playwright.config.ts`.

To add other browsers, run `npx playwright install firefox webkit` and uncomment them in `playwright.config.ts`.

**Logging in faster:** the sample logs in through the UI before each test. When you have many tests, look up Playwright's "authentication" guide (`storageState`), which logs in once and reuses the session.

## 12. Common errors

| Symptom | Likely cause and fix |
|---|---|
| Random failures, or "Target page has been closed" | A missing `await` |
| `strict mode violation` | The locator matched several elements. Make it more specific, or use `.first()` / `.filter()` |
| `Timeout ... exceeded` on an action | The locator matches nothing or the element stays hidden. Check it with `npm run test:ui` |
| `Executable doesn't exist` or `Chromium distribution 'chrome' is not found` | Install Google Chrome, or set `BROWSER_CHANNEL=msedge` in `.env` |
| Every test fails with `Executable doesn't exist ... ffmpeg` | Run `npx playwright install ffmpeg`. Tests record video, so they cannot start without it |
| `spawn UNKNOWN` | Playwright's own Chromium failing to start, seen on this PC. Keep the `channel` setting in `playwright.config.ts` |
| `npm.ps1 cannot be loaded because running scripts is disabled` | PowerShell blocks scripts by default. Use `npm.cmd` and `npx.cmd` instead of `npm` and `npx`, or use a Command Prompt |
| `Not logged in` when running `claude` | Sign in to the Claude Code CLI with `/login`, then try the agent again |
| `CSV file not found` | The file must be directly inside `data/` |
| `undefined` value from a CSV row | The type or code does not match the CSV header exactly (case-sensitive) |
| `Duplicate test title` | Two CSV rows share a `testId` |
| Port 4173 already in use | Another program is using the demo app's port. Close it |
| Dialog handler never runs | The handler must be set before the click. Use `acceptDialog` |

Official documentation: https://playwright.dev/docs/intro

## 13. UI Test Automation Playground tests

`tests/playground.spec.ts` tests all 29 options on http://uitestingplayground.com/, plus one test that the home page lists them all.

| File | Holds |
|---|---|
| `tests/playground.spec.ts` | One test per option (`PG-00` to `PG-29`) |
| `src/pages/PlaygroundPage.ts` | All locators, grouped by option |
| `data/playground-options.csv` | Each option's name, path and expected heading |
| `data/playground-values.csv` | Text typed or expected in the tests |

Each test opens its option from the home page, validates the page, does the option's scenario, validates the result, and writes report statements.

**Two tests use a simulated browser feature.** The site only works over HTTP, and browsers turn off the clipboard and location on HTTP pages:

- `PG-18: Shadow DOM`: the Copy button writes to a stand-in clipboard, so this does not prove a real clipboard write.
- `PG-25: Geo Location`: first checks the real result ("unavailable"), then uses a simulated location to check the page displays coordinates.

`PG-14: Sample App` types the password the page itself publishes (`pwd`). It is a practice value and not a real account.

**This is a public site you do not control.** A slow or changed site can fail tests that passed before. If `PG-05` or `PG-06` time out, check the site before changing the tests.

## 14. How self-healing works in Playwright

There are two kinds, and this framework has examples of both.

**During execution: the `heal` helper.** Playwright has no automatic healing setting (unlike tools such as Healenium), so you list the backups yourself. The helper tries them in order. `PG-01` uses it like this:

```ts
// In the page object: a method, because healing has to look at the live page
async getDynamicIdButton(): Promise<Locator> {
  return this.common.heal(
    'PlaygroundPage.dynamicIdButton',       // name shown in the reports
    this.page.locator('[id="24313100-1e7c-f68e-0ba5-b794374c9f59"]'),  // primary
    this.page.getByRole('button', { name: 'Button with Dynamic ID', exact: true }),  // backup 1
    this.page.getByText('Button with Dynamic ID', { exact: true }),    // backup 2
  );
}

// In the test
const button = await playground.getDynamicIdButton();
await button.click();
```

Good to know:

- Get the locator again after the page reloads or changes, by calling the method again.
- It only uses a locator that matches exactly **one visible** element. If nothing qualifies, the test fails rather than guess.
- Only locators you give backups can heal, and a backup can only find what you told it to look for. Write backups that could not match a different element, for example with `exact: true`.

**The healing report.** A test that healed still passes, so an out-of-date locator could go unnoticed. After each run, `healing-report/healing-report.md` lists every locator that needed a backup, what worked instead and which tests were affected. The console also prints a one-line summary, and the HTML report shows a `SELF-HEALED` statement on the test.

Treat the report as a to-do list: update each primary locator in its page object. It is rewritten on every run, and a line in it for `PG-01` is expected because that site changes its ID on every load.

The report is only written when the run uses the reporters in `playwright.config.ts`. Adding `--reporter=line` to a command replaces them, so no report is written. To keep it, use `--reporter=line,./src/reporters/healingReporter.ts`.

**Between runs: the healer agent.** It works out a new locator for any failing test, with no fallback needed:

1. It runs the failing test.
2. It pauses the test at the failure and reads the live page.
3. It works out why the test failed and edits your code.
4. It re-runs the test to confirm the fix.

So the fix is permanent and visible in your code, and you can review it.

**Try the agent yourself**

1. In `src/pages/PlaygroundPage.ts`, make `getDynamicIdButton` use only the ID:

```ts
return this.page.locator('[id="24313100-1e7c-f68e-0ba5-b794374c9f59"]');
```

2. Confirm that the test fails:

```bash
npx playwright test tests/playground.spec.ts -g "PG-01"
```

3. Start Claude Code from the `playwright-framework` folder and ask:

```text
Use the playwright-test-healer agent to run only the test "PG-01: Dynamic ID" in tests/playground.spec.ts and fix it.
Do not change other tests. Locators belong in src/pages/PlaygroundPage.ts.
```

4. Run the command in step 2 again. It should pass.

## 15. Browser error check

Every test now also watches the browser while it runs, with no extra code in the test (the `browserErrorCheck` fixture in `src/fixtures/testFixtures.ts`). This can catch a bug even when everything the test looked at was correct.

| In the browser | What happens |
|---|---|
| Uncaught JavaScript error | **The test fails**, with the message `Uncaught JavaScript errors on the page` |
| `console.error` message, or a failed resource such as a 404 | The test still passes. The message is listed under **Annotations** in the HTML report as `Browser console error` |

If a page has an error you cannot fix yet, such as a known bug or a problem in a third-party script, allow it for that spec file or `describe` block. Keep the pattern narrow, so that new errors still fail:

```ts
test.use({ allowedPageErrors: [/known problem/] });
```

In `tests/browser-errors.spec.ts`, two tests show as `x` in the console although the run counts them as passed. They use `test.fail()`, which means "this test is expected to fail".

## 16. Finding flaky tests

A flaky test passes and fails without any change to the code. Two settings in `playwright.config.ts` find them on every run:

- **`retries: 1`**: a failed test runs once more. If it then passes, Playwright reports it as `flaky` in the summary and the HTML report, rather than as passed.
- **`retryStrategy: 'isolated'`**: retries wait until all other tests finish and then run in one worker, so a busy machine is less likely to be the cause.

So a genuinely broken test now runs twice before it fails, which takes a little longer. With `CI` set, `failOnFlakyTests` also makes the whole run fail if any test is flaky. On your PC, a flaky test does not fail the run, so check the summary.

**A deeper check, for example before a release:**

```bash
npm.cmd run test:flaky
```

This runs every test 3 times in random order (`--shuffle`) and fails if any test is flaky, so it can also reveal tests that depend on other tests. It takes about three times as long as a normal run.

**See it work:** `flaky-demo/flaky-demo.spec.ts` checks for a "Gallery" link that https://the-internet.herokuapp.com/disappearing_elements shows only on some page loads. It runs 5 times and is kept out of normal runs, including `npm test` and `npm run test:flaky`.

```bash
npm.cmd run test:flaky-demo
```

Each of the 5 copies can end one of three ways, so a mix is expected, and the command itself can report failure:

| Result | Meaning |
|---|---|
| Passed | The link appeared first time |
| Flaky | The first attempt failed and the retry passed. This is what the check is for |
| Failed | The link was missing on both attempts. Bad luck on this page, not a broken check |

**When a test is flaky:** find the reason rather than increasing retries. The retry is recorded with a trace, so open it from the HTML report and compare it with the failed attempt. Common causes are a check that assumes a fixed timing or value, tests sharing data, and a slow or changing external site.
