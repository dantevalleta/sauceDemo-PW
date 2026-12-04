import { expect, test } from '../../fixtures/instantiator';
import { reportStep, watchBackendStatuses } from '../../fixtures/test-reporting';
import userData from '../../Data/users.json';

// Verifies alphabetic and price sorting in the catalog's displayed order.
test('sorts catalog products by name and price', async ({ loginPage, productSelectPage }) => {
  test.setTimeout(120_000);

  const username = userData.usernames.find((user) => user === 'standard_user');

  if (!username) {
    throw new Error('standard_user is missing from the test data.');
  }

  // Open the login page before submitting credentials.
  await reportStep('Open the SauceDemo login page', () => loginPage.goto());
  const reportBackendStatuses = watchBackendStatuses(loginPage.page);

  try {
    // Authenticate with the standard user account.
    await reportStep('Log in with valid standard user credentials', () =>
      loginPage.login(username, userData.passwords.valid));
    // Confirm the inventory is ready for sorting.
    await reportStep('Verify the product catalog is loaded', () =>
      expect(productSelectPage.productsHeading).toBeVisible());

    // Capture the baseline names and prices before applying any sort.
    const catalog = await reportStep('Read the loaded product names and prices', async () => {
      const names = await productSelectPage.getProductNames();
      const prices = await productSelectPage.getProductPrices();
      expect(names.length).toBeGreaterThan(0);
      expect(prices).toHaveLength(names.length);
      return { names, prices };
    });

    // Verify names appear in ascending alphabetical order.
    await reportStep('Sort products A-Z and verify displayed order', async () => {
      await productSelectPage.sortBy('Name (A to Z)');
      const expected = [...catalog.names].sort((left, right) => left.localeCompare(right));
      await expect.poll(() => productSelectPage.getProductNames()).toEqual(expected);
    });

    // Verify names appear in descending alphabetical order.
    await reportStep('Sort products Z-A and verify displayed order', async () => {
      await productSelectPage.sortBy('Name (Z to A)');
      const expected = [...catalog.names].sort((left, right) => right.localeCompare(left));
      await expect.poll(() => productSelectPage.getProductNames()).toEqual(expected);
    });

    // Verify prices appear from lowest to highest.
    await reportStep('Sort prices low-high and verify displayed order', async () => {
      await productSelectPage.sortBy('Price (low to high)');
      const expected = [...catalog.prices].sort((left, right) => left - right);
      await expect.poll(() => productSelectPage.getProductPrices()).toEqual(expected);
    });

    // Verify prices appear from highest to lowest.
    await reportStep('Sort prices high-low and verify displayed order', async () => {
      await productSelectPage.sortBy('Price (high to low)');
      const expected = [...catalog.prices].sort((left, right) => right - left);
      await expect.poll(() => productSelectPage.getProductPrices()).toEqual(expected);
    });
  } finally {
    reportBackendStatuses();
  }
});
