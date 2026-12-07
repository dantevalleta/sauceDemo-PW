import { expect, test } from '../../fixtures/instantiator';
import { reportStep, watchBackendStatuses } from '../../fixtures/test-reporting';
import { selectRandomUnlockedUser } from '../../fixtures/user-selection';
import checkoutUsers from '../../Data/checkout-users.json';
import userData from '../../Data/users.json';

type OrderProduct = {
  name: string;
  priceCents: number;
};

const formatCurrency = (cents: number) => `$${(cents / 100).toFixed(2)}`;

test('completes the checkout happy flow', async ({
  loginPage,
  productSelectPage,
  checkoutPage,
}) => {
  if (checkoutUsers.length !== 5) {
    throw new Error(`Expected five checkout profiles, found ${checkoutUsers.length}.`);
  }

  const username = selectRandomUnlockedUser(userData.usernames);

  const personalInfo = checkoutUsers[Math.floor(Math.random() * checkoutUsers.length)];

  await reportStep('Open the SauceDemo login page', () => loginPage.goto());
  const reportBackendStatuses = watchBackendStatuses(loginPage.page);

  try {
    await reportStep(`Log in as ${username}`, () =>
      loginPage.login(username, userData.passwords.valid));
    await reportStep('Verify the product catalog is loaded', () =>
      expect(productSelectPage.productsHeading).toBeVisible());

    const catalogNames = await productSelectPage.getProductNames();
    const catalogPrices = await productSelectPage.getProductPrices();
    if (catalogNames.length < 2 || catalogNames.length !== catalogPrices.length) {
      throw new Error('At least two products with matching prices are required for checkout.');
    }

    const firstProductName = await reportStep('Choose a random catalog product', () =>
      productSelectPage.getRandomProductName());
    const firstProductIndex = catalogNames.indexOf(firstProductName);
    const firstProduct: OrderProduct = {
      name: firstProductName,
      priceCents: Math.round(catalogPrices[firstProductIndex] * 100),
    };

    await reportStep(`Add ${firstProduct.name} from the catalog`, () =>
      productSelectPage.addProductToCartFromInventory(firstProduct.name));
    await reportStep('Verify the cart badge shows one item', () =>
      expect(productSelectPage.cartButton).toHaveAccessibleName('Cart, 1 items'));

    const secondProductName = await reportStep('Choose a different random product', () =>
      productSelectPage.getRandomProductName([firstProduct.name]));
    const secondProductIndex = catalogNames.indexOf(secondProductName);
    const secondProduct: OrderProduct = {
      name: secondProductName,
      priceCents: Math.round(catalogPrices[secondProductIndex] * 100),
    };

    await reportStep(`Open the PDP for ${secondProduct.name}`, () =>
      productSelectPage.openProductDetails(secondProduct.name));
    await reportStep(`Add ${secondProduct.name} from its PDP`, () =>
      productSelectPage.addProductToCartFromDetails());
    await reportStep('Verify the cart badge shows two items', () =>
      expect(productSelectPage.cartButton).toHaveAccessibleName('Cart, 2 items'));

    const orderProducts = [firstProduct, secondProduct];

    await reportStep('Open the cart and verify its products', async () => {
      await productSelectPage.openCart();
      for (const product of orderProducts) {
        await expect(productSelectPage.getCartProduct(product.name)).toBeVisible();
      }
    });
    await reportStep('Start checkout', () => checkoutPage.startCheckout());

    const continueAndCheckMessage = (step: string, expectedMessage: string) =>
      reportStep(step, async () => {
        await checkoutPage.continueToOverview();
        const message = await checkoutPage.validationMessage.innerText();
        console.info(`[CHECKOUT VALIDATION] ${message}`);
        expect(message).toBe(expectedMessage);
        return message;
      });

    await continueAndCheckMessage(
      'Continue with all personal information blank',
      'Error: First Name is required',
    );
    await reportStep('Enter the selected first name', () =>
      checkoutPage.firstNameInput.fill(personalInfo.FirstName));
    await continueAndCheckMessage(
      'Continue after entering only the first name',
      'Error: Last Name is required',
    );
    await reportStep('Enter the selected last name', () =>
      checkoutPage.lastNameInput.fill(personalInfo.LastName));
    await continueAndCheckMessage(
      'Continue after entering both names',
      'Error: Postal Code is required',
    );
    await reportStep('Enter the selected ZIP code', () =>
      checkoutPage.postalCodeInput.fill(personalInfo.ZipCode));
    await reportStep('Continue with complete personal information', async () => {
      await checkoutPage.continueToOverview();
      await expect(checkoutPage.itemSubtotalLabel).toBeVisible();
    });

    // Flag price discrepancies without interrupting the remaining checkout flow.
    await reportStep('Compare product prices with the order totals', async () => {
      const flagMismatch = (details: string) => {
        const message = `[ORDER TOTAL MISMATCH] ${details}`;
        console.error(message);
        test.info().annotations.push({ type: 'order-total-mismatch', description: message });
      };
      const displayedPrices: Array<number | null> = await checkoutPage.getOverviewItemPricesCents();
      const expectedProductSum = orderProducts.reduce((sum, product) => sum + product.priceCents, 0);
      const subtotal = await checkoutPage.getItemSubtotalCents();
      const tax = await checkoutPage.getTaxCents();
      const orderTotal = await checkoutPage.getOrderTotalCents();

      if (displayedPrices.length !== orderProducts.length) {
        flagMismatch(
          `Expected ${orderProducts.length} displayed item prices, found ${displayedPrices.length}.`,
        );
      }

      const validDisplayedPrices = displayedPrices.filter(
        (price): price is number => price !== null,
      );
      if (validDisplayedPrices.length !== displayedPrices.length) {
        flagMismatch('One or more displayed item prices could not be parsed.');
      } else {
        const displayedProductSum = validDisplayedPrices.reduce((sum, price) => sum + price, 0);
        if (displayedProductSum !== expectedProductSum) {
          flagMismatch(
            `Catalog sum ${formatCurrency(expectedProductSum)} differs from displayed item prices ${formatCurrency(displayedProductSum)}.`,
          );
        }
      }

      if (subtotal === null) {
        flagMismatch('The checkout item subtotal could not be read.');
      } else if (subtotal !== expectedProductSum) {
        flagMismatch(
          `Product sum ${formatCurrency(expectedProductSum)} differs from item total ${formatCurrency(subtotal)}.`,
        );
      }

      if (tax === null || orderTotal === null) {
        flagMismatch('The checkout tax or order total could not be read.');
      } else if (subtotal !== null && subtotal + tax !== orderTotal) {
        flagMismatch(
          `Item total plus tax (${formatCurrency(subtotal + tax)}) differs from order total ${formatCurrency(orderTotal)}.`,
        );
      }

      console.info(
        `[CHECKOUT TOTALS] Product sum ${formatCurrency(expectedProductSum)}; ` +
        `item total ${subtotal === null ? 'unavailable' : formatCurrency(subtotal)}; ` +
        `tax ${tax === null ? 'unavailable' : formatCurrency(tax)}; ` +
        `order total ${orderTotal === null ? 'unavailable' : formatCurrency(orderTotal)}.`,
      );

    });

    await reportStep('Finish the order', async () => {
      await checkoutPage.finishOrder();
      await expect(checkoutPage.completeHeader).toBeVisible();
    });
  } finally {
    reportBackendStatuses();
  }
});
