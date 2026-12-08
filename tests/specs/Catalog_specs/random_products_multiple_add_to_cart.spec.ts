import { expect, test } from '../../fixtures/instantiator';
import { reportStep, watchBackendStatuses } from '../../fixtures/test-reporting';
import {
  knownUserActionTimeout,
  reportKnownUserIssue,
} from '../../fixtures/known-user-behavior';
import { selectRandomUnlockedUser } from '../../fixtures/user-selection';
import userData from '../../Data/users.json';

// Attempts every catalog product, verifies successful additions, then empties the cart.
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
      productSelectPage.waitForLoaded());

    const availableProducts = await productSelectPage.getProductNames();
    const totalProducts = availableProducts.length;
    if (totalProducts === 0) {
      throw new Error('No visible products are available to add to the cart.');
    }

    const selectedProducts: string[] = [];
    const attemptedProducts: string[] = [];

    while (attemptedProducts.length < totalProducts) {
      const productName = await productSelectPage.getRandomProductName(attemptedProducts);
      attemptedProducts.push(productName);

      try {
        const added = await reportStep(
          `Attempt to add product ${attemptedProducts.length} of ${totalProducts}: ${productName}`,
          () => productSelectPage.addProductToCartFromInventory(
            productName,
            knownUserActionTimeout(username),
          ),
        );
        if (!added) {
          if (username !== 'error_user' && username !== 'problem_user') {
            throw new Error(`Product "${productName}" remained unchanged after the add-to-cart action.`);
          }

          reportKnownUserIssue(
            username,
            'cart interaction',
            `Add to cart from the catalog left "${productName}" unchanged.`,
          );
          continue;
        }

        selectedProducts.push(productName);
        console.info(`[CART] Added ${productName} (${attemptedProducts.length}/${totalProducts}).`);
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        console.error(
          `[CART ADD ERROR] Attempt ${attemptedProducts.length}/${totalProducts} failed for "${productName}": ${detail}`,
        );
        throw error;
      }

      await reportStep(`Verify the cart badge count is ${selectedProducts.length}`, () =>
        expect(productSelectPage.cartButton).toHaveAccessibleName(`Cart, ${selectedProducts.length} items`));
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
