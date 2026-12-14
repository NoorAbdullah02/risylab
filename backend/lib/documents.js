import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import { createWriteStream } from 'node:fs';
import { join } from 'node:path';
import { STORAGE_DIR } from '../db/index.js';

const PINK = '#e6007e';
const DARK = '#12121a';

export function publicUrl(path = '') {
  const base = process.env.PUBLIC_URL || process.env.APP_URL || 'http://127.0.0.1:3000';
  return `${base.replace(/\/$/, '')}${path}`;
}

export async function qrPng(text, size = 300) {
  return QRCode.toBuffer(text, { width: size, margin: 1, color: { dark: '#12121a', light: '#ffffff' } });
}

export async function qrDataUrl(text, size = 240) {
  return QRCode.toDataURL(text, { width: size, margin: 1 });
}

function streamToFile(doc, target) {
  return new Promise((resolve, reject) => {
    const stream = createWriteStream(target);
    doc.pipe(stream);
    stream.on('finish', () => resolve(target));
    stream.on('error', reject);
    doc.end();
  });
}

/** 242 x 153 pt card (85.6 x 54 mm at a readable scale). */
export async function memberCardPdf(member, { verifyUrl, photoPath } = {}) {
  const doc = new PDFDocument({ size: [242, 153], margin: 0 });
  const target = join(STORAGE_DIR, 'private', `card-${member.id}-${Date.now()}.pdf`);
  const done = streamToFile(doc, target);

  doc.rect(0, 0, 242, 153).fill('#0d0d14');
  doc.rect(0, 0, 242, 6).fill(PINK);
  doc.rect(0, 0, 78, 153).fill('#151522');
  doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(11).text('RISY', 10, 16);
  doc.fillColor(PINK).font('Helvetica-Bold').fontSize(6).text('LAB', 34, 16);
  doc.fillColor('#9ca3af').font('Helvetica').fontSize(4.6).text('RESEARCH & INNOVATION', 10, 29);
  doc.fillColor('#9ca3af').font('Helvetica').fontSize(4.6).text('SOCIETY FOR YOUTH', 10, 35);

  if (photoPath) {
    try {
      doc.image(photoPath, 10, 44, { fit: [58, 68], align: 'center', valign: 'center' });
    } catch {
      doc.rect(10, 44, 58, 68).fill('#232334');
    }
  } else {
    doc.rect(10, 44, 58, 68).fill('#232334');
    doc.fillColor('#4b5563').font('Helvetica-Bold').fontSize(20).text(
      (member.full_name || '?').split(' ').map((p) => p[0]).slice(0, 2).join(''),
      10, 70, { width: 58, align: 'center' },
    );
  }

  const statusColor = member.status === 'active' ? '#22c55e' : member.status === 'suspended' ? '#f59e0b' : '#ef4444';
  doc.circle(14, 142, 2.2).fill(statusColor);
  doc.fillColor('#d1d5db').font('Helvetica').fontSize(4.6).text(String(member.member_no || ''), 20, 139);

  doc.fillColor('#ffffff').font('Helvetica-Bold').fontSize(10).text(String(member.full_name || ''), 86, 22, { width: 148 });
  doc.fillColor(PINK).font('Helvetica-Bold').fontSize(5.6).text(String(member.position || 'Member').toUpperCase(), 86, 38, { width: 148 });
  doc.fillColor('#9ca3af').font('Helvetica').fontSize(5).text(String(member.institution || member.department || 'RisyLab'), 86, 48, { width: 148 });

  const meta = [
    ['MEMBER ID', String(member.member_no || '')],
    ['CATEGORY', String(member.category || '').replace(/^./, (c) => c.toUpperCase())],
    ['JOINED', String(member.joined_on || '')],
    ['VALID UNTIL', member.expires_on ? String(member.expires_on) : 'No expiry'],
  ];
  let y = 64;
  for (const [label, value] of meta) {
    doc.fillColor('#6b7280').font('Helvetica').fontSize(4.2).text(label, 86, y);
    doc.fillColor('#e5e7eb').font('Helvetica-Bold').fontSize(5.4).text(value, 86, y + 5.5, { width: 110 });
    y += 15;
  }

  try {
    const qr = await qrPng(verifyUrl, 240);
    doc.image(qr, 196, 112, { width: 38, height: 38 });
  } catch {
    /* QR is optional in the PDF, the verify URL is printed below */
  }
  doc.fillColor('#6b7280').font('Helvetica').fontSize(3.6).text('Scan to verify', 194, 103);
  doc.fillColor('#4b5563').font('Helvetica').fontSize(3.8).text(verifyUrl.replace(/^https?:\/\//, ''), 86, 136, { width: 150 });
  doc.fillColor(PINK).font('Helvetica-Bold').fontSize(4.4).text('RISYLAB.ORG', 196, 16, { width: 40, align: 'right' });

  await done;
  return target;
}

export async function certificatePdf(certificate, template = {}) {
  const doc = new PDFDocument({ size: 'A4', layout: 'landscape', margin: 0 });
  const target = join(STORAGE_DIR, 'private', `certificate-${certificate.cert_no}.pdf`);
  const done = streamToFile(doc, target);
  const accent = template.accent || PINK;
  const W = 842;
  const H = 595;

  doc.rect(0, 0, W, H).fill('#ffffff');
  doc.rect(0, 0, W, 14).fill(accent);
  doc.rect(0, H - 14, W, 14).fill(accent);
  doc.rect(28, 28, W - 56, H - 56).lineWidth(0.8).stroke('#e5e7eb');

  doc.fillColor(accent).font('Helvetica-Bold').fontSize(12).text('RISYLAB', 60, 70);
  doc.fillColor('#6b7280').font('Helvetica').fontSize(8).text('RESEARCH & INNOVATION SOCIETY FOR YOUTH', 60, 88);

  doc.fillColor('#111827').font('Helvetica').fontSize(15).text('CERTIFICATE OF ' + String(certificate.type || 'participation').toUpperCase(), 0, 150, { align: 'center' });
  doc.fillColor('#9ca3af').font('Helvetica-Oblique').fontSize(10).text('This certificate is proudly presented to', 0, 190, { align: 'center' });

  doc.fillColor('#111827').font('Helvetica-Bold').fontSize(34).text(certificate.recipient_name, 60, 222, { align: 'center', width: W - 120 });
  doc.moveTo(W / 2 - 150, 275).lineTo(W / 2 + 150, 275).lineWidth(1).stroke(accent);

  doc.fillColor('#4b5563').font('Helvetica').fontSize(12).text(certificate.title, 90, 296, { align: 'center', width: W - 180 });

  const issued = certificate.issued_on || new Date().toISOString().slice(0, 10);
  doc.fillColor('#6b7280').font('Helvetica').fontSize(9).text(`Issued on ${issued}`, 90, 340, { align: 'center', width: W - 180 });

  doc.moveTo(120, 460).lineTo(320, 460).lineWidth(0.8).stroke('#9ca3af');
  doc.fillColor('#111827').font('Helvetica-Bold').fontSize(10).text(certificate.signatory || 'RisyLab', 120, 466, { width: 200, align: 'center' });
  doc.fillColor('#6b7280').font('Helvetica').fontSize(8).text(certificate.signatory_title || 'Authorised signatory', 120, 479, { width: 200, align: 'center' });

  doc.moveTo(W - 320, 460).lineTo(W - 120, 460).lineWidth(0.8).stroke('#9ca3af');
  doc.fillColor('#111827').font('Helvetica-Bold').fontSize(10).text(certificate.cert_no, W - 320, 466, { width: 200, align: 'center' });
  doc.fillColor('#6b7280').font('Helvetica').fontSize(8).text('Certificate ID', W - 320, 479, { width: 200, align: 'center' });

  try {
    const qr = await qrPng(publicUrl(`/verify/certificate/${certificate.cert_no}`), 260);
    doc.image(qr, W - 120, 60, { width: 60, height: 60 });
    doc.fillColor('#9ca3af').font('Helvetica').fontSize(6).text('Scan to verify', W - 130, 124, { width: 80, align: 'center' });
  } catch {
    /* verification URL is printed at the bottom instead */
  }

  doc.fillColor('#9ca3af').font('Helvetica').fontSize(7).text(publicUrl(`/verify/certificate/${certificate.cert_no}`), 60, H - 50);

  await done;
  return target;
}
