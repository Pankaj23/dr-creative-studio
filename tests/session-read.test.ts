import test from 'node:test';
import assert from 'node:assert/strict';
import { LatestSessionRead } from '../src/simulation/latest-read.ts';

function deferred<T>() {
  let resolve!: (value: T) => void; let reject!: (reason: Error) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
test('identity switch discards an old customer response arriving after the new customer snapshot', async () => {
  const reads = new LatestSessionRead(); const ada = deferred<string[]>();
  const old = reads.run(() => ada.promise);
  reads.invalidate();
  assert.deepEqual(await reads.run(async () => []), []);
  ada.resolve(['private Ada request']); assert.equal(await old, undefined);
});
test('obsolete read errors and unmounted reads cannot overwrite the current identity state', async () => {
  const reads = new LatestSessionRead(); const old = deferred<string>();
  const pending = reads.run(() => old.promise);
  assert.equal(await reads.run(async () => 'Bea'), 'Bea');
  old.reject(new Error('Old session expired')); assert.equal(await pending, undefined);
  const later = deferred<string>(); const unmounted = reads.run(() => later.promise);
  reads.invalidate(); later.resolve('Private data'); assert.equal(await unmounted, undefined);
  await assert.rejects(reads.run(async () => { throw new Error('Current session expired'); }), /Current session expired/);
});
