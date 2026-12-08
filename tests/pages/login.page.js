// Provides semantic controls and actions for the SauceDemo login page.
class LoginPage {
  // Binds login controls to the supplied Playwright page.
  constructor(page) {
    this.page = page;
    this.usernameInput = page.getByRole('textbox', { name: 'Username' });
    this.passwordInput = page.getByRole('textbox', { name: 'Password' });
    this.loginButton = page.getByRole('button', { name: 'Login' });
    this.errorMessage = page.getByText(/^Epic sadface:/);
  }

  // Navigates to the SauceDemo login page.
  async goto() {
    await this.page.goto('https://www.saucedemo.com/');
  }

  // Enters the credentials and submits the login form.
  async login(username, password) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }
}

module.exports = { LoginPage };
