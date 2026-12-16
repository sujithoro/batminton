import {
  COURT_ADD_ONS,
  RENTAL_COURTS,
  RENTAL_DATES,
  RENTAL_TIME_SLOTS,
  formatInr,
  getTournamentEntryFeeInr,
} from '../data/courtRentalData.ts';
import { escapeHtml, icon } from './html.js';
import { renderUpiQrBoxHtml } from './upiQr.js';

const REG_DISCIPLINES = [
  "Men's Singles",
  "Women's Singles",
  "Men's Doubles",
  "Women's Doubles",
  'Mixed Doubles',
];

const REG_CATEGORIES = [
  'Open Senior',
  'Under-19 Junior',
  'Veterans 35+',
  'Club / Corporate',
];

const REG_SKILL_LEVELS = ['Club', 'District', 'State Ranked', 'National'];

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

export function renderRegistrationHtml(state) {
  const { tournaments, regForm } = state;
  const activeTournament =
    tournaments.find((t) => t.id === regForm.tournamentId) ?? tournaments[0];

  const isDoubles =
    regForm.discipline === "Men's Doubles" ||
    regForm.discipline === "Women's Doubles" ||
    regForm.discipline === 'Mixed Doubles';

  const entryFeeInr = getTournamentEntryFeeInr(activeTournament, regForm.discipline);
  const receipt = regForm.submittedReceipt;

  return `
    <div class="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
      <div class="mb-8">
        <p class="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80] mb-1">
          🏆 Official Tournament Player Entry &amp; UPI QR Fee Checkout
        </p>
        <h2 class="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0E1A14] dark:text-white">
          Tournament Registration
        </h2>
        <p class="text-sm text-[#4A5951] dark:text-[#9EB0A6] mt-1 max-w-2xl">
          Register to compete in an official or local Indian badminton tournament. Enter player details, pay the entry fee via UPI QR, and submit your UTR reference for Admin scheduling.
        </p>
      </div>

      <div class="max-w-2xl">
        <div class="w-full bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-6">
          ${
            receipt
              ? `<div class="space-y-4">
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
                </div>`
              : `<form data-form="registration" class="space-y-4">
                  <div class="flex items-center justify-between border-b border-[#E2E6E3] dark:border-[#1E3328] pb-3">
                    <div>
                      <h3 class="font-display text-xl font-bold text-[#0E1A14] dark:text-white">
                        Tournament Entry Form
                      </h3>
                      <p class="text-[11px] text-[#5A6B62] dark:text-[#9EB0A6]">
                        ${
                          regForm.paymentStep
                            ? 'Step 2 of 2: Complete UPI QR payment and enter UTR'
                            : 'Step 1 of 2: Enter player &amp; event details'
                        }
                      </p>
                    </div>
                    <div class="text-right">
                      <span class="text-[11px] text-[#5A6B62] dark:text-[#9EB0A6] block">
                        Entry Fee (${isDoubles ? 'Pair' : 'Singles'})
                      </span>
                      <span class="font-mono text-base font-bold tabular-nums text-[#0F7652] dark:text-[#4ADE80]">
                        ${escapeHtml(formatInr(entryFeeInr))}
                      </span>
                    </div>
                  </div>

                  ${
                    !regForm.paymentStep
                      ? `
                        <div>
                          <label for="reg-tournament" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                            Select Tournament
                          </label>
                          <select id="reg-tournament" data-change="reg-tournament"
                            class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm font-medium text-[#0E1A14] dark:text-[#F1F5F3]">
                            ${tournaments
                              .map(
                                (t) => `
                              <option value="${escapeHtml(t.id)}"${
                                  activeTournament?.id === t.id ? ' selected' : ''
                                }>
                                ${escapeHtml(t.name)} · ${escapeHtml(t.city)} (${escapeHtml(t.dates)})
                              </option>`
                              )
                              .join('')}
                          </select>

                          ${
                            activeTournament
                              ? `<div class="mt-2 p-2.5 rounded-lg bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#4A5951] dark:text-[#9EB0A6]">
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
                                </div>`
                              : ''
                          }
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label for="reg-disc" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">Event Discipline</label>
                            <select id="reg-disc" data-change="reg-discipline"
                              class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]">
                              ${REG_DISCIPLINES.map(
                                (d) =>
                                  `<option value="${escapeHtml(d)}"${
                                    regForm.discipline === d ? ' selected' : ''
                                  }>${escapeHtml(d)}</option>`
                              ).join('')}
                            </select>
                          </div>
                          <div>
                            <label for="reg-cat" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">Tournament Category</label>
                            <select id="reg-cat" data-change="reg-category"
                              class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]">
                              ${REG_CATEGORIES.map(
                                (c) =>
                                  `<option value="${escapeHtml(c)}"${
                                    regForm.category === c ? ' selected' : ''
                                  }>${escapeHtml(c)}</option>`
                              ).join('')}
                            </select>
                          </div>
                        </div>

                        <div class="${isDoubles ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : ''}">
                          <div>
                            <label for="reg-name" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                              ${isDoubles ? 'Player 1 Full Name' : 'Player Full Name'}
                            </label>
                            <input id="reg-name" data-input="reg-playerName" type="text" required
                              value="${escapeHtml(regForm.playerName)}"
                              placeholder="e.g. Karthik Subramanian"
                              class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]" />
                          </div>

                          ${
                            isDoubles
                              ? `<div>
                                  <label for="reg-partner" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                                    ${regForm.discipline === 'Mixed Doubles' ? 'Partner Name (Mixed)' : 'Partner Full Name'}
                                  </label>
                                  <input id="reg-partner" data-input="reg-partnerName" type="text" required
                                    value="${escapeHtml(regForm.partnerName)}"
                                    placeholder="e.g. Ananya Krishnan"
                                    class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]" />
                                </div>`
                              : ''
                          }
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label for="reg-city" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">City &amp; State</label>
                            <input id="reg-city" data-input="reg-cityState" type="text" required
                              value="${escapeHtml(regForm.cityState)}"
                              placeholder="e.g. Coimbatore, Tamil Nadu"
                              class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]" />
                          </div>
                          <div>
                            <label for="reg-skill" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">Playing Level</label>
                            <select id="reg-skill" data-change="reg-skillLevel"
                              class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]">
                              ${REG_SKILL_LEVELS.map(
                                (s) =>
                                  `<option value="${escapeHtml(s)}"${
                                    regForm.skillLevel === s ? ' selected' : ''
                                  }>${escapeHtml(s)}</option>`
                              ).join('')}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label for="reg-contact" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">Mobile Number / Email</label>
                          <input id="reg-contact" data-input="reg-contact" type="text" required
                            value="${escapeHtml(regForm.contact)}"
                            placeholder="+91 98765 43210"
                            class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]" />
                        </div>

                        <div>
                          <label for="reg-notes" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">BAI ID / Academy Note (Optional)</label>
                          <input id="reg-notes" data-input="reg-notes" type="text"
                            value="${escapeHtml(regForm.notes)}"
                            placeholder="e.g. BAI Player ID or club affiliation"
                            class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]" />
                        </div>

                        <p data-error-msg="reg" class="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] ${regForm.errorMsg ? '' : 'hidden'}">${escapeHtml(regForm.errorMsg)}</p>

                        <button type="submit"
                          class="w-full min-h-[42px] px-4 py-2 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer">
                          ${icon('qrCode', 'w-4 h-4')}
                          <span>Proceed to UPI QR Payment (${escapeHtml(formatInr(entryFeeInr))})</span>
                        </button>
                      `
                      : `<div class="space-y-4">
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
                        </div>`
                  }
                </form>`
          }
        </div>
      </div>
    </div>
  `;
}

