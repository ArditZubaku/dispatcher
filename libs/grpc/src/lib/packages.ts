export const PACKAGES = {
  Auth: 'auth',
  Products: 'products',
} as const;

export type Package = (typeof PACKAGES)[keyof typeof PACKAGES];
