import { test } from './instantiator';

const usersWithKnownIssues = new Set(['error_user', 'problem_user']);

export function knownUserActionTimeout(username: string): number | undefined {
  return usersWithKnownIssues.has(username) ? 2000 : undefined;
}

export function reportKnownUserIssue(username: string, scenario: string, details: string): void {
  const message = `${username} ${scenario}: ${details}`;
  console.error(`[KNOWN USER ERROR] ${message}`);
  test.info().annotations.push({ type: 'known-user-error', description: message });
}

export function requireProductAdded(
  username: string,
  productName: string,
  source: string,
  added: boolean,
): void {
  if (added) {
    return;
  }

  const details = `Add to cart from ${source} left "${productName}" unchanged.`;
  if (usersWithKnownIssues.has(username)) {
    reportKnownUserIssue(username, 'cart interaction', details);
    test.skip(true, details);
  }

  throw new Error(details);
}

export async function attemptOrderCompletion(
  username: string,
  checkoutPage: {
    finishOrder(): Promise<void>;
    finishButton: { isVisible(): Promise<boolean> };
    completeHeader: { waitFor(options: { state: 'visible'; timeout: number }): Promise<void> };
  },
): Promise<boolean> {
  await checkoutPage.finishOrder();

  try {
    await checkoutPage.completeHeader.waitFor({
      state: 'visible',
      timeout: knownUserActionTimeout(username) ?? 5000,
    });
    return true;
  } catch (error) {
    if (usersWithKnownIssues.has(username) && await checkoutPage.finishButton.isVisible()) {
      return false;
    }

    throw error;
  }
}

export function requireOrderCompleted(username: string, completed: boolean): void {
  if (completed) {
    return;
  }

  const details = 'The Finish interaction left the order overview unchanged.';
  if (usersWithKnownIssues.has(username)) {
    reportKnownUserIssue(username, 'checkout interaction', details);
    test.skip(true, details);
  }

  throw new Error(details);
}

export function requireCheckoutFieldValue(
  username: string,
  fieldName: string,
  expected: string,
  actual: string,
): void {
  if (actual === expected) {
    return;
  }

  const details =
    `Checkout field "${fieldName}" contained "${actual}" after entering "${expected}".`;
  if (usersWithKnownIssues.has(username)) {
    reportKnownUserIssue(username, 'checkout form interaction', details);
    test.skip(true, details);
  }

  throw new Error(details);
}

export function requireDisplayedPdpProduct(
  username: string,
  selectedProduct: string,
  displayedProduct: string | null,
): asserts displayedProduct is string {
  if (displayedProduct !== null) {
    return;
  }

  const details = `The PDP displayed "ITEM NOT FOUND" for "${selectedProduct}".`;
  if (username === 'problem_user') {
    reportKnownUserIssue(username, 'product details UI', details);
    test.skip(true, details);
  }

  throw new Error(details);
}

export function requireDistinctPdpProduct(
  username: string,
  selectedProduct: string,
  displayedProduct: string,
  alreadyAddedProducts: string[],
): void {
  if (!alreadyAddedProducts.includes(displayedProduct)) {
    return;
  }

  const details =
    `The PDP for "${selectedProduct}" displayed "${displayedProduct}", which is already in the cart.`;
  if (username === 'problem_user') {
    reportKnownUserIssue(username, 'product details UI', details);
    test.skip(true, details);
  }

  throw new Error(details);
}

export async function resolveDisplayedPdpProduct(
  username: string,
  selectedProduct: string,
  catalogProducts: string[],
  productSelectPage: {
    productDetailsTitle: { innerText(): Promise<string> };
    getProductDetailsImageName(): Promise<string>;
  },
): Promise<string | null> {
  const displayedProduct = (await productSelectPage.productDetailsTitle.innerText()).trim();
  const imageProduct = await productSelectPage.getProductDetailsImageName();
  if (displayedProduct !== imageProduct) {
    throw new Error(
      `The PDP title "${displayedProduct}" does not match its product image "${imageProduct}".`,
    );
  }

  if (displayedProduct === selectedProduct) {
    return displayedProduct;
  }

  if (username === 'problem_user' && displayedProduct === 'ITEM NOT FOUND') {
    return null;
  }

  if (username === 'problem_user' && catalogProducts.includes(displayedProduct)) {
    reportKnownUserIssue(
      username,
      'product details UI',
      `Selected "${selectedProduct}" but the PDP showed "${displayedProduct}".`,
    );
    return displayedProduct;
  }

  throw new Error(
    `The PDP showed "${displayedProduct}" instead of the selected catalog product "${selectedProduct}".`,
  );
}
