const { expect } = require('@playwright/test');

class ProductSelectPage {
  constructor(page) {
    this.page = page;
    this.productsHeading = page.getByText('Products', { exact: true });
    this.productDetailsButtons = page.getByRole('button', { name: /^View details for / });
    this.productDetailsTitle = page.locator('.inventory_details_name');
    this.sorter = page.getByRole('combobox', { name: 'Sort products' });
    this.cartButton = page.getByRole('button', { name: /^Cart,/i });
    this.cartBadge = page.getByText(/^\d+$/);
  }

  // Applies the catalog sort option by its accessible label.
  async sortBy(label) {
    await this.sorter.selectOption({ label });
  }

  // Returns catalog names in their displayed DOM order.
  async getProductNames() {
    await this.productDetailsButtons.first().waitFor({ state: 'visible' });
    return (await this.productDetailsButtons.allTextContents())
      .map((name) => name.trim())
      .filter(Boolean);
  }

  // Returns catalog prices in their displayed DOM order.
  async getProductPrices() {
    const priceLabels = this.page.getByText(/^\$\d+(?:\.\d{1,2})?$/);
    await priceLabels.first().waitFor({ state: 'visible' });
    const prices = await priceLabels.allTextContents();
    return prices.map((price) => Number(price.trim().replace(/^\$/, '')));
  }

  // Returns the name of a randomly chosen loaded catalog product.
  async getRandomProductName(excludedProductNames = []) {
    await this.productDetailsButtons.first().waitFor({ state: 'visible' });
    const productNames = (await this.productDetailsButtons.allTextContents())
      .map((name) => name.trim())
      .filter((name) => name && !excludedProductNames.includes(name));

    if (productNames.length === 0) {
      throw new Error('No unselected products are available to add to the cart.');
    }

    return productNames[Math.floor(Math.random() * productNames.length)];
  }

  // Opens the PDP for the requested product and waits for its content.
  async openProductDetails(productName) {
    const productDetailsButton = this.page
      .getByRole('button', { name: `View details for ${productName}` })
      .first();
    await productDetailsButton.click();
    await this.page.waitForURL(/inventory-item\.html/);
    await this.page.getByRole('button', { name: 'Back to products' }).waitFor({ state: 'visible' });
    await this.productDetailsTitle.waitFor({ state: 'visible' });
  }

  // Adds the currently displayed PDP product to the cart.
  async addProductToCartFromDetails() {
    await this.page.getByRole('button', { name: 'Add to cart' }).click();
    await this.page.getByRole('button', { name: 'Remove' }).waitFor({ state: 'visible' });
  }

  // Adds the requested inventory product directly without opening its PDP.
  async addProductToCartFromInventory(productName) {
    const productNames = await this.getProductNames();
    const productIndex = productNames.indexOf(productName);

    if (productIndex === -1) {
      throw new Error(`Product "${productName}" is not visible in the inventory.`);
    }

    const actionButtons = this.page.getByRole('button', { name: /^(Add to cart|Remove)$/ });
    const actionButton = actionButtons.nth(productIndex);
    const currentLabel = (await actionButton.innerText()).trim();

    if (currentLabel !== 'Add to cart') {
      throw new Error(`Product "${productName}" cannot be added from its current state.`);
    }

    await actionButton.click();
    await expect(actionButton).toHaveText('Remove');
  }

  // Returns to the inventory after interacting with a product.
  async returnToProducts() {
    await this.page.getByRole('button', { name: 'Back to products' }).click();
    await this.page.waitForURL(/inventory\.html/);
    await this.productsHeading.waitFor({ state: 'visible' });
  }

  async selectProduct(productName) {
    await this.openProductDetails(productName);
    await this.addProductToCartFromDetails();
    await this.returnToProducts();
  }

  // Selects a random loaded product, adds it to the cart, and returns its name.
  async selectRandomProduct() {
    const productName = await this.getRandomProductName();
    await this.selectProduct(productName);
    return productName;
  }

  // Returns a semantic text locator for the requested product.
  getProductTitle(productName) {
    return this.page.getByText(productName, { exact: true });
  }

  async openCart() {
    await this.cartButton.click();
  }

  // Returns the cart's semantic Remove buttons.
  getCartRemoveButtons() {
    return this.page.getByRole('button', { name: 'Remove', exact: true });
  }

  // Removes the first item currently shown in the cart.
  async removeFirstCartItem() {
    await this.getCartRemoveButtons().first().click();
  }

  // Returns the semantic text locator for a product shown in the cart.
  getCartProduct(productName) {
    return this.page.getByText(productName, { exact: true });
  }
}

module.exports = { ProductSelectPage };
