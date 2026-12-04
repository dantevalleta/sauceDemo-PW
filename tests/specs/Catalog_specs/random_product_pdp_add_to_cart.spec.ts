import { expect, test } from '../../fixtures/instantiator';
import { reportStep, watchBackendStatuses } from '../../fixtures/test-reporting';
import userData from '../../Data/users.json';

// Adds a random catalog product from its PDP and checks that exact item in the cart.
test('adds a random PDP product and verifies it in the cart', async ({
  loginPage,
  productSelectPage,
}) => {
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

    // Choose a random product from the loaded inventory.
    const selectedProduct = await reportStep('Choose a random loaded product', () =>
      productSelectPage.getRandomProductName());
    // Navigate to the selected product's detail page.
    await reportStep(`Open the PDP for ${selectedProduct}`, () =>
      productSelectPage.openProductDetails(selectedProduct));
    // Confirm the detail page matches the selected product.
    await reportStep(`Verify the PDP shows ${selectedProduct}`, () =>
      expect(productSelectPage.getProductTitle(selectedProduct)).toBeVisible());
    // Add the selected product from its detail page.
    await reportStep('Add the PDP product to the cart', () =>
      productSelectPage.addProductToCartFromDetails());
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
