import { expect, test } from '../../fixtures/instantiator';
import { reportStep, watchBackendStatuses } from '../../fixtures/test-reporting';
import userData from '../../Data/users.json';

// Logs in and adds a randomly selected loaded catalog product to the cart.
test('adds a random product to the cart after login', async ({ loginPage, productSelectPage }) => {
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
    // Confirm the inventory is ready for product selection.
    await reportStep('Verify the product catalog is loaded', () =>
      expect(productSelectPage.productsHeading).toBeVisible());

    // Select a random inventory product and add it to the cart.
    const selectedProduct = await reportStep('Select a random product and add it to the cart', async () => {
      const productName = await productSelectPage.selectRandomProduct();
      console.info(`[CATALOG] Selected product: ${productName}`);
      return productName;
    });

    // Confirm the badge count matches the single product added.
    await reportStep('Verify the cart badge shows one item', () =>
      expect(productSelectPage.cartButton).toHaveAccessibleName('Cart, 1 items'));
    // Open the cart to verify the result.
    await reportStep('Open the cart', () => productSelectPage.openCart());
    // Confirm the selected product appears in the cart.
    await reportStep(`Verify ${selectedProduct} is in the cart`, () =>
      expect(productSelectPage.getCartProduct(selectedProduct)).toBeVisible());
  } finally {
    reportBackendStatuses();
  }
});
