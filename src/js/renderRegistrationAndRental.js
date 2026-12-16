import {
  COURT_ADD_ONS,
  RENTAL_COURTS,
  RENTAL_DATES,
  RENTAL_TIME_SLOTS,
  formatInr,
  getTournamentEntryFeeInr,
} from './courtRentalData.js';
import { escapeHtml, icon } from './html.js';
import { renderUpiQrBoxHtml } from './upiQr.js';

export const MATCH_FORMATS = [
  {
    id: 'Singles',
    label: '🏸 Singles (2)',
    count: 2,
    slots: ['Side A · Player 1', 'Side B · Player 2'],
  },
  {
    id: 'Doubles',
    label: '👥 Doubles (4)',
    count: 4,
    slots: [
      'Team A · Player 1',
      'Team A · Player 2',
      'Team B · Player 1',
      'Team B · Player 2',
    ],
  },
  {
    id: 'Mixed Doubles',
    label: '⚡ Mixed Doubles (4)',
    count: 4,
    slots: [
      "Pair A · Men's Player",
      "Pair A · Women's Player",
      "Pair B · Men's Player",
      "Pair B · Women's Player",
    ],
  },
  {
    id: 'Solo Drill',
    label: '🎯 Solo Drill (1)',
    count: 1,
    slots: ['Player Name'],
  },
];

export function normalizeCourtNumber(raw) {
  const trimmed = String(raw || '').trim();
  if (/center court/i.test(trimmed)) return 'Court 1';
  const match = trimmed.match(/Court\s*([1-6])/i);
  if (match) return `Court ${match[1]}`;
  return trimmed;
}

function getSlotsForMatchTime(scheduledTime, status) {
  const hourMatch = String(scheduledTime || '').match(/(\d{1,2}):\d{2}/);
  let startHour = hourMatch ? Number(hourMatch[1]) : 14;
  if (startHour < 8 || startHour > 20) {
    startHour = 14;
  }
  const slot1 = RENTAL_TIME_SLOTS.find((s) =>
    s.startsWith(`${String(startHour).padStart(2, '0')}:`)
  );
  const nextHour = startHour + 1;
  const slot2 = RENTAL_TIME_SLOTS.find((s) =>
    s.startsWith(`${String(nextHour).padStart(2, '0')}:`)
  );
  if (status === 'LIVE' || status === 'UPCOMING') {
    return [slot1, slot2].filter(Boolean);
  }
  return slot1 ? [slot1] : [];
}

export function buildTournamentConflictsByCourt(matches, tournaments, selectedDateKey) {
  const map = {};
  const isToday = selectedDateKey === RENTAL_DATES[0].key;
  const isTomorrow = selectedDateKey === RENTAL_DATES[1].key;

  if (!isToday && !isTomorrow) return map;

  matches.forEach((m) => {
    if (m.status === 'COMPLETED') return;
    if (isTomorrow && m.status !== 'UPCOMING') return;

    const courtNum = normalizeCourtNumber(m.court);
    const tourney = tournaments.find((t) => t.id === m.tournamentId);
    const tourneyLabel = tourney ? tourney.name : 'Tournament Match';
    const blockedSlots = getSlotsForMatchTime(m.scheduledTime, m.status);

    if (!map[courtNum]) map[courtNum] = {};
    blockedSlots.forEach((slot) => {
      map[courtNum][slot] = {
        type: 'TOURNAMENT',
        label: 'Tournament',
        reason: `This court is unavailable for ${slot} — ${tourneyLabel} (${m.sideA.shortName} vs ${m.sideB.shortName}) is scheduled on ${courtNum}.`,
      };
    });
  });

  return map;
}

export function getSlotConflict(court, dateKey, slot, bookings, tournamentConflictsByCourt) {
  const tourneyConflict = tournamentConflictsByCourt[court.courtNumber]?.[slot];
  if (tourneyConflict) return tourneyConflict;

  const userBooking = bookings.find(
    (b) =>
      b.status === 'CONFIRMED' &&
      (b.courtId === court.id || b.courtName === court.name) &&
      b.dateKey === dateKey &&
      b.timeSlots.includes(slot)
  );
  if (userBooking) {
    return {
      type: 'BOOKED',
      label: 'Already Booked',
      reason: `This court is unavailable for ${slot} — already booked (Pass #${userBooking.bookingCode}).`,
    };
  }

  const venueBooked = court.bookedSlotsByDate[dateKey] ?? [];
  if (venueBooked.includes(slot)) {
    return {
      type: 'BOOKED',
      label: 'Already Booked',
      reason: `This court is unavailable for ${slot} — another player has already reserved this slot.`,
    };
  }

  return null;
}

export function formatLineup(bk) {
  const names = bk.playerNames ?? [];
  if (names.length === 0) return `${bk.playerCount} Players`;
  if (bk.matchFormat === 'Singles' && names.length >= 2) {
    return `${names[0]} vs ${names[1]}`;
  }
  if (
    (bk.matchFormat === 'Doubles' || bk.matchFormat === 'Mixed Doubles') &&
    names.length >= 4
  ) {
    return `${names[0]} & ${names[1]} vs ${names[2]} & ${names[3]}`;
  }
  return names.join(', ');
}

