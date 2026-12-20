import { ConflictException, HttpException, HttpStatus, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { createHmac, randomInt, timingSafeEqual } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { AuthEmailService } from './auth-email.service';
import { RequestLoginCodeDto, type AuthMode } from './dto/request-login-code.dto';
import { VerifyLoginCodeDto } from './dto/verify-login-code.dto';
import { CompleteOnboardingDto } from './dto/complete-onboarding.dto';
import { GhlProfile, GhlTrackingService } from '../ghl-track/ghl-tracking.service';

const CODE_TTL_MINUTES = 10;
const CODE_RESEND_COOLDOWN_MS = 60_000;
const MAX_CODE_ATTEMPTS = 5;

export interface AuthResult {
  accessToken: string;
  user: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
    company: string | null;
    phone: string | null;
    country: string | null;
    industry: string | null;
    jobTitle: string | null;
    newsletterOptIn: boolean;
    role: string;
    onboardingCompletedAt: Date | null;
    marketProfile: {
      regionCity: string | null;
      currency: string | null;
      procurementCategories: string[];
      commodities: string[];
      purchaseMix: string | null;
      sourcingCountries: string[];
      tradeLanes: string[];
      procurementChallenges: string[];
    } | null;
  };
}

export interface LoginCodeRequestedResult {
  message: string;
  expiresInSeconds: number;
  developmentCode?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly email: AuthEmailService,
    private readonly ghlTracking: GhlTrackingService,
  ) {}

  async requestLoginCode(dto: RequestLoginCodeDto): Promise<LoginCodeRequestedResult> {
    const email = this.normalizeEmail(dto.email);
    await this.assertAccountMode(email, dto.mode);
    const now = new Date();
    const previous = await this.prisma.passwordlessLoginCode.findUnique({ where: { email } });

    if (previous && now.getTime() - previous.createdAt.getTime() < CODE_RESEND_COOLDOWN_MS) {
      throw new HttpException('Please wait one minute before requesting another code', HttpStatus.TOO_MANY_REQUESTS);
    }

    const code = String(randomInt(100_000, 1_000_000));
    const codeHash = this.hashCode(email, code);
    const expiresAt = new Date(now.getTime() + CODE_TTL_MINUTES * 60_000);

    await this.prisma.passwordlessLoginCode.upsert({
      where: { email },
      update: { codeHash, expiresAt, attempts: 0, consumedAt: null, createdAt: now },
      create: { email, codeHash, expiresAt },
    });

    let delivered: boolean;
    try {
      delivered = await this.email.sendLoginCode(email, code);
    } catch (error) {
      await this.prisma.passwordlessLoginCode.deleteMany({ where: { email, codeHash } });
      throw error;
    }

    return {
      message: 'A verification code has been sent to your email address',
      expiresInSeconds: CODE_TTL_MINUTES * 60,
      ...(!delivered && this.config.get<string>('NODE_ENV') !== 'production' ? { developmentCode: code } : {}),
    };
  }

  async verifyLoginCode(dto: VerifyLoginCodeDto): Promise<AuthResult> {
    const email = this.normalizeEmail(dto.email);
    await this.assertAccountMode(email, dto.mode);
    const record = await this.prisma.passwordlessLoginCode.findUnique({ where: { email } });
    const now = new Date();

    if (!record || record.consumedAt || record.expiresAt <= now || record.attempts >= MAX_CODE_ATTEMPTS) {
      throw new UnauthorizedException('The verification code is invalid or has expired');
    }

    const suppliedHash = this.hashCode(email, dto.code);
    const matches = timingSafeEqual(Buffer.from(record.codeHash, 'hex'), Buffer.from(suppliedHash, 'hex'));

    if (!matches) {
      await this.prisma.passwordlessLoginCode.update({
        where: { id: record.id },
        data: { attempts: { increment: 1 } },
      });
      throw new UnauthorizedException('The verification code is invalid or has expired');
    }

    const { user, created } = await this.prisma.$transaction(async (transaction) => {
      const consumed = await transaction.passwordlessLoginCode.deleteMany({
        where: { id: record.id, codeHash: record.codeHash, consumedAt: null, expiresAt: { gt: now } },
      });
      if (consumed.count !== 1) {
        throw new UnauthorizedException('The verification code is invalid or has expired');
      }

      const existing = await transaction.user.findFirst({
        where: { email: { equals: email, mode: 'insensitive' } },
      });

      // Health Check accepts both first-time and returning Hub users. Resolve
      // the account only after proving email ownership and consuming the code.
      if (existing) {
        if (dto.mode === 'SIGNUP') throw new ConflictException('An account already exists for this email. Log in instead.');
        const user = await transaction.user.update({
          where: { id: existing.id },
          data: { emailVerifiedAt: now, lastLoginAt: now, loginCount: { increment: 1 } },
          include: { marketProfile: true },
        });
        return { user, created: false };
      }

      if (dto.mode === 'LOGIN') throw new NotFoundException('No account exists for this email. Create an account first.');
      const user = await transaction.user.create({
        data: { email, emailVerifiedAt: now, provider: 'EMAIL' },
        include: { marketProfile: true },
      });
      return { user, created: true };
    });

    if (!created) {
      await this.prisma.engagementEvent.create({ data: { sessionId: `login:${user.id}:${now.getTime()}`, userId: user.id, eventType: 'login', points: 0, metadata: { userId: user.id } } });
      if (user.loginCount === 1) void this.ghlTracking.send(this.toGhlProfile(user), [{ id: '1L3KnrPJ2V1Qf6OLkAFe', field_value: now.toISOString().slice(0, 10) }], ['platform_active']);
      else void this.ghlTracking.send(this.toGhlProfile(user), [{ id: '1L3KnrPJ2V1Qf6OLkAFe', field_value: now.toISOString().slice(0, 10) }], []);
    } else {
      const signupFields = dto.mode === 'HEALTH_CHECK' || dto.campaignEntryAsset === 'Health Check'
        ? [{ id: '8f3HADSHCUHyMHkrL9UY', field_value: 'Health Check' }]
        : [];
      void this.ghlTracking.send({ email: user.email }, signupFields, ['platform_registered']);
    }
    return this.buildAuthResult(user);
  }

  async completeOnboarding(userId: string, profile: CompleteOnboardingDto): Promise<AuthResult['user']> {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        onboardingCompletedAt: new Date(),
        firstName: profile.firstName.trim(),
        lastName: profile.lastName.trim(),
        company: profile.company.trim(),
        phone: profile.phone?.trim() || null,
        country: profile.country.trim(),
        industry: profile.industry.trim(),
        jobTitle: profile.jobTitle.trim(),
        newsletterOptIn: profile.newsletterOptIn,
        marketProfile: {
          upsert: {
            create: {
              regionCity: profile.regionCity?.trim() || null,
              currency: profile.preferredCurrency,
              procurementCategories: this.cleanList(profile.procurementCategories),
              commodities: this.cleanList(profile.commodities),
              purchaseMix: profile.purchaseMix?.trim() || null,
              sourcingCountries: this.cleanList(profile.sourcingCountries),
              tradeLanes: this.cleanList(profile.tradeLanes),
              procurementChallenges: this.cleanList(profile.procurementChallenges),
            },
            update: {
              regionCity: profile.regionCity?.trim() || null,
              currency: profile.preferredCurrency,
              procurementCategories: this.cleanList(profile.procurementCategories),
              commodities: this.cleanList(profile.commodities),
              purchaseMix: profile.purchaseMix?.trim() || null,
              sourcingCountries: this.cleanList(profile.sourcingCountries),
              tradeLanes: this.cleanList(profile.tradeLanes),
              procurementChallenges: this.cleanList(profile.procurementChallenges),
            },
          },
        },
      },
      include: { marketProfile: true },
    });
    void this.ghlTracking.send(this.toGhlProfile(user), [], ['platform_registered']);
    return this.buildUser(user);
  }

  private toGhlProfile(user: {
    email: string; firstName: string | null; lastName: string | null; phone: string | null; company: string | null;
    country: string | null; jobTitle: string | null; industry: string | null;
    newsletterOptIn: boolean;
    marketProfile: {
      regionCity: string | null; currency: string | null; procurementCategories: string[]; commodities: string[];
      purchaseMix: string | null; sourcingCountries: string[]; tradeLanes: string[]; procurementChallenges: string[];
    } | null;
  }): GhlProfile {
    return {
      email: user.email, firstName: user.firstName, lastName: user.lastName, phone: user.phone, company: user.company,
      country: user.country, city: user.marketProfile?.regionCity, jobTitle: user.jobTitle,
      industry: user.industry, currency: user.marketProfile?.currency,
      procurementCategories: user.marketProfile?.procurementCategories,
      commodities: user.marketProfile?.commodities, purchaseMix: user.marketProfile?.purchaseMix,
      sourcingCountries: user.marketProfile?.sourcingCountries, tradeLanes: user.marketProfile?.tradeLanes,
      procurementChallenges: user.marketProfile?.procurementChallenges, newsletterOptIn: user.newsletterOptIn,
    };
  }

  private async assertAccountMode(email: string, mode: AuthMode): Promise<void> {
    if (mode === 'HEALTH_CHECK') return;
    const existing = await this.prisma.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
      select: { id: true },
    });
    if (mode === 'LOGIN' && !existing) {
      throw new NotFoundException('No account exists for this email. Create an account first.');
    }
    if (mode === 'SIGNUP' && existing) {
      throw new ConflictException('An account already exists for this email. Log in instead.');
    }
  }

  private cleanList(values: string[]): string[] {
    return [...new Set(values.map((value) => value.trim()).filter(Boolean))];
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private hashCode(email: string, code: string): string {
    const secret = this.config.get<string>('JWT_SECRET')!;
    return createHmac('sha256', secret).update(`${email}:${code}`).digest('hex');
  }

  private buildAuthResult(user: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
    company: string | null;
    phone: string | null;
    country: string | null;
    industry: string | null;
    jobTitle: string | null;
    newsletterOptIn: boolean;
    role: string;
    onboardingCompletedAt: Date | null;
    marketProfile: AuthResult['user']['marketProfile'];
  }): AuthResult {
    const accessToken = this.jwt.sign({ sub: user.id, email: user.email, role: user.role });
    return {
      accessToken,
      user: this.buildUser(user),
    };
  }

  private buildUser(user: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
    company: string | null;
    phone: string | null;
    country: string | null;
    industry: string | null;
    jobTitle: string | null;
    newsletterOptIn: boolean;
    role: string;
    onboardingCompletedAt: Date | null;
    marketProfile: AuthResult['user']['marketProfile'];
  }): AuthResult['user'] {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      company: user.company,
      phone: user.phone,
      country: user.country,
      industry: user.industry,
      jobTitle: user.jobTitle,
      newsletterOptIn: user.newsletterOptIn,
      role: user.role,
      onboardingCompletedAt: user.onboardingCompletedAt,
      marketProfile: user.marketProfile,
    };
  }
}
