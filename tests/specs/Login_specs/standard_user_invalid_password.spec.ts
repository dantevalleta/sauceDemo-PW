import { expect, test } from '../../fixtures/instantiator';
import { reportStep, watchBackendStatuses } from '../../fixtures/test-reporting';
import userData from '../../Data/users.json';

// Confirms standard_user is rejected with an invalid password.
test('standard_user is denied with an invalid password', async ({ loginPage }) => {
  const username = userData.usernames[0];

  // Open the login page before submitting credentials.
  await reportStep('Open the SauceDemo login page', () => loginPage.goto());
  const reportBackendStatuses = watchBackendStatuses(loginPage.page);

  try {
    // Submit an invalid password for the standard account.
    await reportStep(`Submit an invalid password for ${username}`, () =>
      loginPage.login(username, userData.passwords.invalid));
    // Capture and assert the error shown for invalid credentials.
    await reportStep('Verify and log the invalid-credentials message', async () => {
      const errorMessage = await loginPage.errorMessage.innerText();
      console.info(`[LOGIN ERROR] ${errorMessage}`);
      expect(errorMessage).toContain(
        'Username and password do not match any user in this service',
      );
    });
  } finally {
    reportBackendStatuses();
  }
});
