import { eq } from 'drizzle-orm';
import { db, schema } from '../db/index.js';
import { certificatePdf } from './documents.js';

export async function certificateFile(row) {
  const template = row.templateId
    ? (await db.select().from(schema.certificateTemplates).where(eq(schema.certificateTemplates.id, row.templateId)))[0]
    : {};
  return certificatePdf({
    cert_no: row.certNo, type: row.type, title: row.title, recipient_name: row.recipientName,
    issued_on: row.issuedOn, signatory: row.signatory, signatory_title: row.signatoryTitle,
  }, template || {});
}
