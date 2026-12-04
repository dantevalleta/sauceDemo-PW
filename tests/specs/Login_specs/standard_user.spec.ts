import { expect, test } from '../../fixtures/instantiator';
import { reportStep, watchBackendStatuses } from '../../fixtures/test-reporting';
import userData from '../../Data/users.json';

// Verifies standard_user can log in with the shared valid password.
test('standard_user logs in successfully', async ({ loginPage }) => {
  const username = userData.usernames[0];

  // Open the login page before submitting credentials.
  await reportStep('Open the SauceDemo login page', () => loginPage.goto());
  const reportBackendStatuses = watchBackendStatuses(loginPage.page);

  try {
    // Submit the shared valid password for this account.
    await reportStep(`Submit valid credentials for ${username}`, () =>
      loginPage.login(username, userData.passwords.valid));
    // Confirm authentication reaches the product inventory.
    await reportStep('Verify successful login', () =>
      expect(loginPage.page).toHaveURL(/inventory\.html/));
  } finally {
    reportBackendStatuses();
  }
});
