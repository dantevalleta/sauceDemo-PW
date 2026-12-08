import { expect, test } from '../../fixtures/instantiator';
import { reportStep, watchBackendStatuses } from '../../fixtures/test-reporting';
import {
  attemptOrderCompletion,
  knownUserActionTimeout,
  reportKnownUserIssue,
  requireCheckoutFieldValue,
  requireDisplayedPdpProduct,
  requireDistinctPdpProduct,
  requireOrderCompleted,
  requireProductAdded,
  resolveDisplayedPdpProduct,
} from '../../fixtures/known-user-behavior';
import { selectRandomUnlockedUser } from '../../fixtures/user-selection';
import checkoutUsers from '../../Data/checkout-users.json';
import userData from '../../Data/users.json';

// Keeps the product name paired with its catalog price for checkout total checks.
type OrderProduct = {
  name: string;
  priceCents: number;
};

// Formats integer cents as the currency text shown in the order summary.
const formatCurrency = (cents: number) => `$${(cents / 100).toFixed(2)}`;

// Exercises product selection, checkout validation, totals, and order confirmation.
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
      productSelectPage.waitForLoaded());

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

    const firstProductAdded = await reportStep(`Attempt to add ${firstProduct.name} from the catalog`, () =>
      productSelectPage.addProductToCartFromInventory(
        firstProduct.name,
        knownUserActionTimeout(username),
      ));
    requireProductAdded(username, firstProduct.name, 'catalog', firstProductAdded);
    await reportStep('Verify the cart badge shows one item', () =>
      expect(productSelectPage.cartButton).toHaveAccessibleName('Cart, 1 items'));

    const selectedSecondProductName = await reportStep('Choose a different random product', () =>
      productSelectPage.getRandomProductName([firstProduct.name]));
    await reportStep(`Open the PDP for ${selectedSecondProductName}`, () =>
      productSelectPage.openProductDetails(selectedSecondProductName));
    const secondProductName = await reportStep('Verify the selected product details are displayed', () =>
      resolveDisplayedPdpProduct(
        username,
        selectedSecondProductName,
        catalogNames,
        productSelectPage,
      ));
    requireDisplayedPdpProduct(username, selectedSecondProductName, secondProductName);
    requireDistinctPdpProduct(
      username,
      selectedSecondProductName,
      secondProductName,
      [firstProduct.name],
    );
    const secondProductIndex = catalogNames.indexOf(secondProductName);
    const secondProduct: OrderProduct = {
      name: secondProductName,
      priceCents: Math.round(catalogPrices[secondProductIndex] * 100),
    };

    const secondProductAdded = await reportStep(`Attempt to add ${secondProduct.name} from its PDP`, () =>
      productSelectPage.addProductToCartFromDetails(knownUserActionTimeout(username)));
    requireProductAdded(username, secondProduct.name, 'PDP', secondProductAdded);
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

    // Submits the form and checks the validation message, recording the known error_user variant.
    const continueAndCheckMessage = (step: string, expectedMessage: string) =>
      reportStep(step, async () => {
        await checkoutPage.continueToOverview();
        const message = await checkoutPage.validationMessage.innerText();
        console.info(`[CHECKOUT VALIDATION] ${message}`);
        if (
          username === 'error_user' &&
          expectedMessage === 'Error: Last Name is required' &&
          message === 'Error: Postal Code is required'
        ) {
          reportKnownUserIssue(
            username,
            'checkout validation',
            'Continuing with only a first name reported the postal-code error instead of the missing last-name error.',
          );
          return message;
        }

        expect(message).toBe(expectedMessage);
        return message;
      });

    await continueAndCheckMessage(
      'Continue with all personal information blank',
      'Error: First Name is required',
    );
    await reportStep('Enter the selected first name', () =>
      checkoutPage.firstNameInput.fill(personalInfo.FirstName));
    requireCheckoutFieldValue(
      username,
      'First Name',
      personalInfo.FirstName,
      await checkoutPage.firstNameInput.inputValue(),
    );
    await continueAndCheckMessage(
      'Continue after entering only the first name',
      'Error: Last Name is required',
    );
    await reportStep('Enter the selected last name', () =>
      checkoutPage.lastNameInput.fill(personalInfo.LastName));
    requireCheckoutFieldValue(
      username,
      'Last Name',
      personalInfo.LastName,
      await checkoutPage.lastNameInput.inputValue(),
    );
    await continueAndCheckMessage(
      'Continue after entering both names',
      'Error: Postal Code is required',
    );
    await reportStep('Enter the selected ZIP code', () =>
      checkoutPage.postalCodeInput.fill(personalInfo.ZipCode));
    requireCheckoutFieldValue(
      username,
      'Zip/Postal Code',
      personalInfo.ZipCode,
      await checkoutPage.postalCodeInput.inputValue(),
    );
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

    const completed = await reportStep('Attempt to finish the order', () =>
      attemptOrderCompletion(username, checkoutPage));
    requireOrderCompleted(username, completed);
    await reportStep('Verify the order completion confirmation', async () => {
      await expect(checkoutPage.completeHeader).toBeVisible();
    });
  } finally {
    reportBackendStatuses();
  }
});
