import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class SubscribeDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsEmail({}, { message: 'Please enter a valid email address.' })
  @IsNotEmpty()
  @MaxLength(254)
  email: string;

  @IsString()
  @IsOptional()
  @MaxLength(50)
  @Matches(/^[a-z0-9_-]+$/)
  source?: string; // e.g. blog_newsletter, footer

  /** Hidden field real visitors never fill in; bots usually do. */
  @IsString()
  @IsOptional()
  @MaxLength(200)
  website?: string;
}

export class NewsletterTokenDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  token: string;
}
