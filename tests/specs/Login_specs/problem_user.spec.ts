import { expect, test } from '../../fixtures/instantiator';
import { reportStep, watchBackendStatuses } from '../../fixtures/test-reporting';
import userData from '../../Data/users.json';

// Verifies the problem account can authenticate and reach the inventory.
test('problem_user logs in successfully', async ({ loginPage }) => {
  const username = 'problem_user';

  await reportStep('Open the SauceDemo login page', () => loginPage.goto());
  const reportBackendStatuses = watchBackendStatuses(loginPage.page);

  try {
    await reportStep(`Submit valid credentials for ${username}`, () =>
      loginPage.login(username, userData.passwords.valid));
    await reportStep('Verify successful login', () =>
      expect(loginPage.page).toHaveURL(/inventory\.html/));
  } finally {
    reportBackendStatuses();
  }
});
