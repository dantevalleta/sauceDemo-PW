/** Selects and logs an unlocked account, honoring SAUCEDEMO_TEST_USER when it is configured. */
export function selectRandomUnlockedUser(usernames: readonly string[]): string {
  const unlockedUsers = usernames.filter((username) => username !== 'locked_out_user');

  if (unlockedUsers.length === 0) {
    throw new Error('No unlocked users are available in the test data.');
  }

  const requestedUser = process.env.SAUCEDEMO_TEST_USER;
  if (requestedUser && !unlockedUsers.includes(requestedUser)) {
    throw new Error(
      `SAUCEDEMO_TEST_USER "${requestedUser}" is not an available unlocked test user.`,
    );
  }

  const username =
    requestedUser ?? unlockedUsers[Math.floor(Math.random() * unlockedUsers.length)];
  if (!username) {
    throw new Error('Failed to select an unlocked user from the test data.');
  }

  console.info(`[USER] Selected account for this run: ${username}`);
  return username;
}
