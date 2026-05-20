import 'reflect-metadata';
import { generateJwt } from '../src/services/videosdk/videosdk.token';
import crypto from 'crypto';

describe('VideoSDK JWT Generation', () => {
  const apiKey = 'test-api-key';
  const secretKey = 'test-secret-key';

  it('generates a valid HS256 JWT token with expected properties', () => {
    const token = generateJwt(apiKey, secretKey);
    expect(token).toBeDefined();

    const parts = token.split('.');
    expect(parts.length).toBe(3);

    const [headerB64, payloadB64, signatureB64] = parts;

    // 1. Verify Header
    const headerStr = Buffer.from(headerB64!, 'base64').toString('utf8');
    const header = JSON.parse(headerStr);
    expect(header).toEqual({
      alg: 'HS256',
      typ: 'JWT',
    });

    // 2. Verify Payload
    const payloadStr = Buffer.from(payloadB64!, 'base64').toString('utf8');
    const payload = JSON.parse(payloadStr);
    expect(payload.apikey).toBe(apiKey);
    expect(payload.permissions).toEqual(['allow_join', 'allow_mod']);
    expect(payload.version).toBe(2);
    expect(payload.iat).toBeLessThanOrEqual(Math.floor(Date.now() / 1000));
    expect(payload.exp).toBeGreaterThan(Math.floor(Date.now() / 1000));

    // 3. Verify Signature using Node's native crypto
    const signatureInput = `${headerB64}.${payloadB64}`;
    const expectedSignature = crypto
      .createHmac('sha256', secretKey)
      .update(signatureInput)
      .digest('base64url');

    expect(signatureB64).toBe(expectedSignature);
  });
});
