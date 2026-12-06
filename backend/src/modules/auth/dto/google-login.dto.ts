import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class GoogleLoginDto {
  /** The ID token (JWT) Google Identity Services returns as `credential`. */
  @IsString()
  @MinLength(20)
  @MaxLength(4096)
  credential!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  deviceName?: string;
}