export function renderRegistrationToDom(state) {
  const { tournaments, regForm } = state;
  const activeTournament =
    tournaments.find((t) => t.id === regForm.tournamentId) ?? tournaments[0];

  const isDoubles =
    regForm.discipline === "Men's Doubles" ||
    regForm.discipline === "Women's Doubles" ||
    regForm.discipline === 'Mixed Doubles';

  const entryFeeInr = getTournamentEntryFeeInr(activeTournament, regForm.discipline);
  const receipt = regForm.submittedReceipt;

  const receiptEl = document.getElementById('reg-receipt-view');
  const formEl = document.getElementById('reg-form');

  if (receipt) {
    if (formEl) formEl.classList.add('hidden');
    if (receiptEl) {
      receiptEl.classList.remove('hidden');
      receiptEl.innerHTML = `
        <div class="flex items-start gap-3">
          ${icon('checkCircle', 'w-6 h-6 text-[#0F7652] dark:text-[#4ADE80] mt-0.5')}
          <div>
            <p class="text-xs font-mono font-semibold text-[#0F7652] dark:text-[#4ADE80]">
              TOURNAMENT ENTRY · ${escapeHtml(receipt.code)}
            </p>
            <h3 class="font-display text-2xl font-bold text-[#0E1A14] dark:text-white mt-0.5">
              Tournament Registration &amp; UPI Paid
            </h3>
            <p class="text-xs text-[#4A5951] dark:text-[#9EB0A6] mt-1">
              Your entry for ${escapeHtml(receipt.tournamentName)} has been sent to the Tournament Admin.
            </p>
          </div>
        </div>

        <div class="p-4 rounded-lg bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] space-y-1.5 text-xs">
          <p class="font-semibold text-[#0F7652] dark:text-[#4ADE80]">
            🏆 ${escapeHtml(receipt.tournamentName)}
          </p>
          <p class="text-[#0E1A14] dark:text-[#F1F5F3] font-semibold">
            ${
              receipt.partnerName
                ? `${escapeHtml(receipt.playerName)} &amp; ${escapeHtml(receipt.partnerName)}`
                : escapeHtml(receipt.playerName)
            }
          </p>
          <p class="text-[#4A5951] dark:text-[#9EB0A6]">
            ${escapeHtml(receipt.discipline)} · ${escapeHtml(receipt.category)} · ${escapeHtml(receipt.skillLevel)}
          </p>
          <p class="text-[#4A5951] dark:text-[#9EB0A6]">${escapeHtml(receipt.cityState)}</p>
          ${
            receipt.entryFeeInr
              ? `<div class="pt-2 mt-2 border-t border-[#E2E6E3] dark:border-[#243B2F] flex flex-wrap items-center justify-between gap-2">
                  <span class="font-mono font-semibold tabular-nums text-[#0F7652] dark:text-[#4ADE80]">
                    Paid ${escapeHtml(formatInr(receipt.entryFeeInr))} via UPI QR
                  </span>
                  ${
                    receipt.paymentRef
                      ? `<span class="font-mono text-[#5A6B62] dark:text-[#9EB0A6]">UTR: ${escapeHtml(receipt.paymentRef)}</span>`
                      : ''
                  }
                </div>`
              : ''
          }
        </div>

        <button type="button" data-action="reg-reset-receipt"
          class="min-h-[40px] px-4 py-2 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
          ${icon('userPlus', 'w-3.5 h-3.5')}
          <span>Register Another Tournament Entry</span>
        </button>
      `;
    }
    return;
  }

  if (receiptEl) {
    receiptEl.classList.add('hidden');
    receiptEl.innerHTML = '';
  }
  if (formEl) formEl.classList.remove('hidden');

  const subtitleEl = document.getElementById('reg-step-subtitle');
  if (subtitleEl) {
    subtitleEl.textContent = regForm.paymentStep
      ? 'Step 2 of 2: Complete UPI QR payment and enter UTR'
      : 'Step 1 of 2: Enter player & event details';
  }

  const feeLabelEl = document.getElementById('reg-fee-label');
  if (feeLabelEl) feeLabelEl.textContent = `Entry Fee (${isDoubles ? 'Pair' : 'Singles'})`;

  const feeAmountEl = document.getElementById('reg-fee-amount');
  if (feeAmountEl) feeAmountEl.textContent = formatInr(entryFeeInr);

  const step1El = document.getElementById('reg-step-1');
  const step2El = document.getElementById('reg-step-2');

  if (step1El) step1El.classList.toggle('hidden', Boolean(regForm.paymentStep));

  const tourneySelect = document.getElementById('reg-tournament');
  if (tourneySelect instanceof HTMLSelectElement) {
    const tourneyOptionsHtml = tournaments
      .map(
        (t) =>
          `<option value="${escapeHtml(t.id)}">${escapeHtml(t.name)} · ${escapeHtml(t.city)} (${escapeHtml(t.dates)})</option>`
      )
      .join('');
    if (tourneySelect.dataset.renderedSig !== String(tournaments.map((t) => t.id).join('|'))) {
      tourneySelect.innerHTML = tourneyOptionsHtml;
      tourneySelect.dataset.renderedSig = String(tournaments.map((t) => t.id).join('|'));
    }
    tourneySelect.value = activeTournament?.id ?? '';
  }

  const metaEl = document.getElementById('reg-tourney-meta');
  if (metaEl) {
    if (activeTournament) {
      metaEl.classList.remove('hidden');
      metaEl.innerHTML = `
        <span class="inline-flex items-center gap-1">
          ${icon('mapPin', 'w-3 h-3 text-[#0F7652] dark:text-[#4ADE80]')}
          ${escapeHtml(activeTournament.venue)}
        </span>
        <span class="inline-flex items-center gap-1">
          ${icon('calendar', 'w-3 h-3 text-[#0F7652] dark:text-[#4ADE80]')}
          ${escapeHtml(activeTournament.dates)}
        </span>
        <span class="inline-flex items-center gap-1 font-mono font-semibold text-[#0E1A14] dark:text-white">
          ${icon('trophy', 'w-3 h-3 text-[#0F7652] dark:text-[#4ADE80]')}
          ${escapeHtml(activeTournament.prizePurseUsd)}
        </span>
        <span class="font-mono font-semibold tabular-nums text-[#0F7652] dark:text-[#4ADE80]">
          Fee: ${escapeHtml(formatInr(entryFeeInr))}
        </span>
      `;
    } else {
      metaEl.classList.add('hidden');
    }
  }

  const discSelect = document.getElementById('reg-disc');
  if (discSelect instanceof HTMLSelectElement) discSelect.value = regForm.discipline;
  const catSelect = document.getElementById('reg-cat');
  if (catSelect instanceof HTMLSelectElement) catSelect.value = regForm.category;
  const skillSelect = document.getElementById('reg-skill');
  if (skillSelect instanceof HTMLSelectElement) skillSelect.value = regForm.skillLevel;

  const playersRow = document.getElementById('reg-players-row');
  if (playersRow) {
    playersRow.className = isDoubles ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : 'grid grid-cols-1 gap-3';
  }
  const nameLabel = document.getElementById('reg-name-label');
  if (nameLabel) nameLabel.textContent = isDoubles ? 'Player 1 Full Name' : 'Player Full Name';

  const partnerWrap = document.getElementById('reg-partner-wrap');
  if (partnerWrap) partnerWrap.classList.toggle('hidden', !isDoubles);

  const partnerLabel = document.getElementById('reg-partner-label');
  if (partnerLabel) {
    partnerLabel.textContent =
      regForm.discipline === 'Mixed Doubles' ? 'Partner Name (Mixed)' : 'Partner Full Name';
  }

  const partnerInput = document.getElementById('reg-partner');
  if (partnerInput instanceof HTMLInputElement) {
    partnerInput.required = isDoubles;
    if (partnerInput.value !== regForm.partnerName) partnerInput.value = regForm.partnerName;
  }

  const syncInputVal = (id, val) => {
    const el = document.getElementById(id);
    if (el instanceof HTMLInputElement && el.value !== val) el.value = val;
  };
  syncInputVal('reg-name', regForm.playerName);
  syncInputVal('reg-city', regForm.cityState);
  syncInputVal('reg-contact', regForm.contact);
  syncInputVal('reg-notes', regForm.notes);

  const proceedBtnLabel = document.getElementById('reg-proceed-btn-label');
  if (proceedBtnLabel) {
    proceedBtnLabel.textContent = `Proceed to UPI QR Payment (${formatInr(entryFeeInr)})`;
  }

  if (step2El) {
    if (regForm.paymentStep) {
      step2El.classList.remove('hidden');
      step2El.innerHTML = `
        <div class="p-3 rounded-lg bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] text-xs space-y-1">
          <p class="font-semibold text-[#0E1A14] dark:text-white">${escapeHtml(activeTournament?.name || '')}</p>
          <p class="text-[#4A5951] dark:text-[#9EB0A6]">
            ${
              isDoubles
                ? `${escapeHtml(regForm.playerName)} &amp; ${escapeHtml(regForm.partnerName)}`
                : escapeHtml(regForm.playerName)
            } · ${escapeHtml(regForm.discipline)} · ${escapeHtml(regForm.category)}
          </p>
        </div>

        ${renderUpiQrBoxHtml({
          amountInr: entryFeeInr,
          title: `${activeTournament?.name ?? 'Tournament'} Entry Fee`,
          purposeNote: `ENTRY-${activeTournament?.id ?? 'TRN'}-${regForm.discipline}`,
          paymentRef: regForm.paymentRef,
          inputId: 'reg-payment-ref',
          inputDataAction: 'reg-paymentRef',
          submitLabel: `Verify UTR & Submit Entry (${formatInr(entryFeeInr)})`,
          submitting: regForm.submitting,
          insideForm: true,
          cancelAction: 'reg-back-step',
        })}

        <p data-error-msg="reg" class="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] ${regForm.errorMsg ? '' : 'hidden'}">${escapeHtml(regForm.errorMsg)}</p>
      `;
    } else {
      step2El.classList.add('hidden');
      step2El.innerHTML = '';
    }
  }

  const errStep1 = step1El?.querySelector('[data-error-msg="reg"]');
  if (errStep1) {
    errStep1.textContent = regForm.errorMsg || '';
    errStep1.classList.toggle('hidden', !regForm.errorMsg);
  }
}