export function renderCourtRentalHtml(state) {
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

  return `
    <div class="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p class="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80] mb-1">
            🏟️ All 6 Arena Courts · Hourly INR Rent · Live Tournament &amp; Booking Check
          </p>
          <h2 class="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0E1A14] dark:text-[#F1F5F3]">
            Book a Court for Rent
          </h2>
        </div>

        <div class="flex items-center gap-1 p-1 bg-[#EAECEB] dark:bg-[#101C16] border border-transparent dark:border-[#1E3328] rounded-lg w-fit">
          <button type="button" data-action="rental-view-mode" data-mode="reserve"
            class="min-h-[36px] px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              rental.viewMode === 'reserve'
                ? 'bg-white dark:bg-[#16261E] text-[#0E1A14] dark:text-[#F1F5F3] shadow-xs'
                : 'text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-[#F1F5F3]'
            }">
            🏸 Reserve Court
          </button>
          <button type="button" data-action="rental-view-mode" data-mode="bookings"
            class="min-h-[36px] px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              rental.viewMode === 'bookings'
                ? 'bg-white dark:bg-[#16261E] text-[#0E1A14] dark:text-[#F1F5F3] shadow-xs'
                : 'text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-[#F1F5F3]'
            }">
            📋 My Bookings (${confirmedBookings.length})
          </button>
        </div>
      </div>

      ${
        rental.viewMode === 'bookings'
          ? `<div class="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-6">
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
            </div>`
          : `<div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div class="lg:col-span-7 space-y-6">
                <div class="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4 space-y-3">
                  <div class="flex flex-wrap items-center justify-between gap-3">
                    <span class="text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] inline-flex items-center gap-1.5">
                      ${icon('clock', 'w-4 h-4 text-[#0F7652] dark:text-[#4ADE80]')}
                      <span>Check Availability Across All 6 Courts</span>
                    </span>
                    <select aria-label="Check availability for a specific time slot" data-change="rental-time-filter"
                      class="min-h-[36px] px-3 py-1 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs font-mono text-[#0E1A14] dark:text-[#F1F5F3]">
                      <option value="ALL"${rental.checkTimeFilter === 'ALL' ? ' selected' : ''}>All Time Slots (08:00 – 21:00)</option>
                      ${RENTAL_TIME_SLOTS.map(
                        (slot) =>
                          `<option value="${escapeHtml(slot)}"${
                            rental.checkTimeFilter === slot ? ' selected' : ''
                          }>${escapeHtml(slot)}</option>`
                      ).join('')}
                    </select>
                  </div>

                  <div class="flex items-center gap-1.5 overflow-x-auto pb-1">
                    ${RENTAL_DATES.map(
                      (d) => `
                      <button type="button" data-action="rental-select-date" data-date-key="${escapeHtml(d.key)}"
                        class="min-h-[36px] px-3.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          rental.selectedDateKey === d.key
                            ? 'bg-[#0F7652] border-[#0F7652] text-white'
                            : 'bg-[#F7F8F7] dark:bg-[#16261E] border-[#E2E6E3] dark:border-[#243B2F] text-[#0E1A14] dark:text-[#F1F5F3] hover:border-[#0F7652]'
                        }">
                        ${escapeHtml(d.label)}
                      </button>`
                    ).join('')}
                  </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  ${RENTAL_COURTS.map((court) => {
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
                  }).join('')}
                </div>

                <div class="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-5 space-y-4">
                  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div class="flex items-center gap-2">
                      ${icon('calendar', 'w-4 h-4 text-[#0F7652] dark:text-[#4ADE80]')}
                      <h3 class="font-display text-xl font-bold text-[#0E1A14] dark:text-[#F1F5F3]">
                        ${escapeHtml(selectedCourt.courtNumber)} Time Slots · ${escapeHtml(selectedDate.label)}
                      </h3>
                    </div>
                    <span class="text-xs font-mono text-[#5A6B62] dark:text-[#9EB0A6]">
                      60-min blocks · ${escapeHtml(formatInr(selectedCourt.hourlyRateInr))}/hr
                    </span>
                  </div>

                  ${
                    rental.conflictNotice
                      ? `<div role="status" class="p-3 rounded-lg bg-[#FEF2F2] dark:bg-[#2A1515] border border-[#FECACA] dark:border-[#7F1D1D] text-xs font-medium text-[#991B1B] dark:text-[#FCA5A5] flex items-start gap-2">
                          ${icon('alertCircle', 'w-4 h-4 mt-0.5')}
                          <span>${escapeHtml(rental.conflictNotice)}</span>
                        </div>`
                      : ''
                  }

                  <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                    ${RENTAL_TIME_SLOTS.map((slot) => {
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
                    }).join('')}
                  </div>

                  <div class="pt-4 border-t border-[#E2E6E3] dark:border-[#1E3328]">
                    <p class="text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-3">
                      Optional Gear &amp; Facility Add-Ons
                    </p>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      ${COURT_ADD_ONS.map((addOn) => {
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
                      }).join('')}
                    </div>
                  </div>
                </div>
              </div>

              <div class="lg:col-span-5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-5 sm:p-6 space-y-5">
                <div class="pb-4 border-b border-[#E2E6E3] dark:border-[#1E3328]">
                  <p class="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80]">
                    🧾 Reservation &amp; UPI QR Checkout
                  </p>
                  <h3 class="font-display text-2xl font-bold text-[#0E1A14] dark:text-[#F1F5F3] mt-0.5">
                    ${escapeHtml(selectedCourt.name)}
                  </h3>
                  <div class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5A6B62] dark:text-[#9EB0A6]">
                    <span class="inline-flex items-center gap-1">
                      ${icon('mapPin', 'w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]')}
                      ${escapeHtml(selectedCourt.zone)}
                    </span>
                    <span class="inline-flex items-center gap-1">
                      ${icon('clock', 'w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]')}
                      ${escapeHtml(selectedDate.label)}
                    </span>
                  </div>
                </div>

                ${
                  rental.lastConfirmed
                    ? `<div class="p-4 rounded-xl bg-[#0F7652]/10 dark:bg-[#0F7652]/20 border border-[#0F7652]/40 space-y-1.5">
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
                      </div>`
                    : ''
                }

                <form data-form="rental" class="space-y-4">
                  <div>
                    <span class="flex items-center gap-1.5 text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-2">
                      ${icon('users', 'w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]')}
                      Select Match Format &amp; Add Player Names
                    </span>
                    <div class="grid grid-cols-2 gap-2">
                      ${MATCH_FORMATS.map(
                        (fmt) => `
                        <button type="button" data-action="rental-format" data-format="${escapeHtml(fmt.id)}"
                          class="min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                            rental.matchFormat === fmt.id
                              ? 'bg-[#0F7652] border-[#0F7652] text-white'
                              : 'bg-[#F7F8F7] dark:bg-[#16261E] border-[#E2E6E3] dark:border-[#243B2F] text-[#0E1A14] dark:text-[#F1F5F3] hover:border-[#0F7652]'
                          }">
                          ${fmt.label}
                        </button>`
                      ).join('')}
                    </div>
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    ${activeFormatConfig.slots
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
                      .join('')}
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label for="bk-name" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                        Booking Contact Name
                      </label>
                      <input id="bk-name" data-input="rental-bookerName" type="text"
                        value="${escapeHtml(rental.bookerName)}"
                        placeholder="Optional (defaults to Player 1)"
                        class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3] placeholder:text-[#7B8B82] dark:placeholder:text-[#6B7F74] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F7652]" />
                    </div>
                    <div>
                      <label for="bk-contact" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">
                        Phone or Email for Pass
                      </label>
                      <input id="bk-contact" data-input="rental-bookerContact" type="text"
                        value="${escapeHtml(rental.bookerContact)}"
                        placeholder="+91 98765 43210"
                        class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3] placeholder:text-[#7B8B82] dark:placeholder:text-[#6B7F74] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F7652]" />
                    </div>
                  </div>

                  <div class="pt-4 border-t border-[#E2E6E3] dark:border-[#1E3328] space-y-2 text-xs">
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
                  </div>

                  <p data-error-msg="rental" class="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] ${rental.errorMsg ? '' : 'hidden'}">${escapeHtml(rental.errorMsg)}</p>

                  ${
                    rental.paymentStep && totalPriceInr > 0
                      ? renderUpiQrBoxHtml({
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
                        })
                      : `<button type="submit"
                          class="w-full min-h-[44px] px-5 py-2.5 bg-[#0F7652] hover:bg-[#0B5D40] text-white text-sm font-semibold rounded-lg transition-colors inline-flex items-center justify-center gap-2 cursor-pointer">
                          ${icon('qrCode', 'w-4 h-4')}
                          <span>
                            ${
                              rental.selectedSlots.length > 0
                                ? `Pay via UPI QR &amp; Book (${escapeHtml(formatInr(totalPriceInr))})`
                                : 'Select Time Slot to Book'
                            }
                          </span>
                        </button>`
                  }

                  <p class="text-[11px] text-[#5A6B62] dark:text-[#9EB0A6] flex items-center gap-1.5 justify-center">
                    ${icon('shieldCheck', 'w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]')}
                    Free cancellation up to 2 hours before start time
                  </p>
                </form>
              </div>
            </div>`
      }
    </div>
  `;
}
