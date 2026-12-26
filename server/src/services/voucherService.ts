import crypto from 'node:crypto';
import { getDb, parseJson } from '../db/database.js';

function generateDeterministicQrSvg(seed: string): string {
  const hash = crypto.createHash('sha256').update(seed).digest();
  const size = 21;
  const cell = 5;
  const pad = 10;
  const total = size * cell + pad * 2;
  const rects: string[] = [];

  const isFinder = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const dark = r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4);
        if (dark) {
          rects.push(`<rect x="${pad + (c0 + c) * cell}" y="${pad + (r0 + r) * cell}" width="${cell}" height="${cell}" fill="#0B1F3A"/>`);
        }
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (isFinder(r, c)) continue;
      const bitIndex = (r * size + c) % 256;
      const byte = hash[Math.floor(bitIndex / 8)];
      const bit = (byte >> (bitIndex % 8)) & 1;
      if (bit) {
        rects.push(`<rect x="${pad + c * cell}" y="${pad + r * cell}" width="${cell}" height="${cell}" fill="#0B1F3A"/>`);
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${total}" height="${total}" viewBox="0 0 ${total} ${total}"><rect width="${total}" height="${total}" fill="#ffffff" rx="6"/>${rects.join('')}</svg>`;
}

export function getVoucherData(voucherCode: string) {
  const db = getDb();
  const item = db
    .prepare(
      `SELECT bi.*, b.booking_reference, b.customer_json, b.passengers_json, b.currency, b.created_at AS booked_at,
              b.payment_status, b.status AS booking_status
       FROM booking_items bi
       JOIN bookings b ON b.id = bi.booking_id
       WHERE bi.voucher_code = ?`
    )
    .get(voucherCode) as
    | {
        id: string;
        booking_id: string;
        booking_reference: string;
        category: string;
        supplier_name: string;
        supplier_booking_ref: string;
        product_name: string;
        subtitle: string;
        image: string;
        destination_name: string;
        travel_date: string;
        end_date: string | null;
        quantity: number;
        details_json: string;
        guests_json: string;
        cancellation_policy: string;
        status: string;
        voucher_code: string;
        customer_json: string;
        passengers_json: string;
        booked_at: string;
        payment_status: string;
      }
    | undefined;

  if (!item) return null;

  const customer = parseJson<Record<string, string>>(item.customer_json, {});
  const details = parseJson<Record<string, unknown>>(item.details_json, {});
  const guests = parseJson<Record<string, unknown>>(item.guests_json, {});
  const qrSvg = generateDeterministicQrSvg(`${item.voucher_code}|${item.booking_reference}|${item.supplier_booking_ref}`);

  return {
    voucherCode: item.voucher_code,
    bookingReference: item.booking_reference,
    supplierName: item.supplier_name,
    supplierBookingRef: item.supplier_booking_ref,
    category: item.category,
    productName: item.product_name,
    subtitle: item.subtitle,
    destinationName: item.destination_name,
    travelDate: item.travel_date,
    endDate: item.end_date,
    quantity: item.quantity,
    status: item.status,
    paymentStatus: item.payment_status,
    cancellationPolicy: item.cancellation_policy,
    leadGuest: `${customer.firstName ?? ''} ${customer.lastName ?? ''}`.trim() || 'Guest',
    customerEmail: customer.email ?? '',
    customerPhone: customer.phone ?? '',
    details,
    guests,
    bookedAt: item.booked_at,
    qrSvg,
    supportPhone: '+971 4 550 8900',
    supportEmail: 'support@solaradmc.com',
  };
}

