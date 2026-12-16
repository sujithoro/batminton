import { ARENA_ACTION_IMAGE } from './tournamentData.js';
import { formatInr } from './courtRentalData.js';
import {
  getCountryFlag,
  getMatchStreak,
  getServiceBoxSide,
  getSetWins,
} from './scoring.js';
import { escapeHtml, icon } from './html.js';
import { renderCourtDiagramHtml } from './courtSvg.js';

const ALL_DISCIPLINES = [
  'All',
  "Men's Singles",
  "Women's Singles",
  "Men's Doubles",
  "Women's Doubles",
  'Mixed Doubles',
];

const FEED_DISCIPLINES = [
  'All',
  "Men's Singles",
  "Women's Singles",
  "Men's Doubles",
  'Mixed Doubles',
];

function shuttleServeIconSvg() {
  return `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" class="text-[#BEF264] shrink-0" aria-label="Serving">
      <path d="M5 19C7.5 21.5 11.5 21.5 13 20L19 9L15 5L4 11C2.5 12.5 2.5 16.5 5 19Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" />
      <path d="M12 12L17 7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" />
      <circle cx="6.5" cy="17.5" r="2" fill="currentColor" />
    </svg>
  `;
}

export function renderAdminConsoleHtml(state) {
  if (state.session?.role !== 'ADMIN') return '';
  const { session, tournaments, registrations, matches, authStatus, adminConsole } = state;

  const liveMatchesCount = matches.filter((m) => m.status === 'LIVE').length;
  const configuredCourtCount = authStatus.configuredCourtCount ?? 0;
  const pendingCount = registrations.filter((r) => r.status === 'PENDING').length;

  const filteredRegistrations = registrations.filter((r) => {
    const matchTourney =
      adminConsole.filterTournamentId === 'All' ||
      r.tournamentId === adminConsole.filterTournamentId;
    const matchDisc =
      adminConsole.filterDiscipline === 'All' ||
      r.discipline === adminConsole.filterDiscipline;
    const matchStatus =
      adminConsole.filterStatus === 'All' || r.status === adminConsole.filterStatus;
    return matchTourney && matchDisc && matchStatus;
  });

  return `
    <section id="admin-console" aria-label="Tournament Admin Console" class="py-10 border-b border-[#E2E6E3] dark:border-[#1E3328] bg-[#EEF3F0] dark:bg-[#0C1712]">
      <div class="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <p class="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80] mb-1 inline-flex items-center gap-1.5">
              ${icon('shieldCheck', 'w-3.5 h-3.5')}
              <span>Admin-Only Workspace · Signed in as ${escapeHtml(session.userId)}</span>
            </p>
            <h2 class="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0E1A14] dark:text-white text-balance">
              Tournament Admin Control Panel
            </h2>
            <p class="text-sm text-[#4A5951] dark:text-[#9EB0A6] mt-1 max-w-2xl">
              This private section is visible only to the signed-in Tournament Admin. Schedule matches for players, organize local draws, review registrations, and update Admin or court Umpire credentials.
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2.5">
            <button type="button" data-action="open-create-match"
              class="min-h-[40px] px-4 py-2 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer">
              ${icon('plus', 'w-4 h-4')}
              <span>Add Match</span>
            </button>
            <button type="button" data-action="open-organize-tournament"
              class="min-h-[40px] px-4 py-2 rounded-lg bg-[#0E1A14] dark:bg-[#16261E] hover:bg-[#1B2F25] border border-[#0E1A14] dark:border-[#243B2F] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer">
              ${icon('trophy', 'w-4 h-4 text-[#BEF264]')}
              <span>Organize Tournament</span>
            </button>
            <button type="button" data-action="open-manage-credentials"
              class="min-h-[40px] px-4 py-2 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] hover:border-[#0F7652] text-[#0E1A14] dark:text-[#F1F5F3] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer">
              ${icon('keyRound', 'w-4 h-4 text-[#0F7652] dark:text-[#4ADE80]')}
              <span>IDs, Passwords &amp; Recovery</span>
            </button>
          </div>
        </div>

        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4">
            <p class="text-xs font-medium text-[#5A6B62] dark:text-[#9EB0A6]">Registered Entries</p>
            <p class="font-mono text-2xl font-bold tabular-nums text-[#0E1A14] dark:text-white mt-1">${registrations.length}</p>
          </div>
          <div class="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4">
            <p class="text-xs font-medium text-[#5A6B62] dark:text-[#9EB0A6]">Pending Approval</p>
            <p class="font-mono text-2xl font-bold tabular-nums text-[#D97706] dark:text-[#FBBF24] mt-1">${pendingCount}</p>
          </div>
          <div class="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4">
            <p class="text-xs font-medium text-[#5A6B62] dark:text-[#9EB0A6]">Live Matches Active</p>
            <p class="font-mono text-2xl font-bold tabular-nums text-[#0F7652] dark:text-[#4ADE80] mt-1">${liveMatchesCount}</p>
          </div>
          <div class="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4">
            <p class="text-xs font-medium text-[#5A6B62] dark:text-[#9EB0A6]">Court Umpires Assigned</p>
            <p class="font-mono text-2xl font-bold tabular-nums text-[#0E1A14] dark:text-white mt-1">${configuredCourtCount} / 6</p>
          </div>
        </div>

        <div class="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-6 space-y-5">
          <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h3 class="font-display text-xl font-bold text-[#0E1A14] dark:text-white flex items-center gap-2">
                ${icon('users', 'w-4 h-4 text-[#0F7652] dark:text-[#4ADE80]')}
                <span>Registered Tournament Players (${filteredRegistrations.length})</span>
              </h3>
              <p class="text-xs text-[#5A6B62] dark:text-[#9EB0A6] mt-0.5">
                Approve player registrations or schedule them directly onto a live court.
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <select aria-label="Filter registrations by tournament" data-change="admin-filter-tournament"
                class="min-h-[38px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs font-medium text-[#0E1A14] dark:text-[#F1F5F3]">
                <option value="All"${adminConsole.filterTournamentId === 'All' ? ' selected' : ''}>All Tournaments</option>
                ${tournaments
                  .map(
                    (t) =>
                      `<option value="${escapeHtml(t.id)}"${
                        adminConsole.filterTournamentId === t.id ? ' selected' : ''
                      }>${escapeHtml(t.name)}</option>`
                  )
                  .join('')}
              </select>

              <select aria-label="Filter registrations by discipline" data-change="admin-filter-discipline"
                class="min-h-[38px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs font-medium text-[#0E1A14] dark:text-[#F1F5F3]">
                ${ALL_DISCIPLINES.map(
                  (d) =>
                    `<option value="${escapeHtml(d)}"${
                      adminConsole.filterDiscipline === d ? ' selected' : ''
                    }>${d === 'All' ? 'All Disciplines' : escapeHtml(d)}</option>`
                ).join('')}
              </select>

              <select aria-label="Filter registrations by status" data-change="admin-filter-status"
                class="min-h-[38px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs font-medium text-[#0E1A14] dark:text-[#F1F5F3]">
                <option value="All"${adminConsole.filterStatus === 'All' ? ' selected' : ''}>All Statuses</option>
                <option value="PENDING"${adminConsole.filterStatus === 'PENDING' ? ' selected' : ''}>Pending</option>
                <option value="APPROVED"${adminConsole.filterStatus === 'APPROVED' ? ' selected' : ''}>Approved</option>
                <option value="SCHEDULED"${adminConsole.filterStatus === 'SCHEDULED' ? ' selected' : ''}>Scheduled</option>
              </select>
            </div>
          </div>

          ${
            filteredRegistrations.length === 0
              ? `<div class="py-10 text-center border-t border-[#E2E6E3] dark:border-[#1E3328]">
                  <p class="text-sm font-semibold text-[#0E1A14] dark:text-white">No player registrations match these filters</p>
                  <p class="text-xs text-[#5A6B62] dark:text-[#9EB0A6] mt-1">
                    Entries submitted by players from the Tournament Registration form appear here immediately.
                  </p>
                </div>`
              : `<div class="divide-y divide-[#E2E6E3] dark:divide-[#1E3328] border-t border-[#E2E6E3] dark:border-[#1E3328]">
                  ${filteredRegistrations
                    .map((reg) => {
                      const statusColor =
                        reg.status === 'SCHEDULED'
                          ? 'text-[#0F7652] dark:text-[#4ADE80]'
                          : reg.status === 'APPROVED'
                          ? 'text-[#1D4ED8] dark:text-[#60A5FA]'
                          : 'text-[#D97706] dark:text-[#FBBF24]';

                      return `
                        <div class="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                          <div class="min-w-0 space-y-1">
                            <div class="flex flex-wrap items-center gap-2 text-xs text-[#5A6B62] dark:text-[#9EB0A6]">
                              <span class="font-mono font-semibold text-[#0E1A14] dark:text-[#F1F5F3]">${escapeHtml(reg.code)}</span>
                              <span aria-hidden="true">·</span>
                              <span class="font-mono font-semibold ${statusColor}">${escapeHtml(reg.status)}</span>
                              <span aria-hidden="true">·</span>
                              <span>${escapeHtml(reg.tournamentName)}</span>
                              <span aria-hidden="true">·</span>
                              <span>${escapeHtml(reg.discipline)}</span>
                              <span aria-hidden="true">·</span>
                              <span>${escapeHtml(reg.category)}</span>
                            </div>

                            <p class="text-sm font-bold text-[#0E1A14] dark:text-white">
                              ${escapeHtml(reg.playerName)}${reg.partnerName ? ` &amp; ${escapeHtml(reg.partnerName)}` : ''}
                            </p>

                            <div class="flex flex-wrap items-center gap-3 text-xs text-[#4A5951] dark:text-[#9EB0A6]">
                              <span class="inline-flex items-center gap-1">
                                ${icon('mapPin', 'w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]')}
                                <span>${escapeHtml(reg.cityState)}</span>
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>${escapeHtml(reg.skillLevel)}</span>
                              ${
                                reg.contact
                                  ? `<span aria-hidden="true">·</span><span class="font-mono tabular-nums">${escapeHtml(reg.contact)}</span>`
                                  : ''
                              }
                              ${
                                reg.entryFeeInr
                                  ? `<span aria-hidden="true">·</span><span class="font-mono font-semibold tabular-nums text-[#0F7652] dark:text-[#4ADE80]">${escapeHtml(formatInr(reg.entryFeeInr))} Paid</span>`
                                  : ''
                              }
                              ${
                                reg.paymentRef
                                  ? `<span aria-hidden="true">·</span><span class="font-mono">UTR: ${escapeHtml(reg.paymentRef)}</span>`
                                  : ''
                              }
                              <span aria-hidden="true">·</span>
                              <span class="inline-flex items-center gap-1">
                                ${icon('calendar', 'w-3.5 h-3.5')}
                                <span>${escapeHtml(new Date(reg.createdAt).toLocaleDateString('en-IN'))}</span>
                              </span>
                            </div>
                          </div>

                          <div class="flex flex-wrap items-center gap-2 shrink-0">
                            ${
                              reg.status === 'PENDING'
                                ? `<button type="button" data-action="approve-reg" data-id="${escapeHtml(reg.id)}"
                                    class="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] hover:border-[#0F7652] text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer">
                                    ${icon('clipboardCheck', 'w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]')}
                                    <span>Approve</span>
                                  </button>`
                                : ''
                            }
                            <button type="button" data-action="schedule-reg" data-id="${escapeHtml(reg.id)}"
                              class="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer">
                              ${icon('plus', 'w-3.5 h-3.5')}
                              <span>Schedule Match</span>
                            </button>
                            <button type="button" data-action="delete-reg" data-id="${escapeHtml(reg.id)}" aria-label="Remove registration ${escapeHtml(reg.code)}"
                              class="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] text-[#5A6B62] hover:text-[#B91C1C] dark:text-[#9EB0A6] dark:hover:text-[#FCA5A5] cursor-pointer">
                              ${icon('trash', 'w-3.5 h-3.5')}
                            </button>
                          </div>
                        </div>
                      `;
                    })
                    .join('')}
                </div>`
          }
        </div>
      </div>
    </section>
  `;
}

