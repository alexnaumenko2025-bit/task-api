import { Module } from '@nestjs/common';
import { ConfigModule, type ConfigType } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { jwtConfig } from './config/jwt.config.js';

@Module({
  imports: [
    JwtModule.registerAsync({
      imports: [ConfigModule.forFeature(jwtConfig)],
      inject: [jwtConfig.KEY],
      useFactory: (config: ConfigType<typeof jwtConfig>) => ({
        publicKey: config.publicKey,
        verifyOptions: {
          algorithms: ['RS256'],
          issuer: config.issuer,
          audience: config.audience,
        },
      }),
    }),
  ],
  providers: [JwtAuthGuard],
  // Modules that use the guard need its JwtService too.
  exports: [JwtAuthGuard, JwtModule],
})
export class AuthModule {}
