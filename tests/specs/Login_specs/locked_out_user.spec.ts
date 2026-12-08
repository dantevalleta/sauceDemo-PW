import { expect, test } from '../../fixtures/instantiator';
import { reportStep, watchBackendStatuses } from '../../fixtures/test-reporting';
import userData from '../../Data/users.json';

// Confirms the locked account remains on the login page and receives a lockout error.
test('locked_out_user is denied authentication', async ({ loginPage }) => {
  const username = 'locked_out_user';

  await reportStep('Open the SauceDemo login page', () => loginPage.goto());
  const reportBackendStatuses = watchBackendStatuses(loginPage.page);

  try {
    await reportStep(`Submit valid credentials for ${username}`, () =>
      loginPage.login(username, userData.passwords.valid));
    await reportStep('Verify login remains on the login page', () =>
      expect(loginPage.page).toHaveURL('https://www.saucedemo.com/'));
    await reportStep('Verify the account is reported as locked out', () =>
      expect(loginPage.errorMessage).toContainText('locked out'));
  } finally {
    reportBackendStatuses();
  }
});
