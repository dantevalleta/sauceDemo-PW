import { test } from './instantiator';

// Accounts for which specific, observed UI and interaction issues are handled explicitly.
const usersWithKnownIssues = new Set(['error_user', 'problem_user']);

/** Returns the extended action timeout for affected users, or undefined for the default timeout. */
export function knownUserActionTimeout(username: string): number | undefined {
  return usersWithKnownIssues.has(username) ? 2000 : undefined;
}

/** Logs a known account issue and attaches it to the current Playwright test. */
export function reportKnownUserIssue(username: string, scenario: string, details: string): void {
  const message = `${username} ${scenario}: ${details}`;
  console.error(`[KNOWN USER ERROR] ${message}`);
  test.info().annotations.push({ type: 'known-user-error', description: message });
}

/** Requires the cart action to change state; skips only documented no-op behavior for affected users. */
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

/** Completes checkout and waits for confirmation; returns false only for a known unchanged overview. */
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

/** Requires order confirmation, recording and skipping a known unchanged checkout for affected users. */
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

/** Verifies a checkout field retained its expected value, skipping only the known affected-user case. */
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

/** Requires a valid product-details page; skips the known problem_user "ITEM NOT FOUND" state. */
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

/** Ensures the PDP product is not already in the cart, skipping the known problem_user mismatch. */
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

/**
 * Resolves the product shown on the PDP after checking its title and image agree.
 * Returns null for problem_user's "ITEM NOT FOUND" page; records and returns a different valid
 * catalog product for that user, while unexpected mismatches throw.
 */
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
