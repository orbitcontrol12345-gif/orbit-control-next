import assert from 'node:assert/strict';
import test from 'node:test';
import { getRfqAttachmentWarning, RFQ_ATTACHMENT_BUDGET, RFQ_ATTACHMENT_MAX_FILES } from './rfq-upload';

test('allows an empty selection and enforces the combined upload budget', () => {
  assert.equal(getRfqAttachmentWarning([]), null);
  assert.equal(getRfqAttachmentWarning([{size: 1_000_000}, {size: RFQ_ATTACHMENT_BUDGET - 1_000_000}]), null);
  assert.match(getRfqAttachmentWarning([{size: 3_000_000}, {size: 1_000_001}]) || '', /4 MB/);
  assert.match(getRfqAttachmentWarning(Array.from({length: RFQ_ATTACHMENT_MAX_FILES + 1}, () => ({size: 1}))) || '', /8 files/);
});
