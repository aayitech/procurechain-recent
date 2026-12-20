import { IsEmail, IsIn } from 'class-validator';

export const AUTH_MODES = ['LOGIN', 'SIGNUP', 'HEALTH_CHECK'] as const;
export type AuthMode = typeof AUTH_MODES[number];

export class RequestLoginCodeDto {
  @IsEmail()
  email!: string;

  @IsIn(AUTH_MODES)
  mode!: AuthMode;
}
