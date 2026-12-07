import { expect, test } from '../../fixtures/instantiator';
import { reportStep, watchBackendStatuses } from '../../fixtures/test-reporting';
import { selectRandomUnlockedUser } from '../../fixtures/user-selection';
import userData from '../../Data/users.json';

test('adds a random PDP product and verifies it in the cart', async ({
  loginPage,
  productSelectPage,
}) => {
  const username = selectRandomUnlockedUser(userData.usernames);

  await reportStep('Open the SauceDemo login page', () => loginPage.goto());
  const reportBackendStatuses = watchBackendStatuses(loginPage.page);

  try {
    await reportStep(`Log in as ${username}`, () =>
      loginPage.login(username, userData.passwords.valid));
    await reportStep('Verify the product catalog is loaded', () =>
      expect(productSelectPage.productsHeading).toBeVisible());

    const selectedProduct = await reportStep('Choose a random loaded product', () =>
      productSelectPage.getRandomProductName());
    await reportStep(`Open the PDP for ${selectedProduct}`, () =>
      productSelectPage.openProductDetails(selectedProduct));
    await reportStep(`Verify the PDP shows ${selectedProduct}`, () =>
      expect(productSelectPage.getProductTitle(selectedProduct)).toBeVisible());
    await reportStep('Add the PDP product to the cart', () =>
      productSelectPage.addProductToCartFromDetails());
    await reportStep('Verify the cart badge shows one item', () =>
      expect(productSelectPage.cartButton).toHaveAccessibleName('Cart, 1 items'));
    await reportStep('Open the cart', () => productSelectPage.openCart());
    await reportStep(`Verify ${selectedProduct} is in the cart`, () =>
      expect(productSelectPage.getCartProduct(selectedProduct)).toBeVisible());
  } finally {
    reportBackendStatuses();
  }
});
