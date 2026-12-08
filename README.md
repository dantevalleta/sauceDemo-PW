# SauceDemo Playwright Test Suite

Automated UI testing for SauceDemo using Playwright and the Page Object Model.

## Project layout

- `playwright.config.ts` configures test discovery, reporting, browser behavior, and artifacts.
- `tests/pages/` contains PageObjects for login, catalog, checkout, and logout actions.
- `tests/fixtures/instantiator.ts` creates and types the PageObject fixtures used by specs.
- `tests/fixtures/test-reporting.ts` provides named test steps and response-status logging.
- `tests/Data/` stores JSON test data, including users and checkout profiles.
- `tests/specs/Login_specs/` contains valid-login and invalid-login scenarios.
- `tests/specs/Catalog_specs/` contains random-product cart and sorting scenarios.
- `tests/specs/Checkout/` contains checkout and post-checkout scenarios.

## Test design

- Keep each spec focused on one user-visible scenario and runnable independently.
- Use PageObjects for page actions and reusable locators; keep assertions in specs.
- Catalog, checkout, and logout specs randomly select from the shared user list,
  excluding `locked_out_user`.
- Set `SAUCEDEMO_TEST_USER` to an unlocked username to reproduce a random-user spec
  with a specific account; invalid or locked usernames are rejected.
- Known `error_user` and `problem_user` UI/cart behaviors are logged and annotated
  only when their expected unchanged or mismatched UI state is observed.
- Prefer semantic locators such as `getByRole`, `getByLabel`, and `getByText`.
- Use `reportStep` around meaningful actions and assertions for named, logged steps.
- Keep comments for non-obvious behavior; `reportStep` labels describe routine actions.
- Use randomized products and checkout profiles while logging the selected values.
- Exclude products already selected when a scenario needs distinct catalog items.
- Verify cart changes through product presence, accessible badge names, and removal.
- Capture validation messages and assert the expected response for incomplete forms.
- Compare item-price sums with the checkout item subtotal; compare subtotal plus tax
  with the displayed order total.
- Log order-total mismatches as errors and annotations without interrupting checkout.
- Keep post-checkout PDF validation in its own independently runnable spec.

## Scenario coverage

- Login specs cover successful accounts, a locked account, invalid passwords, and
  the performance-glitch account's measured login duration.
- Catalog specs cover random product additions from the inventory and PDP, adding
  every visible item once, removing items, cart badge counts, and all four sort modes.
- Checkout specs cover required-field messages, two distinct random products, totals,
  order completion, and post-checkout PDF receipt contents.

## Reporting and evidence

- `reportStep` logs `[STEP]`, `[PASS]`, and `[FAIL]`; failures are rethrown.
- `watchBackendStatuses` records fetch, XHR, and navigation response statuses as
  console messages and test annotations.
- The HTML report is written to `playwright-report/`.
- Screenshots, traces, and videos are retained on failure in `test-results/`.
- The order-receipt spec attaches the generated PDF to the Playwright test report.
- SauceDemo telemetry responses may log HTTP 401 even when user-facing assertions pass.

## Checkout and PDF validation

- The checkout flow chooses a catalog product and a different random PDP product.
- Five fictional checkout profiles are stored in `tests/Data/checkout-users.json`;
  the spec selects one at random.
- Required-field checks continue with blank details, first name only, and both names,
  logging each error message before proceeding with complete information.
- The post-checkout spec validates the generated PDF download, file signature,
  product names and paired prices, item subtotal, tax, order total, order date,
  recipient name, ZIP code, and delivery message.
- Playwright receives a download event for the PDF in the current SauceDemo app;
  it does not open a separate popup tab.
- `pdf-parse` extracts PDF text for content assertions.

## Running tests

Use `npx.cmd` in PowerShell if execution policy blocks `npx.ps1`.

```powershell
# Run all specs.
npx.cmd playwright test

# Run a specific scenario by its test title.
npx.cmd playwright test --grep "validates the generated order PDF after checkout"

# Repeat random-user specs with one account.
$env:SAUCEDEMO_TEST_USER = 'problem_user'
npx.cmd playwright test tests/specs/Catalog_specs --repeat-each=10
Remove-Item Env:\SAUCEDEMO_TEST_USER

# Open the most recent HTML report.
npx.cmd playwright show-report
```

By default, tests run headless. Set `SLOW_MO` in milliseconds and pass `--headed`
to observe browser actions:

```powershell
$env:SLOW_MO = '2000'
npx.cmd playwright test --headed --grep "adds every visible product to the cart"
Remove-Item Env:\SLOW_MO
```

`SLOW_MO` defaults to `0`; negative or non-numeric values are rejected.
Longer slow-motion runs may need a higher test timeout.

## Type checking

The workspace has no `tsconfig.json`, so type checks use explicit compiler options
and target spec paths. The current checks include Node types, JSON imports, and
JavaScript PageObjects:

```powershell
npx.cmd tsc --noEmit --target es2022 --module esnext --moduleResolution bundler `
  --strict --skipLibCheck --types node --resolveJsonModule --allowJs --checkJs false `
  --lib esnext,dom .\tests\specs\Checkout\checkout_happy_flow.spec.ts `
  .\tests\specs\Checkout\post_checkout_actions.spec.ts
```
