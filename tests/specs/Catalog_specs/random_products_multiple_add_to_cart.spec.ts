import { expect, test } from '../../fixtures/instantiator';
import { reportStep, watchBackendStatuses } from '../../fixtures/test-reporting';
import userData from '../../Data/users.json';

// Adds every visible catalog product once in random order and verifies the cart.
test('adds every visible product to the cart', async ({
  loginPage,
  productSelectPage,
}) => {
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
    // Confirm the inventory is ready for product selection.
    await reportStep('Verify the product catalog is loaded', () =>
      expect(productSelectPage.productsHeading).toBeVisible());

    // Determine how many visible products must be added.
    const availableProducts = await productSelectPage.getProductNames();
    const totalProducts = availableProducts.length;
    if (totalProducts === 0) {
      throw new Error('No visible products are available to add to the cart.');
    }

    const selectedProducts: string[] = [];

    // Select each visible product once in random order and add it to the cart.
    for (let index = 0; index < totalProducts; index += 1) {
      const productName = await productSelectPage.getRandomProductName(selectedProducts);

      try {
        // Add the product from inventory and log any failure.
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

      // Confirm the badge count matches the number of products added so far.
      await reportStep(`Verify the cart badge count is ${index + 1}`, () =>
        expect(productSelectPage.cartButton).toHaveAccessibleName(`Cart, ${index + 1} items`));
    }

    // Open the cart after all requested products have been added.
    await reportStep('Open the cart', () => productSelectPage.openCart());
    // Confirm every selected product appears before removing cart items.
    await reportStep('Verify all selected products are in the cart', async () => {
      for (const productName of selectedProducts) {
        await expect(productSelectPage.getCartProduct(productName)).toBeVisible();
      }
    });

    const remainingProducts = new Set(selectedProducts);
    // Remove each cart item and identify which selected product disappeared.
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

    // Confirm no products, Remove buttons, or numeric badge remain.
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
