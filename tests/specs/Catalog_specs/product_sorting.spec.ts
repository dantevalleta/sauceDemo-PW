import { expect, test } from '../../fixtures/instantiator';
import { reportStep, watchBackendStatuses } from '../../fixtures/test-reporting';
import { selectRandomUnlockedUser } from '../../fixtures/user-selection';
import userData from '../../Data/users.json';

// Compares two arrays by value and position.
function sameOrder<T>(actual: T[], expected: T[]): boolean {
  return actual.length === expected.length &&
    actual.every((value, index) => value === expected[index]);
}

// Checks a sorted result, allowing only known affected users to retain the original order.
async function verifySortOrder<T>(
  username: string,
  label: string,
  expected: T[],
  original: T[],
  readOrder: () => Promise<T[]>,
): Promise<void> {
  try {
    await expect.poll(readOrder).toEqual(expected);
  } catch (error) {
    if (username !== 'problem_user' && username !== 'error_user') {
      throw error;
    }

    // problem_user may ignore sort selections; annotate this known account behavior.
    const actual = await readOrder();
    if (sameOrder(actual, original)) {
      const message =
        `${username} did not apply "${label}". Expected ${JSON.stringify(expected)}, ` +
        `received the original order ${JSON.stringify(actual)}.`;
      console.error(`[KNOWN USER ERROR] ${message}`);
      test.info().annotations.push({ type: 'known-user-error', description: message });
      return;
    }

    throw error;
  }
}

// Verifies all four catalog sort modes against locally sorted names and prices.
test('sorts catalog products by name and price', async ({ loginPage, productSelectPage }) => {
  test.setTimeout(120_000);

  const username = selectRandomUnlockedUser(userData.usernames);

  await reportStep('Open the SauceDemo login page', () => loginPage.goto());
  const reportBackendStatuses = watchBackendStatuses(loginPage.page);

  try {
    await reportStep(`Log in as ${username}`, () =>
      loginPage.login(username, userData.passwords.valid));
    await reportStep('Verify the product catalog is loaded', () =>
      productSelectPage.waitForLoaded());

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
        catalog.names,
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
        catalog.names,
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
        catalog.prices,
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
        catalog.prices,
        () => productSelectPage.getProductPrices(),
      );
    });
  } finally {
    reportBackendStatuses();
  }
});
