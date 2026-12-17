import test from 'node:test';
import assert from 'node:assert/strict';
import { partitionBatchMatches } from './batch-matches.util.ts';

test('1. Payload có trận trùng nhau nội bộ -> dedupe giữ 1 bản và báo DUPLICATE_IN_PAYLOAD', () => {
  const existing: any[] = [];
  const incoming = [
    { matchId: '1961ad5b-df7c-4c55-a3df-183c77cb8404', champion: 'Clove', result: 'LOSS' },
    { riotMatchId: '1961AD5B-DF7C-4C55-A3DF-183C77CB8404', champion: 'Clove', result: 'LOSS' },
  ];

  const res = partitionBatchMatches(existing, incoming);
  assert.equal(res.toInsert.length, 1);
  assert.deepEqual(res.addedIds, ['1961ad5b-df7c-4c55-a3df-183c77cb8404']);
  assert.equal(res.skipped.length, 1);
  assert.equal(res.skipped[0].reason, 'DUPLICATE_IN_PAYLOAD');
});

test('2. Trận đã tồn tại trong order -> skip với reason DUPLICATE_IN_ORDER', () => {
  const existing = [{ riotMatchId: '1961ad5b-df7c-4c55-a3df-183c77cb8404' }];
  const incoming = [{ matchId: '1961ad5b-df7c-4c55-a3df-183c77cb8404', champion: 'Clove' }];

  const res = partitionBatchMatches(existing, incoming);
  assert.equal(res.toInsert.length, 0);
  assert.equal(res.skipped.length, 1);
  assert.equal(res.skipped[0].reason, 'DUPLICATE_IN_ORDER');
});

test('3. Hỗn hợp trận mới và trận trùng -> chỉ thêm trận mới, bỏ qua trận trùng', () => {
  const existing = [{ riotMatchId: 'match-old-1' }];
  const incoming = [
    { matchId: 'match-old-1', champion: 'Clove' },
    { matchId: 'match-new-2', champion: 'Jett' },
    { matchId: 'match-new-2', champion: 'Jett' },
    { matchId: 'match-new-3', champion: 'Reyna' },
  ];

  const res = partitionBatchMatches(existing, incoming);
  assert.equal(res.toInsert.length, 2);
  assert.deepEqual(res.addedIds, ['match-new-2', 'match-new-3']);
  assert.equal(res.skipped.length, 2);
  assert.equal(res.skipped[0].reason, 'DUPLICATE_IN_ORDER');
  assert.equal(res.skipped[1].reason, 'DUPLICATE_IN_PAYLOAD');
});

test('4. Toàn bộ trận đều trùng -> toInsert rỗng để service trả 400 Bad Request', () => {
  const existing = [{ riotMatchId: 'm-1' }, { riotMatchId: 'm-2' }];
  const incoming = [{ matchId: 'm-1' }, { matchId: 'm-2' }];

  const res = partitionBatchMatches(existing, incoming);
  assert.equal(res.toInsert.length, 0);
  assert.equal(res.skipped.length, 2);
});

test('5. Hai request gửi đồng thời -> atomic lock đảm bảo chỉ chèn 1 lần không ghi trùng', async () => {
  const stored: Array<{ riotMatchId: string }> = [];
  let inFlight = false;

  const atomicAppend = async (incoming: Array<{ matchId: string }>) => {
    while (inFlight) {
      await new Promise((r) => setTimeout(r, 1));
    }
    inFlight = true;
    try {
      const { toInsert, addedIds, skipped } = partitionBatchMatches(stored, incoming);
      for (const row of toInsert) {
        stored.push({ riotMatchId: row.rawId });
      }
      return { added: addedIds, skipped };
    } finally {
      inFlight = false;
    }
  };

  const payload = [{ matchId: 'concurrent-match-1' }];
  const [r1, r2] = await Promise.all([atomicAppend(payload), atomicAppend(payload)]);

  assert.equal(stored.length, 1);
  assert.equal(r1.added.length + r2.added.length, 1);
  assert.equal(r1.skipped.length + r2.skipped.length, 1);
});
