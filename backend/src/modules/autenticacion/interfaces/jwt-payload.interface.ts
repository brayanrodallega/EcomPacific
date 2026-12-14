export interface JwtPayload {
  sub: number;
  email: string;
  rol: string;
  nombre?: string;
  type?: 'access' | 'refresh';
  jti?: string;
  iat?: number;
  exp?: number;
}

export interface ParTokens {
  accessToken: string;
  refreshToken: string;
}
