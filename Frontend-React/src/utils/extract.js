function normalizeRoles(roles) {
  if (!roles) return [];
  if (Array.isArray(roles)) return roles.map(String);
  if (typeof roles === 'object') return Object.values(roles).map(String);
  return [String(roles)];
}

function resolvePrimaryRole(roles) {
  const normalized = normalizeRoles(roles).map((role) => role.toLowerCase());
  if (normalized.includes('admin')) return 'admin';
  if (normalized.includes('mentor')) return 'mentor';
  return normalized[0] || 'student';
}

export function parseAuthResponse(responseData) {
  const payload = responseData?.data ?? responseData ?? {};
  const user = payload.user ?? {};
  const roles = normalizeRoles(payload.roles);
  const token = payload.auth?.token ?? payload.token ?? null;

  return {
    token,
    user: {
      ...user,
      role: resolvePrimaryRole(roles),
      roles,
      profile: payload.profile ?? null,
      mentor_profile: payload.mentor_profile ?? null,
    },
  };
}

export function extractArray(responseData) {
  if (!responseData) return [];
  const body = responseData?.data?.data ?? responseData?.data;
  if (Array.isArray(body)) return body;
  if (body && Array.isArray(body.data)) return body.data;
  if (body && Array.isArray(body.items)) return body.items;
  if (body?.result?.recommendations && Array.isArray(body.result.recommendations)) return body.result.recommendations;
  return [];
}

export function extractObject(responseData) {
  if (!responseData) return {};
  const body = responseData?.data?.data ?? responseData?.data;
  if (body?.result && typeof body.result === 'object' && !Array.isArray(body.result)) return body.result;
  if (body && typeof body === 'object' && !Array.isArray(body)) return body;
  return {};
}

export function extractMeta(responseData) {
  if (!responseData) return {};
  const meta = responseData?.data?.meta ?? responseData?.meta;
  if (meta?.pagination) return meta.pagination;
  return meta || {};
}

export function extractPaginated(responseData) {
  const items = extractArray(responseData);
  const meta = extractMeta(responseData);
  return { items, meta };
}
