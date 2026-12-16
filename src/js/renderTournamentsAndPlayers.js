import { PLAYERS } from '../data/tournamentData.ts';
import { getCountryFlag, getSetWins } from '../utils/scoring.ts';
import { escapeHtml, icon } from './html.js';

const PLAYER_DISCIPLINES = [
  'All',
  "Men's Singles",
  "Women's Singles",
  "Men's Doubles",
  'Mixed Doubles',
];

function renderTournamentStatisticsHtml(tournament, matches) {
  const tournamentMatches = matches.filter((m) => m.tournamentId === tournament.id);

  const liveLoggedRalliesCount = tournamentMatches.reduce(
    (sum, m) => sum + m.rallies.length,
    0
  );
  const totalRallies = tournament.analytics.totalRalliesLogged + liveLoggedRalliesCount;

  const threeSetPct = Math.round(
    (tournament.analytics.threeSetMatches /
      Math.max(1, tournament.analytics.totalCompletedForRatio)) *
      100
  );

  const peakSmashMatch = tournamentMatches.reduce(
    (best, m) => (!best || m.fastestSmashKmh > best.fastestSmashKmh ? m : best),
    null
  );

  const topSmashSpeed =
    peakSmashMatch && peakSmashMatch.fastestSmashKmh > 0
      ? peakSmashMatch.fastestSmashKmh
      : tournament.id === 'senior-nationals-hyderabad-2026'
      ? 446
      : 372;

  const topSmashSource =
    peakSmashMatch && peakSmashMatch.fastestSmashKmh > 0
      ? `${peakSmashMatch.sideA.shortName} · ${peakSmashMatch.court}`
      : tournament.id === 'senior-nationals-hyderabad-2026'
      ? 'Satwik & Chirag · Final'
      : 'Priya Sindhu · Semifinal';

  const dynamicLiveUpsets = [];
  for (const m of tournamentMatches) {
    if (m.status === 'UPCOMING') continue;
    const seedA = m.sideA.seed ?? 99;
    const seedB = m.sideB.seed ?? 99;
    const { winsA, winsB } = getSetWins(m.sets);
    const currentSet = m.sets[m.currentSetIndex] ?? { a: 0, b: 0 };
    const scoreline = m.sets.map((s) => `${s.a}-${s.b}`).join(', ');

    if (
      seedB > seedA &&
      (winsB > winsA || (winsB === winsA && currentSet.b >= currentSet.a && currentSet.b > 10))
    ) {
      const alreadyListed = tournament.upsetAlerts.some(
        (u) => u.court === m.court && u.underdog.name === m.sideB.name
      );
      if (!alreadyListed) {
        dynamicLiveUpsets.push({
          id: `dyn-${m.id}`,
          discipline: m.discipline,
          round: m.round,
          court: m.court,
          status: m.status === 'COMPLETED' ? 'CONFIRMED' : 'LIVE_WATCH',
          underdog: {
            name: m.sideB.name,
            country: m.sideB.country,
            seed: m.sideB.seed,
            playerId: m.sideB.playerId,
          },
          favorite: {
            name: m.sideA.name,
            country: m.sideA.country,
            seed: seedA,
            playerId: m.sideA.playerId,
          },
          seedDifferential: seedB - seedA,
          scoreline,
          summary: `${m.sideB.name} (${seedB < 99 ? `#${seedB}` : 'Unseeded'}) is outplaying #${seedA} ${m.sideA.name} on ${m.court}.`,
        });
      }
    }
  }

  const allUpsets = [...dynamicLiveUpsets, ...tournament.upsetAlerts];

  const shotMixRows = [
    {
      label: 'Smash Winners',
      pct: tournament.analytics.shotBreakdown.smashesPct,
      barColor: 'bg-[#0F7652]',
    },
    {
      label: 'Net Drops & Hairpins',
      pct: tournament.analytics.shotBreakdown.netDropsPct,
      barColor: 'bg-[#0E1A14] dark:bg-[#4ADE80]',
    },
    {
      label: 'Flat Mid-Court Drives',
      pct: tournament.analytics.shotBreakdown.drivesPct,
      barColor: 'bg-[#4A5951] dark:bg-[#7A9185]',
    },
    {
      label: 'Deep Clears & Unforced Errors',
      pct: tournament.analytics.shotBreakdown.clearsAndErrorsPct,
      barColor: 'bg-[#9EB0A6] dark:bg-[#3A5245]',
    },
  ];

  const telemetryMatches = (
    tournamentMatches.length > 0 ? tournamentMatches : matches.slice(0, 4)
  ).slice(0, 4);

  return `
    <div id="statistics" class="space-y-8">
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4">
          <p class="text-xs font-medium text-[#5A6B62] dark:text-[#9EB0A6]">🏸 Total Rallies Tracked</p>
          <p class="font-mono text-2xl font-bold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3] mt-1">
            ${totalRallies.toLocaleString()}
          </p>
          <p class="text-xs text-[#5A6B62] dark:text-[#9EB0A6] mt-0.5 font-mono tabular-nums">
            Avg ${escapeHtml(tournament.analytics.avgRallyShots)} shots / rally
          </p>
        </div>

        <div class="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4">
          <div class="flex items-center justify-between">
            <p class="text-xs font-medium text-[#5A6B62] dark:text-[#9EB0A6]">⏱️ Avg Match Duration</p>
            ${icon('timer', 'w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]')}
          </div>
          <p class="font-mono text-2xl font-bold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3] mt-1">
            ${tournament.analytics.avgMatchMinutes} min
          </p>
          <p class="text-xs text-[#5A6B62] dark:text-[#9EB0A6] mt-0.5">Regulation 21-pt sets</p>
        </div>

        <div class="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4">
          <div class="flex items-center justify-between">
            <p class="text-xs font-medium text-[#5A6B62] dark:text-[#9EB0A6]">⚡ Fastest Recorded Smash</p>
            ${icon('zap', 'w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]')}
          </div>
          <p class="font-mono text-2xl font-bold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3] mt-1">
            ${topSmashSpeed} km/h
          </p>
          <p class="text-xs text-[#5A6B62] dark:text-[#9EB0A6] mt-0.5 truncate">${escapeHtml(topSmashSource)}</p>
        </div>

        <div class="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4">
          <div class="flex items-center justify-between">
            <p class="text-xs font-medium text-[#5A6B62] dark:text-[#9EB0A6]">🔥 Deciding 3-Set Matches</p>
            ${icon('trendingUp', 'w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]')}
          </div>
          <p class="font-mono text-2xl font-bold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3] mt-1">
            ${threeSetPct}%
          </p>
          <p class="text-xs text-[#5A6B62] dark:text-[#9EB0A6] mt-0.5 font-mono tabular-nums">
            ${tournament.analytics.threeSetMatches} of ${tournament.analytics.totalCompletedForRatio} matches
          </p>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div class="lg:col-span-5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-5 flex flex-col justify-between">
          <div>
            <p class="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80] mb-1">Point Termination Profile</p>
            <h4 class="font-display text-2xl font-bold text-[#0E1A14] dark:text-[#F1F5F3] mb-4">
              Winning Stroke Distribution
            </h4>
            <div class="space-y-4">
              ${shotMixRows
                .map(
                  (row) => `
                <div class="space-y-1.5">
                  <div class="flex items-center justify-between text-xs">
                    <span class="font-medium text-[#0E1A14] dark:text-[#F1F5F3]">${escapeHtml(row.label)}</span>
                    <span class="font-mono font-semibold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3]">${row.pct}%</span>
                  </div>
                  <div class="h-2.5 bg-[#EAECEB] dark:bg-[#16261E] rounded-full overflow-hidden">
                    <div class="h-full rounded-full transition-all duration-300 ${row.barColor}" style="width: ${Number(row.pct)}%"></div>
                  </div>
                </div>`
                )
                .join('')}
            </div>
          </div>

          <p class="text-xs text-[#5A6B62] dark:text-[#9EB0A6] mt-5 pt-3 border-t border-[#F0F2F1] dark:border-[#1E3328]">
            Aggregated across ${tournament.completedMatches} completed matches and live court rally logs.
          </p>
        </div>

        <div class="lg:col-span-7 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl overflow-hidden flex flex-col justify-between">
          <div class="p-5 pb-3">
            <p class="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80] mb-1">Arena Velocity &amp; Endurance</p>
            <h4 class="font-display text-2xl font-bold text-[#0E1A14] dark:text-[#F1F5F3]">
              Court-by-Court Telemetry
            </h4>
          </div>

          <div class="overflow-x-auto flex-1">
            <table class="w-full text-sm">
              <thead class="bg-[#F7F8F7] dark:bg-[#16261E] text-xs text-[#5A6B62] dark:text-[#9EB0A6] border-y border-[#E2E6E3] dark:border-[#1E3328]">
                <tr>
                  <th class="text-left font-medium px-5 py-2.5">Court / Match</th>
                  <th class="text-right font-mono font-medium px-4 py-2.5">Duration</th>
                  <th class="text-right font-mono font-medium px-4 py-2.5">Longest Rally</th>
                  <th class="text-right font-mono font-medium px-5 py-2.5">Peak Smash</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-[#E2E6E3] dark:divide-[#1E3328]">
                ${telemetryMatches
                  .map(
                    (m) => `
                  <tr data-action="focus-match-center" data-match-id="${escapeHtml(m.id)}"
                    class="hover:bg-[#F7F8F7] dark:hover:bg-[#16261E] transition-colors cursor-pointer">
                    <td class="px-5 py-3">
                      <p class="font-medium text-[#0E1A14] dark:text-[#F1F5F3]">
                        ${escapeHtml(m.court)} · ${escapeHtml(m.sideA.shortName)} vs ${escapeHtml(m.sideB.shortName)}
                      </p>
                      <p class="text-xs text-[#5A6B62] dark:text-[#9EB0A6]">
                        ${escapeHtml(m.discipline)} · ${
                          m.status === 'LIVE' ? 'Live' : m.status === 'COMPLETED' ? 'Final' : escapeHtml(m.scheduledTime)
                        }
                      </p>
                    </td>
                    <td class="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#0E1A14] dark:text-[#F1F5F3]">
                      ${m.elapsedMinutes > 0 ? `${m.elapsedMinutes}m` : '—'}
                    </td>
                    <td class="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#0E1A14] dark:text-[#F1F5F3]">
                      ${m.longestRallyShots > 0 ? `${m.longestRallyShots} shots` : '—'}
                    </td>
                    <td class="px-5 py-3 text-right font-mono text-xs font-semibold tabular-nums text-[#0F7652] dark:text-[#4ADE80]">
                      ${m.fastestSmashKmh > 0 ? `${m.fastestSmashKmh} km/h` : '—'}
                    </td>
                  </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div class="lg:col-span-6 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-5">
          <div class="flex items-center justify-between mb-4">
            <div>
              <p class="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80] mb-0.5">🏅 Endurance Benchmarks</p>
              <h4 class="font-display text-2xl font-bold text-[#0E1A14] dark:text-[#F1F5F3]">Longest Rallies</h4>
            </div>
            <span class="font-mono text-xs text-[#5A6B62] dark:text-[#9EB0A6]">
              Top ${tournament.longestRallies.length} Exchanges
            </span>
          </div>

          <div class="divide-y divide-[#E2E6E3] dark:divide-[#1E3328]">
            ${tournament.longestRallies
              .map((rally, index) => {
                const medal =
                  index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `0${index + 1}.`;
                const playerAHtml = rally.playerA.playerId
                  ? `<button type="button" data-action="select-player" data-player-id="${escapeHtml(rally.playerA.playerId)}" class="hover:text-[#0F7652] dark:hover:text-[#4ADE80] transition-colors cursor-pointer">${escapeHtml(rally.playerA.name)}</button>`
                  : escapeHtml(rally.playerA.name);
                const playerBHtml = rally.playerB.playerId
                  ? `<button type="button" data-action="select-player" data-player-id="${escapeHtml(rally.playerB.playerId)}" class="hover:text-[#0F7652] dark:hover:text-[#4ADE80] transition-colors cursor-pointer">${escapeHtml(rally.playerB.name)}</button>`
                  : escapeHtml(rally.playerB.name);

                return `
                  <div class="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4">
                    <div class="min-w-0">
                      <div class="flex items-center gap-2 text-xs text-[#5A6B62] dark:text-[#9EB0A6]">
                        <span class="font-mono font-semibold text-[#0E1A14] dark:text-[#F1F5F3]">${medal}</span>
                        <span>${escapeHtml(rally.discipline)} · ${escapeHtml(rally.round)} · ${escapeHtml(rally.court)}</span>
                      </div>
                      <p class="text-sm font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mt-1">
                        ${getCountryFlag(rally.playerA.country)} ${playerAHtml}
                        <span class="font-normal text-[#5A6B62] dark:text-[#9EB0A6]">vs</span>
                        ${getCountryFlag(rally.playerB.country)} ${playerBHtml}
                      </p>
                      <p class="text-xs text-[#5A6B62] dark:text-[#9EB0A6] mt-0.5">
                        Won by <strong class="text-[#0E1A14] dark:text-[#F1F5F3]">${escapeHtml(rally.winnerName)}</strong> via ${escapeHtml(rally.winningShot)} (${escapeHtml(rally.setScoreAtPoint)})
                      </p>
                    </div>
                    <div class="text-right shrink-0">
                      <p class="font-mono text-lg font-bold tabular-nums text-[#0F7652] dark:text-[#4ADE80]">${rally.shots} shots</p>
                      <p class="font-mono text-xs tabular-nums text-[#5A6B62] dark:text-[#9EB0A6]">${rally.durationSec}s</p>
                    </div>
                  </div>`;
              })
              .join('')}
          </div>
        </div>

        <div class="lg:col-span-6 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-5">
          <div class="flex items-center justify-between mb-4">
            <div>
              <p class="text-xs font-medium text-[#B45309] dark:text-[#FBBF24] mb-0.5">🚨 Seed Differential Monitor</p>
              <h4 class="font-display text-2xl font-bold text-[#0E1A14] dark:text-[#F1F5F3]">Upset Alerts</h4>
            </div>
            <span class="font-mono text-xs text-[#5A6B62] dark:text-[#9EB0A6]">
              ${allUpsets.length} Active / Confirmed
            </span>
          </div>

          ${
            allUpsets.length === 0
              ? `<div class="py-8 text-center text-sm text-[#5A6B62] dark:text-[#9EB0A6]">
                  Top seeds held serve across all completed rounds in this tournament.
                </div>`
              : `<div class="space-y-3">
                  ${allUpsets
                    .map((alert) => {
                      const isConfirmed = alert.status === 'CONFIRMED';
                      const uSeed = alert.underdog.seed ? `[${alert.underdog.seed}] ` : '';
                      const underdogHtml = alert.underdog.playerId
                        ? `<button type="button" data-action="select-player" data-player-id="${escapeHtml(alert.underdog.playerId)}" class="hover:text-[#0F7652] dark:hover:text-[#4ADE80] transition-colors cursor-pointer">${escapeHtml(uSeed + alert.underdog.name)}</button>`
                        : escapeHtml(uSeed + alert.underdog.name);
                      const fLabel = `[${alert.favorite.seed}] ${alert.favorite.name}`;
                      const favoriteHtml = alert.favorite.playerId
                        ? `<button type="button" data-action="select-player" data-player-id="${escapeHtml(alert.favorite.playerId)}" class="hover:text-[#0F7652] dark:hover:text-[#4ADE80] transition-colors cursor-pointer">${escapeHtml(fLabel)}</button>`
                        : escapeHtml(fLabel);

                      return `
                        <div class="border border-[#E2E6E3] dark:border-[#1E3328] bg-[#F7F8F7]/60 dark:bg-[#16261E] rounded-xl p-4 space-y-2">
                          <div class="flex items-center justify-between gap-2 text-xs">
                            <span class="inline-flex items-center gap-1.5 font-mono font-semibold ${
                              isConfirmed ? 'text-[#B91C1C] dark:text-[#FCA5A5]' : 'text-[#B45309] dark:text-[#FBBF24]'
                            }">
                              ${icon('alertTriangle', 'w-3.5 h-3.5')}
                              <span>${isConfirmed ? '🚨 UPSET CONFIRMED' : '⚡ UPSET WATCH · LIVE'}</span>
                            </span>
                            <span class="font-mono tabular-nums text-[#5A6B62] dark:text-[#9EB0A6]">
                              +${alert.seedDifferential} Seed Diff · ${escapeHtml(alert.court)}
                            </span>
                          </div>
                          <div class="flex flex-wrap items-baseline justify-between gap-2">
                            <p class="text-sm font-bold text-[#0E1A14] dark:text-[#F1F5F3]">
                              ${getCountryFlag(alert.underdog.country)} ${underdogHtml}
                              <span class="font-normal text-[#5A6B62] dark:text-[#9EB0A6]">over</span>
                              ${getCountryFlag(alert.favorite.country)} ${favoriteHtml}
                            </p>
                            <span class="font-mono text-xs font-semibold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3]">
                              ${escapeHtml(alert.scoreline)}
                            </span>
                          </div>
                          <p class="text-xs text-[#4A5951] dark:text-[#C5D2CB] leading-relaxed">
                            ${escapeHtml(alert.summary)}
                          </p>
                        </div>`;
                    })
                    .join('')}
                </div>`
          }
        </div>
      </div>
    </div>
  `;
}

export function renderTournamentsHtml(state) {
  const { tournaments, matches, selectedTournamentId, tournamentViewTab, session } = state;
  const isAdmin = session?.role === 'ADMIN';

  const activeTournament =
    tournaments.find((t) => t.id === selectedTournamentId) ?? tournaments[0];

  const quarterfinals = activeTournament.brackets.filter((b) => b.round === 'Quarterfinal');
  const semifinals = activeTournament.brackets.filter((b) => b.round === 'Semifinal');
  const finals = activeTournament.brackets.filter((b) => b.round === 'Final');

  const isSlotReadyForAction = (slot) => {
    const unknownA = slot.sideA.country === 'TBD' || slot.sideA.name.startsWith('Winner ');
    const unknownB = slot.sideB.country === 'TBD' || slot.sideB.name.startsWith('Winner ');
    return !unknownA && !unknownB && slot.status !== 'COMPLETED';
  };

  const renderBracketCard = (slot) => {
    const canManage = isSlotReadyForAction(slot);
    const statusClass =
      slot.status === 'LIVE'
        ? 'text-[#0F7652] dark:text-[#4ADE80]'
        : slot.status === 'COMPLETED'
        ? 'text-[#0E1A14] dark:text-white'
        : 'text-[#5A6B62] dark:text-[#9EB0A6]';

    return `
      <div class="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4 space-y-2.5">
        <div class="flex items-center justify-between text-xs">
          <span class="font-medium text-[#5A6B62] dark:text-[#9EB0A6]">${escapeHtml(slot.matchLabel)}</span>
          <span class="font-mono font-semibold ${statusClass}">
            ${slot.status === 'LIVE' ? 'LIVE' : slot.status === 'COMPLETED' ? 'FINAL' : 'UPCOMING'}
          </span>
        </div>

        <div class="divide-y divide-[#F0F2F1] dark:divide-[#1E3328]">
          ${[slot.sideA, slot.sideB]
            .map(
              (side) => `
            <div class="py-2 flex items-center justify-between gap-2">
              <div class="flex items-center gap-2 min-w-0">
                <span class="text-xs shrink-0" aria-hidden="true">${getCountryFlag(side.country)}</span>
                <span class="font-mono text-xs text-[#5A6B62] dark:text-[#9EB0A6] w-7 shrink-0">${escapeHtml(side.country)}</span>
                ${
                  side.playerId
                    ? `<button type="button" data-action="select-player" data-player-id="${escapeHtml(side.playerId)}"
                        class="text-sm truncate text-left hover:text-[#0F7652] dark:hover:text-[#4ADE80] transition-colors cursor-pointer ${
                          side.won ? 'font-bold text-[#0E1A14] dark:text-white' : 'font-medium text-[#0E1A14] dark:text-[#F1F5F3]'
                        }">
                        ${escapeHtml(side.name)}
                      </button>`
                    : `<span class="text-sm truncate ${
                        side.won ? 'font-bold text-[#0E1A14] dark:text-white' : 'font-medium text-[#4A5951] dark:text-[#9EB0A6]'
                      }">
                        ${escapeHtml(side.name)}
                      </span>`
                }
                ${side.seed ? `<span class="font-mono text-xs text-[#5A6B62] dark:text-[#9EB0A6] shrink-0">[${side.seed}]</span>` : ''}
              </div>
              ${
                side.score
                  ? `<span class="font-mono text-xs tabular-nums shrink-0 ${
                      side.won ? 'font-bold text-[#0F7652] dark:text-[#4ADE80]' : 'text-[#5A6B62] dark:text-[#9EB0A6]'
                    }">${escapeHtml(side.score)}</span>`
                  : ''
              }
            </div>`
            )
            .join('')}
        </div>

        ${
          isAdmin && canManage
            ? `<div class="pt-2 border-t border-[#F0F2F1] dark:border-[#1E3328] flex flex-wrap items-center justify-between gap-2">
                <button type="button" data-action="launch-bracket-match" data-tournament-id="${escapeHtml(activeTournament.id)}" data-slot-id="${escapeHtml(slot.id)}"
                  class="min-h-[32px] px-2.5 py-1 rounded-md bg-[#0F7652] hover:bg-[#0B5D40] text-white text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap">
                  ${icon('play', 'w-3 h-3')}
                  <span>Start on Live Court</span>
                </button>
                <div class="flex items-center gap-1">
                  <button type="button" data-action="advance-bracket" data-tournament-id="${escapeHtml(activeTournament.id)}" data-slot-id="${escapeHtml(slot.id)}" data-winner="A"
                    title="Advance ${escapeHtml(slot.sideA.name)}"
                    class="min-h-[32px] px-2 py-1 rounded-md border border-[#E2E6E3] dark:border-[#243B2F] hover:border-[#0F7652] text-[11px] font-semibold text-[#0E1A14] dark:text-[#F1F5F3] transition-colors cursor-pointer whitespace-nowrap">
                    Win A
                  </button>
                  <button type="button" data-action="advance-bracket" data-tournament-id="${escapeHtml(activeTournament.id)}" data-slot-id="${escapeHtml(slot.id)}" data-winner="B"
                    title="Advance ${escapeHtml(slot.sideB.name)}"
                    class="min-h-[32px] px-2 py-1 rounded-md border border-[#E2E6E3] dark:border-[#243B2F] hover:border-[#0F7652] text-[11px] font-semibold text-[#0E1A14] dark:text-[#F1F5F3] transition-colors cursor-pointer whitespace-nowrap">
                    Win B
                  </button>
                </div>
              </div>`
            : ''
        }
      </div>
    `;
  };

  return `
    <div class="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
        <div>
          <p class="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80] mb-1">
            🇮🇳 All-India Badminton Calendar &amp; Local Organizer
          </p>
          <h2 class="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0E1A14] dark:text-white">
            Tournaments &amp; Elimination Draw
          </h2>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <div class="flex flex-wrap items-center gap-1 p-1 bg-[#EAECEB] dark:bg-[#16261E] rounded-lg">
            ${tournaments
              .map(
                (t) => `
              <button type="button" data-action="select-tournament" data-tournament-id="${escapeHtml(t.id)}"
                class="px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  t.id === activeTournament.id
                    ? 'bg-white dark:bg-[#0E1A14] text-[#0E1A14] dark:text-white shadow-xs'
                    : 'text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-white'
                }">
                ${t.isLocal ? '🏟️ ' : ''}${escapeHtml(t.name.replace(' Super 750', '').replace(' 300', ''))}
              </button>`
              )
              .join('')}
          </div>

          ${
            isAdmin
              ? `<button type="button" data-action="open-organize-tournament"
                  class="min-h-[40px] px-4 py-2 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer">
                  ${icon('plus', 'w-4 h-4')}
                  <span>Organize Local Tournament</span>
                </button>`
              : ''
          }
        </div>
      </div>

      <div class="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-5 mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <p class="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80]">
            ${escapeHtml(activeTournament.tier)} · ${escapeHtml(activeTournament.bracketDiscipline)} Draw${activeTournament.isLocal ? ' · Local Organizer Draw' : ''}
          </p>
          <h3 class="font-display text-2xl font-bold text-[#0E1A14] dark:text-white mt-0.5">
            ${escapeHtml(activeTournament.name)}
          </h3>
          <div class="mt-2 flex flex-wrap items-center gap-5 text-xs text-[#4A5951] dark:text-[#9EB0A6]">
            <span class="inline-flex items-center gap-1.5">
              ${icon('mapPin', 'w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]')}
              <span>${escapeHtml(activeTournament.venue)}, ${escapeHtml(activeTournament.city)}</span>
            </span>
            <span class="inline-flex items-center gap-1.5">
              ${icon('calendar', 'w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]')}
              <span>${escapeHtml(activeTournament.dates)}</span>
            </span>
            <span class="inline-flex items-center gap-1.5 font-mono font-semibold text-[#0E1A14] dark:text-white">
              ${icon('trophy', 'w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]')}
              <span>${escapeHtml(activeTournament.prizePurseUsd)}</span>
            </span>
            ${
              activeTournament.entryFeeInr
                ? `<span class="font-mono font-medium text-[#0F7652] dark:text-[#4ADE80]">Entry: ${escapeHtml(activeTournament.entryFeeInr)}</span>`
                : ''
            }
          </div>
        </div>

        <div role="tablist" aria-label="Tournament views"
          class="flex items-center gap-1 p-1 bg-[#EAECEB] dark:bg-[#16261E] rounded-lg w-fit shrink-0">
          <button type="button" role="tab" aria-selected="${tournamentViewTab === 'bracket'}"
            data-action="set-tournament-tab" data-tab="bracket"
            class="min-h-[38px] px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tournamentViewTab === 'bracket'
                ? 'bg-[#0E1A14] text-white'
                : 'text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-white'
            }">
            Draw &amp; Bracket
          </button>
          <button type="button" role="tab" aria-selected="${tournamentViewTab === 'statistics'}"
            data-action="set-tournament-tab" data-tab="statistics"
            class="min-h-[38px] px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tournamentViewTab === 'statistics'
                ? 'bg-[#0F7652] text-white'
                : 'text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-white'
            }">
            Tournament Statistics
          </button>
        </div>
      </div>

      ${
        tournamentViewTab === 'bracket'
          ? `<div id="bracket" class="overflow-x-auto pb-2">
              ${
                quarterfinals.length > 0
                  ? `<div class="min-w-[820px] grid grid-cols-3 gap-6 items-center">
                      <div class="space-y-4">
                        <p class="text-xs font-semibold text-[#5A6B62] dark:text-[#9EB0A6] pb-1 border-b border-[#E2E6E3] dark:border-[#1E3328]">01. Quarterfinals</p>
                        <div class="space-y-3">${quarterfinals.map(renderBracketCard).join('')}</div>
                      </div>
                      <div class="space-y-4">
                        <p class="text-xs font-semibold text-[#5A6B62] dark:text-[#9EB0A6] pb-1 border-b border-[#E2E6E3] dark:border-[#1E3328]">02. Semifinals</p>
                        <div class="space-y-12">${semifinals.map(renderBracketCard).join('')}</div>
                      </div>
                      <div class="space-y-4">
                        <p class="text-xs font-semibold text-[#0F7652] dark:text-[#4ADE80] pb-1 border-b border-[#0F7652]/30">🏆 03. Championship Final</p>
                        <div>${finals.map(renderBracketCard).join('')}</div>
                      </div>
                    </div>`
                  : `<div class="min-w-[560px] grid grid-cols-2 gap-6 items-center">
                      <div class="space-y-4">
                        <p class="text-xs font-semibold text-[#5A6B62] dark:text-[#9EB0A6] pb-1 border-b border-[#E2E6E3] dark:border-[#1E3328]">01. Semifinals</p>
                        <div class="space-y-6">${semifinals.map(renderBracketCard).join('')}</div>
                      </div>
                      <div class="space-y-4">
                        <p class="text-xs font-semibold text-[#0F7652] dark:text-[#4ADE80] pb-1 border-b border-[#0F7652]/30">🏆 02. Championship Final</p>
                        <div>${finals.map(renderBracketCard).join('')}</div>
                      </div>
                    </div>`
              }
            </div>`
          : renderTournamentStatisticsHtml(activeTournament, matches)
      }
    </div>
  `;
}