export function renderVoucherHtml(voucherCode: string): string | null {
  const v = getVoucherData(voucherCode);
  if (!v) return null;

  const detailRows: Array<[string, string]> = [
    ['Destination', v.destinationName],
    ['Service Date', v.endDate ? `${v.travelDate} → ${v.endDate}` : v.travelDate],
    ['Lead Guest', v.leadGuest],
    ['Quantity / Units', String(v.quantity)],
    ['Supplier Ref', v.supplierBookingRef],
    ['Supplier', v.supplierName],
  ];

  if (v.details.boardBasis) detailRows.push(['Board Basis', String(v.details.boardBasis)]);
  if (v.details.timeSlot) detailRows.push(['Time Slot', String(v.details.timeSlot)]);
  if (v.details.meetingPoint) detailRows.push(['Meeting Point', String(v.details.meetingPoint)]);
  if (v.details.pickupLocation) detailRows.push(['Pickup', String(v.details.pickupLocation)]);
  if (v.details.dropoffLocation) detailRows.push(['Drop-off', String(v.details.dropoffLocation)]);
  if (v.details.flightNumber) detailRows.push(['Flight Number', String(v.details.flightNumber)]);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>E-Voucher ${v.voucherCode} — Solara DMC</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f3f4f6; margin: 0; padding: 32px; color: #0f172a; }
    .card { max-width: 780px; margin: 0 auto; background: #fff; border-radius: 16px; overflow: hidden; box-shadow: 0 12px 32px rgba(15,23,42,0.08); border: 1px solid #e5e7eb; }
    .header { background: linear-gradient(135deg, #0b1f3a 0%, #16325b 100%); color: #fff; padding: 28px 36px; display: flex; justify-content: space-between; align-items: center; }
    .brand { font-size: 22px; font-weight: 800; letter-spacing: -0.02em; }
    .brand span { color: #f59e0b; }
    .badge { background: #10b981; color: #fff; padding: 6px 14px; border-radius: 999px; font-size: 12px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; }
    .body { padding: 32px 36px; }
    .top { display: flex; justify-content: space-between; gap: 24px; border-bottom: 1px dashed #cbd5e1; padding-bottom: 24px; margin-bottom: 24px; }
    .title { font-size: 22px; font-weight: 700; margin: 6px 0; color: #0b1f3a; }
    .sub { color: #475569; font-size: 14px; }
    .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; margin-bottom: 24px; }
    .cell { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 16px; }
    .label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; font-weight: 600; }
    .val { font-size: 14px; font-weight: 600; color: #0f172a; margin-top: 4px; }
    .policy { background: #fffbeb; border: 1px solid #fde68a; border-radius: 10px; padding: 14px 18px; font-size: 13px; color: #92400e; }
    .footer { background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 18px 36px; font-size: 12px; color: #64748b; display: flex; justify-content: space-between; }
    .print-btn { margin: 20px auto 0; display: block; padding: 10px 22px; background: #0b1f3a; color: #fff; border: none; border-radius: 8px; font-weight: 600; cursor: pointer; }
    @media print { body { background: #fff; padding: 0; } .print-btn { display: none; } .card { box-shadow: none; border: none; } }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div>
        <div class="brand">Solara <span>DMC</span></div>
        <div style="font-size:12px;opacity:0.8;margin-top:4px;">Confirmed ${v.category.toUpperCase()} E-VOUCHER</div>
      </div>
      <div class="badge">${v.status}</div>
    </div>
    <div class="body">
      <div class="top">
        <div>
          <div style="font-size:12px;color:#64748b;font-weight:600;">VOUCHER CODE: <strong style="color:#0b1f3a;">${v.voucherCode}</strong> &nbsp;·&nbsp; BOOKING: <strong style="color:#0b1f3a;">${v.bookingReference}</strong></div>
          <div class="title">${v.productName}</div>
          <div class="sub">${v.subtitle}</div>
        </div>
        <div>${v.qrSvg}</div>
      </div>
      <div class="grid">
        ${detailRows.map(([k, val]) => `<div class="cell"><div class="label">${k}</div><div class="val">${val}</div></div>`).join('')}
      </div>
      <div class="policy"><strong>Cancellation Policy:</strong> ${v.cancellationPolicy}</div>
      <button class="print-btn" onclick="window.print()">Print / Save as PDF</button>
    </div>
    <div class="footer">
      <span>24/7 Concierge: ${v.supportPhone} · ${v.supportEmail}</span>
      <span>Present this voucher (digital or printed) upon arrival.</span>
    </div>
  </div>
</body>
</html>`;
}
