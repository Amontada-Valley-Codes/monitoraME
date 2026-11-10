import { z } from 'zod';

export const LoginRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export type LoginRequestDto = z.infer<typeof LoginRequestSchema>;

export const SessionTokensSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
});

export type SessionTokensDto = z.infer<typeof SessionTokensSchema>;

export type RefreshRequestDto = {
  refreshToken: string;
};

export type AccountMeDto = {
  name: string;
  email: string;
};
