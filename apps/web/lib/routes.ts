/** Every in-app URL, so links and redirects can't drift from the route tree. */
export const routes = {
  home: "/",
  login: "/login",
  dashboard: "/dashboard",
  contracts: "/contracts",
  newContract: "/contracts/new",
  signOut: "/auth/signout",
  authCallback: "/auth/callback",
  contractReview: (contractId: string): string => `/contracts/${contractId}/review`,
  contractsWithError: (message: string): string => `/contracts?error=${encodeURIComponent(message)}`,
} as const;

/** Where a user lands after signing in when no safe `next` path was given. */
export const DEFAULT_SIGNED_IN_ROUTE = routes.dashboard;
