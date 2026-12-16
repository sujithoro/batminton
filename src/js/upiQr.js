import QRCode from 'qrcode';
import { formatInr } from '../data/courtRentalData.ts';
import { escapeHtml, icon } from './html.js';

export const ARENA_UPI_ID = 'shuttleline.arena@okicici';
export const ARENA_MERCHANT_NAME = 'ShuttleLine India Arena';

export function buildUpiUri(amountInr, purposeNote) {
  return `upi://pay?pa=${encodeURIComponent(ARENA_UPI_ID)}&pn=${encodeURIComponent(
    ARENA_MERCHANT_NAME
  )}&am=${Number(amountInr).toFixed(2)}&cu=INR&tn=${encodeURIComponent(
    String(purposeNote).slice(0, 48)
  )}`;
}

export function renderUpiQrBoxHtml({
  amountInr,
  title,
  purposeNote,
  paymentRef,
  inputId,
  inputDataAction,
  submitLabel,
  submitting = false,
  insideForm = false,
  confirmAction = '',
  cancelAction = '',
}) {
  const upiUri = buildUpiUri(amountInr, purposeNote);

  return `
    <div class="p-4 sm:p-5 rounded-xl bg-[#F7F8F7] dark:bg-[#16261E] border border-[#0F7652]/40 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E6E3] dark:border-[#243B2F] pb-3">
        <div>
          <p class="text-xs font-semibold text-[#0F7652] dark:text-[#4ADE80] inline-flex items-center gap-1.5">
            ${icon('qrCode', 'w-3.5 h-3.5')}
            <span>UPI QR Payment Procedure</span>
          </p>
          <h4 class="font-display text-lg font-bold text-[#0E1A14] dark:text-white mt-0.5">
            ${escapeHtml(title)}
          </h4>
        </div>
        <div class="text-right">
          <span class="text-[11px] text-[#5A6B62] dark:text-[#9EB0A6] block">Payable Amount</span>
          <span class="font-mono text-xl font-bold tabular-nums text-[#0F7652] dark:text-[#4ADE80]">
            ${escapeHtml(formatInr(amountInr))}
          </span>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
        <div class="sm:col-span-5 flex flex-col items-center">
          <div class="p-2.5 bg-white rounded-xl border border-[#E2E6E3] w-40 h-40 flex items-center justify-center">
            <img
              data-upi-qr-uri="${escapeHtml(upiUri)}"
              alt="UPI Payment QR code for ${escapeHtml(formatInr(amountInr))}"
              class="w-36 h-36 object-contain hidden"
            />
            <span data-upi-qr-loading class="text-xs text-[#5A6B62]">Generating QR...</span>
          </div>
          <button type="button" data-action="copy-upi-id"
            class="mt-2 min-h-[32px] px-2.5 py-1 rounded-md border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] text-[11px] font-mono text-[#0E1A14] dark:text-[#F1F5F3] inline-flex items-center gap-1.5 cursor-pointer hover:border-[#0F7652]">
            <span>${escapeHtml(ARENA_UPI_ID)}</span>
            <span data-copy-upi-label>${icon('copy', 'w-3 h-3 text-[#5A6B62] dark:text-[#9EB0A6]')}</span>
          </button>
        </div>

        <div class="sm:col-span-7 space-y-2.5">
          <ol class="space-y-1.5 text-xs text-[#4A5951] dark:text-[#C5D2CB]">
            <li><strong class="text-[#0E1A14] dark:text-white">1. Scan QR Code:</strong> Open GPay, PhonePe, Paytm, or BHIM and scan this QR.</li>
            <li><strong class="text-[#0E1A14] dark:text-white">2. Complete Payment:</strong> Verify recipient <em>${escapeHtml(ARENA_MERCHANT_NAME)}</em> and pay <span class="font-mono font-semibold tabular-nums text-[#0E1A14] dark:text-white">${escapeHtml(formatInr(amountInr))}</span>.</li>
            <li><strong class="text-[#0E1A14] dark:text-white">3. Enter UTR / Ref ID:</strong> Paste your 12-digit UPI transaction reference below to confirm.</li>
          </ol>

          <div>
            <label for="${escapeHtml(inputId)}" class="block text-[11px] font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
              UPI Transaction ID / UTR Reference *
            </label>
            <input
              id="${escapeHtml(inputId)}"
              data-input="${escapeHtml(inputDataAction)}"
              type="text"
              required
              minlength="6"
              maxlength="40"
              value="${escapeHtml(paymentRef)}"
              placeholder="e.g. 434912345678 or UPI-REF"
              class="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs font-mono text-[#0E1A14] dark:text-[#F1F5F3]"
            />
          </div>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E6E3] dark:border-[#243B2F]">
        ${
          cancelAction
            ? `<button type="button" data-action="${escapeHtml(cancelAction)}"
                class="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] text-xs font-semibold text-[#4A5951] dark:text-[#9EB0A6] cursor-pointer">
                Back to Details
              </button>`
            : `<span class="text-[11px] text-[#5A6B62] dark:text-[#9EB0A6] inline-flex items-center gap-1">
                ${icon('shieldCheck', 'w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]')}
                <span>Instant UPI QR Confirmation</span>
              </span>`
        }

        <button
          type="${insideForm ? 'submit' : 'button'}"
          ${!insideForm && confirmAction ? `data-action="${escapeHtml(confirmAction)}"` : ''}
          ${submitting ? 'disabled' : ''}
          class="min-h-[40px] px-4 py-2 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer">
          ${icon('qrCode', 'w-3.5 h-3.5')}
          <span>${submitting ? 'Confirming...' : escapeHtml(submitLabel)}</span>
        </button>
      </div>
    </div>
  `;
}

export function hydrateUpiQrImages(root = document) {
  const imgs = root.querySelectorAll('img[data-upi-qr-uri]');
  imgs.forEach((img) => {
    const uri = img.getAttribute('data-upi-qr-uri');
    if (!uri) return;
    QRCode.toDataURL(uri, {
      width: 220,
      margin: 2,
      color: { dark: '#0E1A14', light: '#FFFFFF' },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        img.src = url;
        img.classList.remove('hidden');
        const loader = img.parentElement?.querySelector('[data-upi-qr-loading]');
        if (loader) loader.classList.add('hidden');
      })
      .catch(() => {
        const loader = img.parentElement?.querySelector('[data-upi-qr-loading]');
        if (loader) loader.textContent = 'UPI ID Ready';
      });
  });
}
