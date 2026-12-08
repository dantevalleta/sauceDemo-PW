// Provides semantic controls and checkout calculations for the order flow.
class CheckoutPage {
  // Binds checkout controls to the supplied Playwright page.
  constructor(page) {
    this.page = page;
    this.checkoutButton = page.getByRole('button', { name: 'Checkout' });
    this.firstNameInput = page.getByRole('textbox', { name: 'First Name' });
    this.lastNameInput = page.getByRole('textbox', { name: 'Last Name' });
    this.postalCodeInput = page.getByRole('textbox', { name: 'Zip/Postal Code' });
    this.validationMessage = page.getByText(/^Error:/);
    this.continueButton = page.getByRole('button', { name: 'Continue' });
    this.finishButton = page.getByRole('button', { name: 'Finish' });
    this.completeHeader = page.getByText('Thank you for your order!', { exact: true });
    this.generatePdfButton = page.getByRole('button', { name: 'Generate PDF order' });
    this.itemSubtotalLabel = page.getByText(/^Item total:/);
    this.taxLabel = page.getByText(/^Tax:/);
    this.orderTotalLabel = page.getByText(/^Total:/);
  }

  // Opens the checkout information form from the cart.
  async startCheckout() {
    await this.checkoutButton.click();
  }

  // Enters the customer's name and postal code in the checkout form.
  async fillInformation({ firstName, lastName, postalCode }) {
    await this.firstNameInput.fill(firstName);
    await this.lastNameInput.fill(lastName);
    await this.postalCodeInput.fill(postalCode);
  }

  // Submits checkout information to open the order overview.
  async continueToOverview() {
    await this.continueButton.click();
  }

  // Submits the order from the overview.
  async finishOrder() {
    await this.finishButton.click();
  }

  // Reads displayed item prices and converts them to integer cents.
  async getOverviewItemPricesCents() {
    const priceTexts = await this.page.getByText(/^\$\d+\.\d{2}$/).allTextContents();
    return priceTexts.map((price) => this.parseCents(price));
  }

  // Reads the item subtotal from the checkout summary.
  async getItemSubtotalCents() {
    return this.getLabelAmountCents(this.itemSubtotalLabel);
  }

  // Reads the tax amount from the checkout summary.
  async getTaxCents() {
    return this.getLabelAmountCents(this.taxLabel);
  }

  // Reads the final order total from the checkout summary.
  async getOrderTotalCents() {
    return this.getLabelAmountCents(this.orderTotalLabel);
  }

  // Parses one summary label, returning null if it is missing or ambiguous.
  async getLabelAmountCents(label) {
    if (await label.count() !== 1) {
      return null;
    }

    return this.parseCents(await label.innerText());
  }

  // Converts a dollar amount in display text to integer cents.
  parseCents(text) {
    const amount = text.match(/\$([\d,]+\.\d{2})/);
    return amount ? Math.round(Number(amount[1].replace(/,/g, '')) * 100) : null;
  }
}

module.exports = { CheckoutPage };
