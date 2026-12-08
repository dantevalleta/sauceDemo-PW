import { expect, test } from '../../fixtures/instantiator';
import { reportStep, watchBackendStatuses } from '../../fixtures/test-reporting';
import userData from '../../Data/users.json';

// Verifies the performance account login and records its elapsed duration.
test('performance_glitch_user logs in and reports duration', async ({ loginPage }) => {
  const username = 'performance_glitch_user';

  await reportStep('Open the SauceDemo login page', () => loginPage.goto());
  const reportBackendStatuses = watchBackendStatuses(loginPage.page);
  const startedAt = Date.now();

  try {
    await reportStep(`Submit valid credentials for ${username}`, () =>
      loginPage.login(username, userData.passwords.valid));
    await reportStep('Verify successful login', () =>
      expect(loginPage.page).toHaveURL(/inventory\.html/));
    await reportStep('Report measured login duration', async () => {
      const message = `Measured login time for ${username}: ${Date.now() - startedAt} ms`;
      console.info(message);
      test.info().annotations.push({ type: 'login-duration', description: message });
    });
  } finally {
    reportBackendStatuses();
  }
});
