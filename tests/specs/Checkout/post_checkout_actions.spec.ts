import { readFile } from 'node:fs/promises';
import { PDFParse } from 'pdf-parse';
import { expect, test } from '../../fixtures/instantiator';
import { reportStep, watchBackendStatuses } from '../../fixtures/test-reporting';
import {
  attemptOrderCompletion,
  knownUserActionTimeout,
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

// Keeps each expected order item paired with its catalog price.
type OrderProduct = {
  name: string;
  priceCents: number;
};

// Formats integer cents as the currency text included in the PDF.
const formatCurrency = (cents: number) => `$${(cents / 100).toFixed(2)}`;

// Escapes product names and labels before using them to build regular expressions.
const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Reads a labeled dollar amount from the receipt text and returns it in cents.
function readPdfAmountCents(text: string, label: string): number {
  const amount = text.match(
    new RegExp(`${escapeRegExp(label)}\\s+\\$([\\d,]+\\.\\d{2})`),
  );

  if (!amount) {
    throw new Error(`The PDF is missing the ${label} amount.`);
  }

  return Math.round(Number(amount[1].replace(/,/g, '')) * 100);
}

// Checks checkout completion and validates the generated receipt's order data.
test('validates the generated order PDF after checkout', async ({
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
    await reportStep(`Log in as ${username}`, async () => {
      await loginPage.login(username, userData.passwords.valid);
      await loginPage.page.waitForURL(/inventory\.html/, { timeout: 15000 });
    });
    await reportStep('Verify the product catalog is loaded', () =>
      productSelectPage.waitForLoaded(15000));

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
    await reportStep('Enter checkout personal information', () =>
      checkoutPage.fillInformation({
        firstName: personalInfo.FirstName,
        lastName: personalInfo.LastName,
        postalCode: personalInfo.ZipCode,
      }));
    requireCheckoutFieldValue(
      username,
      'First Name',
      personalInfo.FirstName,
      await checkoutPage.firstNameInput.inputValue(),
    );
    requireCheckoutFieldValue(
      username,
      'Last Name',
      personalInfo.LastName,
      await checkoutPage.lastNameInput.inputValue(),
    );
    requireCheckoutFieldValue(
      username,
      'Zip/Postal Code',
      personalInfo.ZipCode,
      await checkoutPage.postalCodeInput.inputValue(),
    );
    await reportStep('Continue to the order overview', async () => {
      await checkoutPage.continueToOverview();
      await expect(checkoutPage.itemSubtotalLabel).toBeVisible();
    });
    const completed = await reportStep('Attempt to finish the order', () =>
      attemptOrderCompletion(username, checkoutPage));
    requireOrderCompleted(username, completed);
    await reportStep('Verify the order completion confirmation', async () => {
      await expect(checkoutPage.completeHeader).toBeVisible();
      await expect(checkoutPage.generatePdfButton).toBeVisible();
    });

    const receipt = await reportStep('Generate and read the PDF order receipt', async () => {
      const downloadPromise = checkoutPage.page.waitForEvent('download');
      await checkoutPage.generatePdfButton.click();
      const download = await downloadPromise;
      const filename = download.suggestedFilename();

      if (!/^swag-labs-order-\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}\.pdf$/i.test(filename)) {
        throw new Error(`Unexpected order PDF filename: ${filename}`);
      }

      const pdfPath = test.info().outputPath(filename);
      await download.saveAs(pdfPath);
      const pdfBuffer = await readFile(pdfPath);
      if (pdfBuffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
        throw new Error('The downloaded order receipt is not a valid PDF file.');
      }

      const parser = new PDFParse({ data: pdfBuffer });
      try {
        const parsedPdf = await parser.getText();
        return { pdfPath, text: parsedPdf.text.replace(/\s+/g, ' ').trim() };
      } finally {
        await parser.destroy();
      }
    });

    await test.info().attach('order-receipt.pdf', {
      path: receipt.pdfPath,
      contentType: 'application/pdf',
    });

    // Verify receipt items, paired prices, totals, order date, and shipping details.
    await reportStep('Validate the PDF order data', async () => {
      for (const product of orderProducts) {
        const itemPattern = new RegExp(
          `${escapeRegExp(product.name)}\\s+${escapeRegExp(formatCurrency(product.priceCents))}`,
        );
        expect(receipt.text).toMatch(itemPattern);
      }

      const expectedProductSum = orderProducts.reduce((sum, product) => sum + product.priceCents, 0);
      const pdfSubtotal = readPdfAmountCents(receipt.text, 'Item total');
      const pdfTax = readPdfAmountCents(receipt.text, 'Tax');
      const pdfOrderTotal = readPdfAmountCents(receipt.text, 'Total');
      expect(pdfSubtotal).toBe(expectedProductSum);
      expect(pdfOrderTotal).toBe(pdfSubtotal + pdfTax);

      const orderDate = receipt.text.match(
        /Order Date\s+([A-Z][a-z]+\s+\d{1,2},\s+\d{4}\s+at\s+\d{1,2}:\d{2}\s+[AP]M)/,
      );
      expect(orderDate).not.toBeNull();
      const parsedOrderDate = orderDate?.[1].replace(/\s+at\s+/, ' ');
      if (!parsedOrderDate || Number.isNaN(Date.parse(parsedOrderDate))) {
        throw new Error('The PDF order date is missing or invalid.');
      }

      expect(receipt.text).toContain(`${personalInfo.FirstName} ${personalInfo.LastName}`);
      expect(receipt.text).toContain(personalInfo.ZipCode);
      expect(receipt.text).toContain(
        'It has been dispatched, and will arrive just as fast as the pony can get there.',
      );
    });
  } finally {
    reportBackendStatuses();
  }
});
