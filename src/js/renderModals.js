import { PLAYERS } from '../data/tournamentData.ts';
import { getCountryFlag, getServiceBoxSide, getSetWins } from '../utils/scoring.ts';
import { escapeHtml, icon } from './html.js';

const ALL_COURTS = ['Court 1', 'Court 2', 'Court 3', 'Court 4', 'Court 5', 'Court 6'];
const SHOT_OPTIONS = [
  'Steep Down-the-Line Smash',
  'Tight Net Hairpin',
  'Cross-Court Drop',
  'Flat Mid-Court Drive',
  'Opponent Out / Net Fault',
];
const SKILL_LABELS = [
  { key: 'smashPower', label: 'Smash Power' },
  { key: 'netControl', label: 'Net Control' },
  { key: 'defensiveReach', label: 'Defensive Reach' },
  { key: 'footworkSpeed', label: 'Footwork Speed' },
  { key: 'deception', label: 'Shot Deception' },
];
const MODAL_DISCIPLINES = [
  "Men's Singles",
  "Women's Singles",
  "Men's Doubles",
  "Women's Doubles",
  'Mixed Doubles',
];
const ROUNDS = ['Quarterfinal', 'Semifinal', 'Final', 'Round of 16'];
const STATES_LIST = [
  'Telangana, India',
  'Karnataka, India',
  'Tamil Nadu, India',
  'Maharashtra, India',
  'Delhi, India',
  'Kerala, India',
  'Haryana, India',
  'Andhra Pradesh, India',
  'Uttar Pradesh, India',
];
const TIERS = [
  'Local Club Open',
  'District Championship',
  'State Ranking Series',
  'College / Corporate Cup',
];

export function renderAdminPortalHtml(state) {
  const { authStatus, isDarkMode, adminPortal } = state;
  const isSetupMode = !authStatus.configured;

  return `
    <div class="min-h-screen flex flex-col bg-[#F7F8F7] dark:bg-[#09110D] text-[#0E1A14] dark:text-[#F1F5F3]">
      <header class="border-b border-[#E2E6E3] dark:border-[#1E3328] bg-white dark:bg-[#101C16]">
        <div class="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <span class="font-display text-2xl font-bold tracking-tight text-[#0E1A14] dark:text-white whitespace-nowrap shrink-0">
            ShuttleLine
          </span>
          <div class="flex items-center gap-3 shrink-0">
            <button type="button" data-action="toggle-dark-mode"
              class="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] hover:border-[#0F7652] text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] whitespace-nowrap shrink-0 cursor-pointer">
              ${isDarkMode ? '☀️ Light Mode' : '🌙 Dark Mode'}
            </button>
            <button type="button" data-action="portal-back-to-site"
              class="min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] text-xs font-semibold text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer">
              ${icon('arrowLeft', 'w-3.5 h-3.5')}
              <span>Player View</span>
            </button>
          </div>
        </div>
      </header>

      <main class="flex-1 flex items-center justify-center p-4 sm:p-8">
        <section aria-labelledby="admin-portal-heading"
          class="w-full max-w-lg bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#1E3328] rounded-2xl p-6 sm:p-8 space-y-5">
          <div>
            <p class="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80] inline-flex items-center gap-1.5">
              ${icon('shieldCheck', 'w-3.5 h-3.5')}
              <span>${
                isSetupMode
                  ? 'First-Time Admin Setup'
                  : adminPortal.forgotMode
                  ? 'Admin Password Recovery'
                  : 'Tournament Admin Portal'
              }</span>
            </p>
            <h1 id="admin-portal-heading" class="font-display text-3xl font-bold text-[#0E1A14] dark:text-white mt-1">
              ${
                isSetupMode
                  ? 'Set Up Admin Credentials'
                  : adminPortal.forgotMode
                  ? 'Reset Admin Password'
                  : 'Admin Section Sign In'
              }
            </h1>
            <p class="text-xs text-[#4A5951] dark:text-[#9EB0A6] mt-1 leading-relaxed">
              ${
                isSetupMode
                  ? 'Create your Tournament Admin User ID, password, and optional recovery email &amp; security password.'
                  : adminPortal.forgotMode
                  ? 'Verify your registered Admin Recovery Email and Recovery Security Password to set a new Admin password.'
                  : 'Sign in with your Admin credentials to open the Admin-only Tournament Control section.'
              }
            </p>
          </div>

          ${
            isSetupMode
              ? `<form data-form="portal-setup" class="space-y-4">
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label for="portal-setup-id" class="block text-xs font-semibold mb-1">Admin User ID</label>
                      <input id="portal-setup-id" data-input="portal-setupAdminId" type="text" required minlength="3"
                        value="${escapeHtml(adminPortal.setupAdminId)}"
                        class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm" />
                    </div>
                    <div>
                      <label for="portal-setup-pw" class="block text-xs font-semibold mb-1">Admin Password (min 6)</label>
                      <input id="portal-setup-pw" data-input="portal-setupAdminPass" type="password" required minlength="6"
                        value="${escapeHtml(adminPortal.setupAdminPass)}" placeholder="••••••"
                        class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm" />
                    </div>
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label for="portal-rec-email" class="block text-xs font-semibold mb-1">Recovery Email (Optional)</label>
                      <input id="portal-rec-email" data-input="portal-setupRecoveryEmail" type="email"
                        value="${escapeHtml(adminPortal.setupRecoveryEmail)}" placeholder="admin@example.com"
                        class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm" />
                    </div>
                    <div>
                      <label for="portal-rec-pw" class="block text-xs font-semibold mb-1">Recovery Security Password</label>
                      <input id="portal-rec-pw" data-input="portal-setupRecoveryPass" type="password" minlength="6"
                        value="${escapeHtml(adminPortal.setupRecoveryPass)}" placeholder="Optional backup password"
                        class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm" />
                    </div>
                  </div>

                  <p data-error-msg="portal" class="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] ${adminPortal.errorMsg ? '' : 'hidden'}">${escapeHtml(adminPortal.errorMsg)}</p>

                  <button type="submit" ${adminPortal.submitting ? 'disabled' : ''}
                    class="w-full min-h-[42px] px-4 py-2 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer">
                    ${adminPortal.submitting ? 'Saving...' : 'Save &amp; Open Admin Section'}
                  </button>
                </form>`
              : adminPortal.forgotMode
              ? `<form data-form="portal-forgot" class="space-y-4">
                  <div>
                    <label for="portal-forgot-email" class="block text-xs font-semibold mb-1">Admin Recovery Email</label>
                    <input id="portal-forgot-email" data-input="portal-forgotEmail" type="email" required autocomplete="email"
                      value="${escapeHtml(adminPortal.forgotEmail)}" placeholder="admin@example.com"
                      class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm" />
                  </div>
                  <div>
                    <label for="portal-forgot-rec-pw" class="block text-xs font-semibold mb-1">Recovery Security Password</label>
                    <input id="portal-forgot-rec-pw" data-input="portal-forgotRecoveryPass" type="password" required autocomplete="current-password"
                      value="${escapeHtml(adminPortal.forgotRecoveryPass)}" placeholder="Enter recovery security password"
                      class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm" />
                  </div>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label for="portal-forgot-new-pw" class="block text-xs font-semibold mb-1">New Admin Password (min 6)</label>
                      <input id="portal-forgot-new-pw" data-input="portal-forgotNewPassword" type="password" required minlength="6" autocomplete="new-password"
                        value="${escapeHtml(adminPortal.forgotNewPassword)}" placeholder="New password"
                        class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm" />
                    </div>
                    <div>
                      <label for="portal-forgot-confirm-pw" class="block text-xs font-semibold mb-1">Confirm New Password</label>
                      <input id="portal-forgot-confirm-pw" data-input="portal-forgotConfirmPassword" type="password" required minlength="6" autocomplete="new-password"
                        value="${escapeHtml(adminPortal.forgotConfirmPassword)}" placeholder="Repeat new password"
                        class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm" />
                    </div>
                  </div>

                  <p data-error-msg="portal" class="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] ${adminPortal.errorMsg ? '' : 'hidden'}">${escapeHtml(adminPortal.errorMsg)}</p>

                  <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button type="button" data-action="portal-toggle-forgot" data-value="0"
                      class="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] text-xs font-semibold text-[#4A5951] dark:text-[#9EB0A6] inline-flex items-center gap-1.5 cursor-pointer">
                      ${icon('arrowLeft', 'w-3.5 h-3.5')}
                      <span>Back to Sign In</span>
                    </button>
                    <button type="submit" ${adminPortal.submitting ? 'disabled' : ''}
                      class="min-h-[40px] px-5 py-2 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                      ${icon('mailCheck', 'w-3.5 h-3.5')}
                      <span>${adminPortal.submitting ? 'Verifying...' : 'Verify &amp; Reset Password'}</span>
                    </button>
                  </div>
                </form>`
              : `<form data-form="portal-login" class="space-y-4">
                  <div>
                    <label for="portal-login-id" class="block text-xs font-semibold mb-1">Admin User ID</label>
                    <input id="portal-login-id" data-input="portal-loginUserId" type="text" required autocomplete="username"
                      value="${escapeHtml(adminPortal.loginUserId)}" placeholder="Enter Admin User ID"
                      class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm" />
                  </div>
                  <div>
                    <div class="flex items-center justify-between gap-2 mb-1">
                      <label for="portal-login-pw" class="block text-xs font-semibold">Admin Password</label>
                      <button type="button" data-action="portal-toggle-forgot" data-value="1"
                        class="text-xs font-semibold text-[#0F7652] dark:text-[#4ADE80] hover:underline cursor-pointer">
                        Forgot Password?
                      </button>
                    </div>
                    <input id="portal-login-pw" data-input="portal-loginPassword" type="password" required autocomplete="current-password"
                      value="${escapeHtml(adminPortal.loginPassword)}" placeholder="Enter Admin password"
                      class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm" />
                  </div>

                  <p data-error-msg="portal" class="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] ${adminPortal.errorMsg ? '' : 'hidden'}">${escapeHtml(adminPortal.errorMsg)}</p>

                  <button type="submit" ${adminPortal.submitting ? 'disabled' : ''}
                    class="w-full min-h-[42px] px-4 py-2 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer">
                    ${icon('lock', 'w-4 h-4')}
                    <span>${adminPortal.submitting ? 'Verifying...' : 'Sign In to Admin Section'}</span>
                  </button>
                </form>`
          }
        </section>
      </main>
    </div>
  `;
}

