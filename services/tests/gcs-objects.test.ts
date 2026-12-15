import assert from 'node:assert/strict';
import test from 'node:test';
import type { Storage } from '@google-cloud/storage';
import { CloudStorageObjects } from '../src/gcs-objects.js';

test('cloud objects are created once and existing bytes are checked', async () => {
  let contents: Buffer | undefined;
  let mime: string | undefined;
  let writes = 0;
  const cloud = {
    bucket(name: string) {
      assert.equal(name, 'terra-test');
      return { file(path: string) {
        assert.match(path, /^objects\/[0-9a-f]{2}\/[0-9a-f]{64}$/);
        return {
          save(bytes: Buffer, options: { metadata: { contentType: string }; preconditionOpts: { ifGenerationMatch: number } }) {
            assert.equal(options.preconditionOpts.ifGenerationMatch, 0);
            if (contents) throw Object.assign(new Error('already exists'), {code:412});
            contents = Buffer.from(bytes);
            mime = options.metadata.contentType;
            writes++;
          },
          download: async () => [contents],
          getMetadata: async () => [{ contentType: mime }],
        };
      } };
    },
  };
  const store = new CloudStorageObjects('terra-test', cloud as unknown as Storage);
  const body = Buffer.from('policy');
  const hash = await store.put(body,'text/plain');
  assert.equal(await store.put(body,'text/plain'),hash);
  assert.equal(writes,1);
  assert.deepEqual(await store.get(hash),{bytes:body,mime:'text/plain'});
  contents = Buffer.from('changed');
  await assert.rejects(store.put(body,'text/plain'),/integrity/);
});
