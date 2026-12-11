/** Path builders, so feature code never writes a raw URL string. */
export const endpoints = {
  health: () => '/health',
} as const;
