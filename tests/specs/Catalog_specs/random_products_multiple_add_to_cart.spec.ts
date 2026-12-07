import { expect, test } from '../../fixtures/instantiator';
import { reportStep, watchBackendStatuses } from '../../fixtures/test-reporting';
import { selectRandomUnlockedUser } from '../../fixtures/user-selection';
import userData from '../../Data/users.json';

test('adds every visible product to the cart', async ({
  loginPage,
  productSelectPage,
}) => {
  test.setTimeout(120_000);

  const username = selectRandomUnlockedUser(userData.usernames);

  await reportStep('Open the SauceDemo login page', () => loginPage.goto());
  const reportBackendStatuses = watchBackendStatuses(loginPage.page);

  try {
    await reportStep(`Log in as ${username}`, () =>
      loginPage.login(username, userData.passwords.valid));
    await reportStep('Verify the product catalog is loaded', () =>
      expect(productSelectPage.productsHeading).toBeVisible());

    const availableProducts = await productSelectPage.getProductNames();
    const totalProducts = availableProducts.length;
    if (totalProducts === 0) {
      throw new Error('No visible products are available to add to the cart.');
    }

    const selectedProducts: string[] = [];

    for (let index = 0; index < totalProducts; index += 1) {
      const productName = await productSelectPage.getRandomProductName(selectedProducts);

      try {
        await reportStep(
          `Add random product ${index + 1} of ${totalProducts}: ${productName}`,
          () => productSelectPage.addProductToCartFromInventory(productName),
        );
        selectedProducts.push(productName);
        console.info(`[CART] Added ${productName} (${index + 1}/${totalProducts}).`);
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        console.error(
          `[CART ADD ERROR] Attempt ${index + 1}/${totalProducts} failed for "${productName}": ${detail}`,
        );
        throw error;
      }

      await reportStep(`Verify the cart badge count is ${index + 1}`, () =>
        expect(productSelectPage.cartButton).toHaveAccessibleName(`Cart, ${index + 1} items`));
    }

    await reportStep('Open the cart', () => productSelectPage.openCart());
    await reportStep('Verify all selected products are in the cart', async () => {
      for (const productName of selectedProducts) {
        await expect(productSelectPage.getCartProduct(productName)).toBeVisible();
      }
    });

    const remainingProducts = new Set(selectedProducts);
    while (remainingProducts.size > 0) {
      const removeButtons = productSelectPage.getCartRemoveButtons();
      const previousButtonCount = await removeButtons.count();

      await reportStep(
        `Remove cart item ${selectedProducts.length - remainingProducts.size + 1} of ${selectedProducts.length}`,
        async () => {
          await productSelectPage.removeFirstCartItem();
          await expect(removeButtons).toHaveCount(previousButtonCount - 1);
        },
      );

      const removedProducts: string[] = [];
      for (const productName of remainingProducts) {
        if (!(await productSelectPage.getCartProduct(productName).isVisible())) {
          removedProducts.push(productName);
        }
      }

      if (removedProducts.length !== 1) {
        throw new Error(
          `Expected one product to be removed, but detected ${removedProducts.length}.`,
        );
      }

      const removedProduct = removedProducts[0];
      remainingProducts.delete(removedProduct);
      await reportStep(`Verify ${removedProduct} was removed`, () =>
        expect(productSelectPage.getCartProduct(removedProduct)).toHaveCount(0));
      console.info(`[CART] Removed ${removedProduct}.`);
    }

    await reportStep('Verify the cart is empty and its badge is hidden', async () => {
      await expect(productSelectPage.cartButton).toHaveAccessibleName('Cart, empty');
      await expect(productSelectPage.cartBadge).toHaveCount(0);
      await expect(productSelectPage.getCartRemoveButtons()).toHaveCount(0);
      for (const productName of selectedProducts) {
        await expect(productSelectPage.getCartProduct(productName)).toHaveCount(0);
      }
    });
  } finally {
    reportBackendStatuses();
  }
});
