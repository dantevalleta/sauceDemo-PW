const { expect } = require('@playwright/test');

// Provides semantic catalog, product-details, and cart interactions for a page.
class ProductSelectPage {
  // Binds catalog, PDP, and cart locators to the supplied Playwright page.
  constructor(page) {
    this.page = page;
    this.productsHeading = page.getByText('Products', { exact: true });
    this.productDetailsButtons = page.getByRole('button', { name: /^View details for / });
    this.productDetailsTitle = page.locator('.inventory_details_name');
    this.productDetailsImage = page.locator('.inventory_details_img');
    this.sorter = page.getByRole('combobox', { name: 'Sort products' });
    this.cartButton = page.getByRole('button', { name: /^Cart,/i });
    this.cartBadge = page.getByText(/^\d+$/);
  }

  // Applies the catalog sort option by its accessible label.
  async sortBy(label) {
    await this.sorter.selectOption({ label });
  }

  // Waits for the inventory URL, catalog heading, and first product control.
  async waitForLoaded(timeout = 15000) {
    await this.page.waitForURL(/inventory\.html/, { timeout });
    await this.productsHeading.waitFor({ state: 'visible', timeout });
    await this.productDetailsButtons.first().waitFor({ state: 'visible', timeout });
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

  // Reads the product image's accessible name and fails if it is missing.
  async getProductDetailsImageName() {
    await this.productDetailsImage.waitFor({ state: 'visible' });
    const imageName = await this.productDetailsImage.getAttribute('alt');
    if (!imageName) {
      throw new Error('The PDP product image is missing its accessible name.');
    }

    return imageName.trim();
  }

  // Adds the currently displayed PDP product to the cart.
  async addProductToCartFromDetails(timeout = 30000) {
    const addButton = this.page.getByRole('button', { name: 'Add to cart', exact: true });
    if (!(await addButton.isVisible())) {
      throw new Error('The PDP does not expose an Add to cart button.');
    }

    await addButton.click();

    try {
      await this.page.getByRole('button', { name: 'Remove', exact: true }).waitFor({
        state: 'visible',
        timeout,
      });
      return true;
    } catch (error) {
      if (await addButton.isVisible()) {
        return false;
      }

      throw error;
    }
  }

  // Adds the requested inventory product directly without opening its PDP.
  async addProductToCartFromInventory(productName, timeout = 5000) {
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

    try {
      await expect(actionButton).toHaveText('Remove', { timeout });
      return true;
    } catch (error) {
      if ((await actionButton.innerText()).trim() === 'Add to cart') {
        return false;
      }

      throw error;
    }
  }

  // Returns to the inventory after interacting with a product.
  async returnToProducts() {
    await this.page.getByRole('button', { name: 'Back to products' }).click();
    await this.page.waitForURL(/inventory\.html/);
    await this.productsHeading.waitFor({ state: 'visible' });
  }

  // Opens the product, adds it from the PDP, then returns to the catalog.
  async selectProduct(productName) {
    await this.openProductDetails(productName);
    const added = await this.addProductToCartFromDetails();
    if (!added) {
      throw new Error(`Product "${productName}" remained unavailable after the add-to-cart action.`);
    }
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

  // Opens the shopping cart.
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