export function renderHeroToDom(state) {
  const {
    tournaments,
    selectedTournamentId,
    matches,
    selectedMatchId,
    autoStream,
    matchReactions,
    matchVotes,
    isDarkMode,
    session,
    hero,
  } = state;

  const tournament =
    tournaments.find((t) => t.id === selectedTournamentId) ?? tournaments[0];
  const featuredMatches = matches.slice(0, 4);
  const liveMatches = matches.filter((m) => m.status === 'LIVE');
  const activeMatch =
    matches.find((m) => m.id === selectedMatchId) ?? featuredMatches[0];

  const currentSet = activeMatch.sets[activeMatch.currentSetIndex] ?? { a: 0, b: 0 };
  const { winsA, winsB } = getSetWins(activeMatch.sets);
  const serverScore = activeMatch.server === 'A' ? currentSet.a : currentSet.b;
  const serviceBox = getServiceBoxSide(serverScore);
  const streak = getMatchStreak(activeMatch);

  const fastestMatch = matches.reduce(
    (best, m) => (m.fastestSmashKmh > best.fastestSmashKmh ? m : best),
    matches[0]
  );

  const liveCount = liveMatches.length;
  const reactions = matchReactions[activeMatch.id] ?? {
    rally: 18,
    smash: 24,
    net: 11,
    save: 9,
  };
  const voteData = matchVotes[activeMatch.id] ?? { a: 62, b: 38 };
  const totalVotes = voteData.a + voteData.b;
  const pctA = Math.round((voteData.a / Math.max(1, totalVotes)) * 100);
  const pctB = 100 - pctA;

  const sessionBlock = session
    ? `<div class="flex flex-wrap items-center gap-1.5">
        <span class="text-xs font-semibold text-[#0F7652] dark:text-[#4ADE80] px-2">
          ${
            session.role === 'ADMIN'
              ? `🛡️ Admin: ${escapeHtml(session.userId)}`
              : session.assignedCourt && session.assignedCourt !== 'ALL'
              ? `⚖️ ${escapeHtml(session.assignedCourt)} Umpire: ${escapeHtml(session.userId)}`
              : `⚖️ Umpire: ${escapeHtml(session.userId)}`
          }
        </span>
        ${
          session.role === 'ADMIN'
            ? `<a href="#admin-console" class="min-h-[36px] px-3 py-1 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] text-xs font-semibold text-white inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0">
                <span>Admin Section</span>
              </a>
              <button type="button" data-action="open-manage-credentials"
                class="min-h-[36px] px-3 py-1 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] hover:border-[#0F7652] text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0">
                ${icon('keyRound', 'w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]')}
                <span>IDs &amp; Passwords</span>
              </button>`
            : ''
        }
        <button type="button" data-action="sign-out"
          class="min-h-[36px] px-3 py-1 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] hover:border-[#B91C1C] text-xs font-semibold text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#B91C1C] dark:hover:text-[#FCA5A5] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0">
          ${icon('logOut', 'w-3.5 h-3.5')}
          <span>Sign Out</span>
        </button>
      </div>`
    : '';

  const mainContentHtml =
    hero.heroViewMode === 'wall'
      ? `<div class="space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3 bg-[#0E1A14] text-white rounded-xl border border-[#1E3328] px-5 py-3.5">
            <div>
              <p class="text-xs font-medium text-[#BEF264]">🏟️ All-Courts Broadcast Wall · ${liveCount} Active Matches</p>
              <p class="text-xs text-[#9EB0A6]">Monitor every court simultaneously or click Focus Board to inspect rally trajectories and shot maps.</p>
            </div>
            <button type="button" data-action="toggle-auto-stream"
              class="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors cursor-pointer">
              ${autoStream ? icon('pause', 'w-3.5 h-3.5') : icon('play', 'w-3.5 h-3.5')}
              <span>${autoStream ? 'Pause Live Stream' : 'Resume Live Stream'}</span>
            </button>
          </div>

          ${
            liveMatches.length === 0
              ? `<div class="bg-[#0E1A14] text-white rounded-xl border border-[#1E3328] p-10 text-center">
                  <p class="font-display text-2xl font-bold">No live matches currently on court</p>
                  <p class="text-xs text-[#9EB0A6] mt-1 mb-4">Start an upcoming match or organize a local tournament bracket below to go live.</p>
                  <button type="button" data-action="set-hero-view" data-view="center"
                    class="min-h-[38px] px-4 py-2 rounded-lg bg-[#0F7652] text-xs font-semibold text-white cursor-pointer">
                    Return to Center Board
                  </button>
                </div>`
              : `<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  ${liveMatches
                    .map((m) => {
                      const mSet = m.sets[m.currentSetIndex] ?? { a: 0, b: 0 };
                      const mWins = getSetWins(m.sets);
                      const latest = m.rallies[0];
                      const isFocused = m.id === activeMatch.id;
                      return `
                        <div class="bg-[#0E1A14] text-white rounded-xl border p-5 flex flex-col justify-between gap-4 ${
                          isFocused ? 'border-[#BEF264]' : 'border-[#1E3328]'
                        }">
                          <div class="flex items-center justify-between gap-2 text-xs">
                            <span class="font-semibold text-[#BEF264]">${escapeHtml(m.court)} · ${escapeHtml(m.discipline)} · ${escapeHtml(m.round)}</span>
                            <span class="font-mono tabular-nums text-[#9EB0A6]">SET ${m.currentSetIndex + 1} · ${m.elapsedMinutes}M · Sets ${mWins.winsA}-${mWins.winsB}</span>
                          </div>

                          <div class="divide-y divide-white/10">
                            <div class="py-2.5 flex items-center justify-between gap-3">
                              <div class="min-w-0 flex items-center gap-2">
                                <span class="text-sm">${getCountryFlag(m.sideA.country)}</span>
                                <button type="button" data-action="select-player" data-player-id="${escapeHtml(m.sideA.playerId)}"
                                  class="font-display text-xl font-bold truncate hover:text-[#BEF264] text-left cursor-pointer">
                                  ${escapeHtml(m.sideA.name)}
                                </button>
                                ${m.server === 'A' ? '<span class="text-xs text-[#BEF264] shrink-0">🏸</span>' : ''}
                              </div>
                              <div class="flex items-center gap-3 font-mono tabular-nums shrink-0">
                                <span class="text-xs text-[#9EB0A6]">${m.sets.map((s) => s.a).join(' · ')}</span>
                                <span class="text-3xl font-bold w-10 text-right">${mSet.a}</span>
                              </div>
                            </div>

                            <div class="py-2.5 flex items-center justify-between gap-3">
                              <div class="min-w-0 flex items-center gap-2">
                                <span class="text-sm">${getCountryFlag(m.sideB.country)}</span>
                                <button type="button" data-action="select-player" data-player-id="${escapeHtml(m.sideB.playerId)}"
                                  class="font-display text-xl font-bold truncate hover:text-[#BEF264] text-left cursor-pointer">
                                  ${escapeHtml(m.sideB.name)}
                                </button>
                                ${m.server === 'B' ? '<span class="text-xs text-[#BEF264] shrink-0">🏸</span>' : ''}
                              </div>
                              <div class="flex items-center gap-3 font-mono tabular-nums shrink-0">
                                <span class="text-xs text-[#9EB0A6]">${m.sets.map((s) => s.b).join(' · ')}</span>
                                <span class="text-3xl font-bold w-10 text-right">${mSet.b}</span>
                              </div>
                            </div>
                          </div>

                          <div class="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span class="text-[#9EB0A6] truncate max-w-[230px]">
                              ${
                                latest
                                  ? `Last: ${escapeHtml(latest.shotType)}${latest.speedKmh ? ` (${latest.speedKmh} km/h)` : ''}`
                                  : `Peak Smash: ${m.fastestSmashKmh} km/h`
                              }
                            </span>
                            <div class="flex items-center gap-2">
                              <button type="button" data-action="focus-match-center" data-match-id="${escapeHtml(m.id)}"
                                class="min-h-[34px] px-3 py-1 rounded-md border border-white/20 hover:border-[#BEF264] text-xs font-semibold text-white cursor-pointer">
                                Focus Board
                              </button>
                              <button type="button" data-action="open-umpire" data-match-id="${escapeHtml(m.id)}"
                                class="min-h-[34px] px-3 py-1 rounded-md bg-[#0F7652] hover:bg-[#138D63] text-xs font-semibold text-white cursor-pointer">
                                Score Pad
                              </button>
                            </div>
                          </div>
                        </div>
                      `;
                    })
                    .join('')}
                </div>`
          }
        </div>`
      : `<div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div class="lg:col-span-7 bg-[#0E1A14] text-white rounded-xl border border-[#1E3328] flex flex-col justify-between overflow-hidden">
            <div>
              <div class="px-5 pt-4 pb-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div class="flex items-center gap-1 bg-white/5 p-1 rounded-lg">
                  ${featuredMatches
                    .map((m) => {
                      const isSelected = m.id === activeMatch.id;
                      return `<button type="button" data-action="select-match" data-match-id="${escapeHtml(m.id)}"
                        class="min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BEF264] ${
                          isSelected
                            ? 'bg-[#0F7652] text-white'
                            : 'text-[#B8C7BE] hover:text-white hover:bg-white/5'
                        }">
                        ${escapeHtml(m.court)}
                      </button>`;
                    })
                    .join('')}
                </div>

                <div class="text-xs font-mono tabular-nums text-[#BEF264] tracking-wide">
                  ${
                    activeMatch.status === 'LIVE'
                      ? `LIVE · SET ${activeMatch.currentSetIndex + 1} · ${activeMatch.elapsedMinutes}M`
                      : activeMatch.status === 'COMPLETED'
                      ? `FINAL · ${activeMatch.elapsedMinutes}M`
                      : `SCHEDULED · ${escapeHtml(activeMatch.scheduledTime)}`
                  }
                </div>
              </div>

              <div class="px-5 pt-4 pb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#9EB0A6]">
                <span>${escapeHtml(activeMatch.discipline)} · ${escapeHtml(activeMatch.round)} · Best of 3 (21 pts)</span>
                <span class="font-mono tabular-nums">Sets ${winsA}–${winsB}</span>
              </div>

              <div class="px-5 py-3 divide-y divide-white/10">
                <div class="py-4 flex items-center justify-between gap-4">
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-2.5 mb-1">
                      <span class="text-base shrink-0" aria-hidden="true">${getCountryFlag(activeMatch.sideA.country)}</span>
                      <span class="font-mono text-xs text-[#9EB0A6] w-8 shrink-0">${escapeHtml(activeMatch.sideA.country)}</span>
                      <button type="button" data-action="select-player" data-player-id="${escapeHtml(activeMatch.sideA.playerId)}"
                        class="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white hover:text-[#BEF264] transition-colors truncate text-left cursor-pointer focus-visible:outline-none focus-visible:underline">
                        ${escapeHtml(activeMatch.sideA.name)}
                      </button>
                      ${
                        activeMatch.sideA.seed
                          ? `<span class="font-mono text-xs text-[#9EB0A6] shrink-0">[${activeMatch.sideA.seed}]</span>`
                          : ''
                      }
                    </div>
                    <div class="pl-14 flex items-center gap-2 text-xs text-[#9EB0A6] h-5">
                      ${
                        activeMatch.status === 'LIVE' && activeMatch.server === 'A'
                          ? `${shuttleServeIconSvg()}<span class="text-[#BEF264] font-medium">🏸 Serving (${serviceBox === 'RIGHT' ? 'Right' : 'Left'} Box)</span>`
                          : `<span>${escapeHtml(activeMatch.sideA.countryName)}</span>`
                      }
                    </div>
                  </div>

                  <div class="flex items-center gap-4 sm:gap-6 shrink-0">
                    <div class="hidden sm:flex items-center gap-3 font-mono text-sm tabular-nums text-[#9EB0A6]">
                      ${activeMatch.sets
                        .map(
                          (s, idx) =>
                            `<span class="${idx === activeMatch.currentSetIndex ? 'text-white font-semibold' : ''}">${s.a}</span>`
                        )
                        .join('')}
                    </div>
                    <div class="w-16 sm:w-20 text-right font-mono text-4xl sm:text-5xl font-bold tabular-nums tracking-tight text-white">
                      ${currentSet.a}
                    </div>
                  </div>
                </div>

                <div class="py-4 flex items-center justify-between gap-4">
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-2.5 mb-1">
                      <span class="text-base shrink-0" aria-hidden="true">${getCountryFlag(activeMatch.sideB.country)}</span>
                      <span class="font-mono text-xs text-[#9EB0A6] w-8 shrink-0">${escapeHtml(activeMatch.sideB.country)}</span>
                      <button type="button" data-action="select-player" data-player-id="${escapeHtml(activeMatch.sideB.playerId)}"
                        class="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white hover:text-[#BEF264] transition-colors truncate text-left cursor-pointer focus-visible:outline-none focus-visible:underline">
                        ${escapeHtml(activeMatch.sideB.name)}
                      </button>
                      ${
                        activeMatch.sideB.seed
                          ? `<span class="font-mono text-xs text-[#9EB0A6] shrink-0">[${activeMatch.sideB.seed}]</span>`
                          : ''
                      }
                    </div>
                    <div class="pl-14 flex items-center gap-2 text-xs text-[#9EB0A6] h-5">
                      ${
                        activeMatch.status === 'LIVE' && activeMatch.server === 'B'
                          ? `${shuttleServeIconSvg()}<span class="text-[#BEF264] font-medium">🏸 Serving (${serviceBox === 'RIGHT' ? 'Right' : 'Left'} Box)</span>`
                          : `<span>${escapeHtml(activeMatch.sideB.countryName)}</span>`
                      }
                    </div>
                  </div>

                  <div class="flex items-center gap-4 sm:gap-6 shrink-0">
                    <div class="hidden sm:flex items-center gap-3 font-mono text-sm tabular-nums text-[#9EB0A6]">
                      ${activeMatch.sets
                        .map(
                          (s, idx) =>
                            `<span class="${idx === activeMatch.currentSetIndex ? 'text-white font-semibold' : ''}">${s.b}</span>`
                        )
                        .join('')}
                    </div>
                    <div class="w-16 sm:w-20 text-right font-mono text-4xl sm:text-5xl font-bold tabular-nums tracking-tight text-white">
                      ${currentSet.b}
                    </div>
                  </div>
                </div>
              </div>

              ${
                activeMatch.rallies.length > 0
                  ? `<div class="px-5 py-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div class="flex items-center gap-2">
                        <span class="text-[#9EB0A6]">Momentum:</span>
                        <div class="flex items-center gap-1">
                          ${activeMatch.rallies
                            .slice(0, 6)
                            .slice()
                            .reverse()
                            .map((r) => {
                              const sideShort = r.winnerSide === 'A' ? activeMatch.sideA.shortName : activeMatch.sideB.shortName;
                              return `<span title="${escapeHtml(sideShort)} · ${escapeHtml(r.shotType)}"
                                class="w-5 h-5 rounded text-[10px] font-mono font-bold flex items-center justify-center ${
                                  r.winnerSide === 'A' ? 'bg-[#0F7652] text-white' : 'bg-white/15 text-[#BEF264]'
                                }">
                                ${r.winnerSide}
                              </span>`;
                            })
                            .join('')}
                        </div>
                      </div>
                      ${
                        streak.side && streak.count >= 2
                          ? `<span class="font-mono text-xs text-[#BEF264]">
                              🔥 ${streak.count}-pt run · ${escapeHtml(streak.side === 'A' ? activeMatch.sideA.shortName : activeMatch.sideB.shortName)}
                            </span>`
                          : ''
                      }
                    </div>`
                  : ''
              }

              <div class="px-5 py-3 bg-white/[0.03] border-t border-white/10">
                <div class="flex items-center justify-between text-xs text-[#9EB0A6] mb-2">
                  <span class="font-medium text-white/90">Latest Rallies</span>
                  <span class="font-mono tabular-nums">Peak Smash: ${activeMatch.fastestSmashKmh || 0} km/h</span>
                </div>
                ${
                  activeMatch.rallies.length === 0
                    ? `<p class="text-xs text-[#9EB0A6] py-2">Match has not started. Use the Umpire Pad or start the live feed to score points.</p>`
                    : `<ul class="space-y-1.5">
                        ${activeMatch.rallies
                          .slice(0, 3)
                          .map((rally) => {
                            const scorer = rally.winnerSide === 'A' ? activeMatch.sideA.shortName : activeMatch.sideB.shortName;
                            return `
                              <li class="flex items-center justify-between gap-3 text-xs text-[#C8D3CD]">
                                <div class="flex items-center gap-2 min-w-0">
                                  <span class="font-mono tabular-nums text-[#9EB0A6] shrink-0">S${rally.setNumber} ${rally.scoreA}-${rally.scoreB}</span>
                                  <span class="font-semibold text-white shrink-0">${escapeHtml(scorer)}</span>
                                  <span class="truncate text-[#9EB0A6]">· ${escapeHtml(rally.shotType)}${rally.speedKmh ? ` (${rally.speedKmh} km/h)` : ''}</span>
                                </div>
                                <span class="font-mono tabular-nums text-[#9EB0A6] shrink-0">${escapeHtml(rally.timestamp)}</span>
                              </li>
                            `;
                          })
                          .join('')}
                      </ul>`
                }
              </div>
            </div>

            <div class="px-5 py-3.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 bg-[#09120D]">
              <button type="button" data-action="toggle-auto-stream"
                class="min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors duration-150 bg-white/10 hover:bg-white/15 text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BEF264]">
                ${autoStream ? icon('pause', 'w-3.5 h-3.5') : icon('play', 'w-3.5 h-3.5')}
                <span>${autoStream ? 'Pause Live Rally Feed' : 'Resume Live Rally Feed'}</span>
              </button>

              <button type="button" data-action="open-umpire"
                class="min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors duration-150 bg-[#0F7652] hover:bg-[#138D63] text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#BEF264]">
                ${icon('sliders', 'w-3.5 h-3.5')}
                <span>Score on Umpire Pad</span>
              </button>
            </div>
          </div>

          <div class="lg:col-span-5 rounded-xl border border-[#E2E6E3] dark:border-[#1E3328] bg-[#0E1A14] overflow-hidden flex flex-col">
            <div class="px-4 py-2.5 bg-[#09120D] border-b border-white/10 flex items-center justify-between gap-3">
              <span class="text-xs font-medium text-[#C8D3CD]">
                ${hero.rightPanelMode === 'court' ? 'Live Service &amp; Shot Map' : 'Arena Photography'}
              </span>
              <div class="flex items-center gap-1 bg-white/5 p-0.5 rounded-md">
                <button type="button" data-action="set-right-panel" data-mode="court"
                  class="px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    hero.rightPanelMode === 'court' ? 'bg-[#0F7652] text-white' : 'text-[#9EB0A6] hover:text-white'
                  }">
                  Court Map
                </button>
                <button type="button" data-action="set-right-panel" data-mode="arena"
                  class="px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    hero.rightPanelMode === 'arena' ? 'bg-[#0F7652] text-white' : 'text-[#9EB0A6] hover:text-white'
                  }">
                  Arena View
                </button>
              </div>
            </div>

            <div class="flex-1 relative min-h-[340px]">
              ${
                hero.rightPanelMode === 'court'
                  ? renderCourtDiagramHtml(activeMatch, hero.cameraAngle, hero.isCourtFlipped)
                  : `<div class="relative w-full h-full min-h-[340px]">
                      ${
                        !hero.arenaImgError
                          ? `<img src="${escapeHtml(ARENA_ACTION_IMAGE)}" alt="Badminton championship doubles action on an emerald tournament court" referrerpolicy="no-referrer" data-img-fallback="arena" class="w-full h-full object-cover lg:absolute lg:inset-0" />`
                          : `<div class="w-full h-full min-h-[340px] bg-gradient-to-br from-[#0F7652] to-[#0E1A14] flex items-center justify-center p-6 text-center">
                              <p class="text-sm font-medium text-white/80">${escapeHtml(tournament.venue)} · Center Court Feed</p>
                            </div>`
                      }
                      <div class="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent flex flex-col justify-end p-5">
                        <p class="text-xs font-medium text-[#BEF264] mb-1">${escapeHtml(tournament.venue)} · ${escapeHtml(activeMatch.court)}</p>
                        <p class="font-display text-2xl font-bold text-white leading-tight">
                          ${escapeHtml(activeMatch.sideA.shortName)} vs ${escapeHtml(activeMatch.sideB.shortName)}
                        </p>
                        <p class="text-xs text-white/80 mt-1">
                          Longest rally ${activeMatch.longestRallyShots} shots · Peak smash ${activeMatch.fastestSmashKmh} km/h
                        </p>
                      </div>
                    </div>`
              }
            </div>
          </div>
        </div>`;

  const reactionItems = [
    { key: 'rally', emoji: '👏', label: 'Great Rally' },
    { key: 'smash', emoji: '🔥', label: 'Smash' },
    { key: 'net', emoji: '🎯', label: 'Net Magic' },
    { key: 'save', emoji: '⚡', label: 'Clutch Save' },
  ];

  const metaEl = document.getElementById('hero-tourney-meta');
  if (metaEl) metaEl.textContent = `🇮🇳 ${tournament.tier} · ${tournament.city} · ${tournament.dates}`;

  const nameEl = document.getElementById('hero-tourney-name');
  if (nameEl) nameEl.textContent = tournament.name;

  const subEl = document.getElementById('hero-venue-subtitle');
  if (subEl) {
    subEl.textContent = `Real-time court scoreboards, multi-angle court radar, local elimination draws, and verified athlete telemetry from ${tournament.venue}.`;
  }

  const centerBtn = document.getElementById('hero-view-center-btn');
  if (centerBtn) {
    centerBtn.className = `min-h-[34px] px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
      hero.heroViewMode === 'center'
        ? 'bg-white dark:bg-[#16261E] text-[#0E1A14] dark:text-[#F1F5F3] shadow-xs'
        : 'text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-[#F1F5F3]'
    }`;
  }

  const wallBtn = document.getElementById('hero-view-wall-btn');
  if (wallBtn) {
    wallBtn.textContent = `🏟️ Multi-Court Wall (${liveCount})`;
    wallBtn.className = `min-h-[34px] px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
      hero.heroViewMode === 'wall'
        ? 'bg-[#0F7652] text-white shadow-xs'
        : 'text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-[#F1F5F3]'
    }`;
  }

  const themeBtn = document.getElementById('hero-theme-toggle-btn');
  if (themeBtn) {
    themeBtn.setAttribute('aria-label', isDarkMode ? 'Switch to light mode' : 'Switch to dark mode');
    themeBtn.textContent = isDarkMode ? '☀️ Light Mode' : '🌙 Dark Mode';
  }

  const sessionSlot = document.getElementById('hero-session-slot');
  if (sessionSlot) sessionSlot.innerHTML = sessionBlock;

  const mainContentEl = document.getElementById('hero-main-content');
  if (mainContentEl) mainContentEl.innerHTML = mainContentHtml;

  const crowdTitleEl = document.getElementById('hero-crowd-title');
  if (crowdTitleEl) crowdTitleEl.textContent = `📣 Arena Crowd Pulse · ${activeMatch.court}`;

  const crowdBtnsEl = document.getElementById('hero-crowd-buttons');
  if (crowdBtnsEl) {
    crowdBtnsEl.innerHTML = reactionItems
      .map(
        (item) => `
      <button type="button" data-action="react-match" data-match-id="${escapeHtml(activeMatch.id)}" data-reaction="${item.key}"
        class="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] hover:border-[#0F7652] hover:bg-[#F7F8F7] dark:hover:bg-[#16261E] text-xs font-medium text-[#0E1A14] dark:text-[#F1F5F3] flex items-center gap-1.5 transition-colors cursor-pointer">
        <span aria-hidden="true">${item.emoji}</span>
        <span>${item.label}</span>
        <span class="font-mono tabular-nums text-[#0F7652] dark:text-[#4ADE80] font-semibold">${reactions[item.key] ?? 0}</span>
      </button>`
      )
      .join('');
  }

  const pollVotesEl = document.getElementById('hero-poll-votes');
  if (pollVotesEl) pollVotesEl.textContent = `${totalVotes} votes`;

  const pollBtnsEl = document.getElementById('hero-poll-buttons');
  if (pollBtnsEl) {
    pollBtnsEl.innerHTML = `
      <button type="button" data-action="vote-match" data-match-id="${escapeHtml(activeMatch.id)}" data-side="A"
        class="min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
          voteData.userVote === 'A'
            ? 'border-[#0F7652] bg-[#0F7652] text-white'
            : 'border-[#E2E6E3] dark:border-[#243B2F] hover:border-[#0F7652] text-[#0E1A14] dark:text-[#F1F5F3]'
        }">
        <span class="truncate">${getCountryFlag(activeMatch.sideA.country)} ${escapeHtml(activeMatch.sideA.shortName)}</span>
        <span class="font-mono tabular-nums shrink-0">${pctA}%</span>
      </button>
      <button type="button" data-action="vote-match" data-match-id="${escapeHtml(activeMatch.id)}" data-side="B"
        class="min-h-[36px] px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
          voteData.userVote === 'B'
            ? 'border-[#0F7652] bg-[#0F7652] text-white'
            : 'border-[#E2E6E3] dark:border-[#243B2F] hover:border-[#0F7652] text-[#0E1A14] dark:text-[#F1F5F3]'
        }">
        <span class="truncate">${getCountryFlag(activeMatch.sideB.country)} ${escapeHtml(activeMatch.sideB.shortName)}</span>
        <span class="font-mono tabular-nums shrink-0">${pctB}%</span>
      </button>
    `;
  }

  const kpiLiveEl = document.getElementById('hero-kpi-live');
  if (kpiLiveEl) kpiLiveEl.textContent = `${liveCount} Live`;

  const kpiOrderEl = document.getElementById('hero-kpi-order');
  if (kpiOrderEl) kpiOrderEl.textContent = `${tournament.completedMatches}/${tournament.totalMatches}`;

  const kpiSmashEl = document.getElementById('hero-kpi-smash');
  if (kpiSmashEl) kpiSmashEl.textContent = `${fastestMatch.fastestSmashKmh} km/h`;

  const kpiSmashSrcEl = document.getElementById('hero-kpi-smash-source');
  if (kpiSmashSrcEl) kpiSmashSrcEl.textContent = `${fastestMatch.sideA.shortName} · ${fastestMatch.court}`;

  const kpiPurseEl = document.getElementById('hero-kpi-purse');
  if (kpiPurseEl) kpiPurseEl.textContent = tournament.prizePurseUsd;
}

