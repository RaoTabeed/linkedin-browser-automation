export const POSTS_PER_WEEK =
  25;

export const ACCOUNT_LIMITS =
  [
    5,
    5,
    5,
    5,
    5
  ];
export const ACCOUNT_LOGIN_READY =
  [
    false,
    false,
    false,
    false,
    false
  ];
export const LINKEDIN_PROFILE =
  "./profiles/linkedin";

export const LINKEDIN_AUTO_SCHEDULE =
  true;

export const LINKEDIN_DRY_RUN =
  false;
export const TOTAL_ACCOUNT_LIMIT =
  ACCOUNT_LIMITS.reduce(
    (
      total,
      limit
    ) =>
      total + limit,
    0
  );