export function renderUmpireDrawerHtml(state) {
  const { matches, selectedMatchId, isUmpireOpen, historyByMatch, umpire } = state;
  if (!isUmpireOpen) return '';

  const match = matches.find((m) => m.id === selectedMatchId) ?? matches[0];
  if (!match) return '';

  const canUndo = (historyByMatch[match.id]?.length ?? 0) > 0;
  const currentSet = match.sets[match.currentSetIndex] ?? { a: 0, b: 0 };
  const { winsA, winsB } = getSetWins(match.sets);
  const serverScore = match.server === 'A' ? currentSet.a : currentSet.b;
  const serviceBox = getServiceBoxSide(serverScore);

  const isInterval =
    (currentSet.a === 11 || currentSet.b === 11) && currentSet.a <= 11 && currentSet.b <= 11;
  const isDeuce =
    currentSet.a >= 20 && currentSet.b >= 20 && currentSet.a < 29 && currentSet.b < 29;
  const isCapPoint = currentSet.a === 29 || currentSet.b === 29;
  const isGamePointA = currentSet.a >= 20 && currentSet.a > currentSet.b;
  const isGamePointB = currentSet.b >= 20 && currentSet.b > currentSet.a;

  const challengesA = match.challengesA ?? 2;
  const challengesB = match.challengesB ?? 2;
  const shuttlesUsed = match.shuttlesUsed ?? 6;
  const umpireName = match.umpireName ?? 'S. Raghavan (BAI)';
  const serviceJudgeName = match.serviceJudgeName ?? 'P. Deshmukh (BAI)';
  const officiatingLogs = match.officiatingLogs ?? [];

  let ruleBannerText = `🏸 Set ${match.currentSetIndex + 1} · Best of 3 sets to 21 points`;
  if (match.status === 'COMPLETED') {
    const winnerName = winsA > winsB ? match.sideA.name : match.sideB.name;
    ruleBannerText = `🏆 Match Complete · Winner: ${winnerName} (${winsA}–${winsB} sets)`;
  } else if (isCapPoint) {
    ruleBannerText = '⚡ 30-Point Sudden Death Cap · Next point wins the set';
  } else if (isDeuce) {
    ruleBannerText = '🔥 Setting / Deuce · Win by 2 clear points (max 30)';
  } else if (isGamePointA) {
    ruleBannerText = `🎯 Set Point for ${match.sideA.shortName}`;
  } else if (isGamePointB) {
    ruleBannerText = `🎯 Set Point for ${match.sideB.shortName}`;
  } else if (isInterval) {
    ruleBannerText = '⏱️ 11-Point Mid-Game Interval (60s coaching break)';
  }

  return `
    <div class="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs" data-backdrop="close-umpire" role="dialog" aria-modal="true" aria-labelledby="umpire-pad-title">
      <div class="w-full max-w-lg bg-white dark:bg-[#101C16] text-[#0E1A14] dark:text-[#F1F5F3] h-full border-l border-[#E2E6E3] dark:border-[#1E3328] flex flex-col justify-between overflow-y-auto">
        <div class="p-6 space-y-5">
          <div class="flex items-start justify-between gap-4 pb-4 border-b border-[#E2E6E3] dark:border-[#1E3328]">
            <div>
              <p class="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80]">
                🏸 ${escapeHtml(match.court)} · ${escapeHtml(match.discipline)} · ${escapeHtml(match.round)}
              </p>
              <h2 id="umpire-pad-title" class="font-display text-2xl font-bold text-[#0E1A14] dark:text-white mt-0.5">
                BAI Umpire Scorepad
              </h2>
            </div>
            <button type="button" data-action="close-umpire" aria-label="Close umpire scorepad"
              class="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-white hover:bg-[#F7F8F7] dark:hover:bg-[#182920] transition-colors cursor-pointer">
              ${icon('x', 'w-4 h-4')}
            </button>
          </div>

          <div class="grid grid-cols-3 gap-2.5 text-xs">
            <div class="bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#1E3328] rounded-lg p-3">
              <p class="text-[#5A6B62] dark:text-[#9EB0A6]">Chair Umpire</p>
              <p class="font-semibold text-[#0E1A14] dark:text-white truncate mt-0.5">${escapeHtml(umpireName)}</p>
            </div>
            <div class="bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#1E3328] rounded-lg p-3">
              <p class="text-[#5A6B62] dark:text-[#9EB0A6]">Service Judge</p>
              <p class="font-semibold text-[#0E1A14] dark:text-white truncate mt-0.5">${escapeHtml(serviceJudgeName)}</p>
            </div>
            <div class="bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#1E3328] rounded-lg p-3 flex items-center justify-between gap-2">
              <div>
                <p class="text-[#5A6B62] dark:text-[#9EB0A6]">Shuttles</p>
                <p class="font-mono font-bold tabular-nums text-[#0E1A14] dark:text-white mt-0.5">🏸 ${shuttlesUsed}</p>
              </div>
              <button type="button" data-action="umpire-inc-shuttle" title="Dispense new shuttlecock"
                class="min-h-[30px] px-2 py-1 rounded bg-[#0F7652] hover:bg-[#0B5D40] text-white font-mono text-[11px] font-semibold cursor-pointer">
                +1
              </button>
            </div>
          </div>

          <div class="bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#1E3328] rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p class="text-xs font-semibold text-[#0E1A14] dark:text-white">${escapeHtml(ruleBannerText)}</p>
              <p class="text-xs text-[#5A6B62] dark:text-[#9EB0A6] mt-1">
                Server: ${escapeHtml(match.server === 'A' ? match.sideA.shortName : match.sideB.shortName)} ·
                ${serviceBox === 'RIGHT' ? 'Right (Even) Box' : 'Left (Odd) Box'} ·
                <span class="font-mono">${match.elapsedMinutes}m elapsed</span>
              </p>
            </div>
            <button type="button" data-action="umpire-switch-server"
              class="min-h-[32px] px-2.5 py-1 rounded-md border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] hover:border-[#0F7652] text-[11px] font-semibold text-[#0E1A14] dark:text-white flex items-center gap-1 transition-colors cursor-pointer">
              ${icon('arrowLeftRight', 'w-3 h-3 text-[#0F7652]')}
              <span>Swap Server</span>
            </button>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div class="bg-[#0E1A14] dark:bg-[#09110D] border border-[#1E3328] text-white rounded-xl p-4 flex flex-col justify-between">
              <div>
                <p class="text-xs font-mono text-[#9EB0A6]">${getCountryFlag(match.sideA.country)} ${escapeHtml(match.sideA.country)} · Sets: ${winsA}</p>
                <p class="font-display text-xl font-bold truncate mt-0.5">${escapeHtml(match.sideA.shortName)}</p>
              </div>
              <div class="my-3 font-mono text-5xl font-bold tabular-nums">${currentSet.a}</div>
              <button type="button" ${match.status === 'COMPLETED' ? 'disabled' : ''} data-action="umpire-award-point" data-side="A"
                class="min-h-[44px] w-full px-3 py-2.5 rounded-lg bg-[#0F7652] hover:bg-[#138D63] disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer">
                ${icon('plus', 'w-4 h-4')}
                <span>Point ${escapeHtml(match.sideA.country)}</span>
              </button>
            </div>

            <div class="bg-[#0E1A14] dark:bg-[#09110D] border border-[#1E3328] text-white rounded-xl p-4 flex flex-col justify-between">
              <div>
                <p class="text-xs font-mono text-[#9EB0A6]">${getCountryFlag(match.sideB.country)} ${escapeHtml(match.sideB.country)} · Sets: ${winsB}</p>
                <p class="font-display text-xl font-bold truncate mt-0.5">${escapeHtml(match.sideB.shortName)}</p>
              </div>
              <div class="my-3 font-mono text-5xl font-bold tabular-nums">${currentSet.b}</div>
              <button type="button" ${match.status === 'COMPLETED' ? 'disabled' : ''} data-action="umpire-award-point" data-side="B"
                class="min-h-[44px] w-full px-3 py-2.5 rounded-lg bg-[#0F7652] hover:bg-[#138D63] disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer">
                ${icon('plus', 'w-4 h-4')}
                <span>Point ${escapeHtml(match.sideB.country)}</span>
              </button>
            </div>
          </div>

          <div>
            <label for="umpire-shot-type" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1.5">
              Winning Shot Classification
            </label>
            <select id="umpire-shot-type" data-change="umpire-shot"
              class="w-full min-h-[40px] px-3 py-2 text-sm bg-white dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-[#0E1A14] dark:text-[#F1F5F3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F7652]">
              ${SHOT_OPTIONS.map(
                (shot) =>
                  `<option value="${escapeHtml(shot)}"${
                    umpire.selectedShot === shot ? ' selected' : ''
                  }>${escapeHtml(shot)}</option>`
              ).join('')}
            </select>
          </div>

          <div class="bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4 space-y-3">
            <div class="flex items-center justify-between text-xs">
              <span class="font-semibold text-[#0E1A14] dark:text-white">📹 Instant Review Challenges</span>
              <span class="text-[#5A6B62] dark:text-[#9EB0A6]">2 per set (retained if won)</span>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div class="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg p-3 space-y-2">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-semibold truncate">${escapeHtml(match.sideA.shortName)}</span>
                  <span class="font-mono font-bold text-[#0F7652] dark:text-[#4ADE80]">${challengesA}/2 left</span>
                </div>
                <div class="grid grid-cols-2 gap-1.5">
                  <button type="button" ${challengesA === 0 ? 'disabled' : ''} data-action="umpire-challenge" data-side="A" data-won="true"
                    class="min-h-[32px] px-2 py-1 rounded bg-[#0F7652]/15 text-[#0F7652] dark:text-[#4ADE80] hover:bg-[#0F7652]/25 disabled:opacity-40 text-[11px] font-semibold cursor-pointer">
                    ✓ Won
                  </button>
                  <button type="button" ${challengesA === 0 ? 'disabled' : ''} data-action="umpire-challenge" data-side="A" data-won="false"
                    class="min-h-[32px] px-2 py-1 rounded bg-[#B91C1C]/15 text-[#B91C1C] dark:text-[#F87171] hover:bg-[#B91C1C]/25 disabled:opacity-40 text-[11px] font-semibold cursor-pointer">
                    ✕ Lost
                  </button>
                </div>
              </div>

              <div class="bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg p-3 space-y-2">
                <div class="flex items-center justify-between text-xs">
                  <span class="font-semibold truncate">${escapeHtml(match.sideB.shortName)}</span>
                  <span class="font-mono font-bold text-[#0F7652] dark:text-[#4ADE80]">${challengesB}/2 left</span>
                </div>
                <div class="grid grid-cols-2 gap-1.5">
                  <button type="button" ${challengesB === 0 ? 'disabled' : ''} data-action="umpire-challenge" data-side="B" data-won="true"
                    class="min-h-[32px] px-2 py-1 rounded bg-[#0F7652]/15 text-[#0F7652] dark:text-[#4ADE80] hover:bg-[#0F7652]/25 disabled:opacity-40 text-[11px] font-semibold cursor-pointer">
                    ✓ Won
                  </button>
                  <button type="button" ${challengesB === 0 ? 'disabled' : ''} data-action="umpire-challenge" data-side="B" data-won="false"
                    class="min-h-[32px] px-2 py-1 rounded bg-[#B91C1C]/15 text-[#B91C1C] dark:text-[#F87171] hover:bg-[#B91C1C]/25 disabled:opacity-40 text-[11px] font-semibold cursor-pointer">
                    ✕ Lost
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div class="bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-4 space-y-3">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-semibold text-[#0E1A14] dark:text-white">⚖️ Official Calls &amp; Misconduct</span>
              <div class="flex items-center gap-1 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] p-0.5 rounded-md text-[11px]">
                <button type="button" data-action="umpire-target-side" data-side="A"
                  class="px-2 py-0.5 rounded font-semibold cursor-pointer ${
                    umpire.callTargetSide === 'A' ? 'bg-[#0F7652] text-white' : 'text-[#5A6B62] dark:text-[#9EB0A6]'
                  }">
                  ${escapeHtml(match.sideA.country)}
                </button>
                <button type="button" data-action="umpire-target-side" data-side="B"
                  class="px-2 py-0.5 rounded font-semibold cursor-pointer ${
                    umpire.callTargetSide === 'B' ? 'bg-[#0F7652] text-white' : 'text-[#5A6B62] dark:text-[#9EB0A6]'
                  }">
                  ${escapeHtml(match.sideB.country)}
                </button>
              </div>
            </div>

            <div class="grid grid-cols-2 gap-2">
              <button type="button" data-action="umpire-log" data-type="YELLOW_CARD"
                class="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] hover:border-[#D97706] text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] cursor-pointer">
                🟨 Yellow Warning
              </button>
              <button type="button" data-action="umpire-log" data-type="RED_CARD"
                class="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] hover:border-[#B91C1C] text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] cursor-pointer">
                🟥 Red Fault (+1 Pt)
              </button>
              <button type="button" data-action="umpire-log" data-type="LET"
                class="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] hover:border-[#0F7652] text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] cursor-pointer">
                🔄 Call Let / Replay
              </button>
              <button type="button" data-action="umpire-log" data-type="INTERVAL"
                class="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] hover:border-[#0F7652] text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] cursor-pointer">
                ⏱️ Medical / Towel
              </button>
            </div>
          </div>

          <div>
            <p class="text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-2">Set-by-Set Progression</p>
            <div class="border border-[#E2E6E3] dark:border-[#1E3328] rounded-lg overflow-hidden">
              <table class="w-full text-sm">
                <thead class="bg-[#F7F8F7] dark:bg-[#16261E] text-xs text-[#5A6B62] dark:text-[#9EB0A6] border-b border-[#E2E6E3] dark:border-[#1E3328]">
                  <tr>
                    <th class="text-left font-medium px-3 py-2">Player</th>
                    <th class="text-right font-mono font-medium px-3 py-2">Set 1</th>
                    <th class="text-right font-mono font-medium px-3 py-2">Set 2</th>
                    <th class="text-right font-mono font-medium px-3 py-2">Set 3</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-[#E2E6E3] dark:divide-[#1E3328] font-mono tabular-nums">
                  <tr>
                    <td class="px-3 py-2.5 font-sans font-medium text-[#0E1A14] dark:text-[#F1F5F3]">${escapeHtml(match.sideA.shortName)}</td>
                    <td class="px-3 py-2.5 text-right">${match.sets[0]?.a ?? '-'}</td>
                    <td class="px-3 py-2.5 text-right">${match.sets[1]?.a ?? '-'}</td>
                    <td class="px-3 py-2.5 text-right">${match.sets[2]?.a ?? '-'}</td>
                  </tr>
                  <tr>
                    <td class="px-3 py-2.5 font-sans font-medium text-[#0E1A14] dark:text-[#F1F5F3]">${escapeHtml(match.sideB.shortName)}</td>
                    <td class="px-3 py-2.5 text-right">${match.sets[0]?.b ?? '-'}</td>
                    <td class="px-3 py-2.5 text-right">${match.sets[1]?.b ?? '-'}</td>
                    <td class="px-3 py-2.5 text-right">${match.sets[2]?.b ?? '-'}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <p class="text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-2">Umpire Event Log</p>
            ${
              officiatingLogs.length === 0
                ? `<p class="text-xs text-[#5A6B62] dark:text-[#9EB0A6] bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#1E3328] rounded-lg px-3 py-2.5">
                    No warnings, lets, or challenges logged in this set.
                  </p>`
                : `<ul class="space-y-1.5 max-h-32 overflow-y-auto">
                    ${officiatingLogs
                      .map(
                        (evt) => `
                      <li class="flex items-center justify-between gap-2 text-xs bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#1E3328] rounded-lg px-3 py-2">
                        <span class="text-[#0E1A14] dark:text-[#F1F5F3] truncate">${escapeHtml(evt.label)}</span>
                        <span class="font-mono text-[#5A6B62] dark:text-[#9EB0A6] shrink-0">${escapeHtml(evt.timestamp)}</span>
                      </li>`
                      )
                      .join('')}
                  </ul>`
            }
          </div>
        </div>

        <div class="p-6 border-t border-[#E2E6E3] dark:border-[#1E3328] bg-[#F7F8F7] dark:bg-[#0D1712] flex items-center justify-between gap-3">
          <button type="button" ${!canUndo ? 'disabled' : ''} data-action="umpire-undo"
            class="min-h-[42px] px-4 py-2 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#16261E] hover:bg-[#F1F3F2] dark:hover:bg-[#1E3328] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] flex items-center gap-1.5 transition-colors cursor-pointer">
            ${icon('undo', 'w-3.5 h-3.5')}
            <span>Undo Point</span>
          </button>

          <button type="button" data-action="umpire-reset"
            class="min-h-[42px] px-4 py-2 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#16261E] hover:bg-[#F1F3F2] dark:hover:bg-[#1E3328] text-xs font-semibold text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer">
            ${icon('rotateCcw', 'w-3.5 h-3.5')}
            <span>Reset Match</span>
          </button>
        </div>
      </div>
    </div>
  `;
}