export function renderFeedToDom(state) {
  const { matches, selectedMatchId, favoritePlayerIds, session, feed } = state;
  const isAdmin = session?.role === 'ADMIN';

  const filteredMatches = matches.filter((m) => {
    const matchDisc = feed.disciplineFilter === 'All' || m.discipline === feed.disciplineFilter;
    const matchStat = feed.statusFilter === 'ALL' || m.status === feed.statusFilter;
    const matchFav =
      !feed.favoritesOnly ||
      favoritePlayerIds.includes(m.sideA.playerId) ||
      favoritePlayerIds.includes(m.sideB.playerId);
    return matchDisc && matchStat && matchFav;
  });

  document.querySelectorAll('[data-action="feed-discipline"]').forEach((btn) => {
    const active = btn.getAttribute('data-value') === feed.disciplineFilter;
    btn.className = `px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
      active
        ? 'bg-white dark:bg-[#0E1A14] text-[#0E1A14] dark:text-white shadow-xs'
        : 'text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-white'
    }`;
  });

  document.querySelectorAll('[data-action="feed-status"]').forEach((btn) => {
    const active = btn.getAttribute('data-value') === feed.statusFilter;
    btn.className = `px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
      active
        ? 'bg-[#0E1A14] dark:bg-[#0F7652] text-white'
        : 'text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-white'
    }`;
  });

  const favsBtn = document.getElementById('feed-favs-btn');
  if (favsBtn) {
    favsBtn.className = `min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
      feed.favoritesOnly
        ? 'border-[#0F7652] bg-[#0F7652] text-white'
        : 'border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] text-[#0E1A14] dark:text-[#F1F5F3] hover:border-[#0F7652]'
    }`;
  }

  const addMatchBtn = document.getElementById('feed-add-match-btn');
  if (addMatchBtn) {
    addMatchBtn.classList.toggle('hidden', !isAdmin);
  }

  const gridEl = document.getElementById('match-feed-grid');
  if (!gridEl) return;

  if (filteredMatches.length === 0) {
    gridEl.innerHTML = `
      <div class="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-10 text-center">
        <p class="font-display text-2xl font-bold text-[#0E1A14] dark:text-white">No matches match the current filters</p>
        <p class="text-sm text-[#5A6B62] dark:text-[#9EB0A6] mt-1 mb-4">
          Try clearing the discipline, status, or favorites filter to see all court schedules.
        </p>
        <button type="button" data-action="feed-reset"
          class="min-h-[40px] px-4 py-2 bg-[#0F7652] hover:bg-[#0B5D40] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer">
          Reset Filters
        </button>
      </div>
    `;
    return;
  }

  gridEl.innerHTML = `
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      ${filteredMatches
        .map((match) => {
          const isSelected = match.id === selectedMatchId;
          const { winsA, winsB } = getSetWins(match.sets);
          const isFinished = match.status === 'COMPLETED';
          const statusClass =
            match.status === 'LIVE'
              ? 'text-[#0F7652] dark:text-[#4ADE80]'
              : match.status === 'COMPLETED'
              ? 'text-[#0E1A14] dark:text-white'
              : 'text-[#5A6B62] dark:text-[#9EB0A6]';

          return `
            <div class="bg-white dark:bg-[#101C16] rounded-xl border p-5 transition-colors duration-150 flex flex-col justify-between gap-4 ${
              isSelected
                ? 'border-[#0F7652] ring-1 ring-[#0F7652]'
                : 'border-[#E2E6E3] dark:border-[#1E3328] hover:border-[#BFC8C2] dark:hover:border-[#2F4F3E]'
            }">
              <div class="flex items-center justify-between gap-3 text-xs">
                <span class="text-[#5A6B62] dark:text-[#9EB0A6] font-medium truncate">
                  ${escapeHtml(match.court)} · ${escapeHtml(match.discipline)} · ${escapeHtml(match.round)}
                </span>
                <span class="font-mono tabular-nums font-semibold shrink-0 ${statusClass}">
                  ${
                    match.status === 'LIVE'
                      ? `LIVE · ${match.elapsedMinutes}M`
                      : match.status === 'COMPLETED'
                      ? 'FINAL'
                      : escapeHtml(match.scheduledTime)
                  }
                </span>
              </div>

              <div class="divide-y divide-[#F0F2F1] dark:divide-[#1E3328]">
                <div class="py-2.5 flex items-center justify-between gap-3">
                  <div class="flex items-center gap-2 min-w-0">
                    <span class="text-sm shrink-0" aria-hidden="true">${getCountryFlag(match.sideA.country)}</span>
                    <span class="font-mono text-xs text-[#5A6B62] dark:text-[#9EB0A6] w-7 shrink-0">${escapeHtml(match.sideA.country)}</span>
                    <button type="button" data-action="select-player" data-player-id="${escapeHtml(match.sideA.playerId)}"
                      class="text-sm sm:text-base truncate text-left hover:text-[#0F7652] dark:hover:text-[#4ADE80] transition-colors cursor-pointer ${
                        isFinished && winsA > winsB ? 'font-bold text-[#0E1A14] dark:text-white' : 'font-semibold text-[#0E1A14] dark:text-[#F1F5F3]'
                      }">
                      ${escapeHtml(match.sideA.name)}
                    </button>
                    ${match.sideA.seed ? `<span class="font-mono text-xs text-[#5A6B62] dark:text-[#9EB0A6] shrink-0">[${match.sideA.seed}]</span>` : ''}
                    ${match.status === 'LIVE' && match.server === 'A' ? '<span class="text-[11px] font-medium text-[#0F7652] dark:text-[#4ADE80] shrink-0">🏸 Serve</span>' : ''}
                  </div>
                  <div class="flex items-center gap-3 font-mono text-sm sm:text-base tabular-nums shrink-0">
                    ${match.sets
                      .map(
                        (s) =>
                          `<span class="w-6 text-right ${
                            s.a > s.b ? 'font-bold text-[#0E1A14] dark:text-white' : 'text-[#5A6B62] dark:text-[#9EB0A6]'
                          }">${s.a}</span>`
                      )
                      .join('')}
                  </div>
                </div>

                <div class="py-2.5 flex items-center justify-between gap-3">
                  <div class="flex items-center gap-2 min-w-0">
                    <span class="text-sm shrink-0" aria-hidden="true">${getCountryFlag(match.sideB.country)}</span>
                    <span class="font-mono text-xs text-[#5A6B62] dark:text-[#9EB0A6] w-7 shrink-0">${escapeHtml(match.sideB.country)}</span>
                    <button type="button" data-action="select-player" data-player-id="${escapeHtml(match.sideB.playerId)}"
                      class="text-sm sm:text-base truncate text-left hover:text-[#0F7652] dark:hover:text-[#4ADE80] transition-colors cursor-pointer ${
                        isFinished && winsB > winsA ? 'font-bold text-[#0E1A14] dark:text-white' : 'font-semibold text-[#0E1A14] dark:text-[#F1F5F3]'
                      }">
                      ${escapeHtml(match.sideB.name)}
                    </button>
                    ${match.sideB.seed ? `<span class="font-mono text-xs text-[#5A6B62] dark:text-[#9EB0A6] shrink-0">[${match.sideB.seed}]</span>` : ''}
                    ${match.status === 'LIVE' && match.server === 'B' ? '<span class="text-[11px] font-medium text-[#0F7652] dark:text-[#4ADE80] shrink-0">🏸 Serve</span>' : ''}
                  </div>
                  <div class="flex items-center gap-3 font-mono text-sm sm:text-base tabular-nums shrink-0">
                    ${match.sets
                      .map(
                        (s) =>
                          `<span class="w-6 text-right ${
                            s.b > s.a ? 'font-bold text-[#0E1A14] dark:text-white' : 'text-[#5A6B62] dark:text-[#9EB0A6]'
                          }">${s.b}</span>`
                      )
                      .join('')}
                  </div>
                </div>
              </div>

              <div class="pt-2 border-t border-[#F0F2F1] dark:border-[#1E3328] flex items-center justify-between gap-3">
                <span class="text-xs text-[#5A6B62] dark:text-[#9EB0A6] font-mono tabular-nums">
                  ${match.fastestSmashKmh > 0 ? `⚡ Peak Smash ${match.fastestSmashKmh} km/h` : '⏱️ Pre-match warmup'}
                </span>
                <div class="flex items-center gap-2">
                  <button type="button" data-action="focus-match" data-match-id="${escapeHtml(match.id)}"
                    class="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] hover:bg-[#F7F8F7] dark:hover:bg-[#16261E] text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer">
                    ${icon('monitorPlay', 'w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]')}
                    <span>${isSelected ? 'On Center Board' : 'Focus Board'}</span>
                  </button>
                  <button type="button" data-action="open-umpire" data-match-id="${escapeHtml(match.id)}"
                    class="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer">
                    ${icon('sliders', 'w-3.5 h-3.5')}
                    <span>Umpire</span>
                  </button>
                </div>
              </div>
            </div>
          `;
        })
        .join('')}
    </div>
  `;
}
