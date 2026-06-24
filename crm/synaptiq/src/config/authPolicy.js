export const AUTHORIZED_USERNAME = 'Reservity';
export const AUTHORIZED_USERNAME_ALIASES = ['Reservity', 'SynaptiQ'];
export const AUTHORIZED_PASSWORD = 'admin';

function normalize(value) {
  return String(value || '').trim().toLowerCase();
}

export function isAuthorizedCredentials(username, password) {
  return (
    AUTHORIZED_USERNAME_ALIASES.some((alias) => normalize(username) === normalize(alias)) &&
    String(password || '') === AUTHORIZED_PASSWORD
  );
}

export function isAuthorizedUser(user) {
  if (!user || typeof user !== 'object') return false;

  const candidates = [
    user.username,
    user.user,
    user.name,
    user.display_name,
    user.sub,
    user.email
  ].filter((value) => typeof value === 'string' && value.trim().length > 0);

  if (candidates.length === 0) return false;

  return candidates.some((value) =>
    AUTHORIZED_USERNAME_ALIASES.some((alias) => normalize(value) === normalize(alias))
  );
}
