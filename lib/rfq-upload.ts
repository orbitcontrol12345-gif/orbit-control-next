// Leave room for form fields and multipart overhead under the hosting limit.
export const RFQ_ATTACHMENT_BUDGET = 4_000_000;
export const RFQ_ATTACHMENT_MAX_FILES = 8;

export function getRfqAttachmentWarning(files: readonly Pick<File, 'size'>[]): string | null {
  if (files.length > RFQ_ATTACHMENT_MAX_FILES) {
    return `Attach up to ${RFQ_ATTACHMENT_MAX_FILES} files.`;
  }
  if (files.reduce((bytes, file) => bytes + file.size, 0) > RFQ_ATTACHMENT_BUDGET) {
    return 'Attachments must total 4 MB or less. Remove a file or email your documents separately to rfq@orbit-surplus.com.';
  }
  return null;
}
