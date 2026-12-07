import { expect, test } from '../../fixtures/instantiator';
import { reportStep, watchBackendStatuses } from '../../fixtures/test-reporting';
import { selectRandomUnlockedUser } from '../../fixtures/user-selection';
import userData from '../../Data/users.json';

test('adds a random product to the cart after login', async ({ loginPage, productSelectPage }) => {
  const username = selectRandomUnlockedUser(userData.usernames);

  await reportStep('Open the SauceDemo login page', () => loginPage.goto());
  const reportBackendStatuses = watchBackendStatuses(loginPage.page);

  try {
    await reportStep(`Log in as ${username}`, () =>
      loginPage.login(username, userData.passwords.valid));
    await reportStep('Verify the product catalog is loaded', () =>
      expect(productSelectPage.productsHeading).toBeVisible());

    const selectedProduct = await reportStep('Select a random product and add it to the cart', async () => {
      const productName = await productSelectPage.selectRandomProduct();
      console.info(`[CATALOG] Selected product: ${productName}`);
      return productName;
    });

    await reportStep('Verify the cart badge shows one item', () =>
      expect(productSelectPage.cartButton).toHaveAccessibleName('Cart, 1 items'));
    await reportStep('Open the cart', () => productSelectPage.openCart());
    await reportStep(`Verify ${selectedProduct} is in the cart`, () =>
      expect(productSelectPage.getCartProduct(selectedProduct)).toBeVisible());
  } finally {
    reportBackendStatuses();
  }
});
