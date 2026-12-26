# CLAUDE.md

Playwright + TypeScript UI test framework. `HELP_NOTES.md` explains it for people coming from Java Selenium.

## Rules for writing tests (including the Playwright agents)

- Import `test` and `expect` from `src/fixtures/testFixtures`, never from `@playwright/test`, in spec files.
- Put locators and page actions in a page object under `src/pages/` (extends `BasePage`). Spec files contain no
  raw locators. A new page object must also be registered in `src/fixtures/testFixtures.ts`.
- Put test data in `data/*.csv`, read it with `readCsv`, and add a matching type in `src/types/testData.ts`.
- Assertions go in spec files. Page objects expose locators and actions.
- Locator preference: `getByRole`, `getByLabel`, `getByText`, `getByTestId`, then CSS. Avoid XPath.
- Never use `page.waitForTimeout()`. Use web-first assertions such as `await expect(locator).toBeVisible()`.
- Textbox, select and other shared helpers go in `src/common/commonMethods.ts`. Use them instead of raw `fill` and
  `selectOption` calls in page objects and specs.
- Follow each validation with a statement from the `report` fixture.
- For locators likely to change, use `common.heal(name, primary, ...backups)` in a page object method rather than
  `.or()`, so that healing shows up in `healing-report/healing-report.md`. Use backups that cannot match another element.

- Every test fails on uncaught JavaScript errors. Allow one with a narrow `allowedPageErrors` pattern only if it is
  outside the project's control, and do not raise `retries` to hide a flaky test.

## The generator agent's output

The generator writes one spec file per scenario using raw `page` calls. After it finishes, refactor each file to
follow the rules above and re-run it.

## Commands

- `npm test`: run everything headless
- `npm run test:ui`: interactive runner
- `npm run typecheck`: TypeScript check
