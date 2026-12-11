/** Every in-app URL, so links and redirects can't drift from the route tree. */
export const routes = {
  home: "/",
  login: "/login",
  dashboard: "/dashboard",
  contracts: "/contracts",
  newContract: "/contracts/new",
  ads: "/ads",
  settings: "/settings",
  signOut: "/auth/signout",
  authCallback: "/auth/callback",
  adDetail: (id: string): string => `/ads/${id}`,
  renewal: (termId: string): string => `/renewals/${termId}`,
  contractReview: (contractId: string): string => `/contracts/${contractId}/review`,
  creatorScan: (id: string): string => `/scans/${id}`,
  exposure: "/exposure",
  contractsWithError: (message: string): string => `/contracts?error=${encodeURIComponent(message)}`,
} as const;

/** Where a user lands after signing in when no safe `next` path was given. */
export const DEFAULT_SIGNED_IN_ROUTE = routes.dashboard;
