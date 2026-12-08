import { test as base } from '@playwright/test';
import { CheckoutPage } from '../pages/checkout.page';
import { LoginPage } from '../pages/login.page';
import { LogOutPage } from '../pages/logout.page';
import { ProductSelectPage } from '../pages/product-select.page';

/** Page objects available to specs through this module's extended Playwright test. */
type PageObjectFixtures = {
  /** Login page object bound to the current test's page. */
  loginPage: InstanceType<typeof LoginPage>;
  /** Product catalog and product-details page object bound to the current test's page. */
  productSelectPage: InstanceType<typeof ProductSelectPage>;
  /** Checkout page object bound to the current test's page. */
  checkoutPage: InstanceType<typeof CheckoutPage>;
  /** Logout page object bound to the current test's page. */
  logOutPage: InstanceType<typeof LogOutPage>;
};

/** Extends Playwright's test with a fresh page object for each fixture used by a test. */
export const test = base.extend<PageObjectFixtures>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  productSelectPage: async ({ page }, use) => {
    await use(new ProductSelectPage(page));
  },
  checkoutPage: async ({ page }, use) => {
    await use(new CheckoutPage(page));
  },
  logOutPage: async ({ page }, use) => {
    await use(new LogOutPage(page));
  },
});

/** Re-exports Playwright's assertions for specs using the extended test. */
export { expect } from '@playwright/test';
