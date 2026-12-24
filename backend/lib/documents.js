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
  // Draw first, then stream: this page awaits the QR mid-way, so the document
  // must not be finalised until every mark is placed.
  const NAVY = '#1c3f66';
  const BRASS = template.accent || '#b8842f';
  const INK = '#243142';
  const MUTE = '#6b7280';
  const W = 842;
  const H = 595;
  const CX = W / 2;

  // Ivory ground with a double rule: navy outside, a fine brass line within.
  doc.rect(0, 0, W, H).fill('#ffffff');
  doc.rect(16, 16, W - 32, H - 32).fill('#fcfaf5');
  doc.rect(22, 22, W - 44, H - 44).lineWidth(2.4).stroke(NAVY);
  doc.rect(30, 30, W - 60, H - 60).lineWidth(0.8).stroke(BRASS);

  // Registration ticks at the inner corners — a nod to the field-notebook identity.
  const tick = (x, y, dx, dy) => {
    doc.moveTo(x, y).lineTo(x + dx, y).moveTo(x, y).lineTo(x, y + dy).lineWidth(1.1).stroke(BRASS);
  };
  tick(38, 38, 15, 15); tick(W - 38, 38, -15, 15);
  tick(38, H - 38, 15, -15); tick(W - 38, H - 38, -15, -15);

  // The RisyLab mark: navy tile, pinched hourglass, brass node.
  const mark = (cx, cy, size) => {
    const h = size / 2;
    doc.roundedRect(cx - h, cy - h, size, size, size * 0.26).fill(NAVY);
    const l = cx - 0.24 * size, r = cx + 0.24 * size, ty = cy - 0.22 * size, by = cy + 0.22 * size;
    doc.moveTo(l, ty).lineTo(r, ty).lineTo(cx, cy).fill('#ffffff');
    doc.moveTo(cx, cy).lineTo(l, by).lineTo(r, by).fill('#ffffff');
    doc.circle(cx, cy, size * 0.075).fill(BRASS);
  };

  mark(CX, 68, 40);
  doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(15).text('RISYLAB', 0, 96, { align: 'center', characterSpacing: 3 });
  doc.fillColor(BRASS).font('Helvetica').fontSize(7.5).text('RESEARCH & INNOVATION SOCIETY FOR YOUTH', 0, 116, { align: 'center', characterSpacing: 1.6 });

  // Title, set in the serif to echo the site's editorial headings.
  doc.fillColor(INK).font('Times-Roman').fontSize(19).text('Certificate of ' + String(certificate.type || 'participation').replace(/^./, (c) => c.toUpperCase()), 0, 150, { align: 'center', characterSpacing: 1 });
  doc.moveTo(CX - 48, 185).lineTo(CX + 48, 185).lineWidth(1).stroke(BRASS);

  doc.fillColor(MUTE).font('Times-Italic').fontSize(11).text('This certificate is proudly presented to', 0, 198, { align: 'center' });

  // A long name steps down in size until it fits on one line, so it never
  // wraps into the ornament below.
  const name = String(certificate.recipient_name || '').trim();
  let nameSize = 36;
  doc.font('Times-Bold');
  while (nameSize > 18 && doc.fontSize(nameSize).widthOfString(name) > W - 150) nameSize -= 1;
  doc.fillColor(NAVY).fontSize(nameSize).text(name, 60, 224 + (36 - nameSize) * 0.55, { align: 'center', width: W - 120, lineBreak: false });

  // Centre ornament: a slim brass rule pinched by a small diamond.
  doc.moveTo(CX - 160, 282).lineTo(CX - 8, 282).moveTo(CX + 8, 282).lineTo(CX + 160, 282).lineWidth(0.8).stroke(BRASS);
  doc.save().translate(CX, 282).rotate(45).rect(-3.2, -3.2, 6.4, 6.4).fill(BRASS).restore();

  doc.fillColor(INK).font('Times-Roman').fontSize(13).text(certificate.title, 100, 300, { align: 'center', width: W - 200 });

  const issued = certificate.issued_on || new Date().toISOString().slice(0, 10);
  doc.fillColor(MUTE).font('Times-Italic').fontSize(10).text(`Issued on ${issued}`, 100, 338, { align: 'center', width: W - 200 });

  // Signatory (left) and certificate id (right).
  doc.moveTo(160, 476).lineTo(340, 476).lineWidth(0.8).stroke('#b4bcc6');
  doc.fillColor(NAVY).font('Times-Bold').fontSize(11).text(certificate.signatory || 'RisyLab', 160, 482, { width: 180, align: 'center' });
  doc.fillColor(MUTE).font('Helvetica').fontSize(8).text(certificate.signatory_title || 'Authorised signatory', 160, 497, { width: 180, align: 'center' });

  doc.moveTo(W - 340, 476).lineTo(W - 160, 476).lineWidth(0.8).stroke('#b4bcc6');
  doc.fillColor(NAVY).font('Times-Bold').fontSize(11).text(certificate.cert_no, W - 340, 482, { width: 180, align: 'center' });
  doc.fillColor(MUTE).font('Helvetica').fontSize(8).text('Certificate ID', W - 340, 497, { width: 180, align: 'center' });

  // A measured brass seal: a graduated ring around a navy disc holding the mark.
  const seal = (cx, cy, R) => {
    doc.circle(cx, cy, R).lineWidth(1.4).stroke(BRASS);
    doc.circle(cx, cy, R - 4).lineWidth(0.6).stroke(BRASS);
    for (let a = 0; a < 60; a += 1) {
      const t = (a / 60) * Math.PI * 2;
      const r1 = R - 4, r2 = a % 5 === 0 ? R - 9 : R - 6.5;
      doc.moveTo(cx + Math.cos(t) * r1, cy + Math.sin(t) * r1)
        .lineTo(cx + Math.cos(t) * r2, cy + Math.sin(t) * r2).lineWidth(0.5).stroke(BRASS);
    }
    doc.circle(cx, cy, R - 12).fill(NAVY);
    const l = cx - 0.3 * (R - 12), r = cx + 0.3 * (R - 12), ty = cy - 0.28 * (R - 12), by = cy + 0.28 * (R - 12);
    doc.moveTo(l, ty).lineTo(r, ty).lineTo(cx, cy).fill('#ffffff');
    doc.moveTo(cx, cy).lineTo(l, by).lineTo(r, by).fill('#ffffff');
    doc.circle(cx, cy, (R - 12) * 0.09).fill(BRASS);
  };
  seal(CX, 452, 34);

  try {
    const qr = await qrPng(publicUrl(`/verify/certificate/${certificate.cert_no}`), 260);
    doc.image(qr, 66, 452, { width: 58, height: 58 });
    doc.fillColor(MUTE).font('Helvetica').fontSize(6.5).text('Scan to verify', 58, 514, { width: 74, align: 'center' });
  } catch {
    /* verification URL is printed at the bottom instead */
  }

  doc.fillColor('#9aa3af').font('Helvetica').fontSize(7).text(publicUrl(`/verify/certificate/${certificate.cert_no}`), 0, H - 44, { align: 'center' });

  await streamToFile(doc, target);
  return target;
}
