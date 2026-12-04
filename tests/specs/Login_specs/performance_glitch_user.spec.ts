import { expect, test } from '../../fixtures/instantiator';
import { reportStep, watchBackendStatuses } from '../../fixtures/test-reporting';
import userData from '../../Data/users.json';

// Measures and reports performance_glitch_user login duration.
test('performance_glitch_user logs in and reports duration', async ({ loginPage }) => {
  const username = userData.usernames[3];

  // Open the login page before submitting credentials.
  await reportStep('Open the SauceDemo login page', () => loginPage.goto());
  const reportBackendStatuses = watchBackendStatuses(loginPage.page);
  const startedAt = Date.now();

  try {
    // Submit the shared valid password for this account.
    await reportStep(`Submit valid credentials for ${username}`, () =>
      loginPage.login(username, userData.passwords.valid));
    // Confirm authentication reaches the product inventory.
    await reportStep('Verify successful login', () =>
      expect(loginPage.page).toHaveURL(/inventory\.html/));
    // Record the elapsed login time in the test report.
    await reportStep('Report measured login duration', async () => {
      const message = `Measured login time for ${username}: ${Date.now() - startedAt} ms`;
      console.info(message);
      test.info().annotations.push({ type: 'login-duration', description: message });
    });
  } finally {
    reportBackendStatuses();
  }
});
