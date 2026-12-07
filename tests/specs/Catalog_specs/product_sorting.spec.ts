import { expect, test } from '../../fixtures/instantiator';
import { reportStep, watchBackendStatuses } from '../../fixtures/test-reporting';
import { selectRandomUnlockedUser } from '../../fixtures/user-selection';
import userData from '../../Data/users.json';

function sameOrder<T>(actual: T[], expected: T[]): boolean {
  return actual.length === expected.length &&
    actual.every((value, index) => value === expected[index]);
}

async function verifySortOrder<T>(
  username: string,
  label: string,
  expected: T[],
  readOrder: () => Promise<T[]>,
): Promise<void> {
  try {
    await expect.poll(readOrder).toEqual(expected);
  } catch (error) {
    if (username !== 'problem_user') {
      throw error;
    }

    // problem_user may ignore sort selections; annotate this known account behavior.
    const actual = await readOrder();
    if (sameOrder(actual, expected)) {
      return;
    }

    const message =
      `problem_user did not apply "${label}". Expected ${JSON.stringify(expected)}, ` +
      `received ${JSON.stringify(actual)}.`;
    console.error(`[KNOWN USER ERROR] ${message}`);
    test.info().annotations.push({ type: 'known-user-error', description: message });
  }
}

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
      await verifySortOrder(
        username,
        'Name (A to Z)',
        expected,
        () => productSelectPage.getProductNames(),
      );
    });

    await reportStep('Sort products Z-A and verify displayed order', async () => {
      await productSelectPage.sortBy('Name (Z to A)');
      const expected = [...catalog.names].sort((left, right) => right.localeCompare(left));
      await verifySortOrder(
        username,
        'Name (Z to A)',
        expected,
        () => productSelectPage.getProductNames(),
      );
    });

    await reportStep('Sort prices low-high and verify displayed order', async () => {
      await productSelectPage.sortBy('Price (low to high)');
      const expected = [...catalog.prices].sort((left, right) => left - right);
      await verifySortOrder(
        username,
        'Price (low to high)',
        expected,
        () => productSelectPage.getProductPrices(),
      );
    });

    await reportStep('Sort prices high-low and verify displayed order', async () => {
      await productSelectPage.sortBy('Price (high to low)');
      const expected = [...catalog.prices].sort((left, right) => right - left);
      await verifySortOrder(
        username,
        'Price (high to low)',
        expected,
        () => productSelectPage.getProductPrices(),
      );
    });
  } finally {
    reportBackendStatuses();
  }
});
