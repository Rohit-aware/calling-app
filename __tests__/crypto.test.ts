import { utf8Encode, base64url, sha256, hmacSha256 } from '../src/shared/utils/crypto';
import crypto from 'crypto';

describe('Crypto Utilities', () => {
  describe('utf8Encode', () => {
    it('correctly encodes ASCII string', () => {
      const input = 'hello';
      const encoded = utf8Encode(input);
      expect(encoded).toEqual(new Uint8Array([104, 101, 108, 108, 111]));
    });

    it('correctly encodes non-ASCII string', () => {
      const input = '🔥';
      const encoded = utf8Encode(input);
      expect(encoded).toEqual(new Uint8Array([240, 159, 148, 165]));
    });
  });

  describe('base64url', () => {
    it('encodes bytes to base64url', () => {
      const bytes = new Uint8Array([104, 101, 108, 108, 111]);
      expect(base64url(bytes)).toBe('aGVsbG8');
    });

    it('removes padding and converts chars correctly', () => {
      const bytes = new Uint8Array([255, 255, 255]);
      expect(base64url(bytes)).toBe('____');
    });
  });

  describe('sha256', () => {
    it('matches node sha256 hash output', () => {
      const msg = 'hello world';
      const bytes = utf8Encode(msg);
      const hash = sha256(bytes);
      const hex = Buffer.from(hash).toString('hex');
      const expected = crypto.createHash('sha256').update(msg).digest('hex');
      expect(hex).toBe(expected);
    });
  });

  describe('hmacSha256', () => {
    it('matches node hmac-sha256 output', () => {
      const key = 'my-secret-key';
      const msg = 'hello world';
      const keyBytes = utf8Encode(key);
      const msgBytes = utf8Encode(msg);

      const hmac = hmacSha256(keyBytes, msgBytes);
      const hex = Buffer.from(hmac).toString('hex');
      const expected = crypto.createHmac('sha256', key).update(msg).digest('hex');
      expect(hex).toBe(expected);
    });
  });
});
