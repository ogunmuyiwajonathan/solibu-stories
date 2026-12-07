export interface AdminLoginResult {
  status: number;
  body: {
    error?: string;
    sessionToken?: string;
    email?: string;
  };
}

export declare function handleAdminLogin(input: {
  password: unknown;
  convexUrl?: string;
  adminPassword?: string;
  bridgeSecret?: string;
  ip?: string;
}): Promise<AdminLoginResult>;
