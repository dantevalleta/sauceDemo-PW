import { expect, test } from '../../fixtures/instantiator';
import { reportStep, watchBackendStatuses } from '../../fixtures/test-reporting';
import userData from '../../Data/users.json';

// Verifies valid standard-user credentials open the product inventory.
test('standard_user logs in successfully', async ({ loginPage }) => {
  const username = 'standard_user';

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
