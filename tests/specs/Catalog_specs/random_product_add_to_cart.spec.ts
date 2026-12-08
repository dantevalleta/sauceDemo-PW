import { expect, test } from '../../fixtures/instantiator';
import { reportStep, watchBackendStatuses } from '../../fixtures/test-reporting';
import {
  knownUserActionTimeout,
  requireDisplayedPdpProduct,
  requireProductAdded,
  resolveDisplayedPdpProduct,
} from '../../fixtures/known-user-behavior';
import { selectRandomUnlockedUser } from '../../fixtures/user-selection';
import userData from '../../Data/users.json';

// Adds a random catalog product and verifies it remains visible in the cart.
test('adds a random product to the cart after login', async ({ loginPage, productSelectPage }) => {
  const username = selectRandomUnlockedUser(userData.usernames);

  await reportStep('Open the SauceDemo login page', () => loginPage.goto());
  const reportBackendStatuses = watchBackendStatuses(loginPage.page);

  try {
    await reportStep(`Log in as ${username}`, () =>
      loginPage.login(username, userData.passwords.valid));
    await reportStep('Verify the product catalog is loaded', () =>
      productSelectPage.waitForLoaded());

    const catalogProducts = await productSelectPage.getProductNames();
    const selectedProduct = await reportStep('Choose a random loaded product', () =>
      productSelectPage.getRandomProductName());
    await reportStep(`Open the PDP for ${selectedProduct}`, () =>
      productSelectPage.openProductDetails(selectedProduct));
    const displayedProduct = await reportStep('Verify the selected product details are displayed', () =>
      resolveDisplayedPdpProduct(username, selectedProduct, catalogProducts, productSelectPage));
    requireDisplayedPdpProduct(username, selectedProduct, displayedProduct);
    const added = await reportStep(`Attempt to add ${displayedProduct} from the PDP`, () =>
      productSelectPage.addProductToCartFromDetails(knownUserActionTimeout(username)));
    requireProductAdded(username, displayedProduct, 'PDP', added);
    console.info(`[CATALOG] Selected product: ${displayedProduct}`);

    await reportStep('Verify the cart badge shows one item', () =>
      expect(productSelectPage.cartButton).toHaveAccessibleName('Cart, 1 items'));
    await reportStep('Open the cart', () => productSelectPage.openCart());
    await reportStep(`Verify ${displayedProduct} is in the cart`, () =>
      expect(productSelectPage.getCartProduct(displayedProduct)).toBeVisible());
  } finally {
    reportBackendStatuses();
  }
});
