export function selectRandomUnlockedUser(usernames: readonly string[]): string {
  const unlockedUsers = usernames.filter((username) => username !== 'locked_out_user');

  if (unlockedUsers.length === 0) {
    throw new Error('No unlocked users are available in the test data.');
  }

  const username = unlockedUsers[Math.floor(Math.random() * unlockedUsers.length)];
  if (!username) {
    throw new Error('Failed to select an unlocked user from the test data.');
  }

  console.info(`[USER] Selected account for this run: ${username}`);
  return username;
}
