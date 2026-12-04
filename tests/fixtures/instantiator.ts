import { test as base } from '@playwright/test';
import { CheckoutPage } from '../pages/checkout.page';
import { LoginPage } from '../pages/login.page';
import { LogOutPage } from '../pages/logout.page';
import { ProductSelectPage } from '../pages/product-select.page';

type PageObjectFixtures = {
  loginPage: InstanceType<typeof LoginPage>;
  productSelectPage: InstanceType<typeof ProductSelectPage>;
  checkoutPage: InstanceType<typeof CheckoutPage>;
  logOutPage: InstanceType<typeof LogOutPage>;
};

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

export { expect } from '@playwright/test';
