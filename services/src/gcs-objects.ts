import { Storage } from '@google-cloud/storage';
import { keccak256, type Hex } from 'viem';
import type { ObjectStorage } from './objects.js';

export class CloudStorageObjects implements ObjectStorage {
  private readonly bucket;

  constructor(bucket: string, storage = new Storage()) {
    this.bucket = storage.bucket(bucket);
  }

  private file(hash: Hex) {
    if (!/^0x[0-9a-f]{64}$/.test(hash)) throw new Error('Invalid object hash');
    return this.bucket.file(`objects/${hash.slice(2,4)}/${hash.slice(2)}`);
  }

  async put(bytes: Uint8Array, mime: string): Promise<Hex> {
    const hash = keccak256(bytes);
    try {
      await this.file(hash).save(Buffer.from(bytes), {
        resumable: false,
        metadata: { contentType: mime },
        preconditionOpts: { ifGenerationMatch: 0 },
      });
    } catch (error) {
      if (Number((error as { code?: number }).code) !== 412) throw error;
      const stored = await this.get(hash);
      if (stored.bytes.length !== bytes.length) throw new Error('Object collision or corruption');
    }
    return hash;
  }

  async get(hash: Hex): Promise<{ bytes: Buffer; mime: string }> {
    const file = this.file(hash);
    const [bytesResult, metadataResult] = await Promise.all([file.download(), file.getMetadata()]);
    const [bytes] = bytesResult;
    if (keccak256(bytes) !== hash) throw new Error('Object integrity verification failed');
    return { bytes, mime: metadataResult[0].contentType ?? 'application/octet-stream' };
  }
}
