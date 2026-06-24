export const AUTHORIZED_USERNAME = 'Laguna';
export const AUTHORIZED_PASSWORD = 'admin';

function normalize(value) {
  return String(value || '').trim().toLowerCase();
}

export function isAuthorizedCredentials(username, password) {
  return (
    normalize(username) === normalize(AUTHORIZED_USERNAME) &&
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

  return candidates.some((value) => normalize(value) === normalize(AUTHORIZED_USERNAME));
}
