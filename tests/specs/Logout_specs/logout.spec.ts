import { expect, test } from '../../fixtures/instantiator';
import { reportStep, watchBackendStatuses } from '../../fixtures/test-reporting';
import { selectRandomUnlockedUser } from '../../fixtures/user-selection';
import userData from '../../Data/users.json';

// Logs in with an unlocked user, logs out through the menu, and verifies the login page returns.
test('a randomly selected unlocked user logs out successfully', async ({
  loginPage,
  logOutPage,
}) => {
  const username = selectRandomUnlockedUser(userData.usernames);

  await reportStep('Open the SauceDemo login page', () => loginPage.goto());
  const reportBackendStatuses = watchBackendStatuses(loginPage.page);

  try {
    await reportStep(`Log in as ${username}`, () =>
      loginPage.login(username, userData.passwords.valid));
    await reportStep('Verify the inventory page is open', () =>
      loginPage.page.waitForURL(/inventory\.html/, { timeout: 15000 }));

    await reportStep('Open the menu and select Logout', () => logOutPage.logout());
    await reportStep('Verify logout returns to the login page', async () => {
      await expect(loginPage.page).toHaveURL('https://www.saucedemo.com/');
      await expect(loginPage.loginButton).toBeVisible();
    });
  } finally {
    reportBackendStatuses();
  }
});
