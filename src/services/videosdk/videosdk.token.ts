import { AppError, ErrorCode } from '@typings/errors';
import { getAppConfig } from '@infrastructure/config/app.config';
import { utf8Encode, base64url, hmacSha256 } from '@shared/utils/crypto';

export function generateJwt(apiKey: string, secretKey: string): string {
  const header = {
    alg: 'HS256',
    typ: 'JWT',
  };

  const now = Math.floor(Date.now() / 1000);
  const payload = {
    apikey: apiKey,
    permissions: ['allow_join', 'allow_mod'],
    version: 2,
    iat: now - 60,
    exp: now + 86400 * 30,
  };

  const encodedHeader = base64url(utf8Encode(JSON.stringify(header)));
  const encodedPayload = base64url(utf8Encode(JSON.stringify(payload)));

  const signatureInput = `${encodedHeader}.${encodedPayload}`;
  const signature = hmacSha256(utf8Encode(secretKey), utf8Encode(signatureInput));
  const encodedSignature = base64url(signature);

  return `${signatureInput}.${encodedSignature}`;
}

export function getVideoSdkToken(): string {
  const config = getAppConfig();
  if (config.videoSdkApiKey && config.videoSdkSecret) {
    return generateJwt(config.videoSdkApiKey, config.videoSdkSecret);
  }
  const token = config.videoSdkToken;
  if (!token) {
    throw new AppError(
      ErrorCode.VIDEOSDK_TOKEN_MISSING,
      'VIDEOSDK_TOKEN or API Key & Secret not set in .env',
    );
  }
  return token;
}
