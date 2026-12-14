import { IsString, Matches } from 'class-validator';

export class JwtEnvironment {
  @IsString()
  @Matches(/\S/, { message: '$property must not be blank' })
  JWT_ISSUER!: string;

  @IsString()
  @Matches(/\S/, { message: '$property must not be blank' })
  JWT_AUDIENCE!: string;

  @IsString()
  @Matches(/\S/, { message: '$property must not be blank' })
  JWT_PUBLIC_KEY_PATH!: string;
}
