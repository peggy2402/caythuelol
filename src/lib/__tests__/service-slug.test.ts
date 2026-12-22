import test from 'node:test';
import assert from 'node:assert/strict';
import {
  slugifyServiceName,
  buildServiceCode,
  isBuiltInDedicatedSlug,
  resolveCustomServiceConfig,
} from '../service-slug';

test('slugifyServiceName normalizes Vietnamese service names into clean URL slugs', () => {
  assert.equal(slugifyServiceName('Kéo rank'), 'keo-rank');
  assert.equal(slugifyServiceName('Slot cầm acc'), 'slot-cam-acc');
  assert.equal(slugifyServiceName('Slot cứng'), 'slot-cung');
  assert.equal(slugifyServiceName('Top tướng (Đấu Sĩ)'), 'top-tuong-dau-si');
  assert.equal(slugifyServiceName('   '), 'custom');
});

test('buildServiceCode generates unique per-game service codes', () => {
  assert.equal(buildServiceCode('lol', 'keo-rank'), 'LOL_KEO_RANK');
  assert.equal(buildServiceCode('AOV', 'slot-cung'), 'AOV_SLOT_CUNG');
  assert.equal(buildServiceCode('aov', 'Top Tướng'), 'AOV_TOP_TUONG');
});

test('isBuiltInDedicatedSlug distinguishes standard pages from extensible custom services', () => {
  assert.equal(isBuiltInDedicatedSlug('rank-boost'), true);
  assert.equal(isBuiltInDedicatedSlug('coaching'), true);
  assert.equal(isBuiltInDedicatedSlug('keo-rank'), false);
  assert.equal(isBuiltInDedicatedSlug('slot-cung'), false);
  assert.equal(isBuiltInDedicatedSlug('custom'), false);
});

test('resolveCustomServiceConfig enforces DUO_INGAME, 24h max cap, and champion select defaults', () => {
  const keoRank = resolveCustomServiceConfig({ slug: 'keo-rank', unitName: 'Giờ' });
  assert.equal(keoRank.playMode, 'DUO_INGAME');
  assert.equal(keoRank.unitKind, 'HOUR');
  assert.equal(keoRank.maxQuantity, 24);
  assert.equal(keoRank.allowDiscordOptional, true);

  const slotCung = resolveCustomServiceConfig({
    slug: 'slot-cung',
    unitName: 'Giờ',
    customConfig: { maxQuantity: 48 },
  });
  assert.equal(slotCung.playMode, 'DUO_INGAME');
  assert.equal(slotCung.maxQuantity, 24); // Capped strictly at 24h

  const topTuong = resolveCustomServiceConfig({ slug: 'top-tuong' });
  assert.equal(topTuong.playMode, 'ACCOUNT_SHARE');
  assert.equal(topTuong.requireChampionSelect, true);
});