export function renderCourtRentalToDom(state) {
  const { courtBookings, matches, tournaments, rental } = state;

  const selectedCourt =
    RENTAL_COURTS.find((c) => c.id === rental.selectedCourtId) ?? RENTAL_COURTS[0];
  const selectedDate =
    RENTAL_DATES.find((d) => d.key === rental.selectedDateKey) ?? RENTAL_DATES[0];
  const activeFormatConfig =
    MATCH_FORMATS.find((f) => f.id === rental.matchFormat) ?? MATCH_FORMATS[0];

  const tournamentConflictsByCourt = buildTournamentConflictsByCourt(
    matches,
    tournaments,
    rental.selectedDateKey
  );

  const confirmedBookings = courtBookings.filter((b) => b.status === 'CONFIRMED');
  const courtSubtotal = rental.selectedSlots.length * selectedCourt.hourlyRateInr;
  const addOnsSubtotal = COURT_ADD_ONS.filter((a) =>
    rental.selectedAddOnIds.includes(a.id)
  ).reduce((sum, a) => sum + a.priceInr, 0);
  const totalPriceInr = courtSubtotal + addOnsSubtotal;

  document.querySelectorAll('[data-action="rental-view-mode"]').forEach((btn) => {
    const mode = btn.getAttribute('data-mode');
    const active = mode === rental.viewMode;
    btn.className = `min-h-[36px] px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
      active
        ? 'bg-white dark:bg-[#16261E] text-[#0E1A14] dark:text-[#F1F5F3] shadow-xs'
        : 'text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-[#F1F5F3]'
    }`;
  });

  const bookingsTabBtn = document.getElementById('rental-bookings-tab-btn');
  if (bookingsTabBtn) {
    bookingsTabBtn.textContent = `📋 My Bookings (${confirmedBookings.length})`;
  }

  const bookingsViewEl = document.getElementById('rental-bookings-view');
  const reserveViewEl = document.getElementById('rental-reserve-view');

  if (rental.viewMode === 'bookings') {
    if (reserveViewEl) reserveViewEl.classList.add('hidden');
    if (bookingsViewEl) {
      bookingsViewEl.classList.remove('hidden');
      bookingsViewEl.innerHTML = `
        <div class="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-6">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E6E3] dark:border-[#1E3328] mb-5">
            <div>
              <h3 class="font-display text-2xl font-bold text-[#0E1A14] dark:text-[#F1F5F3]">
                Your Confirmed Court Passes
              </h3>
              <p class="text-xs text-[#5A6B62] dark:text-[#9EB0A6] mt-0.5">
                Present your booking code &amp; UPI payment reference at the Arena Reception Desk 10 minutes before your session.
              </p>
            </div>
            <button type="button" data-action="rental-view-mode" data-mode="reserve"
              class="min-h-[40px] px-4 py-2 bg-[#0F7652] hover:bg-[#0B5D40] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer">
              + Book Another Court
            </button>
          </div>

          ${
            courtBookings.length === 0
              ? `<div class="py-12 text-center">
                  <p class="font-display text-2xl font-bold text-[#0E1A14] dark:text-[#F1F5F3]">No court reservations yet</p>
                  <p class="text-sm text-[#5A6B62] dark:text-[#9EB0A6] mt-1 mb-5">
                    Pick any open arena court, check hourly availability, pay via UPI QR, and reserve your slots.
                  </p>
                  <button type="button" data-action="rental-view-mode" data-mode="reserve"
                    class="min-h-[40px] px-5 py-2 bg-[#0F7652] hover:bg-[#0B5D40] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer">
                    Browse All Courts
                  </button>
                </div>`
              : `<div class="divide-y divide-[#E2E6E3] dark:divide-[#1E3328]">
                  ${courtBookings
                    .map((bk) => {
                      const isCancelled = bk.status === 'CANCELLED';
                      const displayPrice =
                        bk.totalPriceInr ?? (bk.totalPriceUsd ? bk.totalPriceUsd * 85 : 0);
                      return `
                        <div class="py-4 first:pt-0 last:pb-0 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                          isCancelled ? 'opacity-60' : ''
                        }">
                          <div class="space-y-1">
                            <div class="flex flex-wrap items-center gap-2 text-xs">
                              <span class="font-mono font-bold text-[#0F7652] dark:text-[#4ADE80]">#${escapeHtml(bk.bookingCode)}</span>
                              <span class="text-[#5A6B62] dark:text-[#9EB0A6]">·</span>
                              <span class="font-semibold ${
                                isCancelled
                                  ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
                                  : 'text-[#0F7652] dark:text-[#4ADE80]'
                              }">${isCancelled ? 'Cancelled' : 'Confirmed'}</span>
                              <span class="text-[#5A6B62] dark:text-[#9EB0A6]">·</span>
                              <span class="text-[#5A6B62] dark:text-[#9EB0A6]">
                                ${escapeHtml(bk.dateLabel)} · ${escapeHtml(bk.matchFormat ?? `${bk.playerCount} Players`)}
                              </span>
                              ${
                                bk.paymentRef
                                  ? `<span class="text-[#5A6B62] dark:text-[#9EB0A6]">·</span>
                                     <span class="font-mono text-[#0F7652] dark:text-[#4ADE80]">UPI Ref: ${escapeHtml(bk.paymentRef)}</span>`
                                  : ''
                              }
                            </div>
                            <h4 class="font-display text-xl font-bold text-[#0E1A14] dark:text-[#F1F5F3]">${escapeHtml(bk.courtName)}</h4>
                            <p class="text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3]">Players: ${escapeHtml(formatLineup(bk))}</p>
                            <p class="text-xs text-[#4A5951] dark:text-[#C5D2CB] font-mono tabular-nums">Slots: ${escapeHtml(bk.timeSlots.join(', '))}</p>
                            <p class="text-xs text-[#5A6B62] dark:text-[#9EB0A6]">
                              Booked by <strong class="text-[#0E1A14] dark:text-[#F1F5F3]">${escapeHtml(bk.bookerName)}</strong> (${escapeHtml(bk.bookerContact)})${
                                bk.addOns.length > 0 ? ` · Add-ons: ${escapeHtml(bk.addOns.join(', '))}` : ''
                              }
                            </p>
                          </div>

                          <div class="flex items-center justify-between lg:justify-end gap-4 shrink-0">
                            <div class="text-left lg:text-right">
                              <span class="text-xs text-[#5A6B62] dark:text-[#9EB0A6] block">Paid Total</span>
                              <span class="font-mono text-xl font-bold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3]">${escapeHtml(formatInr(displayPrice))}</span>
                            </div>
                            ${
                              !isCancelled
                                ? `<button type="button" data-action="rental-cancel-booking" data-id="${escapeHtml(bk.id)}"
                                    class="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] hover:border-[#B91C1C] text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] inline-flex items-center gap-1.5 transition-colors cursor-pointer">
                                    ${icon('trash', 'w-3.5 h-3.5')}
                                    <span>Release Slots</span>
                                  </button>`
                                : ''
                            }
                          </div>
                        </div>`;
                    })
                    .join('')}
                </div>`
          }
        </div>
      `;
    }
    return;
  }

  if (bookingsViewEl) {
    bookingsViewEl.classList.add('hidden');
    bookingsViewEl.innerHTML = '';
  }
  if (reserveViewEl) reserveViewEl.classList.remove('hidden');

  const timeFilterEl = document.getElementById('rental-time-filter');
  if (timeFilterEl instanceof HTMLSelectElement) {
    timeFilterEl.value = rental.checkTimeFilter;
  }

  const datesEl = document.getElementById('rental-dates-list');
  if (datesEl) {
    datesEl.innerHTML = RENTAL_DATES.map(
      (d) => `
      <button type="button" data-action="rental-select-date" data-date-key="${escapeHtml(d.key)}"
        class="min-h-[36px] px-3.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          rental.selectedDateKey === d.key
            ? 'bg-[#0F7652] border-[#0F7652] text-white'
            : 'bg-[#F7F8F7] dark:bg-[#16261E] border-[#E2E6E3] dark:border-[#243B2F] text-[#0E1A14] dark:text-[#F1F5F3] hover:border-[#0F7652]'
        }">
        ${escapeHtml(d.label)}
      </button>`
    ).join('');
  }

  const courtsGridEl = document.getElementById('rental-courts-grid');
  if (courtsGridEl) {
    courtsGridEl.innerHTML = RENTAL_COURTS.map((court) => {
      const isSelected = court.id === rental.selectedCourtId;
      const slotStatuses = RENTAL_TIME_SLOTS.map((slot) =>
        getSlotConflict(
          court,
          rental.selectedDateKey,
          slot,
          courtBookings,
          tournamentConflictsByCourt
        )
      );
      const openCount = slotStatuses.filter((c) => c === null).length;
      const tourneyHoldCount = slotStatuses.filter((c) => c?.type === 'TOURNAMENT').length;
      const specificFilterConflict =
        rental.checkTimeFilter !== 'ALL'
          ? getSlotConflict(
              court,
              rental.selectedDateKey,
              rental.checkTimeFilter,
              courtBookings,
              tournamentConflictsByCourt
            )
          : null;

      return `
        <button type="button" data-action="rental-select-court" data-court-id="${escapeHtml(court.id)}"
          class="text-left rounded-xl border p-4 transition-colors duration-150 cursor-pointer flex flex-col justify-between gap-2.5 ${
            isSelected
              ? 'bg-[#0E1A14] border-[#0F7652] text-white'
              : 'bg-white dark:bg-[#101C16] border-[#E2E6E3] dark:border-[#1E3328] hover:border-[#0F7652] text-[#0E1A14] dark:text-[#F1F5F3]'
          }">
          <div class="flex items-start justify-between gap-2">
            <div>
              <p class="text-xs font-medium ${isSelected ? 'text-[#4ADE80]' : 'text-[#5A6B62] dark:text-[#9EB0A6]'}">
                ${escapeHtml(court.zone)}
              </p>
              <h3 class="font-display text-xl font-bold mt-0.5">${escapeHtml(court.name)}</h3>
            </div>
            <span class="font-mono text-base font-bold tabular-nums shrink-0 ${
              isSelected ? 'text-[#4ADE80]' : 'text-[#0F7652] dark:text-[#4ADE80]'
            }">
              ${escapeHtml(formatInr(court.hourlyRateInr))}/hr
            </span>
          </div>

          <p class="text-xs leading-relaxed ${isSelected ? 'text-[#C5D2CB]' : 'text-[#4A5951] dark:text-[#9EB0A6]'}">
            ${escapeHtml(court.surface)} · ${escapeHtml(court.ceilingHeightM)} · ${escapeHtml(court.lightingLux)}
          </p>

          <div class="pt-2 border-t flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums ${
            isSelected
              ? 'border-[#1E3328] text-[#9EB0A6]'
              : 'border-[#F0F2F1] dark:border-[#1E3328] text-[#5A6B62] dark:text-[#9EB0A6]'
          }">
            ${
              tourneyHoldCount > 0
                ? `<span class="inline-flex items-center gap-1 text-[#D97706] dark:text-[#FBBF24]">
                    ${icon('trophy', 'w-3 h-3')}
                    <span>${tourneyHoldCount} tournament slots</span>
                  </span>`
                : `<span>Max ${court.maxPlayers} players</span>`
            }
            ${
              rental.checkTimeFilter !== 'ALL'
                ? `<span class="${
                    specificFilterConflict
                      ? 'text-[#B91C1C] dark:text-[#FCA5A5] font-semibold'
                      : isSelected
                      ? 'text-[#4ADE80] font-semibold'
                      : 'text-[#0F7652] dark:text-[#4ADE80] font-semibold'
                  }">
                    ${
                      specificFilterConflict
                        ? `Unavailable (${escapeHtml(specificFilterConflict.label)})`
                        : `Available (${escapeHtml(rental.checkTimeFilter)})`
                    }
                  </span>`
                : `<span class="${
                    openCount > 0
                      ? isSelected
                        ? 'text-[#4ADE80]'
                        : 'text-[#0F7652] dark:text-[#4ADE80]'
                      : 'text-[#B91C1C] dark:text-[#FCA5A5]'
                  }">
                    ${openCount > 0 ? `${openCount} slots open` : 'Unavailable today'}
                  </span>`
            }
          </div>
        </button>`;
    }).join('');
  }

  const slotsHeading = document.getElementById('rental-slots-heading');
  if (slotsHeading) slotsHeading.textContent = `${selectedCourt.courtNumber} Time Slots · ${selectedDate.label}`;

  const slotsRate = document.getElementById('rental-slots-rate');
  if (slotsRate) slotsRate.textContent = `60-min blocks · ${formatInr(selectedCourt.hourlyRateInr)}/hr`;

  const conflictEl = document.getElementById('rental-conflict-notice');
  if (conflictEl) {
    if (rental.conflictNotice) {
      conflictEl.classList.remove('hidden');
      conflictEl.innerHTML = `${icon('alertCircle', 'w-4 h-4 mt-0.5')}<span>${escapeHtml(rental.conflictNotice)}</span>`;
    } else {
      conflictEl.classList.add('hidden');
      conflictEl.innerHTML = '';
    }
  }

  const slotsGridEl = document.getElementById('rental-slots-grid');
  if (slotsGridEl) {
    slotsGridEl.innerHTML = RENTAL_TIME_SLOTS.map((slot) => {
      const conflict = getSlotConflict(
        selectedCourt,
        rental.selectedDateKey,
        slot,
        courtBookings,
        tournamentConflictsByCourt
      );
      const isTournament = conflict?.type === 'TOURNAMENT';
      const isBooked = conflict?.type === 'BOOKED';
      const isUnavailable = Boolean(conflict);
      const isChosen = rental.selectedSlots.includes(slot);

      return `
        <button type="button" aria-disabled="${isUnavailable}"
          data-action="rental-toggle-slot" data-slot="${escapeHtml(slot)}"
          class="min-h-[50px] px-2.5 py-2 rounded-lg border text-xs font-mono tabular-nums transition-colors flex flex-col items-center justify-center gap-0.5 ${
            isTournament
              ? 'bg-[#FEF3C7]/60 dark:bg-[#29200F] border-[#FDE68A] dark:border-[#78350F] text-[#92400E] dark:text-[#FCD34D] cursor-not-allowed'
              : isBooked
              ? 'bg-[#EAECEB]/75 dark:bg-[#0D1611] border-[#E2E6E3] dark:border-[#192A21] text-[#7B8B82] dark:text-[#4F6358] cursor-not-allowed'
              : isChosen
              ? 'bg-[#0F7652] border-[#0F7652] text-white font-semibold cursor-pointer'
              : 'bg-white dark:bg-[#16261E] border-[#E2E6E3] dark:border-[#243B2F] hover:border-[#0F7652] text-[#0E1A14] dark:text-[#F1F5F3] cursor-pointer'
          }">
          <span class="${isUnavailable ? 'line-through' : ''}">${escapeHtml(slot)}</span>
          <span class="text-[10px] font-sans ${
            isTournament
              ? 'text-[#B45309] dark:text-[#FBBF24] font-semibold'
              : isBooked
              ? 'text-[#B91C1C] dark:text-[#FCA5A5]'
              : isChosen
              ? 'text-white/90'
              : 'text-[#0F7652] dark:text-[#4ADE80]'
          }">
            ${
              isTournament
                ? 'Unavailable · Tournament'
                : isBooked
                ? 'Unavailable · Booked'
                : isChosen
                ? 'Selected'
                : escapeHtml(formatInr(selectedCourt.hourlyRateInr))
            }
          </span>
        </button>`;
    }).join('');
  }

  const addonsGridEl = document.getElementById('rental-addons-grid');
  if (addonsGridEl) {
    addonsGridEl.innerHTML = COURT_ADD_ONS.map((addOn) => {
      const active = rental.selectedAddOnIds.includes(addOn.id);
      return `
        <button type="button" data-action="rental-toggle-addon" data-addon-id="${escapeHtml(addOn.id)}"
          class="text-left min-h-[52px] px-3.5 py-2.5 rounded-lg border transition-colors flex items-center justify-between gap-3 cursor-pointer ${
            active
              ? 'bg-[#0F7652]/10 dark:bg-[#0F7652]/20 border-[#0F7652] text-[#0E1A14] dark:text-[#F1F5F3]'
              : 'bg-[#F7F8F7] dark:bg-[#16261E] border-[#E2E6E3] dark:border-[#243B2F] hover:border-[#0F7652] text-[#0E1A14] dark:text-[#F1F5F3]'
          }">
          <div class="min-w-0">
            <p class="text-xs font-semibold truncate">${addOn.emoji} ${escapeHtml(addOn.label)}</p>
            <p class="text-[11px] text-[#5A6B62] dark:text-[#9EB0A6] truncate">${escapeHtml(addOn.detail)}</p>
          </div>
          <span class="font-mono text-xs font-bold tabular-nums text-[#0F7652] dark:text-[#4ADE80] shrink-0">
            +${escapeHtml(formatInr(addOn.priceInr))}
          </span>
        </button>`;
    }).join('');
  }

  const courtTitleEl = document.getElementById('rental-selected-court-name');
  if (courtTitleEl) courtTitleEl.textContent = selectedCourt.name;

  const courtMetaEl = document.getElementById('rental-selected-court-meta');
  if (courtMetaEl) {
    courtMetaEl.innerHTML = `
      <span class="inline-flex items-center gap-1">
        ${icon('mapPin', 'w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]')}
        ${escapeHtml(selectedCourt.zone)}
      </span>
      <span class="inline-flex items-center gap-1">
        ${icon('clock', 'w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]')}
        ${escapeHtml(selectedDate.label)}
      </span>
    `;
  }

  const confirmedSlotEl = document.getElementById('rental-last-confirmed-slot');
  if (confirmedSlotEl) {
    if (rental.lastConfirmed) {
      confirmedSlotEl.classList.remove('hidden');
      confirmedSlotEl.innerHTML = `
        <div class="p-4 rounded-xl bg-[#0F7652]/10 dark:bg-[#0F7652]/20 border border-[#0F7652]/40 space-y-1.5">
          <div class="flex items-center justify-between text-xs font-semibold text-[#0F7652] dark:text-[#4ADE80]">
            <span class="inline-flex items-center gap-1.5">
              ${icon('checkCircle', 'w-4 h-4')}
              Court Booked &amp; Paid via UPI QR
            </span>
            <span class="font-mono font-bold">#${escapeHtml(rental.lastConfirmed.bookingCode)}</span>
          </div>
          <p class="text-xs text-[#0E1A14] dark:text-[#F1F5F3]">
            ${escapeHtml(rental.lastConfirmed.matchFormat)}: ${escapeHtml(formatLineup(rental.lastConfirmed))} · ${escapeHtml(rental.lastConfirmed.timeSlots.join(', '))}
          </p>
          ${
            rental.lastConfirmed.paymentRef
              ? `<p class="text-[11px] font-mono text-[#0F7652] dark:text-[#4ADE80]">
                  UPI Ref: ${escapeHtml(rental.lastConfirmed.paymentRef)} · Paid ${escapeHtml(formatInr(rental.lastConfirmed.totalPriceInr ?? 0))}
                </p>`
              : ''
          }
          <button type="button" data-action="rental-view-mode" data-mode="bookings"
            class="text-xs font-semibold text-[#0F7652] dark:text-[#4ADE80] underline cursor-pointer">
            View all passes (${confirmedBookings.length})
          </button>
        </div>
      `;
    } else {
      confirmedSlotEl.classList.add('hidden');
      confirmedSlotEl.innerHTML = '';
    }
  }

  document.querySelectorAll('[data-action="rental-format"]').forEach((btn) => {
    const active = btn.getAttribute('data-format') === rental.matchFormat;
    btn.className = `min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
      active
        ? 'bg-[#0F7652] border-[#0F7652] text-white'
        : 'bg-[#F7F8F7] dark:bg-[#16261E] border-[#E2E6E3] dark:border-[#243B2F] text-[#0E1A14] dark:text-[#F1F5F3] hover:border-[#0F7652]'
    }`;
  });

  const playersInputsEl = document.getElementById('rental-players-inputs');
  if (playersInputsEl) {
    playersInputsEl.innerHTML = activeFormatConfig.slots
      .map(
        (slotLabel, idx) => `
      <div class="${activeFormatConfig.count === 1 ? 'sm:col-span-2' : ''}">
        <label for="bk-player-${idx}" class="block text-[11px] font-semibold text-[#5A6B62] dark:text-[#9EB0A6] mb-1">
          ${escapeHtml(slotLabel)}
        </label>
        <input id="bk-player-${idx}" data-input="rental-player-${idx}" type="text"
          value="${escapeHtml(rental.playerInputs[idx] ?? '')}"
          placeholder="Enter ${escapeHtml(slotLabel.split('·').pop()?.trim() || '')}"
          class="w-full min-h-[38px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs text-[#0E1A14] dark:text-[#F1F5F3] placeholder:text-[#7B8B82] dark:placeholder:text-[#6B7F74] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F7652]" />
      </div>`
      )
      .join('');
  }

  const bkNameEl = document.getElementById('bk-name');
  if (bkNameEl instanceof HTMLInputElement && bkNameEl.value !== rental.bookerName) {
    bkNameEl.value = rental.bookerName;
  }
  const bkContactEl = document.getElementById('bk-contact');
  if (bkContactEl instanceof HTMLInputElement && bkContactEl.value !== rental.bookerContact) {
    bkContactEl.value = rental.bookerContact;
  }

  const summaryEl = document.getElementById('rental-price-summary');
  if (summaryEl) {
    summaryEl.innerHTML = `
      <div class="flex items-center justify-between text-[#5A6B62] dark:text-[#9EB0A6]">
        <span>
          Court Rental (${rental.selectedSlots.length} hr${rental.selectedSlots.length === 1 ? '' : 's'} × ${escapeHtml(formatInr(selectedCourt.hourlyRateInr))})
        </span>
        <span class="font-mono font-semibold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3]">
          ${escapeHtml(formatInr(courtSubtotal))}
        </span>
      </div>

      ${
        rental.selectedAddOnIds.length > 0
          ? `<div class="flex items-center justify-between text-[#5A6B62] dark:text-[#9EB0A6]">
              <span>Equipment &amp; Facility Add-Ons (${rental.selectedAddOnIds.length})</span>
              <span class="font-mono font-semibold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3]">
                ${escapeHtml(formatInr(addOnsSubtotal))}
              </span>
            </div>`
          : ''
      }

      ${
        rental.selectedSlots.length > 0
          ? `<p class="text-[11px] font-mono text-[#0F7652] dark:text-[#4ADE80] pt-1">
              Selected: ${escapeHtml(rental.selectedSlots.join(', '))}
            </p>`
          : ''
      }

      <div class="pt-2 border-t border-[#F0F2F1] dark:border-[#1E3328] flex items-baseline justify-between">
        <span class="text-sm font-semibold text-[#0E1A14] dark:text-[#F1F5F3]">Total Payable (INR)</span>
        <span class="font-mono text-2xl font-bold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3]">
          ${escapeHtml(formatInr(totalPriceInr))}
        </span>
      </div>
    `;
  }

  const errEl = document.querySelector('#book-court [data-error-msg="rental"]');
  if (errEl) {
    errEl.textContent = rental.errorMsg || '';
    errEl.classList.toggle('hidden', !rental.errorMsg);
  }

  const submitBtn = document.getElementById('rental-submit-btn');
  const submitBtnLabel = document.getElementById('rental-submit-btn-label');
  const qrSlotEl = document.getElementById('rental-qr-slot');

  if (rental.paymentStep && totalPriceInr > 0) {
    if (submitBtn) submitBtn.classList.add('hidden');
    if (qrSlotEl) {
      qrSlotEl.classList.remove('hidden');
      qrSlotEl.innerHTML = renderUpiQrBoxHtml({
        amountInr: totalPriceInr,
        title: `${selectedCourt.courtNumber} Rental (${rental.selectedSlots.length} hr)`,
        purposeNote: `Court ${selectedCourt.courtNumber} ${selectedDate.key}`,
        paymentRef: rental.paymentRef,
        inputId: 'rental-payment-ref',
        inputDataAction: 'rental-paymentRef',
        submitLabel: `Verify Payment & Confirm (${formatInr(totalPriceInr)})`,
        insideForm: false,
        confirmAction: 'rental-confirm-qr',
        cancelAction: 'rental-back-step',
      });
    }
  } else {
    if (qrSlotEl) {
      qrSlotEl.classList.add('hidden');
      qrSlotEl.innerHTML = '';
    }
    if (submitBtn) submitBtn.classList.remove('hidden');
    if (submitBtnLabel) {
      submitBtnLabel.textContent =
        rental.selectedSlots.length > 0
          ? `Pay via UPI QR & Book (${formatInr(totalPriceInr)})`
          : 'Select Time Slot to Book';
    }
  }
}

