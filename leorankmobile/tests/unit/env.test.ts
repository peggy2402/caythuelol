import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { buildEnvConfig } from '@/core/config/env';

describe('core/config/env — buildEnvConfig', () => {
  it('resolves sensible production defaults and strips trailing slashes', () => {
    const cfg = buildEnvConfig({
      siteUrl: 'https://www.leorank.site///',
      isDev: false,
    });

    assert.equal(cfg.appEnv, 'production');
    assert.equal(cfg.siteUrl, 'https://www.leorank.site');
    assert.equal(cfg.socketUrl, 'https://www.leorank.site');
    assert.equal(cfg.apiTimeoutMs, 15_000);
    assert.equal(cfg.appVersion, '0.1.0');
  });

  it('supports staging and clamps API timeout bounds safely', () => {
    const tooLow = buildEnvConfig({
      appEnv: 'staging',
      apiTimeoutMs: '500',
      siteUrl: 'https://staging.leorank.site',
      socketUrl: 'https://ws.staging.leorank.site/',
      appVersion: '1.2.3',
    });

    assert.equal(tooLow.appEnv, 'staging');
    assert.equal(tooLow.apiTimeoutMs, 3_000);
    assert.equal(tooLow.socketUrl, 'https://ws.staging.leorank.site');
    assert.equal(tooLow.appVersion, '1.2.3');

    const tooHigh = buildEnvConfig({ apiTimeoutMs: 999_999 });
    assert.equal(tooHigh.apiTimeoutMs, 60_000);
  });

  it('falls back safely when invalid URLs are provided', () => {
    const cfg = buildEnvConfig({
      siteUrl: 'javascript:alert(1)',
      socketUrl: 'not-a-valid-url',
      isDev: true,
    });

    assert.equal(cfg.appEnv, 'development');
    assert.equal(cfg.siteUrl, 'https://www.leorank.site');
    assert.equal(cfg.socketUrl, 'https://www.leorank.site');
  });
});
