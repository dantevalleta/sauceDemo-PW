import { expect, test } from '../../fixtures/instantiator';
import { reportStep, watchBackendStatuses } from '../../fixtures/test-reporting';
import userData from '../../Data/users.json';

// Confirms the performance account is denied when given an invalid password.
test('performance_glitch_user is denied with an invalid password', async ({ loginPage }) => {
  const username = 'performance_glitch_user';

  await reportStep('Open the SauceDemo login page', () => loginPage.goto());
  const reportBackendStatuses = watchBackendStatuses(loginPage.page);

  try {
    await reportStep(`Submit an invalid password for ${username}`, () =>
      loginPage.login(username, userData.passwords.invalid));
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
