import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  formatServiceLabel,
  getGameMeta,
  getOrderStatusMeta,
  normalizeGameCode,
  SUPPORTED_GAMES,
} from '@/shared/constants/games';
import { formatDateVi, formatRankDisplay, formatVnd } from '@/shared/utils/formatters';

describe('shared/constants/games — Multi-Game All-to-All catalog', () => {
  it('normalizes aliases accurately across all 18 supported games', () => {
    assert.equal(SUPPORTED_GAMES.length, 18);
    assert.equal(normalizeGameCode('lmht'), 'LOL');
    assert.equal(normalizeGameCode('val'), 'VALORANT');
    assert.equal(normalizeGameCode('valmobile'), 'VALMOBILE');
    assert.equal(normalizeGameCode('dtcl'), 'TFT');
    assert.equal(normalizeGameCode('wr'), 'WILDRIFT');
    assert.equal(normalizeGameCode('lq'), 'AOV');
    assert.equal(normalizeGameCode('lqm'), 'AOV');
    assert.equal(normalizeGameCode('csgo'), 'CS2');
    assert.equal(normalizeGameCode('dota'), 'DOTA2');
    assert.equal(normalizeGameCode('ow2'), 'OVERWATCH2');
    assert.equal(normalizeGameCode('pubgm'), 'PUBGMOBILE');
    assert.equal(normalizeGameCode('pubg'), 'PUBG');
    assert.equal(normalizeGameCode('ff'), 'FREEFIRE');
    assert.equal(normalizeGameCode('codm'), 'CODM');
    assert.equal(normalizeGameCode('df'), 'DELTAFORCE');
    assert.equal(normalizeGameCode('mr'), 'MARVELRIVALS');
    assert.equal(normalizeGameCode('poe2'), 'POE2');
    assert.equal(normalizeGameCode('naraka'), 'NARAKA');
    assert.equal(normalizeGameCode('tk2'), 'TRUYKICH2');
    assert.equal(normalizeGameCode(null), 'LOL');
  });

  it('returns game-specific terminology without hardcoding LoL terms', () => {
    const val = getGameMeta('VALORANT');
    assert.equal(val.pointUnit, 'RR');
    assert.equal(val.characterTerm, 'Đặc vụ');

    const aov = getGameMeta('AOV');
    assert.equal(aov.shortName, 'Liên Quân');
    assert.equal(aov.pointUnit, 'Sao');
  });

  it('formats Vietnamese service and order status labels cleanly', () => {
    assert.equal(formatServiceLabel('RANK_BOOST'), 'Cày Rank / Leo Hạng');
    assert.equal(formatServiceLabel('MATCHES'), 'Cày Trận / Đấu Thường');
    assert.equal(getOrderStatusMeta('IN_PROGRESS').tone, 'cyan');
    assert.equal(getOrderStatusMeta('COMPLETED').label, 'Hoàn thành');
    assert.equal(getOrderStatusMeta('DISPUTED').tone, 'rose');
  });
});

describe('shared/utils/formatters', () => {
  it('formats VND amounts and handles invalid numbers safely', () => {
    assert.match(formatVnd(390000), /390[.,]000 đ/);
    assert.equal(formatVnd(Number.NaN), '0 đ');
  });

  it('handles missing or malformed dates gracefully', () => {
    assert.equal(formatDateVi(null), '—');
    assert.equal(formatDateVi('invalid-date'), '—');
    assert.match(formatDateVi('2026-12-04T01:30:00.000Z'), /\d{2}\/\d{2}\/2026/);
  });

  it('normalizes Unicode star symbols in rank labels to Vietnamese Sao cleanly', () => {
    assert.equal(formatRankDisplay('Cao Thủ (0★)'), 'Cao Thủ (0 Sao)');
    assert.equal(formatRankDisplay('Tinh Anh II (3⭐)'), 'Tinh Anh II (3 Sao)');
    assert.equal(formatRankDisplay('Vàng I'), 'Vàng I');
    assert.equal(formatRankDisplay(null), '');
  });
});
