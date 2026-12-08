// Provides the menu controls and logout action for the inventory page.
class LogOutPage {
  // Binds menu and logout controls to the supplied Playwright page.
  constructor(page) {
    this.menuButton = page.getByRole('button', { name: 'Open Menu' });
    this.logoutButton = page.getByRole('button', { name: 'Logout' });
  }

  // Opens the menu and selects Logout.
  async logout() {
    await this.menuButton.click();
    await this.logoutButton.click();
  }
}

module.exports = { LogOutPage };