export function renderPlayerProfileModalHtml(state) {
  const { activePlayerId, favoritePlayerIds, playerModal } = state;
  if (!activePlayerId) return '';

  const player = PLAYERS.find((p) => p.id === activePlayerId);
  if (!player) return '';

  const comparablePlayers = PLAYERS.filter((p) => p.id !== player.id);
  const comparePlayer = comparablePlayers.find((p) => p.id === playerModal.compareId) ?? null;
  const isFavorite = favoritePlayerIds.includes(player.id);
  const winRate = Math.round(
    (player.careerWins / (player.careerWins + player.careerLosses)) * 100
  );

  return `
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs" data-backdrop="close-player-modal" role="dialog" aria-modal="true" aria-labelledby="player-modal-name">
      <div class="bg-white dark:bg-[#101C16] w-full max-w-3xl max-h-[90vh] rounded-2xl border border-[#E2E6E3] dark:border-[#1E3328] overflow-hidden flex flex-col">
        <div class="px-6 py-4 border-b border-[#E2E6E3] dark:border-[#1E3328] flex items-center justify-between gap-4">
          <p class="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80]">
            ${getCountryFlag(player.country)} BAI India Ranking #${player.worldRank} · ${escapeHtml(player.discipline)} · ${escapeHtml(player.countryName)}
          </p>
          <div class="flex items-center gap-2">
            <button type="button" data-action="toggle-favorite" data-player-id="${escapeHtml(player.id)}"
              class="min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                isFavorite
                  ? 'border-[#0F7652] bg-[#0F7652] text-white'
                  : 'border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#16261E] text-[#0E1A14] dark:text-[#F1F5F3] hover:border-[#0F7652]'
              }">
              ${isFavorite ? '⭐ Following' : '☆ Follow Player'}
            </button>
            <button type="button" data-action="close-player-modal" aria-label="Close player profile"
              class="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-[#F1F5F3] hover:bg-[#F7F8F7] dark:hover:bg-[#16261E] transition-colors cursor-pointer">
              ${icon('x', 'w-4 h-4')}
            </button>
          </div>
        </div>

        <div class="p-6 overflow-y-auto space-y-8">
          <div class="flex flex-col sm:flex-row gap-6 items-start">
            <div class="w-28 h-28 sm:w-36 sm:h-36 rounded-xl overflow-hidden bg-[#ECEFED] dark:bg-[#16261E] shrink-0 border border-[#E2E6E3] dark:border-[#1E3328]">
              ${
                player.portraitUrl && !playerModal.imgError
                  ? `<img src="${escapeHtml(player.portraitUrl)}" alt="${escapeHtml(player.name)}" referrerpolicy="no-referrer" data-img-fallback="modal-player" class="w-full h-full object-cover object-top" />`
                  : `<div class="w-full h-full flex flex-col items-center justify-center text-white"
                      style="background: linear-gradient(135deg, ${escapeHtml(player.jerseyAccent)} 0%, #0E1A14 100%)">
                      <span class="font-mono text-xs text-white/75">${escapeHtml(player.country)}</span>
                      <span class="font-display text-4xl font-bold">#${player.worldRank}</span>
                    </div>`
              }
            </div>

            <div class="flex-1 min-w-0">
              <div class="flex flex-wrap items-baseline gap-3">
                <h2 id="player-modal-name" class="font-display text-3xl sm:text-4xl font-bold text-[#0E1A14] dark:text-[#F1F5F3]">
                  ${escapeHtml(player.name)}
                </h2>
                <span class="font-mono text-sm font-semibold text-[#0F7652] dark:text-[#4ADE80]">${escapeHtml(player.country)}</span>
              </div>
              <p class="text-sm text-[#4A5951] dark:text-[#C5D2CB] leading-relaxed mt-2">${escapeHtml(player.bio)}</p>
              <div class="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#5A6B62] dark:text-[#9EB0A6]">
                <span>Age: <strong class="text-[#0E1A14] dark:text-[#F1F5F3] font-mono">${player.age}</strong></span>
                <span>Height: <strong class="text-[#0E1A14] dark:text-[#F1F5F3] font-mono">${player.heightCm} cm</strong></span>
                <span>Hand: <strong class="text-[#0E1A14] dark:text-[#F1F5F3]">${escapeHtml(player.playingHand)}</strong></span>
                <span>Racket: <strong class="text-[#0E1A14] dark:text-[#F1F5F3]">${escapeHtml(player.racketModel)} (${player.stringTensionLbs} lbs)</strong></span>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div class="bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-3.5">
              <p class="text-xs text-[#5A6B62] dark:text-[#9EB0A6]">🏸 Career Record</p>
              <p class="font-mono text-xl font-bold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3] mt-1">${player.careerWins}–${player.careerLosses}</p>
              <p class="text-xs font-mono text-[#0F7652] dark:text-[#4ADE80]">${winRate}% Win Rate</p>
            </div>
            <div class="bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-3.5">
              <p class="text-xs text-[#5A6B62] dark:text-[#9EB0A6]">🏆 Tour Titles</p>
              <p class="font-mono text-xl font-bold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3] mt-1">${player.careerTitles}</p>
              <p class="text-xs text-[#5A6B62] dark:text-[#9EB0A6]">${player.seasonTitles} this season</p>
            </div>
            <div class="bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-3.5">
              <p class="text-xs text-[#5A6B62] dark:text-[#9EB0A6]">⚡ Peak Smash</p>
              <p class="font-mono text-xl font-bold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3] mt-1">${player.peakSmashKmh} km/h</p>
              <p class="text-xs text-[#5A6B62] dark:text-[#9EB0A6]">Avg ${player.avgSmashKmh} km/h</p>
            </div>
            <div class="bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl p-3.5">
              <p class="text-xs text-[#5A6B62] dark:text-[#9EB0A6]">📈 Ranking Points</p>
              <p class="font-mono text-xl font-bold tabular-nums text-[#0E1A14] dark:text-[#F1F5F3] mt-1">${player.rankingPoints.toLocaleString()}</p>
              <p class="text-xs text-[#5A6B62] dark:text-[#9EB0A6]">BAI Verified</p>
            </div>
          </div>

          <div>
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <h3 class="font-display text-xl font-bold text-[#0E1A14] dark:text-[#F1F5F3]">Technical Court Profile</h3>
              <div class="flex items-center gap-2">
                ${icon('arrowLeftRight', 'w-3.5 h-3.5 text-[#5A6B62] dark:text-[#9EB0A6]')}
                <select data-change="player-modal-compare" aria-label="Compare with another player"
                  class="min-h-[36px] px-3 py-1 bg-white dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs font-medium text-[#0E1A14] dark:text-[#F1F5F3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F7652]">
                  <option value="">Compare against player...</option>
                  ${comparablePlayers
                    .map(
                      (other) =>
                        `<option value="${escapeHtml(other.id)}"${
                          playerModal.compareId === other.id ? ' selected' : ''
                        }>${escapeHtml(other.name)} (${escapeHtml(other.country)} · #${other.worldRank})</option>`
                    )
                    .join('')}
                </select>
              </div>
            </div>

            <div class="space-y-3">
              ${SKILL_LABELS.map(({ key, label }) => {
                const val = player.skills[key];
                const otherVal = comparePlayer?.skills[key];
                return `
                  <div class="space-y-1">
                    <div class="flex items-center justify-between text-xs">
                      <span class="font-medium text-[#0E1A14] dark:text-[#F1F5F3]">${escapeHtml(label)}</span>
                      <div class="font-mono tabular-nums flex items-center gap-3">
                        <span class="font-semibold text-[#0F7652] dark:text-[#4ADE80]">${val}/100</span>
                        ${
                          otherVal !== undefined && comparePlayer
                            ? `<span class="text-[#5A6B62] dark:text-[#9EB0A6]">vs ${escapeHtml(comparePlayer.name.split(' ')[0])}: ${otherVal}</span>`
                            : ''
                        }
                      </div>
                    </div>
                    <div class="h-2 bg-[#EAECEB] dark:bg-[#16261E] rounded-full overflow-hidden relative">
                      <div class="h-full bg-[#0F7652] rounded-full transition-all duration-200" style="width: ${Number(val)}%"></div>
                      ${
                        otherVal !== undefined
                          ? `<div class="absolute top-0 bottom-0 w-0.5 bg-[#0E1A14] dark:bg-white" style="left: ${Number(otherVal)}%"></div>`
                          : ''
                      }
                    </div>
                  </div>`;
              }).join('')}
            </div>
          </div>

          <div>
            <h3 class="font-display text-xl font-bold text-[#0E1A14] dark:text-[#F1F5F3] mb-3">Recent Tournament Results</h3>
            <div class="border border-[#E2E6E3] dark:border-[#1E3328] rounded-xl overflow-hidden">
              <table class="w-full text-sm">
                <thead class="bg-[#F7F8F7] dark:bg-[#16261E] text-xs text-[#5A6B62] dark:text-[#9EB0A6] border-b border-[#E2E6E3] dark:border-[#1E3328]">
                  <tr>
                    <th class="text-left font-medium px-4 py-2.5">Tournament</th>
                    <th class="text-left font-medium px-4 py-2.5">Opponent</th>
                    <th class="text-right font-mono font-medium px-4 py-2.5">Score</th>
                    <th class="text-right font-medium px-4 py-2.5">Result</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-[#E2E6E3] dark:divide-[#1E3328]">
                  ${player.recentMatches
                    .map(
                      (rm) => `
                    <tr class="hover:bg-[#F7F8F7]/60 dark:hover:bg-[#16261E]">
                      <td class="px-4 py-3">
                        <p class="font-medium text-[#0E1A14] dark:text-[#F1F5F3]">${escapeHtml(rm.tournament)}</p>
                        <p class="text-xs text-[#5A6B62] dark:text-[#9EB0A6]">${escapeHtml(rm.round)} · ${escapeHtml(rm.date)}</p>
                      </td>
                      <td class="px-4 py-3 text-[#0E1A14] dark:text-[#F1F5F3]">
                        ${escapeHtml(rm.opponent)} <span class="font-mono text-xs text-[#5A6B62] dark:text-[#9EB0A6]">(${escapeHtml(rm.opponentCountry)})</span>
                      </td>
                      <td class="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#0E1A14] dark:text-[#F1F5F3]">${escapeHtml(rm.score)}</td>
                      <td class="px-4 py-3 text-right font-mono font-bold text-xs">
                        <span class="${rm.result === 'W' ? 'text-[#0F7652] dark:text-[#4ADE80]' : 'text-[#B91C1C] dark:text-[#FCA5A5]'}">
                          ${rm.result === 'W' ? 'WIN' : 'LOSS'}
                        </span>
                      </td>
                    </tr>`
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          </div>

          <div class="pt-2 border-t border-[#E2E6E3] dark:border-[#1E3328] flex flex-wrap items-center justify-between gap-3">
            <span class="text-xs text-[#5A6B62] dark:text-[#9EB0A6]">Switch player profile:</span>
            <div class="flex flex-wrap gap-2">
              ${comparablePlayers
                .slice(0, 4)
                .map(
                  (other) => `
                <button type="button" data-action="select-player" data-player-id="${escapeHtml(other.id)}"
                  class="px-3 py-1.5 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] hover:border-[#0F7652] text-xs font-medium text-[#0E1A14] dark:text-[#F1F5F3] transition-colors cursor-pointer">
                  ${escapeHtml(other.name)}
                </button>`
                )
                .join('')}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderCreateMatchModalHtml(state) {
  const { session, isCreateMatchOpen, registrations, createMatch } = state;
  if (session?.role !== 'ADMIN' || !isCreateMatchOpen) return '';

  const isDoublesFormat =
    createMatch.discipline === "Men's Doubles" ||
    createMatch.discipline === "Women's Doubles" ||
    createMatch.discipline === 'Mixed Doubles';
  const isMixed = createMatch.discipline === 'Mixed Doubles';

  const rosterOptionsHtml = (selectedId) => `
    ${
      registrations.length > 0
        ? `<optgroup label="Registered Players (Entries)">
            ${registrations
              .map((reg) => {
                const val = `reg:${reg.id}`;
                const label = reg.partnerName
                  ? `${reg.playerName} & ${reg.partnerName}`
                  : reg.playerName;
                return `<option value="${escapeHtml(val)}"${
                  selectedId === val ? ' selected' : ''
                }>📝 ${escapeHtml(label)} · ${escapeHtml(reg.discipline)} (${escapeHtml(reg.tournamentName)})</option>`;
              })
              .join('')}
          </optgroup>`
        : ''
    }
    <optgroup label="All-India Official Roster">
      ${PLAYERS.map(
        (p) =>
          `<option value="${escapeHtml(p.id)}"${selectedId === p.id ? ' selected' : ''}>${getCountryFlag(p.country)} ${escapeHtml(p.name)} (#${p.worldRank})</option>`
      ).join('')}
    </optgroup>
  `;

  return `
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs" data-backdrop="close-create-match" role="dialog" aria-modal="true" aria-labelledby="create-match-title">
      <div class="bg-white dark:bg-[#101C16] w-full max-w-xl rounded-2xl border border-[#E2E6E3] dark:border-[#1E3328] overflow-hidden max-h-[92vh] flex flex-col">
        <div class="px-6 py-4 border-b border-[#E2E6E3] dark:border-[#1E3328] flex items-center justify-between">
          <div>
            <p class="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80]">🏸 Order of Play</p>
            <h2 id="create-match-title" class="font-display text-2xl font-bold text-[#0E1A14] dark:text-[#F1F5F3]">
              Schedule or Start Court Match
            </h2>
          </div>
          <button type="button" data-action="close-create-match" aria-label="Close create match modal"
            class="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-[#F1F5F3] hover:bg-[#F7F8F7] dark:hover:bg-[#16261E] cursor-pointer">
            ${icon('x', 'w-4 h-4')}
          </button>
        </div>

        <form data-form="create-match" class="p-6 space-y-4 overflow-y-auto">
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label for="cm-court" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">Court</label>
              <select id="cm-court" data-change="cm-court"
                class="w-full min-h-[40px] px-3 py-1.5 bg-white dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]">
                ${ALL_COURTS.map(
                  (c) => `<option value="${escapeHtml(c)}"${createMatch.court === c ? ' selected' : ''}>${escapeHtml(c)}</option>`
                ).join('')}
              </select>
            </div>
            <div>
              <label for="cm-discipline" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">Discipline</label>
              <select id="cm-discipline" data-change="cm-discipline"
                class="w-full min-h-[40px] px-3 py-1.5 bg-white dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]">
                ${MODAL_DISCIPLINES.map(
                  (d) => `<option value="${escapeHtml(d)}"${createMatch.discipline === d ? ' selected' : ''}>${escapeHtml(d)}</option>`
                ).join('')}
              </select>
            </div>
            <div>
              <label for="cm-round" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">Round</label>
              <select id="cm-round" data-change="cm-round"
                class="w-full min-h-[40px] px-3 py-1.5 bg-white dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]">
                ${ROUNDS.map(
                  (r) => `<option value="${escapeHtml(r)}"${createMatch.round === r ? ' selected' : ''}>${escapeHtml(r)}</option>`
                ).join('')}
              </select>
            </div>
          </div>

          <div class="flex items-center gap-1 p-1 bg-[#EAECEB] dark:bg-[#16261E] rounded-lg w-fit">
            <button type="button" data-action="cm-entry-mode" data-mode="roster"
              class="px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                createMatch.entryMode === 'roster'
                  ? 'bg-white dark:bg-[#101C16] text-[#0E1A14] dark:text-[#F1F5F3] shadow-xs'
                  : 'text-[#4A5951] dark:text-[#9EB0A6]'
              }">
              🇮🇳 All Players &amp; Registered
            </button>
            <button type="button" data-action="cm-entry-mode" data-mode="custom"
              class="px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                createMatch.entryMode === 'custom'
                  ? 'bg-white dark:bg-[#101C16] text-[#0E1A14] dark:text-[#F1F5F3] shadow-xs'
                  : 'text-[#4A5951] dark:text-[#9EB0A6]'
              }">
              ✍️ Type Custom Names
            </button>
          </div>

          ${
            createMatch.entryMode === 'custom'
              ? `<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div class="p-3.5 rounded-xl bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] space-y-2.5">
                    <div class="flex items-center justify-between gap-2">
                      <span class="text-xs font-bold text-[#0F7652] dark:text-[#4ADE80]">Side A ${isDoublesFormat ? 'Pair' : 'Player'}</span>
                      <select aria-label="Side A Indian State" data-change="cm-sideAState"
                        class="px-2 py-0.5 rounded border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] text-xs text-[#0E1A14] dark:text-[#F1F5F3]">
                        ${STATES_LIST.map(
                          (st) => `<option value="${escapeHtml(st)}"${createMatch.sideAState === st ? ' selected' : ''}>🇮🇳 ${escapeHtml(st.replace(', India', ''))}</option>`
                        ).join('')}
                      </select>
                    </div>
                    <div>
                      <label for="cm-a-p1" class="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">
                        ${isMixed ? "Men's Player Name" : isDoublesFormat ? 'Player 1 Name' : 'Player Name'}
                      </label>
                      <input id="cm-a-p1" data-input="cm-sideAPlayer1" type="text" value="${escapeHtml(createMatch.sideAPlayer1)}"
                        placeholder="e.g. Rohan Sharma"
                        class="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]" />
                    </div>
                    ${
                      isDoublesFormat
                        ? `<div>
                            <label for="cm-a-p2" class="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">
                              ${isMixed ? "Women's Partner Name" : 'Player 2 Partner Name'}
                            </label>
                            <input id="cm-a-p2" data-input="cm-sideAPlayer2" type="text" value="${escapeHtml(createMatch.sideAPlayer2)}"
                              placeholder="e.g. Ananya Nair"
                              class="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]" />
                          </div>`
                        : ''
                    }
                  </div>

                  <div class="p-3.5 rounded-xl bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] space-y-2.5">
                    <div class="flex items-center justify-between gap-2">
                      <span class="text-xs font-bold text-[#0E1A14] dark:text-[#F1F5F3]">Side B ${isDoublesFormat ? 'Pair' : 'Player'}</span>
                      <select aria-label="Side B Indian State" data-change="cm-sideBState"
                        class="px-2 py-0.5 rounded border border-[#E2E6E3] dark:border-[#243B2F] bg-white dark:bg-[#101C16] text-xs text-[#0E1A14] dark:text-[#F1F5F3]">
                        ${STATES_LIST.map(
                          (st) => `<option value="${escapeHtml(st)}"${createMatch.sideBState === st ? ' selected' : ''}>🇮🇳 ${escapeHtml(st.replace(', India', ''))}</option>`
                        ).join('')}
                      </select>
                    </div>
                    <div>
                      <label for="cm-b-p1" class="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">
                        ${isMixed ? "Men's Player Name" : isDoublesFormat ? 'Player 1 Name' : 'Player Name'}
                      </label>
                      <input id="cm-b-p1" data-input="cm-sideBPlayer1" type="text" value="${escapeHtml(createMatch.sideBPlayer1)}"
                        placeholder="e.g. Karthik Verma"
                        class="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]" />
                    </div>
                    ${
                      isDoublesFormat
                        ? `<div>
                            <label for="cm-b-p2" class="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">
                              ${isMixed ? "Women's Partner Name" : 'Player 2 Partner Name'}
                            </label>
                            <input id="cm-b-p2" data-input="cm-sideBPlayer2" type="text" value="${escapeHtml(createMatch.sideBPlayer2)}"
                              placeholder="e.g. Meera Iyer"
                              class="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]" />
                          </div>`
                        : ''
                    }
                  </div>
                </div>`
              : `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label for="cm-player-a" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">Side A Player / Pair</label>
                    <select id="cm-player-a" data-change="cm-playerAId"
                      class="w-full min-h-[40px] px-3 py-1.5 bg-white dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]">
                      ${rosterOptionsHtml(createMatch.playerAId)}
                    </select>
                  </div>
                  <div>
                    <label for="cm-player-b" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">Side B Player / Pair</label>
                    <select id="cm-player-b" data-change="cm-playerBId"
                      class="w-full min-h-[40px] px-3 py-1.5 bg-white dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]">
                      ${rosterOptionsHtml(createMatch.playerBId)}
                    </select>
                  </div>
                </div>`
          }

          <label class="flex items-center gap-2.5 text-sm text-[#0E1A14] dark:text-[#F1F5F3] cursor-pointer pt-1">
            <input type="checkbox" data-change="cm-startImmediately" ${createMatch.startImmediately ? 'checked' : ''} class="w-4 h-4 accent-[#0F7652] rounded" />
            <span>Start match immediately as LIVE &amp; focus on Center Board</span>
          </label>

          <p data-error-msg="cm" class="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] ${createMatch.errorMsg ? '' : 'hidden'}">${escapeHtml(createMatch.errorMsg)}</p>

          <div class="pt-3 border-t border-[#E2E6E3] dark:border-[#1E3328] flex items-center justify-end gap-3">
            <button type="button" data-action="close-create-match"
              class="min-h-[40px] px-4 py-2 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] text-xs font-semibold text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-[#F1F5F3] cursor-pointer">
              Cancel
            </button>
            <button type="submit" ${createMatch.submitting ? 'disabled' : ''}
              class="min-h-[40px] px-5 py-2 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer">
              ${createMatch.submitting ? 'Scheduling...' : createMatch.startImmediately ? '🏸 Start Live Match' : 'Schedule Match'}
            </button>
          </div>
        </form>
      </div>
    </div>
  `;
}

export function renderOrganizeTournamentModalHtml(state) {
  const { session, isOrganizeTournamentOpen, orgTourney } = state;
  if (session?.role !== 'ADMIN' || !isOrganizeTournamentOpen) return '';

  return `
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs" data-backdrop="close-organize-tournament" role="dialog" aria-modal="true" aria-labelledby="organize-tournament-title">
      <div class="bg-white dark:bg-[#101C16] w-full max-w-2xl max-h-[92vh] rounded-2xl border border-[#E2E6E3] dark:border-[#1E3328] overflow-hidden flex flex-col">
        <div class="px-6 py-4 border-b border-[#E2E6E3] dark:border-[#1E3328] flex items-center justify-between">
          <div>
            <p class="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80]">🏆 Local &amp; Club Organizer Studio</p>
            <h2 id="organize-tournament-title" class="font-display text-2xl font-bold text-[#0E1A14] dark:text-[#F1F5F3]">
              Organize a Local Tournament
            </h2>
          </div>
          <button type="button" data-action="close-organize-tournament" aria-label="Close tournament organizer"
            class="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-[#F1F5F3] hover:bg-[#F7F8F7] dark:hover:bg-[#16261E] cursor-pointer">
            ${icon('x', 'w-4 h-4')}
          </button>
        </div>

        <form data-form="organize-tournament" class="p-6 space-y-4 overflow-y-auto">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label for="ot-name" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">Tournament Name</label>
              <input id="ot-name" data-input="ot-name" type="text" value="${escapeHtml(orgTourney.name)}"
                placeholder="e.g. Coimbatore District Open 2026"
                class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]" />
            </div>
            <div>
              <label for="ot-tier" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">Event Category</label>
              <select id="ot-tier" data-change="ot-tier"
                class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]">
                ${TIERS.map(
                  (t) => `<option value="${escapeHtml(t)}"${orgTourney.tier === t ? ' selected' : ''}>${escapeHtml(t)}</option>`
                ).join('')}
              </select>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label for="ot-city" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">City &amp; State</label>
              <input id="ot-city" data-input="ot-city" type="text" value="${escapeHtml(orgTourney.city)}"
                class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]" />
            </div>
            <div>
              <label for="ot-venue" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">Stadium / Club Hall</label>
              <input id="ot-venue" data-input="ot-venue" type="text" value="${escapeHtml(orgTourney.venue)}"
                class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]" />
            </div>
            <div>
              <label for="ot-dates" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">Dates</label>
              <input id="ot-dates" data-input="ot-dates" type="text" value="${escapeHtml(orgTourney.dates)}"
                class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div class="sm:col-span-2">
              <label for="ot-disc" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">Primary Draw Discipline</label>
              <select id="ot-disc" data-change="ot-discipline"
                class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]">
                ${MODAL_DISCIPLINES.map(
                  (d) => `<option value="${escapeHtml(d)}"${orgTourney.discipline === d ? ' selected' : ''}>${escapeHtml(d)}</option>`
                ).join('')}
              </select>
            </div>
            <div>
              <label for="ot-prize" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">Prize Pool (₹)</label>
              <input id="ot-prize" data-input="ot-prizePurse" type="text" value="${escapeHtml(orgTourney.prizePurse)}"
                class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm font-mono text-[#0E1A14] dark:text-[#F1F5F3]" />
            </div>
            <div>
              <label for="ot-fee" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">Entry Fee (₹)</label>
              <input id="ot-fee" data-input="ot-entryFee" type="text" value="${escapeHtml(orgTourney.entryFee)}"
                class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm font-mono text-[#0E1A14] dark:text-[#F1F5F3]" />
            </div>
          </div>

          <div class="pt-2 border-t border-[#E2E6E3] dark:border-[#1E3328] space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-1 p-1 bg-[#EAECEB] dark:bg-[#16261E] rounded-lg">
                <button type="button" data-action="ot-draw-size" data-size="4"
                  class="px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                    orgTourney.drawSize === 4 ? 'bg-white dark:bg-[#101C16] text-[#0E1A14] dark:text-white shadow-xs' : 'text-[#5A6B62] dark:text-[#9EB0A6]'
                  }">
                  4-Entry Knockout
                </button>
                <button type="button" data-action="ot-draw-size" data-size="8"
                  class="px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${
                    orgTourney.drawSize === 8 ? 'bg-white dark:bg-[#101C16] text-[#0E1A14] dark:text-white shadow-xs' : 'text-[#5A6B62] dark:text-[#9EB0A6]'
                  }">
                  8-Entry Knockout
                </button>
              </div>
              <button type="button" data-action="ot-fill-sample"
                class="text-xs font-semibold text-[#0F7652] dark:text-[#4ADE80] hover:underline inline-flex items-center gap-1 cursor-pointer">
                ${icon('sparkles', 'w-3.5 h-3.5')}
                <span>Load Sample Indian Players</span>
              </button>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              ${Array.from({ length: orgTourney.drawSize })
                .map(
                  (_, idx) => `
                <div>
                  <label for="ot-player-${idx}" class="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">
                    Seed #${idx + 1} (${orgTourney.discipline.includes('Doubles') ? 'Pair' : 'Player'})
                  </label>
                  <input id="ot-player-${idx}" data-input="ot-participant-${idx}" type="text"
                    value="${escapeHtml(orgTourney.participants[idx] ?? '')}"
                    placeholder="Enter player/pair #${idx + 1}"
                    class="w-full min-h-[36px] px-3 py-1 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs text-[#0E1A14] dark:text-[#F1F5F3]" />
                </div>`
                )
                .join('')}
            </div>
          </div>

          <p data-error-msg="ot" class="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] ${orgTourney.errorMsg ? '' : 'hidden'}">${escapeHtml(orgTourney.errorMsg)}</p>

          <div class="pt-3 border-t border-[#E2E6E3] dark:border-[#1E3328] flex items-center justify-end gap-3">
            <button type="button" data-action="close-organize-tournament"
              class="min-h-[40px] px-4 py-2 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] text-xs font-semibold text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-[#F1F5F3] cursor-pointer">
              Cancel
            </button>
            <button type="submit"
              class="min-h-[40px] px-5 py-2 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
              ${icon('trophy', 'w-3.5 h-3.5')}
              <span>Create Tournament &amp; Generate Draw</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  `;
}

export function renderAuthModalHtml(state) {
  const { authModal, authStatus, session, authUi } = state;
  if (!authModal.isOpen) return '';

  const isSetupMode = !authStatus.configured;
  const isManageUmpireMode = authModal.mode === 'manage-umpire' && session?.role === 'ADMIN';
  const requiredRole = authModal.requiredRole;
  const targetCourt = authModal.targetCourt;

  const eyebrow = isSetupMode
    ? '🔐 First-Time Credential Setup'
    : isManageUmpireMode
    ? '🔐 Credential Management'
    : requiredRole === 'ADMIN' && authUi.forgotAdminMode
    ? '🔑 Admin Password Recovery'
    : requiredRole === 'ADMIN'
    ? '🛡️ Tournament Admin Access'
    : targetCourt
    ? `⚖️ ${escapeHtml(targetCourt)} Umpire Sign-In`
    : '⚖️ Court Umpire Sign-In';

  const title = isSetupMode
    ? 'Set Admin &amp; Court Umpire Logins'
    : isManageUmpireMode
    ? 'Change Admin, Umpire &amp; Court Logins'
    : requiredRole === 'ADMIN' && authUi.forgotAdminMode
    ? 'Reset Admin Password'
    : requiredRole === 'ADMIN'
    ? 'Admin Sign In'
    : targetCourt
    ? `Sign In for ${escapeHtml(targetCourt)}`
    : 'Court Umpire Sign In';

  let bodyHtml = '';

  if (isSetupMode) {
    bodyHtml = `
      <form data-form="auth-setup" class="p-6 space-y-4 overflow-y-auto">
        <p class="text-xs text-[#4A5951] dark:text-[#9EB0A6] leading-relaxed">
          Create your Admin User ID &amp; Password to add matches and manage tournaments, plus set a separate Umpire User ID &amp; Password for each court (Courts 1–6).
        </p>

        <div class="space-y-3 p-4 rounded-xl bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F]">
          <p class="text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] flex items-center gap-1.5">
            ${icon('shieldCheck', 'w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]')}
            <span>Admin Credentials (All Courts + Add Match)</span>
          </p>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label for="setup-admin-id" class="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">Admin User ID</label>
              <input id="setup-admin-id" data-input="auth-setupAdminId" type="text" required minlength="3"
                value="${escapeHtml(authUi.setupAdminId)}" placeholder="admin"
                class="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]" />
            </div>
            <div>
              <label for="setup-admin-pw" class="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">Admin Password (min 6)</label>
              <input id="setup-admin-pw" data-input="auth-setupAdminPass" type="password" required minlength="6"
                value="${escapeHtml(authUi.setupAdminPass)}" placeholder="••••••"
                class="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]" />
            </div>
            <div>
              <label for="setup-rec-email" class="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">Admin Recovery Email (for Forgot Password)</label>
              <input id="setup-rec-email" data-input="auth-setupRecoveryEmail" type="email"
                value="${escapeHtml(authUi.setupRecoveryEmail)}" placeholder="admin@example.com"
                class="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]" />
            </div>
            <div>
              <label for="setup-rec-pw" class="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">Recovery Security Password (min 6)</label>
              <input id="setup-rec-pw" data-input="auth-setupRecoveryPass" type="password" minlength="6"
                value="${escapeHtml(authUi.setupRecoveryPass)}" placeholder="Optional backup password"
                class="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]" />
            </div>
          </div>
        </div>

        <div class="space-y-3 p-4 rounded-xl bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F]">
          <label class="flex items-center justify-between gap-2 cursor-pointer">
            <span class="text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] flex items-center gap-1.5">
              ${icon('userCheck', 'w-3.5 h-3.5 text-[#0F7652] dark:text-[#4ADE80]')}
              <span>Set Separate Umpire Logins for Courts 1–6 (Optional now, editable later)</span>
            </span>
            <input type="checkbox" data-change="auth-setupIncludeCourts" ${authUi.setupIncludeCourts ? 'checked' : ''} class="w-4 h-4 accent-[#0F7652]" />
          </label>

          ${
            authUi.setupIncludeCourts
              ? `<div class="space-y-2 pt-1">
                  ${authUi.setupCourtRows
                    .map(
                      (row, idx) => `
                    <div class="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                      <span class="sm:col-span-3 text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3]">${escapeHtml(row.court)}</span>
                      <input type="text" aria-label="${escapeHtml(row.court)} Umpire User ID"
                        data-input="auth-setupCourtUserId-${idx}" value="${escapeHtml(row.userId)}" placeholder="umpire-c${idx + 1}"
                        class="sm:col-span-4 min-h-[36px] px-2.5 py-1 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs text-[#0E1A14] dark:text-[#F1F5F3]" />
                      <input type="password" aria-label="${escapeHtml(row.court)} Umpire Password"
                        data-input="auth-setupCourtPass-${idx}" value="${escapeHtml(row.password)}" placeholder="Password (min 6, optional)"
                        class="sm:col-span-5 min-h-[36px] px-2.5 py-1 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs text-[#0E1A14] dark:text-[#F1F5F3]" />
                    </div>`
                    )
                    .join('')}
                </div>`
              : ''
          }
        </div>

        <p data-error-msg="auth" class="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] ${authUi.errorMsg ? '' : 'hidden'}">${escapeHtml(authUi.errorMsg)}</p>

        <button type="submit" ${authUi.submitting ? 'disabled' : ''}
          class="w-full min-h-[42px] px-4 py-2 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] disabled:opacity-60 text-white text-sm font-semibold cursor-pointer">
          ${authUi.submitting ? 'Saving Credentials...' : 'Save Credentials &amp; Sign In as Admin'}
        </button>
      </form>
    `;
  } else if (isManageUmpireMode) {
    bodyHtml = `
      <div class="p-6 space-y-5 overflow-y-auto">
        <div class="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#F1F4F2] dark:bg-[#0B1410] border border-[#E2E6E3] dark:border-[#243B2F]">
          <button type="button" data-action="auth-settings-tab" data-tab="accounts"
            class="min-h-[34px] px-3.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              authUi.settingsTab === 'accounts'
                ? 'bg-[#0F7652] text-white'
                : 'text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-[#F1F5F3]'
            }">
            🛡️ Admin &amp; General Umpire
          </button>
          <button type="button" data-action="auth-settings-tab" data-tab="courts"
            class="min-h-[34px] px-3.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              authUi.settingsTab === 'courts'
                ? 'bg-[#0F7652] text-white'
                : 'text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-[#F1F5F3]'
            }">
            🏟️ Each Court Umpire (1–6)
          </button>
        </div>

        ${
          authUi.settingsTab === 'accounts'
            ? `<div class="space-y-5">
                <form data-form="auth-save-admin" class="p-4 rounded-xl bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] space-y-3">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <p class="text-xs font-bold text-[#0E1A14] dark:text-[#F1F5F3] flex items-center gap-1.5">
                      ${icon('shieldCheck', 'w-4 h-4 text-[#0F7652] dark:text-[#4ADE80]')}
                      <span>Change Admin User ID &amp; Password</span>
                    </p>
                    <span class="text-[11px] font-mono text-[#0F7652] dark:text-[#4ADE80]">Current ID: ${escapeHtml(session?.userId)}</span>
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label for="admin-current-pw" class="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">Current Admin Password</label>
                      <input id="admin-current-pw" data-input="auth-currentAdminPassword" type="password" required autocomplete="current-password"
                        value="${escapeHtml(authUi.currentAdminPassword)}" placeholder="Verify current password"
                        class="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs text-[#0E1A14] dark:text-[#F1F5F3]" />
                    </div>
                    <div>
                      <label for="admin-new-id" class="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">New Admin User ID</label>
                      <input id="admin-new-id" data-input="auth-newAdminUserId" type="text" required minlength="3"
                        value="${escapeHtml(authUi.newAdminUserId)}" placeholder="admin"
                        class="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs text-[#0E1A14] dark:text-[#F1F5F3]" />
                    </div>
                    <div>
                      <label for="admin-new-pw" class="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">New Admin Password (min 6)</label>
                      <input id="admin-new-pw" data-input="auth-newAdminPassword" type="password" required minlength="6" autocomplete="new-password"
                        value="${escapeHtml(authUi.newAdminPassword)}" placeholder="Enter new password"
                        class="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs text-[#0E1A14] dark:text-[#F1F5F3]" />
                    </div>
                  </div>

                  <div class="flex justify-end">
                    <button type="submit" ${authUi.submitting ? 'disabled' : ''}
                      class="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer">
                      ${icon('keyRound', 'w-3.5 h-3.5')}
                      <span>${authUi.submitting ? 'Updating...' : 'Update Admin Login'}</span>
                    </button>
                  </div>
                </form>

                <form data-form="auth-save-general-umpire" class="p-4 rounded-xl bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] space-y-3">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <p class="text-xs font-bold text-[#0E1A14] dark:text-[#F1F5F3] flex items-center gap-1.5">
                      ${icon('userCheck', 'w-4 h-4 text-[#0F7652] dark:text-[#4ADE80]')}
                      <span>Change General Umpire User ID &amp; Password (All Courts)</span>
                    </p>
                    <span class="text-[11px] font-mono text-[#5A6B62] dark:text-[#9EB0A6]">
                      ${authUi.activeGeneralUmpireId ? `Active: ${escapeHtml(authUi.activeGeneralUmpireId)}` : 'Not set'}
                    </span>
                  </div>
                  <p class="text-[11px] text-[#4A5951] dark:text-[#9EB0A6]">
                    Chief Umpire login with Umpire Pad access across all courts. For single-court umpires, use the Each Court Umpire (1–6) tab.
                  </p>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label for="gen-umpire-id" class="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">General Umpire User ID</label>
                      <input id="gen-umpire-id" data-input="auth-generalUmpireId" type="text" required minlength="3"
                        value="${escapeHtml(authUi.generalUmpireId)}" placeholder="umpire"
                        class="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs text-[#0E1A14] dark:text-[#F1F5F3]" />
                    </div>
                    <div>
                      <label for="gen-umpire-pw" class="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">New General Umpire Password (min 6)</label>
                      <input id="gen-umpire-pw" data-input="auth-generalUmpirePassword" type="password" required minlength="6" autocomplete="new-password"
                        value="${escapeHtml(authUi.generalUmpirePassword)}" placeholder="Enter new password"
                        class="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs text-[#0E1A14] dark:text-[#F1F5F3]" />
                    </div>
                  </div>

                  <div class="flex justify-end">
                    <button type="submit" ${authUi.submitting ? 'disabled' : ''}
                      class="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#0E1A14] dark:bg-[#243B2F] hover:bg-[#1E3328] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer">
                      ${icon('keyRound', 'w-3.5 h-3.5')}
                      <span>${authUi.submitting ? 'Saving...' : 'Update General Umpire Login'}</span>
                    </button>
                  </div>
                </form>

                <form data-form="auth-save-recovery" class="p-4 rounded-xl bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] space-y-3">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <p class="text-xs font-bold text-[#0E1A14] dark:text-[#F1F5F3] flex items-center gap-1.5">
                      ${icon('mailCheck', 'w-4 h-4 text-[#0F7652] dark:text-[#4ADE80]')}
                      <span>Admin Recovery Email &amp; Security Password (Forgot Password)</span>
                    </p>
                    <span class="text-[11px] font-mono text-[#5A6B62] dark:text-[#9EB0A6]">
                      ${authUi.activeRecoveryEmail ? `Active: ${escapeHtml(authUi.activeRecoveryEmail)}` : 'Not configured'}
                    </span>
                  </div>
                  <p class="text-[11px] text-[#4A5951] dark:text-[#9EB0A6]">
                    Both the Recovery Email and Recovery Security Password are verified if you ever use Forgot Password on Admin Sign In.
                  </p>

                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label for="rec-current-pw" class="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">Current Admin Password</label>
                      <input id="rec-current-pw" data-input="auth-recoveryCurrentAdminPassword" type="password" required autocomplete="current-password"
                        value="${escapeHtml(authUi.recoveryCurrentAdminPassword)}" placeholder="Verify current password"
                        class="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs text-[#0E1A14] dark:text-[#F1F5F3]" />
                    </div>
                    <div>
                      <label for="rec-email-input" class="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">Admin Recovery Email</label>
                      <input id="rec-email-input" data-input="auth-recoveryEmailInput" type="email" required
                        value="${escapeHtml(authUi.recoveryEmailInput)}" placeholder="admin@example.com"
                        class="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs text-[#0E1A14] dark:text-[#F1F5F3]" />
                    </div>
                    <div>
                      <label for="rec-pw-input" class="block text-[11px] font-medium text-[#5A6B62] dark:text-[#9EB0A6] mb-1">Recovery Security Password (min 6)</label>
                      <input id="rec-pw-input" data-input="auth-recoveryPasswordInput" type="password" required minlength="6" autocomplete="new-password"
                        value="${escapeHtml(authUi.recoveryPasswordInput)}" placeholder="Set recovery password"
                        class="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs text-[#0E1A14] dark:text-[#F1F5F3]" />
                    </div>
                  </div>

                  <div class="flex justify-end">
                    <button type="submit" ${authUi.submitting ? 'disabled' : ''}
                      class="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer">
                      ${icon('mailCheck', 'w-3.5 h-3.5')}
                      <span>${authUi.submitting ? 'Saving...' : 'Save Admin Recovery'}</span>
                    </button>
                  </div>
                </form>

                <p data-error-msg="auth" class="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] ${authUi.errorMsg ? '' : 'hidden'}">${escapeHtml(authUi.errorMsg)}</p>
                <p data-success-msg="auth" class="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80] ${authUi.successMsg ? '' : 'hidden'}">${escapeHtml(authUi.successMsg)}</p>

                <div class="flex justify-end">
                  <button type="button" data-action="close-auth-modal"
                    class="min-h-[40px] px-4 py-2 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] text-xs font-semibold text-[#4A5951] dark:text-[#9EB0A6] cursor-pointer">
                    Close
                  </button>
                </div>
              </div>`
            : `<form data-form="auth-save-courts" class="space-y-4">
                <p class="text-xs text-[#4A5951] dark:text-[#9EB0A6] leading-relaxed">
                  Assign or change a separate User ID and Password for each court. Court umpires can only open and score on the Umpire Pad for their assigned court.
                </p>

                <div class="divide-y divide-[#E2E6E3] dark:divide-[#1E3328] border border-[#E2E6E3] dark:border-[#243B2F] rounded-xl overflow-hidden">
                  ${authUi.manageCourtRows
                    .map((row, idx) => {
                      const assigned = authUi.existingCourtUmpires.find((u) => u.court === row.court);
                      return `
                        <div class="p-3 bg-[#F7F8F7] dark:bg-[#16261E] grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                          <div class="sm:col-span-3">
                            <p class="text-xs font-bold text-[#0E1A14] dark:text-[#F1F5F3]">${escapeHtml(row.court)}</p>
                            <p class="text-[11px] font-mono ${assigned ? 'text-[#0F7652] dark:text-[#4ADE80]' : 'text-[#5A6B62] dark:text-[#9EB0A6]'}">
                              ${assigned ? `Active: ${escapeHtml(assigned.userId)}` : 'Not assigned'}
                            </p>
                          </div>

                          <input type="text" aria-label="${escapeHtml(row.court)} User ID"
                            data-input="auth-manageCourtUserId-${idx}" value="${escapeHtml(row.userId)}" placeholder="umpire-c${idx + 1}"
                            class="sm:col-span-4 min-h-[36px] px-2.5 py-1 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs text-[#0E1A14] dark:text-[#F1F5F3]" />

                          <input type="password" aria-label="${escapeHtml(row.court)} New Password"
                            data-input="auth-manageCourtPass-${idx}" value="${escapeHtml(row.password)}"
                            placeholder="${assigned ? 'New password to update' : 'Set password (min 6)'}"
                            class="sm:col-span-4 min-h-[36px] px-2.5 py-1 bg-white dark:bg-[#101C16] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-xs text-[#0E1A14] dark:text-[#F1F5F3]" />

                          <div class="sm:col-span-1 flex justify-end">
                            ${
                              assigned
                                ? `<button type="button" data-action="auth-remove-court" data-court="${escapeHtml(row.court)}"
                                    aria-label="Remove ${escapeHtml(row.court)} umpire"
                                    class="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-md border border-[#E2E6E3] dark:border-[#243B2F] text-[#5A6B62] hover:text-[#B91C1C] dark:text-[#9EB0A6] dark:hover:text-[#FCA5A5] cursor-pointer">
                                    ${icon('trash', 'w-3.5 h-3.5')}
                                  </button>`
                                : ''
                            }
                          </div>
                        </div>`;
                    })
                    .join('')}
                </div>

                <p data-error-msg="auth" class="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] ${authUi.errorMsg ? '' : 'hidden'}">${escapeHtml(authUi.errorMsg)}</p>
                <p data-success-msg="auth" class="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80] ${authUi.successMsg ? '' : 'hidden'}">${escapeHtml(authUi.successMsg)}</p>

                <div class="flex items-center justify-end gap-2 pt-2">
                  <button type="button" data-action="close-auth-modal"
                    class="min-h-[40px] px-4 py-2 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] text-xs font-semibold text-[#4A5951] dark:text-[#9EB0A6] cursor-pointer">
                    Close
                  </button>
                  <button type="submit" ${authUi.submitting ? 'disabled' : ''}
                    class="min-h-[40px] px-4 py-2 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                    ${icon('keyRound', 'w-3.5 h-3.5')}
                    <span>${authUi.submitting ? 'Saving...' : 'Save Court Umpire Logins'}</span>
                  </button>
                </div>
              </form>`
        }
      </div>
    `;
  } else if (requiredRole === 'ADMIN' && authUi.forgotAdminMode) {
    bodyHtml = `
      <form data-form="auth-forgot" class="p-6 space-y-4 overflow-y-auto">
        <p class="text-xs text-[#4A5951] dark:text-[#9EB0A6] leading-relaxed">
          Verify your registered Admin Recovery Email and Recovery Security Password to reset your Admin password.
        </p>

        <div>
          <label for="forgot-admin-email" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">Admin Recovery Email</label>
          <input id="forgot-admin-email" data-input="auth-forgotEmail" type="email" required autocomplete="email"
            value="${escapeHtml(authUi.forgotEmail)}" placeholder="admin@example.com"
            class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]" />
        </div>

        <div>
          <label for="forgot-recovery-pw" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">Recovery Security Password</label>
          <input id="forgot-recovery-pw" data-input="auth-forgotRecoveryPass" type="password" required autocomplete="current-password"
            value="${escapeHtml(authUi.forgotRecoveryPass)}" placeholder="Enter recovery security password"
            class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]" />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label for="forgot-new-pw" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">New Admin Password (min 6)</label>
            <input id="forgot-new-pw" data-input="auth-forgotNewPassword" type="password" required minlength="6" autocomplete="new-password"
              value="${escapeHtml(authUi.forgotNewPassword)}" placeholder="New password"
              class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]" />
          </div>
          <div>
            <label for="forgot-confirm-pw" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">Confirm New Password</label>
            <input id="forgot-confirm-pw" data-input="auth-forgotConfirmPassword" type="password" required minlength="6" autocomplete="new-password"
              value="${escapeHtml(authUi.forgotConfirmPassword)}" placeholder="Repeat new password"
              class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]" />
          </div>
        </div>

        <p data-error-msg="auth" class="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] ${authUi.errorMsg ? '' : 'hidden'}">${escapeHtml(authUi.errorMsg)}</p>

        <div class="flex flex-wrap items-center justify-between gap-2 pt-2">
          <button type="button" data-action="auth-toggle-forgot" data-value="0"
            class="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] text-xs font-semibold text-[#4A5951] dark:text-[#9EB0A6] inline-flex items-center gap-1.5 cursor-pointer">
            ${icon('arrowLeft', 'w-3.5 h-3.5')}
            <span>Back to Sign In</span>
          </button>
          <button type="submit" ${authUi.submitting ? 'disabled' : ''}
            class="min-h-[40px] px-5 py-2 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            ${icon('mailCheck', 'w-3.5 h-3.5')}
            <span>${authUi.submitting ? 'Verifying...' : 'Verify &amp; Reset Password'}</span>
          </button>
        </div>
      </form>
    `;
  } else {
    const desc =
      authModal.purposeText ??
      (requiredRole === 'ADMIN'
        ? 'Enter your Admin User ID and Password to add matches for players, manage tournament registrations, and configure court umpires.'
        : targetCourt
        ? `Enter the ${targetCourt} Umpire User ID and Password to unlock the Umpire Pad for ${targetCourt}.`
        : 'Enter your Court Umpire User ID and Password to open the Umpire Pad.');

    const placeholder =
      requiredRole === 'ADMIN'
        ? 'Admin User ID'
        : targetCourt
        ? `${targetCourt} Umpire User ID`
        : 'Court Umpire User ID';

    bodyHtml = `
      <form data-form="auth-login" class="p-6 space-y-4">
        <p class="text-xs text-[#4A5951] dark:text-[#9EB0A6] leading-relaxed">${escapeHtml(desc)}</p>

        <div>
          <label for="login-userid" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3] mb-1">User ID</label>
          <input id="login-userid" data-input="auth-loginUserId" type="text" required autocomplete="username"
            value="${escapeHtml(authUi.loginUserId)}" placeholder="${escapeHtml(placeholder)}"
            class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]" />
        </div>

        <div>
          <div class="flex items-center justify-between gap-2 mb-1">
            <label for="login-password" class="block text-xs font-semibold text-[#0E1A14] dark:text-[#F1F5F3]">Password</label>
            ${
              requiredRole === 'ADMIN'
                ? `<button type="button" data-action="auth-toggle-forgot" data-value="1"
                    class="text-xs font-semibold text-[#0F7652] dark:text-[#4ADE80] hover:underline cursor-pointer">
                    Forgot Password?
                  </button>`
                : ''
            }
          </div>
          <input id="login-password" data-input="auth-loginPassword" type="password" required autocomplete="current-password"
            value="${escapeHtml(authUi.loginPassword)}" placeholder="Enter password"
            class="w-full min-h-[40px] px-3 py-1.5 bg-[#F7F8F7] dark:bg-[#16261E] border border-[#E2E6E3] dark:border-[#243B2F] rounded-lg text-sm text-[#0E1A14] dark:text-[#F1F5F3]" />
        </div>

        <p data-error-msg="auth" class="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] ${authUi.errorMsg ? '' : 'hidden'}">${escapeHtml(authUi.errorMsg)}</p>

        <div class="flex items-center justify-end gap-2 pt-2">
          <button type="button" data-action="close-auth-modal"
            class="min-h-[40px] px-4 py-2 rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] text-xs font-semibold text-[#4A5951] dark:text-[#9EB0A6] cursor-pointer">
            Cancel
          </button>
          <button type="submit" ${authUi.submitting ? 'disabled' : ''}
            class="min-h-[40px] px-5 py-2 rounded-lg bg-[#0F7652] hover:bg-[#0B5D40] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            ${icon('lock', 'w-3.5 h-3.5')}
            <span>${authUi.submitting ? 'Verifying...' : 'Sign In'}</span>
          </button>
        </div>
      </form>
    `;
  }

  return `
    <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs" data-backdrop="close-auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-modal-title">
      <div class="bg-white dark:bg-[#101C16] w-full ${
        isSetupMode || isManageUmpireMode ? 'max-w-2xl' : 'max-w-md'
      } max-h-[92vh] rounded-2xl border border-[#E2E6E3] dark:border-[#1E3328] overflow-hidden flex flex-col">
        <div class="px-6 py-4 border-b border-[#E2E6E3] dark:border-[#1E3328] flex items-center justify-between gap-3 shrink-0">
          <div>
            <p class="text-xs font-medium text-[#0F7652] dark:text-[#4ADE80]">${eyebrow}</p>
            <h2 id="auth-modal-title" class="font-display text-2xl font-bold text-[#0E1A14] dark:text-[#F1F5F3]">${title}</h2>
          </div>
          <button type="button" data-action="close-auth-modal" aria-label="Close sign-in dialog"
            class="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#E2E6E3] dark:border-[#243B2F] text-[#4A5951] dark:text-[#9EB0A6] hover:text-[#0E1A14] dark:hover:text-[#F1F5F3] cursor-pointer">
            ${icon('x', 'w-4 h-4')}
          </button>
        </div>
        ${bodyHtml}
      </div>
    </div>
  `;
}
