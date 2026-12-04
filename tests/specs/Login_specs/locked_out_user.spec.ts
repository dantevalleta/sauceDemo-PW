import { expect, test } from '../../fixtures/instantiator';
import { reportStep, watchBackendStatuses } from '../../fixtures/test-reporting';
import userData from '../../Data/users.json';

// Confirms locked_out_user is denied with otherwise valid credentials.
test('locked_out_user is denied authentication', async ({ loginPage }) => {
  const username = userData.usernames[1];

  // Open the login page before submitting credentials.
  await reportStep('Open the SauceDemo login page', () => loginPage.goto());
  const reportBackendStatuses = watchBackendStatuses(loginPage.page);

  try {
    // Submit the valid password for the locked account.
    await reportStep(`Submit valid credentials for ${username}`, () =>
      loginPage.login(username, userData.passwords.valid));
    // Confirm authentication does not leave the login page.
    await reportStep('Verify login remains on the login page', () =>
      expect(loginPage.page).toHaveURL('https://www.saucedemo.com/'));
    // Confirm the page explains that the account is locked.
    await reportStep('Verify the account is reported as locked out', () =>
      expect(loginPage.errorMessage).toContainText('locked out'));
  } finally {
    reportBackendStatuses();
  }
});
