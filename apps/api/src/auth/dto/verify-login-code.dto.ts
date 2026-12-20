import { IsEmail, IsIn, IsOptional, Matches } from 'class-validator';
import { AUTH_MODES, type AuthMode } from './request-login-code.dto';

export class VerifyLoginCodeDto {
  @IsEmail()
  email!: string;

  @Matches(/^\d{6}$/, { message: 'Code must contain exactly 6 digits' })
  code!: string;

  @IsIn(AUTH_MODES)
  mode!: AuthMode;

  @IsOptional()
  @IsIn(['Health Check'])
  campaignEntryAsset?: 'Health Check';
}