function getInitials(name) {
  return name
    .split(/[\s&]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => (part[0] ? part[0].toUpperCase() : ''))
    .join('');
}

export function renderPlayersGridHtml(state) {
  const { favoritePlayerIds, playersDir } = state;
  const q = playersDir.searchQuery.trim().toLowerCase();

  const filteredPlayers = PLAYERS.filter((p) => {
    const matchesDisc =
      playersDir.disciplineFilter === 'All' || p.discipline === playersDir.disciplineFilter;
    const matchesFav = !playersDir.favoritesOnly || favoritePlayerIds.includes(p.id);
    const matchesQuery =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.countryName.toLowerCase().includes(q) ||
      p.country.toLowerCase().includes(q);
    return matchesDisc && matchesFav && matchesQuery;
  }).sort((a, b) => {
    if (playersDir.sortBy === 'wins') return b.careerWins - a.careerWins;
    if (playersDir.sortBy === 'smash') return b.peakSmashKmh - a.peakSmashKmh;
    return a.worldRank - b.worldRank;
  });

  if (filteredPlayers.length === 0) {
    return `
      <div class="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-10 text-center">
        <p class="font-display text-2xl font-bold text-[#0E1A14] dark:text-[#F1F5F3]">No matching players found</p>
        <p class="text-sm text-[#5A6B62] dark:text-[#9EB0A6] mt-1 mb-4">
          Clear your search term or switch discipline tabs to view all ranked athletes.
        </p>
        <button type="button" data-action="players-reset"
          class="min-h-[40px] px-4 py-2 bg-[#0F7652] hover:bg-[#0B5D40] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer">
          Show All Players
        </button>
      </div>
    `;
  }

  return `
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      ${filteredPlayers
        .map((player) => {
          const winRate = Math.round(
            (player.careerWins / (player.careerWins + player.careerLosses)) * 100
          );
          const showPortrait = Boolean(player.portraitUrl && !playersDir.failedImages[player.id]);
          const isFavorite = favoritePlayerIds.includes(player.id);

          return `
            <div class="group bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] hover:border-[#0F7652] dark:hover:border-[#4ADE80]/60 rounded-xl overflow-hidden transition-colors duration-150 flex flex-col relative">
              <button type="button" data-action="toggle-favorite" data-player-id="${escapeHtml(player.id)}"
                aria-label="${isFavorite ? `Unfavorite ${escapeHtml(player.name)}` : `Favorite ${escapeHtml(player.name)}`}"
                class="absolute top-3 right-3 z-10 min-h-[36px] min-w-[36px] px-2 rounded-lg bg-white/95 dark:bg-[#101C16]/90 border border-[#E2E6E3] dark:border-[#243B2F] hover:border-[#0F7652] text-sm text-[#0E1A14] dark:text-[#F1F5F3] flex items-center justify-center shadow-xs transition-colors cursor-pointer">
                ${isFavorite ? '⭐' : '☆'}
              </button>

              <button type="button" data-action="select-player" data-player-id="${escapeHtml(player.id)}"
                class="text-left flex-1 flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F7652]">
                <div class="aspect-square w-full bg-[#ECEFED] dark:bg-[#16261E] relative overflow-hidden">
                  ${
                    showPortrait
                      ? `<img src="${escapeHtml(player.portraitUrl)}" alt="${escapeHtml(player.name)} tournament portrait" referrerpolicy="no-referrer" data-img-fallback="player:${escapeHtml(player.id)}" class="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-200" />`
                      : `<div class="w-full h-full flex flex-col items-center justify-center p-6 text-white relative"
                          style="background: linear-gradient(135deg, ${escapeHtml(player.jerseyAccent)} 0%, #0E1A14 100%)">
                          <span class="font-mono text-xs tracking-widest text-white/75 mb-2">
                            ${getCountryFlag(player.country)} ${escapeHtml(player.country)} · RANK #${player.worldRank}
                          </span>
                          <span class="font-display text-6xl font-bold tracking-tight">${escapeHtml(getInitials(player.name))}</span>
                          <span class="text-xs text-white/80 mt-2">${escapeHtml(player.discipline)}</span>
                        </div>`
                  }
                </div>

                <div class="p-4 flex-1 flex flex-col justify-between gap-3 w-full">
                  <div>
                    <p class="text-xs text-[#5A6B62] dark:text-[#9EB0A6]">
                      ${getCountryFlag(player.country)} India #${player.worldRank} · ${escapeHtml(player.countryName)} · ${escapeHtml(player.discipline)}
                    </p>
                    <h3 class="font-display text-2xl font-bold text-[#0E1A14] dark:text-[#F1F5F3] mt-0.5 group-hover:text-[#0F7652] dark:group-hover:text-[#4ADE80] transition-colors">
                      ${escapeHtml(player.name)}
                    </h3>
                  </div>

                  <div class="pt-3 border-t border-[#F0F2F1] dark:border-[#1E3328] grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <span class="text-[#5A6B62] dark:text-[#9EB0A6] block">Win %</span>
                      <span class="font-mono font-semibold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3]">${winRate}%</span>
                    </div>
                    <div>
                      <span class="text-[#5A6B62] dark:text-[#9EB0A6] block">🏆 Titles</span>
                      <span class="font-mono font-semibold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3]">${player.careerTitles}</span>
                    </div>
                    <div>
                      <span class="text-[#5A6B62] dark:text-[#9EB0A6] block">⚡ Peak</span>
                      <span class="font-mono font-semibold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3]">${player.peakSmashKmh} km/h</span>
                    </div>
                  </div>

                  <div class="flex items-center justify-between text-xs font-semibold text-[#0F7652] dark:text-[#4ADE80]">
                    <span>Open Athlete Profile</span>
                    ${icon('arrowUpRight', 'w-3.5 h-3.5')}
                  </div>
                </div>
              </button>
            </div>`;
        })
        .join('')}
    </div>
  `;
}

export function renderPlayersSectionHtml(state) {
  const { favoritePlayerIds, playersDir } = state;

  return `
    <div class="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
        <div>
          <p class="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80] mb-1">
            🇮🇳 All-India Ranking &amp; Athlete Profiles
          </p>
          <h2 class="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0E1A14] dark:text-[#F1F5F3]">
            Indian Tournament Players
          </h2>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <div class="relative">
            ${icon('search', 'w-4 h-4 text-[#5A6B62] dark:text-[#9EB0A6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none')}
            <input
              id="players-search-input"
              data-input="players-search"
              type="search"
              value="${escapeHtml(playersDir.searchQuery)}"
              placeholder="Search player or state"
              aria-label="Search player or state"
              class="min-h-[40px] pl-9 pr-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3] placeholder:text-[#7B8B82] dark:placeholder:text-[#6B7F74] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F7652] w-56"
            />
          </div>

          <select data-change="players-sort" aria-label="Sort players"
            class="min-h-[40px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-lg text-xs font-medium text-[#0E1A14] dark:text-[#F1F5F3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F7652]">
            <option value="rank"${playersDir.sortBy === 'rank' ? ' selected' : ''}>Sort: India Rank</option>
            <option value="wins"${playersDir.sortBy === 'wins' ? ' selected' : ''}>Sort: Career Wins</option>
            <option value="smash"${playersDir.sortBy === 'smash' ? ' selected' : ''}>Sort: Peak Smash</option>
          </select>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div class="flex items-center gap-1 p-1 bg-[#EAECEB] dark:bg-[#101C16] border border-transparent dark:border-[#1E3328] rounded-lg w-fit max-w-full overflow-x-auto">
          ${PLAYER_DISCIPLINES.map(
            (disc) => `
            <button type="button" data-action="players-discipline" data-value="${escapeHtml(disc)}"
              class="px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                playersDir.disciplineFilter === disc
                  ? 'bg-white dark:bg-[#16261E] text-[#0E1A14] dark:text-[#F1F5F3] shadow-xs'
                  : 'text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-[#F1F5F3]'
              }">
              ${escapeHtml(disc)}
            </button>`
          ).join('')}
        </div>

        <button type="button" data-action="players-toggle-favs"
          class="min-h-[38px] px-3.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            playersDir.favoritesOnly
              ? 'border-[#0F7652] bg-[#0F7652] text-white'
              : 'border-[#E2E6E3] dark:border-[#1E3328] bg-white dark:bg-[#101C16] text-[#0E1A14] dark:text-[#F1F5F3] hover:border-[#0F7652]'
          }">
          ⭐ Favorites Only (${favoritePlayerIds.length})
        </button>
      </div>

      <div id="players-grid-wrap">
        ${renderPlayersGridHtml(state)}
      </div>
    </div>
  `;
}
