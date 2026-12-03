export type UserProfile = {
  displayName: string;
  avatarUrl: string | null;
};

const HTTP_URL = /^https?:\/\//i;

/** WH `fullname` / `photo` → header profile. Non-http photo is dropped. */
export function profileFromWh(input: {
  username: string;
  fullname?: unknown;
  photo?: unknown;
}): UserProfile {
  const fullname = typeof input.fullname === 'string' ? input.fullname.trim() : '';
  const photo = typeof input.photo === 'string' ? input.photo.trim() : '';
  return {
    displayName: fullname || input.username,
    avatarUrl: HTTP_URL.test(photo) ? photo : null,
  };
}

export function profileFromUsername(username: string): UserProfile {
  return { displayName: username, avatarUrl: null };
}

export function readProfileClaim(payload: object, username: string): UserProfile {
  const claims = payload as Record<string, unknown>;
  const name = typeof claims.displayName === 'string' ? claims.displayName.trim() : '';
  const photo = typeof claims.avatarUrl === 'string' ? claims.avatarUrl.trim() : '';
  return {
    displayName: name || username,
    avatarUrl: HTTP_URL.test(photo) ? photo : null,
  };
}
