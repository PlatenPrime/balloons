import { createHash } from 'node:crypto';
import { ObjectId } from 'mongodb';

/** Stable ObjectId for domain string ids (hex or opaque seed ids like `sku-1`). */
export function toStoredObjectId(id: string): ObjectId {
  if (/^[a-fA-F0-9]{24}$/.test(id)) {
    return new ObjectId(id);
  }
  const hex = createHash('sha256').update(`balloons:${id}`).digest('hex').slice(0, 24);
  return new ObjectId(hex);
}

export function idFromObjectId(value: ObjectId | string): string {
  if (typeof value === 'string') return value;
  return value.toHexString();
}
