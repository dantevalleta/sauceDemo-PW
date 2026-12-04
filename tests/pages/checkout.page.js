class CheckoutPage {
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

  async startCheckout() {
    await this.checkoutButton.click();
  }

  async fillInformation({ firstName, lastName, postalCode }) {
    await this.firstNameInput.fill(firstName);
    await this.lastNameInput.fill(lastName);
    await this.postalCodeInput.fill(postalCode);
  }

  async continueToOverview() {
    await this.continueButton.click();
  }

  async finishOrder() {
    await this.finishButton.click();
  }

  async getOverviewItemPricesCents() {
    const priceTexts = await this.page.getByText(/^\$\d+\.\d{2}$/).allTextContents();
    return priceTexts.map((price) => this.parseCents(price));
  }

  async getItemSubtotalCents() {
    return this.getLabelAmountCents(this.itemSubtotalLabel);
  }

  async getTaxCents() {
    return this.getLabelAmountCents(this.taxLabel);
  }

  async getOrderTotalCents() {
    return this.getLabelAmountCents(this.orderTotalLabel);
  }

  async getLabelAmountCents(label) {
    if (await label.count() !== 1) {
      return null;
    }

    return this.parseCents(await label.innerText());
  }

  parseCents(text) {
    const amount = text.match(/\$([\d,]+\.\d{2})/);
    return amount ? Math.round(Number(amount[1].replace(/,/g, '')) * 100) : null;
  }
}

module.exports = { CheckoutPage };
