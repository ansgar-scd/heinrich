import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import type { ArchiveData, ArchivePost } from '../types/data';
import { formatBerlinDate, formatCompact, formatNumber } from './format';
import { shareOrDownloadBlob } from './exportShareCard';

export async function exportStorybookPdf(
  archive: ArchiveData,
  onProgress?: (pct: number) => void
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = 210;
  const pageH = 297;
  const margin = 18;
  const contentW = pageW - margin * 2;

  // Cover page
  doc.setFillColor(11, 11, 13);
  doc.rect(0, 0, pageW, pageH, 'F');

  doc.setDrawColor(212, 175, 106);
  doc.setLineWidth(0.5);
  doc.roundedRect(margin, margin, contentW, pageH - margin * 2, 6, 6);

  doc.setTextColor(212, 175, 106);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('FÜR HEINRICH  ·  WEIHNACHTEN 2026', pageW / 2, 62, { align: 'center' });

  doc.setTextColor(245, 245, 247);
  doc.setFont('times', 'bold');
  doc.setFontSize(34);
  doc.text('Heinrich 80er', pageW / 2, 112, { align: 'center' });

  doc.setFont('times', 'italic');
  doc.setFontSize(20);
  doc.setTextColor(250, 45, 72);
  doc.text('Das 80er-Storybook — Replay ’26', pageW / 2, 128, { align: 'center' });

  doc.setTextColor(161, 161, 166);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text(
    `${formatNumber(archive.summary.totalPosts)} Song-Geschichten · ${formatCompact(archive.summary.totalViews)} Aufrufe · @heinrich80er`,
    pageW / 2,
    154,
    { align: 'center' }
  );

  doc.setFontSize(10);
  doc.text('Alle Geschichten chronologisch gesammelt mit TikTok-QR-Codes.', pageW / 2, 252, {
    align: 'center',
  });

  // Sort chronologically for reading
  const posts: ArchivePost[] = [...archive.posts].sort(
    (a, b) => new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime()
  );

  // Table of contents (compact 2-column index)
  doc.addPage();
  doc.setTextColor(29, 29, 31);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('Inhaltsverzeichnis', margin, 24);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(81, 81, 84);

  let tocY = 34;
  let col = 0;
  const colW = (contentW - 8) / 2;

  for (let i = 0; i < posts.length; i++) {
    const p = posts[i];
    const x = margin + col * (colW + 8);
    const label = `${i + 1}. ${p.artist} – ${p.title}${p.releaseYear ? ` (${p.releaseYear})` : ''}`;
    const clipped = label.length > 52 ? label.slice(0, 51) + '…' : label;
    doc.text(clipped, x, tocY);
    tocY += 4.6;
    if (tocY > pageH - 18) {
      if (col === 0) {
        col = 1;
        tocY = 34;
      } else {
        doc.addPage();
        col = 0;
        tocY = 24;
      }
    }
  }

  // Story entries (2 stories per page cleanly laid out with QR codes)
  doc.addPage();
  let y = 22;

  for (let i = 0; i < posts.length; i++) {
    const p = posts[i];
    if (i % 15 === 0) {
      onProgress?.(Math.round((i / posts.length) * 100));
      await new Promise((r) => setTimeout(r, 0));
    }

    const bodyLines = doc.splitTextToSize(p.story || '—', contentW - 26);
    const neededHeight = 22 + bodyLines.length * 4.5 + 14;

    if (y + neededHeight > pageH - 18) {
      doc.addPage();
      y = 22;
    }

    // Header
    doc.setFont('times', 'bold');
    doc.setFontSize(13.5);
    doc.setTextColor(29, 29, 31);
    doc.text(`${p.artist} – ${p.title}`, margin, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(140, 109, 31);
    doc.text(
      `${p.releaseYear || '80er'} · ${p.subGenre} · ${formatBerlinDate(p.publishedAt)} · ${formatNumber(p.metrics.views)} Views`,
      margin,
      y + 5.2
    );

    // QR Code right side
    try {
      const qrDataUrl = await QRCode.toDataURL(p.tiktokUrl, {
        width: 96,
        margin: 1,
        color: { dark: '#1D1D1F', light: '#FFFFFF' },
      });
      doc.addImage(qrDataUrl, 'PNG', pageW - margin - 20, y - 3, 20, 20);
      doc.link(pageW - margin - 20, y - 3, 20, 20, { url: p.tiktokUrl });
    } catch {
      // Ignore QR error
    }

    // Story text
    doc.setFont('times', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(40, 40, 44);
    doc.text(bodyLines, margin, y + 11.5);

    y += Math.max(26, 13 + bodyLines.length * 4.4);

    // Subtle divider
    doc.setDrawColor(225, 225, 230);
    doc.setLineWidth(0.25);
    doc.line(margin, y, pageW - margin, y);
    y += 8;
  }

  onProgress?.(100);
  const blob = doc.output('blob');
  return shareOrDownloadBlob(
    blob,
    'heinrich80er-storybook-2026.pdf',
    'Heinrich 80er — 80er-Storybook (PDF)'
  );
}
