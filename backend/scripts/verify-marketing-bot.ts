import * as assert from 'assert';
import {
  createDefaultBotConfig,
  maskCustomerUsername,
  escapeTelegramHtml,
  validateSafeHttpsUrl,
  validateDiscordWebhookUrl,
  isWithinActiveHours,
  pickNextTemplateKey,
  formatVndCompact,
  buildBotMessageBundle,
  maskSecretPreview,
} from '../src/modules/marketing/marketing-bot.service';
import { encryptSecret, decryptSecret } from '../src/common/utils/crypto.util';

function run() {
  console.log('=== [QA] Verifying Marketing Auto Bot Engine ===');

  // 1. Username masking
  assert.strictEqual(maskCustomerUsername('tranvanchien'), 'tranva****');
  assert.strictEqual(maskCustomerUsername('vietvq'), 'viet****');
  assert.strictEqual(maskCustomerUsername('ab'), 'a****');
  assert.strictEqual(maskCustomerUsername(''), 'khach****');
  assert.strictEqual(maskCustomerUsername('tranva****'), 'tranva****');
  console.log('[PASS] 1. Customer username masking');

  // 2. HTML escaping against Telegram parse_mode injection
  const xssRaw = '<script>alert("x")</script> & <b>tag</b>';
  const escaped = escapeTelegramHtml(xssRaw);
  assert.ok(!escaped.includes('<script>'));
  assert.ok(escaped.includes('&lt;script&gt;'));
  assert.ok(escaped.includes('&amp;'));
  assert.ok(escaped.includes('&quot;'));
  console.log('[PASS] 2. Telegram HTML injection escaping');

  // 3. SSRF & protocol validation
  const badUrls = [
    'http://example.com/hook',
    'https://localhost/hook',
    'https://127.0.0.1/hook',
    'https://169.254.169.254/latest/meta-data',
    'https://192.168.1.10/hook',
    'https://10.0.0.1/hook',
    'https://172.16.5.2/hook',
    'https://user:pass@example.com/hook',
    'ftp://example.com/hook',
  ];
  for (const u of badUrls) {
    let threw = false;
    try {
      validateSafeHttpsUrl(u);
    } catch {
      threw = true;
    }
    assert.strictEqual(threw, true, `Expected SSRF/protocol reject for: ${u}`);
  }
  assert.strictEqual(
    validateSafeHttpsUrl('https://bot-relay.leorankgg.vn/zalo'),
    'https://bot-relay.leorankgg.vn/zalo',
  );

  // Discord Webhook strict host & path validation
  let badDiscordThrew = false;
  try {
    validateDiscordWebhookUrl('https://evil.com/api/webhooks/123/abc');
  } catch {
    badDiscordThrew = true;
  }
  assert.strictEqual(badDiscordThrew, true);
  assert.strictEqual(
    validateDiscordWebhookUrl('https://discord.com/api/webhooks/123456789/token_xyz'),
    'https://discord.com/api/webhooks/123456789/token_xyz',
  );
  console.log('[PASS] 3. SSRF & Webhook URL security guard');

  // 4. Rotation Round-Robin + disabled template skipping
  const cfg = createDefaultBotConfig();
  assert.strictEqual(cfg.intervalMinutes, 5, 'Default interval must be 5 minutes');
  const r0 = pickNextTemplateKey(cfg.templates, 'ROUND_ROBIN', 0);
  const r1 = pickNextTemplateKey(cfg.templates, 'ROUND_ROBIN', r0!.nextCursor);
  const r2 = pickNextTemplateKey(cfg.templates, 'ROUND_ROBIN', r1!.nextCursor);
  const r3 = pickNextTemplateKey(cfg.templates, 'ROUND_ROBIN', r2!.nextCursor);
  assert.deepStrictEqual(
    [r0?.templateKey, r1?.templateKey, r2?.templateKey, r3?.templateKey],
    ['ORDER_ALERT', 'HOT_PRICING', 'EVENT_PROMO', 'ORDER_ALERT'],
  );

  const partialTemplates = structuredClone(cfg.templates);
  partialTemplates.hotPricing.enabled = false;
  const p0 = pickNextTemplateKey(partialTemplates, 'ROUND_ROBIN', 0);
  const p1 = pickNextTemplateKey(partialTemplates, 'ROUND_ROBIN', p0!.nextCursor);
  assert.deepStrictEqual([p0?.templateKey, p1?.templateKey], ['ORDER_ALERT', 'EVENT_PROMO']);

  const noneTemplates = structuredClone(cfg.templates);
  noneTemplates.orderAlert.enabled = false;
  noneTemplates.hotPricing.enabled = false;
  noneTemplates.eventPromo.enabled = false;
  assert.strictEqual(pickNextTemplateKey(noneTemplates, 'ROUND_ROBIN', 0), null);
  console.log('[PASS] 4. Round-robin rotation & disabled template skipping');

  // 5. Active hours GMT+7 (UTC+7 deterministic)
  // 2026-12-16T13:00:00Z = 20:00 GMT+7
  const vn20h = new Date('2026-12-16T13:00:00.000Z');
  // 2026-12-16T20:00:00Z = 03:00 GMT+7
  const vn03h = new Date('2026-12-16T20:00:00.000Z');
  assert.strictEqual(isWithinActiveHours(vn20h, true, 8, 23), true);
  assert.strictEqual(isWithinActiveHours(vn03h, true, 8, 23), false);
  // Overnight window 20:00 -> 04:00 GMT+7
  assert.strictEqual(isWithinActiveHours(vn03h, true, 20, 4), true);
  assert.strictEqual(isWithinActiveHours(vn03h, false, 8, 23), true);
  console.log('[PASS] 5. Active hours GMT+7 window check');

  // 6. All 3 templates formatting across Telegram, Discord & Zalo
  const msg1 = buildBotMessageBundle({
    templateKey: 'ORDER_ALERT',
    config: cfg,
    liveData: { customerMasked: 'tranvanchien', serviceName: 'Cày Rank Valorant' },
  });
  assert.ok(msg1.plainText.includes('tranva****'));
  assert.ok(msg1.plainText.includes('Cày Rank Valorant'));
  assert.ok(msg1.plainText.includes('leorankgg.vn'));
  assert.ok(msg1.telegramHtml.includes('<blockquote>'));
  assert.ok(msg1.discordEmbed.description.includes('tranva****'));

  const msg2 = buildBotMessageBundle({
    templateKey: 'HOT_PRICING',
    config: cfg,
  });
  assert.ok(msg2.plainText.includes('Bảng giá Dịch Vụ HOT nhất tuần'));
  assert.ok(msg2.plainText.includes('Cày Rank Cấp Bậc - Giá: 40.000đ'));
  assert.ok(msg2.plainText.includes('Cày Điểm RR/LP - Giá: 30.000đ'));
  assert.ok(msg2.plainText.includes('leorankgg.vn'));
  assert.ok(msg2.telegramHtml.includes('<blockquote>'));

  const msg3 = buildBotMessageBundle({
    templateKey: 'EVENT_PROMO',
    config: cfg,
  });
  assert.ok(msg3.plainText.includes('Sự Kiện Ưu Đãi HOT'));
  assert.ok(msg3.plainText.includes('Miễn phí 15% Cho tất cả các đơn đặt vào Khung giờ: 19:00 - 22:00'));
  assert.ok(msg3.plainText.includes('leorankgg.vn'));
  assert.strictEqual(formatVndCompact(40000), '40.000đ');
  console.log('[PASS] 6. All 3 message templates (Telegram / Discord / Zalo)');

  // 7. Secret encryption & masking
  const rawToken = '7123456789:AAH_SecretTokenExample_987654321';
  const enc = encryptSecret(rawToken);
  assert.notStrictEqual(enc, rawToken);
  assert.strictEqual(decryptSecret(enc), rawToken);
  const masked = maskSecretPreview(rawToken);
  assert.ok(!masked.includes('SecretTokenExample'));
  assert.ok(masked.startsWith('712345') && masked.endsWith('4321'));
  console.log('[PASS] 7. AES-256 secret encryption & UI masking');

  console.log('=== ALL 7 QA SUITES PASSED (0 DEFECTS) ===');
}

run();
