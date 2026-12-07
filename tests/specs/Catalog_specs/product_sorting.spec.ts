import { expect, test } from '../../fixtures/instantiator';
import { reportStep, watchBackendStatuses } from '../../fixtures/test-reporting';
import { selectRandomUnlockedUser } from '../../fixtures/user-selection';
import userData from '../../Data/users.json';

test('sorts catalog products by name and price', async ({ loginPage, productSelectPage }) => {
  test.setTimeout(120_000);

  const username = selectRandomUnlockedUser(userData.usernames);

  await reportStep('Open the SauceDemo login page', () => loginPage.goto());
  const reportBackendStatuses = watchBackendStatuses(loginPage.page);

  try {
    await reportStep(`Log in as ${username}`, () =>
      loginPage.login(username, userData.passwords.valid));
    await reportStep('Verify the product catalog is loaded', () =>
      expect(productSelectPage.productsHeading).toBeVisible());

    const catalog = await reportStep('Read the loaded product names and prices', async () => {
      const names = await productSelectPage.getProductNames();
      const prices = await productSelectPage.getProductPrices();
      expect(names.length).toBeGreaterThan(0);
      expect(prices).toHaveLength(names.length);
      return { names, prices };
    });

    await reportStep('Sort products A-Z and verify displayed order', async () => {
      await productSelectPage.sortBy('Name (A to Z)');
      const expected = [...catalog.names].sort((left, right) => left.localeCompare(right));
      await expect.poll(() => productSelectPage.getProductNames()).toEqual(expected);
    });

    await reportStep('Sort products Z-A and verify displayed order', async () => {
      await productSelectPage.sortBy('Name (Z to A)');
      const expected = [...catalog.names].sort((left, right) => right.localeCompare(left));
      await expect.poll(() => productSelectPage.getProductNames()).toEqual(expected);
    });

    await reportStep('Sort prices low-high and verify displayed order', async () => {
      await productSelectPage.sortBy('Price (low to high)');
      const expected = [...catalog.prices].sort((left, right) => left - right);
      await expect.poll(() => productSelectPage.getProductPrices()).toEqual(expected);
    });

    await reportStep('Sort prices high-low and verify displayed order', async () => {
      await productSelectPage.sortBy('Price (high to low)');
      const expected = [...catalog.prices].sort((left, right) => right - left);
      await expect.poll(() => productSelectPage.getProductPrices()).toEqual(expected);
    });
  } finally {
    reportBackendStatuses();
  }
});
