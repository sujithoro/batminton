import '../index.css';
import { INITIAL_MATCHES, PLAYERS, TOURNAMENTS } from '../data/tournamentData.ts';
import {
  COURT_ADD_ONS,
  RENTAL_COURTS,
  RENTAL_DATES,
  RENTAL_TIME_SLOTS,
  getTournamentEntryFeeInr,
} from '../data/courtRentalData.ts';
import { awardPointToMatch } from '../utils/scoring.ts';
import { escapeHtml } from './html.js';
import { ARENA_UPI_ID, hydrateUpiQrImages } from './upiQr.js';
import {
  renderAdminConsoleHtml,
  renderHeroHtml,
  renderMatchFeedHtml,
} from './renderHeroAndFeed.js';
import {
  renderPlayersGridHtml,
  renderPlayersSectionHtml,
  renderTournamentsHtml,
} from './renderTournamentsAndPlayers.js';
import {
  MATCH_FORMATS,
  buildTournamentConflictsByCourt,
  getSlotConflict,
  renderCourtRentalHtml,
  renderRegistrationHtml,
} from './renderRegistrationAndRental.js';
import {
  renderAdminPortalHtml,
  renderAuthModalHtml,
  renderCreateMatchModalHtml,
  renderOrganizeTournamentModalHtml,
  renderPlayerProfileModalHtml,
  renderUmpireDrawerHtml,
} from './renderModals.js';

const STORAGE_KEY = 'shuttleline_india_matches_v2';
const FAVORITES_KEY = 'shuttleline_india_favorites_v2';
const THEME_KEY = 'shuttleline_theme_v1';
const BOOKINGS_KEY = 'shuttleline_bookings_v1';
const TOURNAMENTS_KEY = 'shuttleline_india_tournaments_v1';

const ALL_COURTS = ['Court 1', 'Court 2', 'Court 3', 'Court 4', 'Court 5', 'Court 6'];

const SAMPLE_PLAYERS_8 = [
  'Arjun Krishnan',
  'Siddharth Nair',
  'Karthik Subramanian',
  'Vikramaditya Rao',
  'Rohan Deshmukh',
  'Pranav Menon',
  'Harishankar Iyer',
  'Nikhil Gowda',
];

const SAMPLE_DOUBLES_8 = [
  'Arjun & Karthik',
  'Rohan & Vikram',
  'Pranav & Siddharth',
  'Harish & Nikhil',
  'Aditya & Varun',
  'Deepak & Surya',
  'Manoj & Kiran',
  'Tarun & Yash',
];

const SAMPLE_MIXED_8 = [
  'Rohan & Ananya',
  'Karthik & Meera',
  'Arjun & Divya',
  'Siddharth & Kavya',
  'Pranav & Sneha',
  'Vikram & Pooja',
  'Harish & Nithya',
  'Nikhil & Shruti',
];

function readJsonStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(fallback)) {
        if (Array.isArray(parsed) && (fallback.length === 0 || parsed.length > 0)) {
          return parsed;
        }
      } else if (parsed && typeof parsed === 'object') {
        return parsed;
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return fallback;
}

function writeJsonStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage write errors
  }
}

function checkIsAdminUrl() {
  const params = new URLSearchParams(window.location.search);
  return (
    window.location.pathname.toLowerCase() === '/admin' ||
    window.location.hash.toLowerCase() === '#admin' ||
    params.has('admin')
  );
}

function defaultCourtRows() {
  return ALL_COURTS.map((court, idx) => ({
    court,
    userId: `umpire-c${idx + 1}`,
    password: '',
  }));
}

const initialTournaments = readJsonStorage(TOURNAMENTS_KEY, TOURNAMENTS);
const initialMatches = readJsonStorage(STORAGE_KEY, INITIAL_MATCHES);

const state = {
  matches: initialMatches,
  tournaments: initialTournaments,
  courtBookings: readJsonStorage(BOOKINGS_KEY, []),
  historyByMatch: {},
  selectedMatchId: initialMatches[0]?.id ?? INITIAL_MATCHES[0].id,
  selectedTournamentId: initialTournaments[0]?.id ?? TOURNAMENTS[0].id,
  autoStream: true,
  isUmpireOpen: false,
  activePlayerId: null,
  activeSection: 'live-courts',
  tournamentViewTab: 'bracket',
  isCreateMatchOpen: false,
  isOrganizeTournamentOpen: false,
  isDarkMode: (() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  })(),
  isAdminPortalRoute: checkIsAdminUrl(),

  session: null,
  authStatus: {
    configured: false,
    envAdminLocked: false,
    envUmpireLocked: false,
    hasUmpireAccount: false,
    configuredCourtCount: 0,
    hasAdminRecovery: false,
  },
  authModal: {
    isOpen: false,
    mode: 'login',
    requiredRole: undefined,
    targetCourt: undefined,
    purposeText: undefined,
    pendingAction: undefined,
  },

  registrations: [],
  prefillRegistration: null,
  favoritePlayerIds: readJsonStorage(FAVORITES_KEY, ['lakshya-varma', 'priya-sindhu']),
  matchReactions: {},
  matchVotes: {},

  adminConsole: {
    filterTournamentId: 'All',
    filterDiscipline: 'All',
    filterStatus: 'All',
  },

  hero: {
    heroViewMode: 'center',
    rightPanelMode: 'court',
    cameraAngle: 'top',
    isCourtFlipped: false,
    arenaImgError: false,
  },

  feed: {
    disciplineFilter: 'All',
    statusFilter: 'ALL',
    favoritesOnly: false,
  },

  playersDir: {
    searchQuery: '',
    disciplineFilter: 'All',
    sortBy: 'rank',
    favoritesOnly: false,
    failedImages: {},
  },

  playerModal: {
    compareId: '',
    imgError: false,
  },

  regForm: {
    tournamentId: initialTournaments[0]?.id ?? TOURNAMENTS[0].id,
    discipline: "Men's Singles",
    category: 'Open Senior',
    playerName: '',
    partnerName: '',
    cityState: '',
    contact: '',
    skillLevel: 'Club',
    notes: '',
    paymentStep: false,
    paymentRef: '',
    submitting: false,
    errorMsg: '',
    submittedReceipt: null,
  },

  rental: {
    viewMode: 'reserve',
    selectedCourtId: RENTAL_COURTS[0].id,
    selectedDateKey: RENTAL_DATES[0].key,
    checkTimeFilter: 'ALL',
    selectedSlots: [],
    selectedAddOnIds: [],
    matchFormat: 'Singles',
    playerInputs: ['', '', '', ''],
    bookerName: '',
    bookerContact: '',
    paymentStep: false,
    paymentRef: '',
    conflictNotice: '',
    errorMsg: '',
    lastConfirmed: null,
  },

  umpire: {
    selectedShot: 'Steep Down-the-Line Smash',
    callTargetSide: 'A',
  },

  createMatch: {
    court: 'Court 1',
    discipline: "Men's Singles",
    round: 'Quarterfinal',
    entryMode: 'roster',
    playerAId: PLAYERS[0]?.id ?? '',
    playerBId: PLAYERS[1]?.id ?? '',
    sideAPlayer1: '',
    sideAPlayer2: '',
    sideBPlayer1: '',
    sideBPlayer2: '',
    sideAState: 'Telangana, India',
    sideBState: 'Karnataka, India',
    startImmediately: true,
    submitting: false,
    errorMsg: '',
  },

  orgTourney: {
    name: '',
    city: 'Coimbatore, Tamil Nadu',
    venue: 'Nehru Indoor Badminton Hall',
    tier: 'Local Club Open',
    discipline: "Men's Singles",
    dates: 'Dec 19 – Dec 21, 2026',
    prizePurse: '₹50,000',
    entryFee: '₹800',
    drawSize: 8,
    participants: [...SAMPLE_PLAYERS_8],
    errorMsg: '',
  },

  adminPortal: {
    forgotMode: false,
    loginUserId: '',
    loginPassword: '',
    setupAdminId: 'admin',
    setupAdminPass: '',
    setupRecoveryEmail: '',
    setupRecoveryPass: '',
    forgotEmail: '',
    forgotRecoveryPass: '',
    forgotNewPassword: '',
    forgotConfirmPassword: '',
    submitting: false,
    errorMsg: '',
  },

  authUi: {
    settingsTab: 'accounts',
    forgotAdminMode: false,
    loginUserId: '',
    loginPassword: '',
    setupAdminId: 'admin',
    setupAdminPass: '',
    setupRecoveryEmail: '',
    setupRecoveryPass: '',
    setupIncludeCourts: true,
    setupCourtRows: defaultCourtRows(),
    forgotEmail: '',
    forgotRecoveryPass: '',
    forgotNewPassword: '',
    forgotConfirmPassword: '',
    currentAdminPassword: '',
    newAdminUserId: '',
    newAdminPassword: '',
    activeRecoveryEmail: null,
    recoveryCurrentAdminPassword: '',
    recoveryEmailInput: '',
    recoveryPasswordInput: '',
    activeGeneralUmpireId: null,
    generalUmpireId: 'umpire',
    generalUmpirePassword: '',
    existingCourtUmpires: [],
    manageCourtRows: defaultCourtRows(),
    submitting: false,
    errorMsg: '',
    successMsg: '',
  },
};

const els = {
  adminPortalRoot: document.getElementById('admin-portal-root'),
  mainAppShell: document.getElementById('main-app-shell'),
  siteHeader: document.getElementById('site-header'),
  adminConsoleSlot: document.getElementById('admin-console-slot'),
  heroSection: document.getElementById('top'),
  matchFeedSection: document.getElementById('live-courts'),
  tournamentsSection: document.getElementById('tournaments'),
  playersSection: document.getElementById('players'),
  registerSection: document.getElementById('register'),
  bookCourtSection: document.getElementById('book-court'),
  siteFooter: document.getElementById('site-footer'),
  umpireDrawerRoot: document.getElementById('umpire-drawer-root'),
  playerModalRoot: document.getElementById('player-modal-root'),
  createMatchModalRoot: document.getElementById('create-match-modal-root'),
  organizeTournamentModalRoot: document.getElementById('organize-tournament-modal-root'),
  authModalRoot: document.getElementById('auth-modal-root'),
};

function applyDarkMode() {
  document.documentElement.classList.toggle('dark', state.isDarkMode);
  try {
    localStorage.setItem(THEME_KEY, state.isDarkMode ? 'dark' : 'light');
  } catch {
    // Ignore storage write errors
  }
}

function saveMatches() {
  writeJsonStorage(STORAGE_KEY, state.matches);
}

function saveTournaments() {
  writeJsonStorage(TOURNAMENTS_KEY, state.tournaments);
}

function saveFavorites() {
  writeJsonStorage(FAVORITES_KEY, state.favoritePlayerIds);
}

function saveBookings() {
  writeJsonStorage(BOOKINGS_KEY, state.courtBookings);
}

function getActiveMatch() {
  return state.matches.find((m) => m.id === state.selectedMatchId) ?? state.matches[0];
}

function normalizeCourtName(raw) {
  const trimmed = String(raw || '').trim();
  if (/center court/i.test(trimmed)) return 'Court 1';
  const match = trimmed.match(/Court\s*([1-6])/i);
  if (match) return `Court ${match[1]}`;
  return trimmed;
}

function canSessionUmpireCourt(auth, courtLabel) {
  if (!auth) return false;
  if (auth.role === 'ADMIN') return true;
  if (!auth.assignedCourt || auth.assignedCourt === 'ALL') return true;
  return normalizeCourtName(auth.assignedCourt) === normalizeCourtName(courtLabel);
}

function renderHeaderHtml() {
  const navItems = [
    { id: 'live-courts', label: 'Live Courts' },
    { id: 'tournaments', label: 'Tournaments' },
    { id: 'players', label: 'Players' },
    { id: 'register', label: 'Register' },
    { id: 'book-court', label: 'Book Court' },
  ];

  return `
    <div class="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-8">
      <a href="#top" data-action="nav-section" data-section="top"
        class="font-display text-2xl font-bold tracking-tight text-[#0E1A14] dark:text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F7652] rounded-sm">
        ShuttleLine
      </a>

      <nav aria-label="Primary" class="hidden md:flex items-center gap-7 text-sm font-medium text-[#4A5951] dark:text-[#9EB0A6]">
        ${navItems
          .map((item) => {
            const isActive = state.activeSection === item.id;
            return `<a href="#${item.id}" data-action="nav-section" data-section="${item.id}"
              class="whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F7652] ${
                isActive
                  ? 'text-[#0E1A14] dark:text-white border-[#0F7652] dark:border-[#4ADE80]'
                  : 'border-transparent hover:text-[#0E1A14] dark:hover:text-white hover:border-[#C5CEC8] dark:hover:border-[#2B4739]'
              }">
              ${escapeHtml(item.label)}
            </a>`;
          })
          .join('')}
      </nav>

      <div class="shrink-0">
        <button type="button" data-action="open-umpire"
          class="min-h-[40px] px-4 py-2 bg-[#0F7652] hover:bg-[#0B5D40] text-white text-sm font-semibold rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0F7652] cursor-pointer">
          Umpire Pad
        </button>
      </div>
    </div>
  `;
}

function renderFooterHtml() {
  return `
    <div class="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#5A6B62] dark:text-[#9EB0A6]">
      <div>
        <span class="font-display text-lg font-bold text-[#0E1A14] dark:text-white mr-3">ShuttleLine</span>
        <span>All-India Badminton Tournaments &amp; Court Booking</span>
      </div>
      <div class="flex flex-wrap items-center gap-6">
        <a href="#live-courts" class="hover:text-[#0E1A14] dark:hover:text-white transition-colors">Live Courts</a>
        <a href="#tournaments" class="hover:text-[#0E1A14] dark:hover:text-white transition-colors">Tournaments</a>
        <a href="#players" class="hover:text-[#0E1A14] dark:hover:text-white transition-colors">Players</a>
        <a href="#register" class="hover:text-[#0E1A14] dark:hover:text-white transition-colors">Register</a>
        <a href="#book-court" class="hover:text-[#0E1A14] dark:hover:text-white transition-colors">Book Court</a>
        <button type="button" data-action="toggle-dark-mode" class="hover:text-[#0E1A14] dark:hover:text-white font-medium cursor-pointer">
          ${state.isDarkMode ? '☀️ Light Mode' : '🌙 Dark Mode'}
        </button>
        <span>© 2026 ShuttleLine</span>
      </div>
    </div>
  `;
}

function renderHeader() {
  if (els.siteHeader) els.siteHeader.innerHTML = renderHeaderHtml();
}

function renderFooter() {
  if (els.siteFooter) els.siteFooter.innerHTML = renderFooterHtml();
}

function renderAdminConsole() {
  if (els.adminConsoleSlot) {
    els.adminConsoleSlot.innerHTML = renderAdminConsoleHtml(state);
  }
}

function renderHero() {
  if (els.heroSection) {
    els.heroSection.innerHTML = renderHeroHtml(state);
  }
}

function renderFeed() {
  if (els.matchFeedSection) {
    els.matchFeedSection.innerHTML = renderMatchFeedHtml(state);
  }
}

function renderTournaments() {
  if (els.tournamentsSection) {
    els.tournamentsSection.innerHTML = renderTournamentsHtml(state);
  }
}

function renderPlayers() {
  if (els.playersSection) {
    els.playersSection.innerHTML = renderPlayersSectionHtml(state);
  }
}

function renderPlayersGridOnly() {
  const wrap = document.getElementById('players-grid-wrap');
  if (wrap) {
    wrap.innerHTML = renderPlayersGridHtml(state);
  } else {
    renderPlayers();
  }
}

function renderRegistration() {
  if (els.registerSection) {
    els.registerSection.innerHTML = renderRegistrationHtml(state);
    if (state.regForm.paymentStep) {
      hydrateUpiQrImages(els.registerSection);
    }
  }
}

function renderCourtRental() {
  if (els.bookCourtSection) {
    els.bookCourtSection.innerHTML = renderCourtRentalHtml(state);
    if (state.rental.paymentStep) {
      hydrateUpiQrImages(els.bookCourtSection);
    }
  }
}

function renderUmpireDrawer() {
  if (!els.umpireDrawerRoot) return;
  const activeMatch = getActiveMatch();
  const show = Boolean(
    activeMatch && canSessionUmpireCourt(state.session, activeMatch.court) && state.isUmpireOpen
  );
  els.umpireDrawerRoot.innerHTML = show ? renderUmpireDrawerHtml(state) : '';
}

function renderPlayerModal() {
  if (els.playerModalRoot) {
    els.playerModalRoot.innerHTML = renderPlayerProfileModalHtml(state);
  }
}

function renderCreateMatchModal() {
  if (els.createMatchModalRoot) {
    els.createMatchModalRoot.innerHTML = renderCreateMatchModalHtml(state);
  }
}

function renderOrganizeTournamentModal() {
  if (els.organizeTournamentModalRoot) {
    els.organizeTournamentModalRoot.innerHTML = renderOrganizeTournamentModalHtml(state);
  }
}

function renderAuthModal() {
  if (els.authModalRoot) {
    els.authModalRoot.innerHTML = renderAuthModalHtml(state);
  }
}

function renderModals() {
  renderUmpireDrawer();
  renderPlayerModal();
  renderCreateMatchModal();
  renderOrganizeTournamentModal();
  renderAuthModal();
}

function renderAll() {
  applyDarkMode();

  const isAdmin = state.session?.role === 'ADMIN';
  if (state.isAdminPortalRoute && !isAdmin) {
    if (els.adminPortalRoot) {
      els.adminPortalRoot.classList.remove('hidden');
      els.adminPortalRoot.innerHTML = renderAdminPortalHtml(state);
    }
    if (els.mainAppShell) els.mainAppShell.classList.add('hidden');
    if (els.umpireDrawerRoot) els.umpireDrawerRoot.innerHTML = '';
    if (els.playerModalRoot) els.playerModalRoot.innerHTML = '';
    if (els.createMatchModalRoot) els.createMatchModalRoot.innerHTML = '';
    if (els.organizeTournamentModalRoot) els.organizeTournamentModalRoot.innerHTML = '';
    if (els.authModalRoot) els.authModalRoot.innerHTML = '';
    return;
  }

  if (els.adminPortalRoot) {
    els.adminPortalRoot.classList.add('hidden');
    els.adminPortalRoot.innerHTML = '';
  }
  if (els.mainAppShell) els.mainAppShell.classList.remove('hidden');

  renderHeader();
  renderAdminConsole();
  renderHero();
  renderFeed();
  renderTournaments();
  renderPlayers();
  renderRegistration();
  renderCourtRental();
  renderFooter();
  renderModals();
}

function clearInlineFeedback(scopeEl) {
  if (!scopeEl) return;
  scopeEl.querySelectorAll('[data-error-msg], [data-success-msg]').forEach((el) => {
    el.textContent = '';
    el.classList.add('hidden');
  });
}

function showInlineError(key, message) {
  const el = document.querySelector(`[data-error-msg="${key}"]`);
  if (el) {
    el.textContent = message;
    el.classList.remove('hidden');
  }
}

function navigateToSection(sectionId) {
  state.activeSection = sectionId;
  renderHeader();
  if (sectionId === 'top') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }
  if (sectionId === 'statistics') {
    state.tournamentViewTab = 'statistics';
    renderTournaments();
    const el = document.getElementById('tournaments');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  if (sectionId === 'bracket') {
    state.tournamentViewTab = 'bracket';
    renderTournaments();
    const el = document.getElementById('tournaments');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  const target = document.getElementById(sectionId);
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

async function refreshAuthStatus() {
  try {
    const res = await fetch('/api/auth/status');
    if (res.ok) {
      state.authStatus = await res.json();
      if (state.isAdminPortalRoute && state.session?.role !== 'ADMIN') {
        renderAll();
      } else {
        renderAdminConsole();
        renderAuthModal();
      }
    }
  } catch {
    // Ignore status fetch failures
  }
}

async function fetchRegistrations(token) {
  try {
    const res = await fetch('/api/registrations', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      state.registrations = Array.isArray(data.registrations) ? data.registrations : [];
      renderAdminConsole();
      if (state.isCreateMatchOpen) renderCreateMatchModal();
    }
  } catch {
    // Ignore fetch errors
  }
}

async function loadCourtUmpires(token) {
  try {
    const res = await fetch('/api/auth/umpire-credentials', {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      const list = Array.isArray(data.courtUmpires) ? data.courtUmpires : [];
      state.authUi.existingCourtUmpires = list;
      state.authUi.activeGeneralUmpireId = data.generalUmpireUserId ?? null;
      state.authUi.activeRecoveryEmail = data.adminRecoveryEmail ?? null;
      if (data.adminRecoveryEmail) {
        state.authUi.recoveryEmailInput = data.adminRecoveryEmail;
      }
      if (data.generalUmpireUserId) {
        state.authUi.generalUmpireId = data.generalUmpireUserId;
      }
      state.authUi.manageCourtRows = ALL_COURTS.map((court, idx) => {
        const found = list.find((item) => item.court === court);
        return {
          court,
          userId: found?.userId ?? `umpire-c${idx + 1}`,
          password: '',
        };
      });
      renderAuthModal();
    }
  } catch {
    // Ignore load errors
  }
}

function resetAuthUiForOpen() {
  state.authUi.errorMsg = '';
  state.authUi.successMsg = '';
  state.authUi.loginPassword = '';
  state.authUi.setupAdminPass = '';
  state.authUi.setupRecoveryPass = '';
  state.authUi.forgotAdminMode = false;
  state.authUi.forgotRecoveryPass = '';
  state.authUi.forgotNewPassword = '';
  state.authUi.forgotConfirmPassword = '';
  state.authUi.currentAdminPassword = '';
  state.authUi.newAdminPassword = '';
  state.authUi.recoveryCurrentAdminPassword = '';
  state.authUi.recoveryPasswordInput = '';
  state.authUi.generalUmpirePassword = '';
  state.authUi.setupCourtRows = state.authUi.setupCourtRows.map((r) => ({
    ...r,
    password: '',
  }));
  if (state.authModal.mode === 'manage-umpire' && state.session?.role === 'ADMIN') {
    state.authUi.newAdminUserId = state.session.userId;
    void loadCourtUmpires(state.session.token);
  }
}

function openAuthModal(opts) {
  state.authModal = {
    isOpen: true,
    mode: opts.mode || 'login',
    requiredRole: opts.requiredRole,
    targetCourt: opts.targetCourt,
    purposeText: opts.purposeText,
    pendingAction: opts.pendingAction,
  };
  resetAuthUiForOpen();
  renderAuthModal();
}

function handleAuthenticated(nextSession, nextStatus) {
  state.session = nextSession;
  if (nextStatus) {
    state.authStatus = nextStatus;
  } else {
    void refreshAuthStatus();
  }

  const pending = state.authModal.pendingAction;
  state.authModal = { isOpen: false, mode: 'login' };

  if (nextSession.role === 'ADMIN') {
    void fetchRegistrations(nextSession.token);
  } else {
    state.registrations = [];
  }

  if (pending?.type === 'open-umpire') {
    const targetMatch =
      state.matches.find((m) => m.id === (pending.matchId ?? state.selectedMatchId)) ??
      getActiveMatch();
    if (targetMatch && canSessionUmpireCourt(nextSession, targetMatch.court)) {
      if (pending.matchId) state.selectedMatchId = pending.matchId;
      state.isUmpireOpen = true;
    }
  } else if (pending?.type === 'open-create-match' && nextSession.role === 'ADMIN') {
    state.isCreateMatchOpen = true;
  } else if (pending?.type === 'open-organize' && nextSession.role === 'ADMIN') {
    state.isOrganizeTournamentOpen = true;
  }

  renderAll();
}

function requestOpenUmpire(matchId) {
  const targetMatch =
    state.matches.find((m) => m.id === (matchId ?? state.selectedMatchId)) ?? getActiveMatch();
  if (!targetMatch) return;

  if (canSessionUmpireCourt(state.session, targetMatch.court)) {
    if (matchId) state.selectedMatchId = matchId;
    state.isUmpireOpen = true;
    renderHero();
    renderFeed();
    renderUmpireDrawer();
    return;
  }

  const normalizedCourt = normalizeCourtName(targetMatch.court);
  const mismatchMsg =
    state.session?.role === 'UMPIRE' && state.session.assignedCourt
      ? `You are signed in for ${state.session.assignedCourt} (${state.session.userId}). Enter the ${normalizedCourt} Umpire User ID & Password to score ${targetMatch.court}.`
      : `Enter the ${normalizedCourt} Umpire User ID & Password to open the Umpire Pad for ${targetMatch.court}.`;

  openAuthModal({
    mode: 'login',
    requiredRole: 'UMPIRE',
    targetCourt: normalizedCourt,
    purposeText: mismatchMsg,
    pendingAction: { type: 'open-umpire', matchId: targetMatch.id },
  });
}

function prefillCreateMatchModal(reg) {
  state.prefillRegistration = reg ?? null;
  if (reg) {
    state.createMatch.discipline = reg.discipline;
    state.createMatch.entryMode = 'custom';
    state.createMatch.sideAPlayer1 = reg.playerName;
    state.createMatch.sideAPlayer2 = reg.partnerName ?? '';
  } else {
    state.createMatch.entryMode = 'roster';
    state.createMatch.sideAPlayer1 = '';
    state.createMatch.sideAPlayer2 = '';
  }
  state.createMatch.errorMsg = '';
}

function requestOpenCreateMatch(reg) {
  if (state.session?.role === 'ADMIN') {
    prefillCreateMatchModal(reg);
    state.isCreateMatchOpen = true;
    renderCreateMatchModal();
    return;
  }
  openAuthModal({
    mode: 'login',
    requiredRole: 'ADMIN',
    purposeText:
      'Only the Tournament Admin can add matches for players. Sign in with your Admin User ID and Password.',
    pendingAction: { type: 'open-create-match' },
  });
}

function requestOpenOrganizeTournament() {
  if (state.session?.role === 'ADMIN') {
    state.orgTourney.errorMsg = '';
    state.isOrganizeTournamentOpen = true;
    renderOrganizeTournamentModal();
    return;
  }
  openAuthModal({
    mode: 'login',
    requiredRole: 'ADMIN',
    purposeText: 'Only the Tournament Admin can organize tournaments and manage draws.',
    pendingAction: { type: 'open-organize' },
  });
}

async function handleSignOut() {
  if (state.session?.token) {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${state.session.token}` },
      });
    } catch {
      // Ignore network errors on sign out
    }
  }
  state.session = null;
  state.registrations = [];
  state.isUmpireOpen = false;
  state.isCreateMatchOpen = false;
  state.isOrganizeTournamentOpen = false;
  renderAll();
}

async function handleUpdateRegistrationStatus(id, status) {
  if (!state.session || state.session.role !== 'ADMIN') return;
  try {
    const res = await fetch(`/api/registrations/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${state.session.token}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = await res.json();
      state.registrations = data.registrations || [];
      renderAdminConsole();
      if (state.isCreateMatchOpen) renderCreateMatchModal();
    }
  } catch {
    // Ignore update errors
  }
}

async function handleDeleteRegistration(id) {
  if (!state.session || state.session.role !== 'ADMIN') return;
  try {
    const res = await fetch(`/api/registrations/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${state.session.token}` },
    });
    if (res.ok) {
      const data = await res.json();
      state.registrations = data.registrations || [];
      renderAdminConsole();
      if (state.isCreateMatchOpen) renderCreateMatchModal();
    }
  } catch {
    // Ignore delete errors
  }
}

function awardPoint(side, shotType) {
  const activeMatch = getActiveMatch();
  if (!activeMatch) return;

  const stack = state.historyByMatch[activeMatch.id] ?? [];
  state.historyByMatch[activeMatch.id] = [...stack, activeMatch].slice(-25);

  state.matches = state.matches.map((m) =>
    m.id === activeMatch.id ? awardPointToMatch(m, side, shotType) : m
  );
  saveMatches();
  renderHero();
  renderFeed();
  renderAdminConsole();
  if (state.tournamentViewTab === 'statistics') renderTournaments();
  renderUmpireDrawer();
}

function undoPoint() {
  const activeMatch = getActiveMatch();
  if (!activeMatch) return;
  const stack = state.historyByMatch[activeMatch.id];
  if (!stack || stack.length === 0) return;

  const prevSnapshot = stack[stack.length - 1];
  state.historyByMatch[activeMatch.id] = stack.slice(0, -1);
  state.matches = state.matches.map((m) => (m.id === activeMatch.id ? prevSnapshot : m));
  saveMatches();
  renderHero();
  renderFeed();
  renderAdminConsole();
  if (state.tournamentViewTab === 'statistics') renderTournaments();
  renderUmpireDrawer();
}

function resetMatch() {
  const activeMatch = getActiveMatch();
  if (!activeMatch) return;
  const initial = INITIAL_MATCHES.find((m) => m.id === activeMatch.id);
  if (!initial) return;
  state.historyByMatch[activeMatch.id] = [];
  state.matches = state.matches.map((m) => (m.id === activeMatch.id ? initial : m));
  saveMatches();
  renderHero();
  renderFeed();
  renderAdminConsole();
  if (state.tournamentViewTab === 'statistics') renderTournaments();
  renderUmpireDrawer();
}

function makeOfficiatingTimestamp(m) {
  const setNum = m.currentSetIndex + 1;
  const sc = m.sets[m.currentSetIndex] ?? { a: 0, b: 0 };
  return `S${setNum} · ${sc.a}-${sc.b}`;
}

function switchServer() {
  const activeMatch = getActiveMatch();
  if (!activeMatch) return;
  state.matches = state.matches.map((m) =>
    m.id === activeMatch.id ? { ...m, server: m.server === 'A' ? 'B' : 'A' } : m
  );
  saveMatches();
  renderHero();
  renderFeed();
  renderUmpireDrawer();
}

function incrementShuttle() {
  const activeMatch = getActiveMatch();
  if (!activeMatch) return;
  state.matches = state.matches.map((m) => {
    if (m.id !== activeMatch.id) return m;
    const nextCount = (m.shuttlesUsed ?? 6) + 1;
    const evt = {
      id: `off-${Date.now()}`,
      type: 'SHUTTLE',
      label: `🏸 New shuttlecock dispensed (#${nextCount})`,
      timestamp: makeOfficiatingTimestamp(m),
    };
    return {
      ...m,
      shuttlesUsed: nextCount,
      officiatingLogs: [evt, ...(m.officiatingLogs ?? [])].slice(0, 15),
    };
  });
  saveMatches();
  renderUmpireDrawer();
}

function recordChallenge(side, won) {
  const activeMatch = getActiveMatch();
  if (!activeMatch) return;
  state.matches = state.matches.map((m) => {
    if (m.id !== activeMatch.id) return m;
    const playerLabel = side === 'A' ? m.sideA.shortName : m.sideB.shortName;
    const cA = m.challengesA ?? 2;
    const cB = m.challengesB ?? 2;
    const nextA = side === 'A' && !won ? Math.max(0, cA - 1) : cA;
    const nextB = side === 'B' && !won ? Math.max(0, cB - 1) : cB;
    const evt = {
      id: `off-${Date.now()}`,
      type: won ? 'CHALLENGE_WON' : 'CHALLENGE_LOST',
      side,
      label: won
        ? `📹 ${playerLabel} won Hawk-Eye challenge (retained)`
        : `📹 ${playerLabel} lost Hawk-Eye challenge (-1)`,
      timestamp: makeOfficiatingTimestamp(m),
    };
    return {
      ...m,
      challengesA: nextA,
      challengesB: nextB,
      officiatingLogs: [evt, ...(m.officiatingLogs ?? [])].slice(0, 15),
    };
  });
  saveMatches();
  renderUmpireDrawer();
}

function logOfficiatingEvent(type, side) {
  const activeMatch = getActiveMatch();
  if (!activeMatch) return;
  state.matches = state.matches.map((m) => {
    if (m.id !== activeMatch.id) return m;
    const targetName =
      side === 'A' ? m.sideA.shortName : side === 'B' ? m.sideB.shortName : '';
    let label = '';
    let updatedMatch = m;

    if (type === 'YELLOW_CARD') {
      label = `🟨 Yellow Card Warning · ${targetName}`;
    } else if (type === 'RED_CARD' && side) {
      const opponentSide = side === 'A' ? 'B' : 'A';
      label = `🟥 Red Card Fault · ${targetName} (+1 pt opponent)`;
      updatedMatch = awardPointToMatch(m, opponentSide, 'Red Card Penalty Point');
    } else if (type === 'LET') {
      label = '🔄 Umpire called Let · Replay rally';
    } else if (type === 'INTERVAL') {
      label = '⏱️ Medical / Towel Break authorized';
    }

    const evt = {
      id: `off-${Date.now()}`,
      type,
      side,
      label,
      timestamp: makeOfficiatingTimestamp(updatedMatch),
    };
    return {
      ...updatedMatch,
      officiatingLogs: [evt, ...(updatedMatch.officiatingLogs ?? [])].slice(0, 15),
    };
  });
  saveMatches();
  renderHero();
  renderFeed();
  renderUmpireDrawer();
}

function launchBracketMatch(tournamentId, slotId) {
  if (state.session?.role !== 'ADMIN') return;
  const tournament = state.tournaments.find((t) => t.id === tournamentId);
  if (!tournament) return;
  const slot = tournament.brackets.find((b) => b.id === slotId);
  if (!slot) return;

  const matchId = `bracket-match-${slot.id}`;
  const existing = state.matches.find((m) => m.id === matchId);

  if (!existing) {
    const toShort = (fullName) => {
      const trimmed = fullName.trim();
      if (trimmed.includes('&') || trimmed.length <= 14) return trimmed;
      const parts = trimmed.split(/\s+/);
      return parts[parts.length - 1] || trimmed;
    };

    const courtMatch = slot.matchLabel.match(/Court\s*\d+|Center Court/i);
    const courtLabel = courtMatch ? courtMatch[0] : 'Court 1';

    const newMatch = {
      id: matchId,
      tournamentId: tournament.id,
      court: courtLabel,
      discipline: tournament.bracketDiscipline,
      round: slot.round,
      status: 'LIVE',
      scheduledTime: 'Live Now',
      elapsedMinutes: 1,
      currentSetIndex: 0,
      sets: [{ a: 0, b: 0 }],
      server: 'A',
      sideA: {
        playerId: slot.sideA.playerId ?? `local-a-${slot.id}`,
        name: slot.sideA.name,
        shortName: toShort(slot.sideA.name),
        country: slot.sideA.country === 'TBD' ? 'IND' : slot.sideA.country,
        countryName: 'India',
        seed: slot.sideA.seed,
      },
      sideB: {
        playerId: slot.sideB.playerId ?? `local-b-${slot.id}`,
        name: slot.sideB.name,
        shortName: toShort(slot.sideB.name),
        country: slot.sideB.country === 'TBD' ? 'IND' : slot.sideB.country,
        countryName: 'India',
        seed: slot.sideB.seed,
      },
      rallies: [],
      longestRallyShots: 0,
      fastestSmashKmh: 0,
      shuttlesUsed: 1,
      challengesA: 2,
      challengesB: 2,
      officiatingLogs: [
        {
          id: `off-start-${Date.now()}`,
          type: 'INTERVAL',
          label: `🏸 ${tournament.name} · ${slot.round} started on ${courtLabel}`,
          timestamp: 'S1 · 0-0',
        },
      ],
    };

    state.matches = [newMatch, ...state.matches];
    saveMatches();
  }

  state.tournaments = state.tournaments.map((t) =>
    t.id !== tournament.id
      ? t
      : {
          ...t,
          brackets: t.brackets.map((b) =>
            b.id === slot.id ? { ...b, status: 'LIVE' } : b
          ),
        }
  );
  saveTournaments();

  state.selectedMatchId = matchId;
  renderAdminConsole();
  renderHero();
  renderFeed();
  renderTournaments();
  renderCourtRental();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function advanceBracketWinner(tournamentId, slotId, winner) {
  if (state.session?.role !== 'ADMIN') return;
  state.tournaments = state.tournaments.map((t) => {
    if (t.id !== tournamentId) return t;
    const targetSlot = t.brackets.find((b) => b.id === slotId);
    if (!targetSlot) return t;

    const winningSide = winner === 'A' ? targetSlot.sideA : targetSlot.sideB;
    const qfs = t.brackets.filter((b) => b.round === 'Quarterfinal');
    const sfs = t.brackets.filter((b) => b.round === 'Semifinal');
    const finals = t.brackets.filter((b) => b.round === 'Final');

    let downstreamSlotId = null;
    let downstreamSide = null;

    if (targetSlot.round === 'Quarterfinal') {
      const qfIdx = qfs.findIndex((b) => b.id === slotId);
      const sfTarget = sfs[Math.floor(qfIdx / 2)];
      if (sfTarget) {
        downstreamSlotId = sfTarget.id;
        downstreamSide = qfIdx % 2 === 0 ? 'sideA' : 'sideB';
      }
    } else if (targetSlot.round === 'Semifinal') {
      const sfIdx = sfs.findIndex((b) => b.id === slotId);
      const finalTarget = finals[0];
      if (finalTarget) {
        downstreamSlotId = finalTarget.id;
        downstreamSide = sfIdx % 2 === 0 ? 'sideA' : 'sideB';
      }
    }

    const updatedBrackets = t.brackets.map((b) => {
      if (b.id === slotId) {
        return {
          ...b,
          status: 'COMPLETED',
          sideA: {
            ...b.sideA,
            won: winner === 'A',
            score: b.sideA.score ?? (winner === 'A' ? '21-15, 21-17' : '15-21, 17-21'),
          },
          sideB: {
            ...b.sideB,
            won: winner === 'B',
            score: b.sideB.score ?? (winner === 'B' ? '21-15, 21-17' : '15-21, 17-21'),
          },
        };
      }
      if (downstreamSlotId && downstreamSide && b.id === downstreamSlotId) {
        return {
          ...b,
          [downstreamSide]: {
            name: winningSide.name,
            country: winningSide.country,
            seed: winningSide.seed,
            playerId: winningSide.playerId,
          },
        };
      }
      return b;
    });

    const newlyCompleted = updatedBrackets.filter((b) => b.status === 'COMPLETED').length;
    return {
      ...t,
      completedMatches: t.isLocal
        ? newlyCompleted
        : Math.max(t.completedMatches, newlyCompleted),
      brackets: updatedBrackets,
    };
  });
  saveTournaments();
  renderHero();
  renderTournaments();
}

function validateRentalDetailsBeforeQr() {
  const { rental } = state;
  const selectedCourt =
    RENTAL_COURTS.find((c) => c.id === rental.selectedCourtId) ?? RENTAL_COURTS[0];
  const activeFormatConfig =
    MATCH_FORMATS.find((f) => f.id === rental.matchFormat) ?? MATCH_FORMATS[0];
  const tournamentConflictsByCourt = buildTournamentConflictsByCourt(
    state.matches,
    state.tournaments,
    rental.selectedDateKey
  );

  if (rental.selectedSlots.length === 0) {
    state.rental.errorMsg = 'Please select at least one available 1-hour court slot.';
    renderCourtRental();
    return null;
  }

  for (const slot of rental.selectedSlots) {
    const conflict = getSlotConflict(
      selectedCourt,
      rental.selectedDateKey,
      slot,
      state.courtBookings,
      tournamentConflictsByCourt
    );
    if (conflict) {
      state.rental.errorMsg = conflict.reason;
      state.rental.conflictNotice = conflict.reason;
      renderCourtRental();
      return null;
    }
  }

  const activePlayerNames = rental.playerInputs
    .slice(0, activeFormatConfig.count)
    .map((p) => p.trim());
  if (activePlayerNames.some((p) => !p)) {
    state.rental.errorMsg = `Please enter all ${activeFormatConfig.count} player name${
      activeFormatConfig.count > 1 ? 's' : ''
    } for ${rental.matchFormat}.`;
    renderCourtRental();
    return null;
  }

  if (!rental.bookerContact.trim()) {
    state.rental.errorMsg = 'Please provide a phone number or email for your court pass.';
    renderCourtRental();
    return null;
  }

  return activePlayerNames;
}

function confirmRentalBookingWithQr() {
  state.rental.errorMsg = '';
  const activePlayerNames = validateRentalDetailsBeforeQr();
  if (!activePlayerNames) return;

  const cleanRef = state.rental.paymentRef.trim();
  if (cleanRef.length < 6) {
    state.rental.errorMsg =
      'Please scan the UPI QR code and enter your 6+ character UTR / Transaction Reference ID.';
    renderCourtRental();
    return;
  }

  const selectedCourt =
    RENTAL_COURTS.find((c) => c.id === state.rental.selectedCourtId) ?? RENTAL_COURTS[0];
  const selectedDate =
    RENTAL_DATES.find((d) => d.key === state.rental.selectedDateKey) ?? RENTAL_DATES[0];
  const activeFormatConfig =
    MATCH_FORMATS.find((f) => f.id === state.rental.matchFormat) ?? MATCH_FORMATS[0];

  const courtSubtotal = state.rental.selectedSlots.length * selectedCourt.hourlyRateInr;
  const addOnsSubtotal = COURT_ADD_ONS.filter((a) =>
    state.rental.selectedAddOnIds.includes(a.id)
  ).reduce((sum, a) => sum + a.priceInr, 0);
  const totalPriceInr = courtSubtotal + addOnsSubtotal;

  const resolvedBookerName = state.rental.bookerName.trim() || activePlayerNames[0] || '';
  const addOnLabels = COURT_ADD_ONS.filter((a) =>
    state.rental.selectedAddOnIds.includes(a.id)
  ).map((a) => `${a.emoji} ${a.label}`);

  const codeNum = Math.floor(1000 + Math.random() * 9000);
  const newBooking = {
    id: `bk-${Date.now()}`,
    bookingCode: `SL-${codeNum}`,
    courtId: selectedCourt.id,
    courtName: selectedCourt.name,
    dateKey: selectedDate.key,
    dateLabel: selectedDate.label,
    timeSlots: [...state.rental.selectedSlots],
    matchFormat: state.rental.matchFormat,
    playerNames: activePlayerNames,
    playerCount: activeFormatConfig.count,
    bookerName: resolvedBookerName,
    bookerContact: state.rental.bookerContact.trim(),
    addOns: addOnLabels,
    totalPriceInr,
    paymentRef: cleanRef,
    status: 'CONFIRMED',
    createdAt: new Date().toISOString(),
  };

  state.courtBookings = [newBooking, ...state.courtBookings];
  saveBookings();

  state.rental.lastConfirmed = newBooking;
  state.rental.selectedSlots = [];
  state.rental.selectedAddOnIds = [];
  state.rental.playerInputs = ['', '', '', ''];
  state.rental.bookerName = '';
  state.rental.bookerContact = '';
  state.rental.paymentRef = '';
  state.rental.paymentStep = false;
  state.rental.conflictNotice = '';
  state.rental.errorMsg = '';
  renderCourtRental();
}

function handleActionClick(action, target) {
  switch (action) {
    case 'nav-section': {
      const sec = target.dataset.section;
      if (sec) navigateToSection(sec);
      break;
    }
    case 'toggle-dark-mode': {
      state.isDarkMode = !state.isDarkMode;
      applyDarkMode();
      if (state.isAdminPortalRoute && state.session?.role !== 'ADMIN') {
        renderAll();
      } else {
        renderHero();
        renderFooter();
      }
      break;
    }
    case 'portal-back-to-site': {
      window.history.pushState(null, '', '/');
      state.isAdminPortalRoute = false;
      renderAll();
      break;
    }
    case 'portal-toggle-forgot': {
      state.adminPortal.forgotMode = target.dataset.value === '1';
      state.adminPortal.errorMsg = '';
      renderAll();
      break;
    }
    case 'open-umpire': {
      requestOpenUmpire(target.dataset.matchId || undefined);
      break;
    }
    case 'close-umpire': {
      state.isUmpireOpen = false;
      renderUmpireDrawer();
      break;
    }
    case 'open-create-match': {
      requestOpenCreateMatch();
      break;
    }
    case 'close-create-match': {
      state.isCreateMatchOpen = false;
      state.prefillRegistration = null;
      renderCreateMatchModal();
      break;
    }
    case 'open-organize-tournament': {
      requestOpenOrganizeTournament();
      break;
    }
    case 'close-organize-tournament': {
      state.isOrganizeTournamentOpen = false;
      renderOrganizeTournamentModal();
      break;
    }
    case 'open-manage-credentials': {
      openAuthModal({
        mode: 'manage-umpire',
        requiredRole: 'ADMIN',
      });
      break;
    }
    case 'close-auth-modal': {
      state.authModal.isOpen = false;
      renderAuthModal();
      break;
    }
    case 'sign-out': {
      void handleSignOut();
      break;
    }
    case 'approve-reg': {
      const id = target.dataset.id;
      if (id) void handleUpdateRegistrationStatus(id, 'APPROVED');
      break;
    }
    case 'schedule-reg': {
      const id = target.dataset.id;
      const reg = state.registrations.find((r) => r.id === id);
      if (reg) requestOpenCreateMatch(reg);
      break;
    }
    case 'delete-reg': {
      const id = target.dataset.id;
      if (id) void handleDeleteRegistration(id);
      break;
    }
    case 'toggle-auto-stream': {
      state.autoStream = !state.autoStream;
      renderHero();
      break;
    }
    case 'set-hero-view': {
      state.hero.heroViewMode = target.dataset.view === 'wall' ? 'wall' : 'center';
      renderHero();
      break;
    }
    case 'select-match': {
      const matchId = target.dataset.matchId;
      if (matchId) {
        state.selectedMatchId = matchId;
        renderHero();
        renderFeed();
      }
      break;
    }
    case 'focus-match': {
      const matchId = target.dataset.matchId;
      if (matchId) {
        state.selectedMatchId = matchId;
        renderHero();
        renderFeed();
      }
      break;
    }
    case 'focus-match-center': {
      const matchId = target.dataset.matchId;
      if (matchId) {
        state.selectedMatchId = matchId;
        state.hero.heroViewMode = 'center';
        renderHero();
        renderFeed();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      break;
    }
    case 'set-right-panel': {
      state.hero.rightPanelMode = target.dataset.mode === 'arena' ? 'arena' : 'court';
      renderHero();
      break;
    }
    case 'set-camera-angle': {
      const angle = target.dataset.angle;
      if (angle === 'top' || angle === 'umpire' || angle === 'baseline') {
        state.hero.cameraAngle = angle;
        renderHero();
      }
      break;
    }
    case 'toggle-flip-court': {
      state.hero.isCourtFlipped = !state.hero.isCourtFlipped;
      renderHero();
      break;
    }
    case 'react-match': {
      const matchId = target.dataset.matchId;
      const reactionKey = target.dataset.reaction;
      if (matchId && reactionKey) {
        const current = state.matchReactions[matchId] ?? {
          rally: 18,
          smash: 24,
          net: 11,
          save: 9,
        };
        state.matchReactions[matchId] = {
          ...current,
          [reactionKey]: (current[reactionKey] ?? 0) + 1,
        };
        renderHero();
      }
      break;
    }
    case 'vote-match': {
      const matchId = target.dataset.matchId;
      const side = target.dataset.side;
      if (matchId && (side === 'A' || side === 'B')) {
        const current = state.matchVotes[matchId] ?? { a: 62, b: 38 };
        if (current.userVote !== side) {
          let nextA = current.a;
          let nextB = current.b;
          if (current.userVote === 'A') nextA = Math.max(0, nextA - 1);
          if (current.userVote === 'B') nextB = Math.max(0, nextB - 1);
          if (side === 'A') nextA += 1;
          else nextB += 1;
          state.matchVotes[matchId] = { a: nextA, b: nextB, userVote: side };
          renderHero();
        }
      }
      break;
    }
    case 'feed-discipline': {
      state.feed.disciplineFilter = target.dataset.value || 'All';
      renderFeed();
      break;
    }
    case 'feed-status': {
      state.feed.statusFilter = target.dataset.value || 'ALL';
      renderFeed();
      break;
    }
    case 'feed-toggle-favs': {
      state.feed.favoritesOnly = !state.feed.favoritesOnly;
      renderFeed();
      break;
    }
    case 'feed-reset': {
      state.feed.disciplineFilter = 'All';
      state.feed.statusFilter = 'ALL';
      state.feed.favoritesOnly = false;
      renderFeed();
      break;
    }
    case 'select-tournament': {
      const tId = target.dataset.tournamentId;
      if (tId) {
        state.selectedTournamentId = tId;
        state.regForm.tournamentId = tId;
        renderHero();
        renderTournaments();
        renderRegistration();
      }
      break;
    }
    case 'set-tournament-tab': {
      state.tournamentViewTab =
        target.dataset.tab === 'statistics' ? 'statistics' : 'bracket';
      renderTournaments();
      break;
    }
    case 'launch-bracket-match': {
      const tId = target.dataset.tournamentId;
      const sId = target.dataset.slotId;
      if (tId && sId) launchBracketMatch(tId, sId);
      break;
    }
    case 'advance-bracket': {
      const tId = target.dataset.tournamentId;
      const sId = target.dataset.slotId;
      const winner = target.dataset.winner;
      if (tId && sId && (winner === 'A' || winner === 'B')) {
        advanceBracketWinner(tId, sId, winner);
      }
      break;
    }
    case 'players-discipline': {
      state.playersDir.disciplineFilter = target.dataset.value || 'All';
      renderPlayers();
      break;
    }
    case 'players-toggle-favs': {
      state.playersDir.favoritesOnly = !state.playersDir.favoritesOnly;
      renderPlayers();
      break;
    }
    case 'players-reset': {
      state.playersDir.searchQuery = '';
      state.playersDir.disciplineFilter = 'All';
      state.playersDir.favoritesOnly = false;
      renderPlayers();
      break;
    }
    case 'toggle-favorite': {
      const pId = target.dataset.playerId;
      if (pId) {
        if (state.favoritePlayerIds.includes(pId)) {
          state.favoritePlayerIds = state.favoritePlayerIds.filter((id) => id !== pId);
        } else {
          state.favoritePlayerIds = [...state.favoritePlayerIds, pId];
        }
        saveFavorites();
        renderFeed();
        renderPlayers();
        renderPlayerModal();
      }
      break;
    }
    case 'select-player': {
      const pId = target.dataset.playerId;
      if (pId) {
        state.activePlayerId = pId;
        state.playerModal.compareId = '';
        state.playerModal.imgError = false;
        renderPlayerModal();
      }
      break;
    }
    case 'close-player-modal': {
      state.activePlayerId = null;
      renderPlayerModal();
      break;
    }
    case 'reg-reset-receipt': {
      state.regForm.submittedReceipt = null;
      renderRegistration();
      break;
    }
    case 'reg-back-step': {
      state.regForm.paymentStep = false;
      state.regForm.errorMsg = '';
      renderRegistration();
      break;
    }
    case 'copy-upi-id': {
      navigator.clipboard?.writeText(ARENA_UPI_ID).catch(() => {});
      const label = target.querySelector('[data-copy-upi-label]');
      if (label) {
        label.textContent = 'Copied';
        window.setTimeout(() => {
          if (label.isConnected) label.textContent = 'Copy UPI ID';
        }, 1800);
      }
      break;
    }
    case 'rental-view-mode': {
      state.rental.viewMode = target.dataset.mode === 'bookings' ? 'bookings' : 'reserve';
      renderCourtRental();
      break;
    }
    case 'rental-cancel-booking': {
      const bId = target.dataset.id;
      if (bId) {
        state.courtBookings = state.courtBookings.map((bk) =>
          bk.id === bId ? { ...bk, status: 'CANCELLED' } : bk
        );
        saveBookings();
        renderCourtRental();
      }
      break;
    }
    case 'rental-select-date': {
      const dateKey = target.dataset.dateKey;
      if (dateKey) {
        state.rental.selectedDateKey = dateKey;
        state.rental.selectedSlots = [];
        state.rental.conflictNotice = '';
        state.rental.errorMsg = '';
        state.rental.paymentStep = false;
        renderCourtRental();
      }
      break;
    }
    case 'rental-select-court': {
      const courtId = target.dataset.courtId;
      if (courtId) {
        state.rental.selectedCourtId = courtId;
        state.rental.selectedSlots = [];
        state.rental.conflictNotice = '';
        state.rental.errorMsg = '';
        state.rental.lastConfirmed = null;
        state.rental.paymentStep = false;
        renderCourtRental();
      }
      break;
    }
    case 'rental-toggle-slot': {
      const slot = target.dataset.slot;
      if (!slot) break;
      const selectedCourt =
        RENTAL_COURTS.find((c) => c.id === state.rental.selectedCourtId) ?? RENTAL_COURTS[0];
      const tournamentConflictsByCourt = buildTournamentConflictsByCourt(
        state.matches,
        state.tournaments,
        state.rental.selectedDateKey
      );
      const conflict = getSlotConflict(
        selectedCourt,
        state.rental.selectedDateKey,
        slot,
        state.courtBookings,
        tournamentConflictsByCourt
      );
      if (conflict) {
        state.rental.conflictNotice = conflict.reason;
        state.rental.errorMsg = '';
        renderCourtRental();
        break;
      }
      state.rental.conflictNotice = '';
      state.rental.errorMsg = '';
      state.rental.lastConfirmed = null;
      state.rental.paymentStep = false;
      if (state.rental.selectedSlots.includes(slot)) {
        state.rental.selectedSlots = state.rental.selectedSlots.filter((s) => s !== slot);
      } else {
        state.rental.selectedSlots = [...state.rental.selectedSlots, slot].sort(
          (a, b) => RENTAL_TIME_SLOTS.indexOf(a) - RENTAL_TIME_SLOTS.indexOf(b)
        );
      }
      renderCourtRental();
      break;
    }
    case 'rental-toggle-addon': {
      const addOnId = target.dataset.addonId;
      if (addOnId) {
        state.rental.paymentStep = false;
        if (state.rental.selectedAddOnIds.includes(addOnId)) {
          state.rental.selectedAddOnIds = state.rental.selectedAddOnIds.filter(
            (id) => id !== addOnId
          );
        } else {
          state.rental.selectedAddOnIds = [...state.rental.selectedAddOnIds, addOnId];
        }
        renderCourtRental();
      }
      break;
    }
    case 'rental-format': {
      const fmt = target.dataset.format;
      if (fmt) {
        state.rental.matchFormat = fmt;
        state.rental.errorMsg = '';
        state.rental.paymentStep = false;
        renderCourtRental();
      }
      break;
    }
    case 'rental-confirm-qr': {
      confirmRentalBookingWithQr();
      break;
    }
    case 'rental-back-step': {
      state.rental.paymentStep = false;
      state.rental.errorMsg = '';
      renderCourtRental();
      break;
    }
    case 'umpire-inc-shuttle': {
      incrementShuttle();
      break;
    }
    case 'umpire-switch-server': {
      switchServer();
      break;
    }
    case 'umpire-award-point': {
      const side = target.dataset.side;
      if (side === 'A' || side === 'B') {
        awardPoint(side, state.umpire.selectedShot);
      }
      break;
    }
    case 'umpire-challenge': {
      const side = target.dataset.side;
      const won = target.dataset.won === 'true';
      if (side === 'A' || side === 'B') {
        recordChallenge(side, won);
      }
      break;
    }
    case 'umpire-target-side': {
      const side = target.dataset.side;
      if (side === 'A' || side === 'B') {
        state.umpire.callTargetSide = side;
        renderUmpireDrawer();
      }
      break;
    }
    case 'umpire-log': {
      const evtType = target.dataset.type;
      if (evtType) {
        logOfficiatingEvent(evtType, state.umpire.callTargetSide);
      }
      break;
    }
    case 'umpire-undo': {
      undoPoint();
      break;
    }
    case 'umpire-reset': {
      resetMatch();
      break;
    }
    case 'cm-entry-mode': {
      state.createMatch.entryMode = target.dataset.mode === 'custom' ? 'custom' : 'roster';
      state.createMatch.errorMsg = '';
      renderCreateMatchModal();
      break;
    }
    case 'ot-draw-size': {
      state.orgTourney.drawSize = target.dataset.size === '4' ? 4 : 8;
      renderOrganizeTournamentModal();
      break;
    }
    case 'ot-fill-sample': {
      const d = state.orgTourney.discipline;
      if (d === 'Mixed Doubles') state.orgTourney.participants = [...SAMPLE_MIXED_8];
      else if (d.includes('Doubles')) state.orgTourney.participants = [...SAMPLE_DOUBLES_8];
      else state.orgTourney.participants = [...SAMPLE_PLAYERS_8];
      state.orgTourney.errorMsg = '';
      renderOrganizeTournamentModal();
      break;
    }
    case 'auth-settings-tab': {
      state.authUi.settingsTab = target.dataset.tab === 'courts' ? 'courts' : 'accounts';
      state.authUi.errorMsg = '';
      state.authUi.successMsg = '';
      renderAuthModal();
      break;
    }
    case 'auth-toggle-forgot': {
      state.authUi.forgotAdminMode = target.dataset.value === '1';
      state.authUi.errorMsg = '';
      state.authUi.successMsg = '';
      renderAuthModal();
      break;
    }
    case 'auth-remove-court': {
      const court = target.dataset.court;
      if (court && state.session?.token) {
        void handleRemoveCourtUmpire(court);
      }
      break;
    }
    default:
      break;
  }
}

async function handleRemoveCourtUmpire(court) {
  if (!state.session?.token) return;
  state.authUi.errorMsg = '';
  state.authUi.successMsg = '';
  try {
    const res = await fetch(`/api/auth/umpire-credentials/${encodeURIComponent(court)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${state.session.token}` },
    });
    const data = await res.json();
    if (res.ok) {
      state.authUi.existingCourtUmpires = data.courtUmpires ?? [];
      state.authUi.manageCourtRows = state.authUi.manageCourtRows.map((r) =>
        r.court === court ? { ...r, password: '' } : r
      );
      if (data.status) state.authStatus = data.status;
      state.authUi.successMsg = `Removed dedicated umpire login for ${court}.`;
      renderAdminConsole();
      renderAuthModal();
    } else {
      state.authUi.errorMsg = data.error || 'Failed to remove court umpire.';
      renderAuthModal();
    }
  } catch {
    state.authUi.errorMsg = 'Network error removing court umpire.';
    renderAuthModal();
  }
}

function handleInputUpdate(key, target) {
  const val = target.value;
  if (key === 'players-search') {
    state.playersDir.searchQuery = val;
    renderPlayersGridOnly();
    return;
  }

  if (key.startsWith('reg-')) {
    const field = key.slice(4);
    state.regForm[field] = val;
    state.regForm.errorMsg = '';
    clearInlineFeedback(target.closest('form'));
    return;
  }

  if (key.startsWith('rental-player-')) {
    const idx = Number(key.slice(14));
    if (!Number.isNaN(idx)) {
      state.rental.playerInputs[idx] = val;
      state.rental.errorMsg = '';
      clearInlineFeedback(target.closest('form'));
    }
    return;
  }
  if (key === 'rental-bookerName' || key === 'rental-bookerContact' || key === 'rental-paymentRef') {
    const field = key.slice(7);
    state.rental[field] = val;
    state.rental.errorMsg = '';
    clearInlineFeedback(target.closest('form'));
    return;
  }

  if (key.startsWith('portal-')) {
    const field = key.slice(7);
    state.adminPortal[field] = val;
    state.adminPortal.errorMsg = '';
    clearInlineFeedback(target.closest('form'));
    return;
  }

  if (key.startsWith('cm-')) {
    const field = key.slice(3);
    state.createMatch[field] = val;
    state.createMatch.errorMsg = '';
    clearInlineFeedback(target.closest('form'));
    return;
  }

  if (key.startsWith('ot-participant-')) {
    const idx = Number(key.slice(15));
    if (!Number.isNaN(idx)) {
      state.orgTourney.participants[idx] = val;
      state.orgTourney.errorMsg = '';
      clearInlineFeedback(target.closest('form'));
    }
    return;
  }
  if (key.startsWith('ot-')) {
    const field = key.slice(3);
    state.orgTourney[field] = val;
    state.orgTourney.errorMsg = '';
    clearInlineFeedback(target.closest('form'));
    return;
  }

  if (key.startsWith('auth-setupCourtUserId-')) {
    const idx = Number(key.slice(22));
    if (state.authUi.setupCourtRows[idx]) state.authUi.setupCourtRows[idx].userId = val;
    state.authUi.errorMsg = '';
    clearInlineFeedback(els.authModalRoot);
    return;
  }
  if (key.startsWith('auth-setupCourtPass-')) {
    const idx = Number(key.slice(20));
    if (state.authUi.setupCourtRows[idx]) state.authUi.setupCourtRows[idx].password = val;
    state.authUi.errorMsg = '';
    clearInlineFeedback(els.authModalRoot);
    return;
  }
  if (key.startsWith('auth-manageCourtUserId-')) {
    const idx = Number(key.slice(23));
    if (state.authUi.manageCourtRows[idx]) state.authUi.manageCourtRows[idx].userId = val;
    state.authUi.errorMsg = '';
    state.authUi.successMsg = '';
    clearInlineFeedback(els.authModalRoot);
    return;
  }
  if (key.startsWith('auth-manageCourtPass-')) {
    const idx = Number(key.slice(21));
    if (state.authUi.manageCourtRows[idx]) state.authUi.manageCourtRows[idx].password = val;
    state.authUi.errorMsg = '';
    state.authUi.successMsg = '';
    clearInlineFeedback(els.authModalRoot);
    return;
  }
  if (key.startsWith('auth-')) {
    const field = key.slice(5);
    state.authUi[field] = val;
    state.authUi.errorMsg = '';
    state.authUi.successMsg = '';
    clearInlineFeedback(els.authModalRoot);
  }
}

function handleChangeEvent(key, target) {
  const val = target.value;
  switch (key) {
    case 'admin-filter-tournament':
      state.adminConsole.filterTournamentId = val;
      renderAdminConsole();
      break;
    case 'admin-filter-discipline':
      state.adminConsole.filterDiscipline = val;
      renderAdminConsole();
      break;
    case 'admin-filter-status':
      state.adminConsole.filterStatus = val;
      renderAdminConsole();
      break;
    case 'players-sort':
      state.playersDir.sortBy = val;
      renderPlayersGridOnly();
      break;
    case 'reg-tournament':
      state.regForm.tournamentId = val;
      state.regForm.paymentStep = false;
      state.regForm.errorMsg = '';
      renderRegistration();
      break;
    case 'reg-discipline':
      state.regForm.discipline = val;
      state.regForm.paymentStep = false;
      state.regForm.errorMsg = '';
      renderRegistration();
      break;
    case 'reg-category':
      state.regForm.category = val;
      break;
    case 'reg-skillLevel':
      state.regForm.skillLevel = val;
      break;
    case 'rental-time-filter':
      state.rental.checkTimeFilter = val;
      state.rental.conflictNotice = '';
      renderCourtRental();
      break;
    case 'umpire-shot':
      state.umpire.selectedShot = val;
      break;
    case 'player-modal-compare':
      state.playerModal.compareId = val;
      renderPlayerModal();
      break;
    case 'cm-court':
      state.createMatch.court = val;
      break;
    case 'cm-discipline':
      state.createMatch.discipline = val;
      renderCreateMatchModal();
      break;
    case 'cm-round':
      state.createMatch.round = val;
      break;
    case 'cm-sideAState':
      state.createMatch.sideAState = val;
      break;
    case 'cm-sideBState':
      state.createMatch.sideBState = val;
      break;
    case 'cm-playerAId':
      state.createMatch.playerAId = val;
      break;
    case 'cm-playerBId':
      state.createMatch.playerBId = val;
      break;
    case 'cm-startImmediately':
      state.createMatch.startImmediately = Boolean(target.checked);
      renderCreateMatchModal();
      break;
    case 'ot-tier':
      state.orgTourney.tier = val;
      break;
    case 'ot-discipline': {
      state.orgTourney.discipline = val;
      if (val === 'Mixed Doubles') state.orgTourney.participants = [...SAMPLE_MIXED_8];
      else if (val.includes('Doubles')) state.orgTourney.participants = [...SAMPLE_DOUBLES_8];
      else state.orgTourney.participants = [...SAMPLE_PLAYERS_8];
      renderOrganizeTournamentModal();
      break;
    }
    case 'auth-setupIncludeCourts':
      state.authUi.setupIncludeCourts = Boolean(target.checked);
      renderAuthModal();
      break;
    default:
      break;
  }
}

async function handleRegistrationSubmit() {
  const { regForm, tournaments } = state;
  const activeTournament =
    tournaments.find((t) => t.id === regForm.tournamentId) ?? tournaments[0];
  if (!activeTournament) return;

  const isDoubles =
    regForm.discipline === "Men's Doubles" ||
    regForm.discipline === "Women's Doubles" ||
    regForm.discipline === 'Mixed Doubles';
  const entryFeeInr = getTournamentEntryFeeInr(activeTournament, regForm.discipline);

  state.regForm.errorMsg = '';

  if (!regForm.playerName.trim() || !regForm.cityState.trim() || !regForm.contact.trim()) {
    state.regForm.errorMsg = 'Please enter player name, city/state, and contact details.';
    showInlineError('reg', state.regForm.errorMsg);
    return;
  }
  if (isDoubles && !regForm.partnerName.trim()) {
    state.regForm.errorMsg = `Please enter partner name for ${regForm.discipline}.`;
    showInlineError('reg', state.regForm.errorMsg);
    return;
  }

  if (!regForm.paymentStep) {
    state.regForm.paymentStep = true;
    renderRegistration();
    return;
  }

  const cleanRef = regForm.paymentRef.trim();
  if (cleanRef.length < 6) {
    state.regForm.errorMsg =
      'Please scan the UPI QR code and enter your 6+ character UTR / Transaction Reference ID.';
    showInlineError('reg', state.regForm.errorMsg);
    return;
  }

  state.regForm.submitting = true;
  renderRegistration();

  try {
    const res = await fetch('/api/registrations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tournamentId: activeTournament.id,
        tournamentName: activeTournament.name,
        playerName: regForm.playerName.trim(),
        partnerName: isDoubles ? regForm.partnerName.trim() : '',
        discipline: regForm.discipline,
        category: regForm.category,
        cityState: regForm.cityState.trim(),
        contact: regForm.contact.trim(),
        skillLevel: regForm.skillLevel,
        notes: regForm.notes.trim(),
        entryFeeInr,
        paymentRef: cleanRef,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      state.regForm.errorMsg = data.error || 'Could not submit tournament registration.';
      state.regForm.submitting = false;
      renderRegistration();
      return;
    }

    const created = data.registration;
    state.regForm.submittedReceipt = created;
    if (state.session?.role === 'ADMIN') {
      state.registrations = [created, ...state.registrations];
      renderAdminConsole();
    }
    state.regForm.playerName = '';
    state.regForm.partnerName = '';
    state.regForm.cityState = '';
    state.regForm.contact = '';
    state.regForm.notes = '';
    state.regForm.paymentRef = '';
    state.regForm.paymentStep = false;
    state.regForm.submitting = false;
    renderRegistration();
  } catch {
    state.regForm.errorMsg = 'Unable to submit registration right now. Please try again.';
    state.regForm.submitting = false;
    renderRegistration();
  }
}

function handleRentalSubmit() {
  state.rental.errorMsg = '';
  const valid = validateRentalDetailsBeforeQr();
  if (!valid) return;
  state.rental.paymentStep = true;
  renderCourtRental();
}

async function handleCreateMatchSubmit() {
  const cm = state.createMatch;
  const isDoublesFormat =
    cm.discipline === "Men's Doubles" ||
    cm.discipline === "Women's Doubles" ||
    cm.discipline === 'Mixed Doubles';

  const toShortName = (name) => {
    if (name.includes('&')) return name.replace(' & ', ' / ');
    const parts = name.trim().split(/\s+/);
    if (parts.length < 2) return name.trim();
    return `${parts[0][0]}. ${parts.slice(1).join(' ')}`;
  };

  const toPairShort = (p1, p2) => {
    const last1 = p1.trim().split(/\s+/).pop() || p1.trim();
    const last2 = p2.trim().split(/\s+/).pop() || p2.trim();
    return `${last1} / ${last2}`;
  };

  const resolveParticipantById = (selectedId, fallbackIdx) => {
    if (selectedId.startsWith('reg:')) {
      const regId = selectedId.slice(4);
      const reg = state.registrations.find((r) => r.id === regId);
      if (reg) {
        const fullName = reg.partnerName
          ? `${reg.playerName} & ${reg.partnerName}`
          : reg.playerName;
        return {
          playerId: `reg-${reg.id}`,
          name: fullName,
          shortName: reg.partnerName
            ? toPairShort(reg.playerName, reg.partnerName)
            : toShortName(reg.playerName),
          country: 'IND',
          countryName: reg.cityState,
          partnerName: reg.partnerName,
        };
      }
    }
    const p = PLAYERS.find((pl) => pl.id === selectedId) ?? PLAYERS[fallbackIdx] ?? PLAYERS[0];
    return {
      playerId: p.id,
      name: p.name,
      shortName: toShortName(p.name),
      country: p.country,
      countryName: p.countryName,
      seed: p.worldRank <= 8 ? p.worldRank : undefined,
    };
  };

  let sideAObj;
  let sideBObj;
  const scheduledRegIds = [];

  if (cm.entryMode === 'roster') {
    if (cm.playerAId === cm.playerBId) {
      cm.errorMsg = 'Please select two different players or pairings.';
      showInlineError('cm', cm.errorMsg);
      return;
    }
    sideAObj = resolveParticipantById(cm.playerAId, 0);
    sideBObj = resolveParticipantById(cm.playerBId, 1);
    if (cm.playerAId.startsWith('reg:')) scheduledRegIds.push(cm.playerAId.slice(4));
    if (cm.playerBId.startsWith('reg:')) scheduledRegIds.push(cm.playerBId.slice(4));
  } else {
    if (!cm.sideAPlayer1.trim() || !cm.sideBPlayer1.trim()) {
      cm.errorMsg = 'Enter player names for both Side A and Side B.';
      showInlineError('cm', cm.errorMsg);
      return;
    }
    if (isDoublesFormat && (!cm.sideAPlayer2.trim() || !cm.sideBPlayer2.trim())) {
      cm.errorMsg = `Enter both partner names on each team for ${cm.discipline}.`;
      showInlineError('cm', cm.errorMsg);
      return;
    }

    const sideAName = isDoublesFormat
      ? `${cm.sideAPlayer1.trim()} & ${cm.sideAPlayer2.trim()}`
      : cm.sideAPlayer1.trim();
    const sideAShort = isDoublesFormat
      ? toPairShort(cm.sideAPlayer1, cm.sideAPlayer2)
      : toShortName(cm.sideAPlayer1);
    const sideBName = isDoublesFormat
      ? `${cm.sideBPlayer1.trim()} & ${cm.sideBPlayer2.trim()}`
      : cm.sideBPlayer1.trim();
    const sideBShort = isDoublesFormat
      ? toPairShort(cm.sideBPlayer1, cm.sideBPlayer2)
      : toShortName(cm.sideBPlayer1);

    sideAObj = {
      playerId: `custom-a-${Date.now()}`,
      name: sideAName,
      shortName: sideAShort,
      country: 'IND',
      countryName: cm.sideAState,
      partnerName: isDoublesFormat ? cm.sideAPlayer2.trim() : undefined,
    };
    sideBObj = {
      playerId: `custom-b-${Date.now()}`,
      name: sideBName,
      shortName: sideBShort,
      country: 'IND',
      countryName: cm.sideBState,
      partnerName: isDoublesFormat ? cm.sideBPlayer2.trim() : undefined,
    };
  }

  const token = state.session?.token;
  if (!token || state.session?.role !== 'ADMIN') {
    cm.errorMsg = 'Admin sign-in is required to add matches.';
    showInlineError('cm', cm.errorMsg);
    return;
  }

  cm.submitting = true;
  cm.errorMsg = '';
  renderCreateMatchModal();

  try {
    const res = await fetch('/api/matches', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        sideA: sideAObj,
        sideB: sideBObj,
        discipline: cm.discipline,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      cm.errorMsg = data.error || 'Admin authorization failed.';
      cm.submitting = false;
      renderCreateMatchModal();
      return;
    }
  } catch {
    cm.errorMsg = 'Unable to reach server to authorize match creation.';
    cm.submitting = false;
    renderCreateMatchModal();
    return;
  }

  const tournamentId = state.prefillRegistration?.tournamentId || state.selectedTournamentId;
  const newMatch = {
    id: `match-custom-${Date.now()}`,
    tournamentId,
    court: cm.court,
    discipline: cm.discipline,
    round: cm.round,
    status: cm.startImmediately ? 'LIVE' : 'UPCOMING',
    scheduledTime: cm.startImmediately ? 'LIVE NOW' : '19:45 IST',
    elapsedMinutes: cm.startImmediately ? 1 : 0,
    sideA: sideAObj,
    sideB: sideBObj,
    sets: [{ a: 0, b: 0 }],
    currentSetIndex: 0,
    server: 'A',
    fastestSmashKmh: 0,
    longestRallyShots: 0,
    rallies: [],
  };

  if (state.prefillRegistration?.id && !scheduledRegIds.includes(state.prefillRegistration.id)) {
    scheduledRegIds.push(state.prefillRegistration.id);
  }

  state.matches = [newMatch, ...state.matches];
  saveMatches();
  for (const regId of scheduledRegIds) {
    void handleUpdateRegistrationStatus(regId, 'SCHEDULED');
  }

  cm.submitting = false;
  cm.errorMsg = '';
  cm.sideAPlayer1 = '';
  cm.sideAPlayer2 = '';
  cm.sideBPlayer1 = '';
  cm.sideBPlayer2 = '';
  state.isCreateMatchOpen = false;
  state.prefillRegistration = null;

  if (newMatch.status === 'LIVE') {
    state.selectedMatchId = newMatch.id;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  renderAdminConsole();
  renderHero();
  renderFeed();
  renderCourtRental();
  renderCreateMatchModal();
}

function handleOrganizeTournamentSubmit() {
  const ot = state.orgTourney;
  if (!ot.name.trim()) {
    ot.errorMsg = 'Please enter a tournament name.';
    showInlineError('ot', ot.errorMsg);
    return;
  }

  const activeList = ot.participants.slice(0, ot.drawSize).map((p) => p.trim());
  if (activeList.some((p) => !p)) {
    ot.errorMsg = `Please enter all ${ot.drawSize} participant names for the draw.`;
    showInlineError('ot', ot.errorMsg);
    return;
  }

  const idBase = `local-${Date.now()}`;
  const brackets = [];

  if (ot.drawSize === 8) {
    for (let i = 0; i < 4; i++) {
      brackets.push({
        id: `${idBase}-qf${i + 1}`,
        round: 'Quarterfinal',
        matchLabel: `QF ${i + 1} · Court ${(i % 4) + 1}`,
        status: 'UPCOMING',
        sideA: { name: activeList[i * 2], country: 'IND', seed: i * 2 + 1 },
        sideB: { name: activeList[i * 2 + 1], country: 'IND', seed: i * 2 + 2 },
      });
    }
    brackets.push(
      {
        id: `${idBase}-sf1`,
        round: 'Semifinal',
        matchLabel: 'SF 1 · Center Court',
        status: 'UPCOMING',
        sideA: { name: 'Winner QF 1', country: 'IND' },
        sideB: { name: 'Winner QF 2', country: 'IND' },
      },
      {
        id: `${idBase}-sf2`,
        round: 'Semifinal',
        matchLabel: 'SF 2 · Center Court',
        status: 'UPCOMING',
        sideA: { name: 'Winner QF 3', country: 'IND' },
        sideB: { name: 'Winner QF 4', country: 'IND' },
      },
      {
        id: `${idBase}-f1`,
        round: 'Final',
        matchLabel: 'Championship Final',
        status: 'UPCOMING',
        sideA: { name: 'Winner SF 1', country: 'IND' },
        sideB: { name: 'Winner SF 2', country: 'IND' },
      }
    );
  } else {
    brackets.push(
      {
        id: `${idBase}-sf1`,
        round: 'Semifinal',
        matchLabel: 'SF 1 · Court 1',
        status: 'UPCOMING',
        sideA: { name: activeList[0], country: 'IND', seed: 1 },
        sideB: { name: activeList[1], country: 'IND', seed: 4 },
      },
      {
        id: `${idBase}-sf2`,
        round: 'Semifinal',
        matchLabel: 'SF 2 · Court 2',
        status: 'UPCOMING',
        sideA: { name: activeList[2], country: 'IND', seed: 2 },
        sideB: { name: activeList[3], country: 'IND', seed: 3 },
      },
      {
        id: `${idBase}-f1`,
        round: 'Final',
        matchLabel: 'Championship Final',
        status: 'UPCOMING',
        sideA: { name: 'Winner SF 1', country: 'IND' },
        sideB: { name: 'Winner SF 2', country: 'IND' },
      }
    );
  }

  const newTournament = {
    id: idBase,
    name: ot.name.trim(),
    tier: ot.tier,
    city: ot.city.trim() || 'India',
    venue: ot.venue.trim() || 'Local Indoor Arena',
    dates: ot.dates.trim() || 'Upcoming Weekend',
    prizePurseUsd: ot.prizePurse.trim() || '₹25,000',
    entryFeeInr: ot.entryFee.trim() || '₹500',
    surfaceColor: '#0F7652',
    totalMatches: ot.drawSize === 8 ? 7 : 3,
    completedMatches: 0,
    bracketDiscipline: ot.discipline,
    isLocal: true,
    brackets,
    analytics: {
      totalRalliesLogged: 0,
      avgMatchMinutes: 38,
      threeSetMatches: 0,
      totalCompletedForRatio: 1,
      avgRallyShots: 13.4,
      shotBreakdown: {
        smashesPct: 38,
        netDropsPct: 26,
        drivesPct: 22,
        clearsAndErrorsPct: 14,
      },
    },
    longestRallies: [],
    upsetAlerts: [],
  };

  state.tournaments = [newTournament, ...state.tournaments];
  saveTournaments();
  state.selectedTournamentId = newTournament.id;
  state.tournamentViewTab = 'bracket';
  ot.name = '';
  ot.errorMsg = '';
  state.isOrganizeTournamentOpen = false;
  renderAdminConsole();
  renderHero();
  renderTournaments();
  renderRegistration();
  renderOrganizeTournamentModal();
}

async function handlePortalSetupSubmit() {
  const ap = state.adminPortal;
  ap.errorMsg = '';
  if (ap.setupAdminId.trim().length < 3 || ap.setupAdminPass.length < 6) {
    ap.errorMsg = 'Admin User ID (3+ chars) and Password (6+ chars) are required.';
    showInlineError('portal', ap.errorMsg);
    return;
  }
  ap.submitting = true;
  renderAll();
  try {
    const res = await fetch('/api/auth/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        adminUserId: ap.setupAdminId.trim(),
        adminPassword: ap.setupAdminPass,
        recoveryEmail: ap.setupRecoveryEmail.trim() || undefined,
        recoveryPassword: ap.setupRecoveryPass.trim() || undefined,
      }),
    });
    const data = await res.json();
    ap.submitting = false;
    if (!res.ok) {
      ap.errorMsg = data.error || 'Could not save Admin credentials.';
      renderAll();
      return;
    }
    state.session = {
      token: data.token,
      role: data.role,
      userId: data.userId,
      assignedCourt: data.assignedCourt,
    };
    if (data.status) state.authStatus = data.status;
    void fetchRegistrations(data.token);
    renderAll();
  } catch {
    ap.submitting = false;
    ap.errorMsg = 'Network error during Admin setup.';
    renderAll();
  }
}

async function handlePortalLoginSubmit() {
  const ap = state.adminPortal;
  ap.errorMsg = '';
  ap.submitting = true;
  renderAll();
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: ap.loginUserId.trim(),
        password: ap.loginPassword,
        preferredRole: 'ADMIN',
      }),
    });
    const data = await res.json();
    ap.submitting = false;
    if (!res.ok) {
      ap.errorMsg = data.error || 'Invalid Admin User ID or Password.';
      renderAll();
      return;
    }
    if (data.role !== 'ADMIN') {
      ap.errorMsg = 'Admin credentials are required to open the Admin Section.';
      renderAll();
      return;
    }
    state.session = {
      token: data.token,
      role: data.role,
      userId: data.userId,
      assignedCourt: data.assignedCourt,
    };
    ap.loginPassword = '';
    void refreshAuthStatus();
    void fetchRegistrations(data.token);
    renderAll();
  } catch {
    ap.submitting = false;
    ap.errorMsg = 'Unable to connect to authentication server.';
    renderAll();
  }
}

async function handlePortalForgotSubmit() {
  const ap = state.adminPortal;
  ap.errorMsg = '';
  if (ap.forgotNewPassword.length < 6) {
    ap.errorMsg = 'New Admin password must be at least 6 characters.';
    showInlineError('portal', ap.errorMsg);
    return;
  }
  if (ap.forgotNewPassword !== ap.forgotConfirmPassword) {
    ap.errorMsg = 'New passwords do not match.';
    showInlineError('portal', ap.errorMsg);
    return;
  }
  ap.submitting = true;
  renderAll();
  try {
    const res = await fetch('/api/auth/admin-forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recoveryEmail: ap.forgotEmail.trim(),
        recoveryPassword: ap.forgotRecoveryPass,
        newAdminPassword: ap.forgotNewPassword,
      }),
    });
    const data = await res.json();
    ap.submitting = false;
    if (!res.ok) {
      ap.errorMsg = data.error || 'Recovery email or security password did not match.';
      renderAll();
      return;
    }
    state.session = {
      token: data.token,
      role: data.role,
      userId: data.userId,
      assignedCourt: data.assignedCourt,
    };
    if (data.status) state.authStatus = data.status;
    ap.forgotMode = false;
    ap.forgotRecoveryPass = '';
    ap.forgotNewPassword = '';
    ap.forgotConfirmPassword = '';
    void fetchRegistrations(data.token);
    renderAll();
  } catch {
    ap.submitting = false;
    ap.errorMsg = 'Unable to reset Admin password right now.';
    renderAll();
  }
}

async function handleAuthSetupSubmit() {
  const au = state.authUi;
  au.errorMsg = '';
  au.successMsg = '';

  if (au.setupAdminId.trim().length < 3 || au.setupAdminPass.length < 6) {
    au.errorMsg = 'Admin User ID (3+ chars) and Password (6+ chars) are required.';
    showInlineError('auth', au.errorMsg);
    return;
  }

  const courtUmpires = au.setupIncludeCourts
    ? au.setupCourtRows
        .filter((r) => r.userId.trim() && r.password.trim())
        .map((r) => ({ court: r.court, userId: r.userId.trim(), password: r.password }))
    : [];

  for (const row of courtUmpires) {
    if (row.password.length < 6) {
      au.errorMsg = `Password for ${row.court} Umpire must be at least 6 characters.`;
      showInlineError('auth', au.errorMsg);
      return;
    }
  }

  au.submitting = true;
  renderAuthModal();

  try {
    const res = await fetch('/api/auth/setup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        adminUserId: au.setupAdminId.trim(),
        adminPassword: au.setupAdminPass,
        recoveryEmail: au.setupRecoveryEmail.trim() || undefined,
        recoveryPassword: au.setupRecoveryPass.trim() || undefined,
        courtUmpires,
      }),
    });
    const data = await res.json();
    au.submitting = false;
    if (!res.ok) {
      au.errorMsg = data.error || 'Setup failed.';
      renderAuthModal();
      return;
    }
    handleAuthenticated(
      {
        token: data.token,
        role: data.role,
        userId: data.userId,
        assignedCourt: data.assignedCourt,
      },
      data.status
    );
  } catch {
    au.submitting = false;
    au.errorMsg = 'Network error saving credentials.';
    renderAuthModal();
  }
}

async function handleAuthLoginSubmit() {
  const au = state.authUi;
  au.errorMsg = '';
  au.successMsg = '';
  au.submitting = true;
  renderAuthModal();

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: au.loginUserId.trim(),
        password: au.loginPassword,
        preferredRole: state.authModal.requiredRole,
        targetCourt: state.authModal.targetCourt,
      }),
    });
    const data = await res.json();
    au.submitting = false;
    if (!res.ok) {
      au.errorMsg = data.error || 'Invalid User ID or Password.';
      renderAuthModal();
      return;
    }

    if (state.authModal.requiredRole === 'ADMIN' && data.role !== 'ADMIN') {
      au.errorMsg = 'Admin credentials are required for this action.';
      renderAuthModal();
      return;
    }

    au.loginPassword = '';
    handleAuthenticated({
      token: data.token,
      role: data.role,
      userId: data.userId,
      assignedCourt: data.assignedCourt,
    });
  } catch {
    au.submitting = false;
    au.errorMsg = 'Unable to connect to authentication server.';
    renderAuthModal();
  }
}

async function handleAuthForgotSubmit() {
  const au = state.authUi;
  au.errorMsg = '';
  au.successMsg = '';

  if (au.forgotNewPassword.length < 6) {
    au.errorMsg = 'New Admin password must be at least 6 characters.';
    showInlineError('auth', au.errorMsg);
    return;
  }
  if (au.forgotNewPassword !== au.forgotConfirmPassword) {
    au.errorMsg = 'New Admin passwords do not match.';
    showInlineError('auth', au.errorMsg);
    return;
  }

  au.submitting = true;
  renderAuthModal();

  try {
    const res = await fetch('/api/auth/admin-forgot-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recoveryEmail: au.forgotEmail.trim(),
        recoveryPassword: au.forgotRecoveryPass,
        newAdminPassword: au.forgotNewPassword,
      }),
    });
    const data = await res.json();
    au.submitting = false;
    if (!res.ok) {
      au.errorMsg = data.error || 'Verification failed.';
      renderAuthModal();
      return;
    }

    au.forgotAdminMode = false;
    au.forgotRecoveryPass = '';
    au.forgotNewPassword = '';
    au.forgotConfirmPassword = '';
    handleAuthenticated(
      {
        token: data.token,
        role: data.role,
        userId: data.userId,
        assignedCourt: data.assignedCourt,
      },
      data.status
    );
  } catch {
    au.submitting = false;
    au.errorMsg = 'Unable to reset Admin password right now.';
    renderAuthModal();
  }
}

async function handleSaveAdminCredsSubmit() {
  const au = state.authUi;
  if (!state.session?.token) return;
  au.errorMsg = '';
  au.successMsg = '';
  if (au.newAdminUserId.trim().length < 3 || au.newAdminPassword.length < 6) {
    au.errorMsg = 'New Admin User ID (3+ chars) and Password (6+ chars) are required.';
    showInlineError('auth', au.errorMsg);
    return;
  }

  au.submitting = true;
  renderAuthModal();
  try {
    const res = await fetch('/api/auth/admin-credentials', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${state.session.token}`,
      },
      body: JSON.stringify({
        currentPassword: au.currentAdminPassword,
        newAdminUserId: au.newAdminUserId.trim(),
        newAdminPassword: au.newAdminPassword,
      }),
    });
    const data = await res.json();
    au.submitting = false;
    if (!res.ok) {
      au.errorMsg = data.error || 'Could not update Admin credentials.';
      renderAuthModal();
      return;
    }

    state.session = {
      token: data.token,
      role: data.role,
      userId: data.userId,
      assignedCourt: data.assignedCourt,
    };
    if (data.status) state.authStatus = data.status;
    au.currentAdminPassword = '';
    au.newAdminPassword = '';
    au.successMsg = `Admin ID & Password updated (${data.userId}).`;
    renderAdminConsole();
    renderHero();
    renderAuthModal();
  } catch {
    au.submitting = false;
    au.errorMsg = 'Network error updating Admin credentials.';
    renderAuthModal();
  }
}

async function handleSaveGeneralUmpireSubmit() {
  const au = state.authUi;
  if (!state.session?.token) return;
  au.errorMsg = '';
  au.successMsg = '';
  if (au.generalUmpireId.trim().length < 3 || au.generalUmpirePassword.length < 6) {
    au.errorMsg = 'General Umpire ID (3+ chars) and Password (6+ chars) are required.';
    showInlineError('auth', au.errorMsg);
    return;
  }

  au.submitting = true;
  renderAuthModal();
  try {
    const res = await fetch('/api/auth/general-umpire-credentials', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${state.session.token}`,
      },
      body: JSON.stringify({
        umpireUserId: au.generalUmpireId.trim(),
        umpirePassword: au.generalUmpirePassword,
      }),
    });
    const data = await res.json();
    au.submitting = false;
    if (!res.ok) {
      au.errorMsg = data.error || 'Could not update general umpire login.';
      renderAuthModal();
      return;
    }
    au.activeGeneralUmpireId = data.generalUmpireUserId;
    au.generalUmpirePassword = '';
    if (data.status) state.authStatus = data.status;
    au.successMsg = `General Umpire login updated (${data.generalUmpireUserId}).`;
    renderAuthModal();
  } catch {
    au.submitting = false;
    au.errorMsg = 'Network error updating general umpire login.';
    renderAuthModal();
  }
}

async function handleSaveRecoverySubmit() {
  const au = state.authUi;
  if (!state.session?.token) return;
  au.errorMsg = '';
  au.successMsg = '';
  if (!au.recoveryEmailInput.includes('@') || au.recoveryPasswordInput.length < 6) {
    au.errorMsg = 'Enter a valid email and recovery security password (6+ chars).';
    showInlineError('auth', au.errorMsg);
    return;
  }

  au.submitting = true;
  renderAuthModal();
  try {
    const res = await fetch('/api/auth/admin-recovery', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${state.session.token}`,
      },
      body: JSON.stringify({
        currentPassword: au.recoveryCurrentAdminPassword,
        recoveryEmail: au.recoveryEmailInput.trim(),
        recoveryPassword: au.recoveryPasswordInput,
      }),
    });
    const data = await res.json();
    au.submitting = false;
    if (!res.ok) {
      au.errorMsg = data.error || 'Could not save Admin recovery settings.';
      renderAuthModal();
      return;
    }
    au.activeRecoveryEmail = data.adminRecoveryEmail;
    au.recoveryCurrentAdminPassword = '';
    au.recoveryPasswordInput = '';
    state.authStatus.hasAdminRecovery = true;
    au.successMsg = `Admin recovery email & password saved (${data.adminRecoveryEmail}).`;
    renderAuthModal();
  } catch {
    au.submitting = false;
    au.errorMsg = 'Network error saving Admin recovery settings.';
    renderAuthModal();
  }
}

async function handleSaveCourtUmpiresSubmit() {
  const au = state.authUi;
  if (!state.session?.token) return;
  au.errorMsg = '';
  au.successMsg = '';

  const entries = au.manageCourtRows
    .filter((r) => r.userId.trim() && r.password.trim())
    .map((r) => ({
      court: r.court,
      umpireUserId: r.userId.trim(),
      umpirePassword: r.password,
    }));

  if (entries.length === 0) {
    au.errorMsg = 'Enter a password (6+ chars) for at least one court to create or update.';
    showInlineError('auth', au.errorMsg);
    return;
  }

  for (const entry of entries) {
    if (entry.umpirePassword.length < 6) {
      au.errorMsg = `Password for ${entry.court} must be at least 6 characters.`;
      showInlineError('auth', au.errorMsg);
      return;
    }
  }

  au.submitting = true;
  renderAuthModal();

  try {
    const res = await fetch('/api/auth/umpire-credentials', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${state.session.token}`,
      },
      body: JSON.stringify({ entries }),
    });
    const data = await res.json();
    au.submitting = false;
    if (!res.ok) {
      au.errorMsg = data.error || 'Could not update court umpire credentials.';
      renderAuthModal();
      return;
    }
    au.existingCourtUmpires = data.courtUmpires ?? [];
    au.manageCourtRows = au.manageCourtRows.map((r) => ({ ...r, password: '' }));
    if (data.status) state.authStatus = data.status;
    au.successMsg = `Saved credentials for ${data.updatedCount} court umpire${
      data.updatedCount > 1 ? 's' : ''
    }.`;
    renderAdminConsole();
    renderAuthModal();
  } catch {
    au.submitting = false;
    au.errorMsg = 'Network error saving court umpire credentials.';
    renderAuthModal();
  }
}

document.addEventListener('click', (e) => {
  const target = e.target;
  if (!(target instanceof Element)) return;

  if (target.hasAttribute('data-backdrop')) {
    const bd = target.getAttribute('data-backdrop');
    if (bd === 'close-umpire') {
      state.isUmpireOpen = false;
      renderUmpireDrawer();
    } else if (bd === 'close-player-modal') {
      state.activePlayerId = null;
      renderPlayerModal();
    } else if (bd === 'close-create-match') {
      state.isCreateMatchOpen = false;
      state.prefillRegistration = null;
      renderCreateMatchModal();
    } else if (bd === 'close-organize-tournament') {
      state.isOrganizeTournamentOpen = false;
      renderOrganizeTournamentModal();
    } else if (bd === 'close-auth-modal') {
      state.authModal.isOpen = false;
      renderAuthModal();
    }
    return;
  }

  const actionEl = target.closest('[data-action]');
  if (!actionEl) return;

  const action = actionEl.getAttribute('data-action');
  if (actionEl.tagName === 'A' && action === 'nav-section') {
    e.preventDefault();
  }
  handleActionClick(action, actionEl);
});

document.addEventListener('input', (e) => {
  const target = e.target;
  if (!(target instanceof Element)) return;
  const key = target.getAttribute('data-input');
  if (key) {
    handleInputUpdate(key, target);
  }
});

document.addEventListener('change', (e) => {
  const target = e.target;
  if (!(target instanceof Element)) return;
  const key = target.getAttribute('data-change');
  if (key) {
    handleChangeEvent(key, target);
  }
});

document.addEventListener('submit', (e) => {
  const form = e.target;
  if (!(form instanceof HTMLFormElement)) return;
  const formType = form.getAttribute('data-form');
  if (!formType) return;
  e.preventDefault();

  switch (formType) {
    case 'registration':
      void handleRegistrationSubmit();
      break;
    case 'rental':
      handleRentalSubmit();
      break;
    case 'create-match':
      void handleCreateMatchSubmit();
      break;
    case 'organize-tournament':
      handleOrganizeTournamentSubmit();
      break;
    case 'portal-setup':
      void handlePortalSetupSubmit();
      break;
    case 'portal-login':
      void handlePortalLoginSubmit();
      break;
    case 'portal-forgot':
      void handlePortalForgotSubmit();
      break;
    case 'auth-setup':
      void handleAuthSetupSubmit();
      break;
    case 'auth-login':
      void handleAuthLoginSubmit();
      break;
    case 'auth-forgot':
      void handleAuthForgotSubmit();
      break;
    case 'auth-save-admin':
      void handleSaveAdminCredsSubmit();
      break;
    case 'auth-save-general-umpire':
      void handleSaveGeneralUmpireSubmit();
      break;
    case 'auth-save-recovery':
      void handleSaveRecoverySubmit();
      break;
    case 'auth-save-courts':
      void handleSaveCourtUmpiresSubmit();
      break;
    default:
      break;
  }
});

// Capture-phase listener for broken image fallbacks (since error does not bubble)
document.addEventListener(
  'error',
  (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement)) return;
    const fallbackType = img.getAttribute('data-img-fallback');
    if (!fallbackType) return;

    if (fallbackType === 'arena' && !state.hero.arenaImgError) {
      state.hero.arenaImgError = true;
      renderHero();
    } else if (fallbackType.startsWith('player:')) {
      const pId = fallbackType.slice(7);
      if (pId && !state.playersDir.failedImages[pId]) {
        state.playersDir.failedImages[pId] = true;
        renderPlayersGridOnly();
      }
    } else if (fallbackType === 'modal-player' && !state.playerModal.imgError) {
      state.playerModal.imgError = true;
      renderPlayerModal();
    }
  },
  true
);

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (
      state.isUmpireOpen ||
      state.activePlayerId ||
      state.isCreateMatchOpen ||
      state.isOrganizeTournamentOpen ||
      state.authModal.isOpen
    ) {
      state.isUmpireOpen = false;
      state.activePlayerId = null;
      state.isCreateMatchOpen = false;
      state.prefillRegistration = null;
      state.isOrganizeTournamentOpen = false;
      state.authModal.isOpen = false;
      renderModals();
    }
  }
});

const syncAdminRoute = () => {
  const next = checkIsAdminUrl();
  if (next !== state.isAdminPortalRoute) {
    state.isAdminPortalRoute = next;
    renderAll();
  }
};
window.addEventListener('popstate', syncAdminRoute);
window.addEventListener('hashchange', syncAdminRoute);

// Auto live rally feed interval
window.setInterval(() => {
  if (!state.autoStream || state.isUmpireOpen) return;
  const liveMatches = state.matches.filter((m) => m.status === 'LIVE');
  if (liveMatches.length === 0) return;

  const target =
    liveMatches.find((m) => m.id === state.selectedMatchId && Math.random() < 0.65) ??
    liveMatches[Math.floor(Math.random() * liveMatches.length)];
  const winnerSide = Math.random() < 0.52 ? 'A' : 'B';

  state.matches = state.matches.map((m) =>
    m.id === target.id ? awardPointToMatch(m, winnerSide) : m
  );
  saveMatches();

  if (!state.isAdminPortalRoute || state.session?.role === 'ADMIN') {
    renderHero();
    renderFeed();
    renderAdminConsole();
    if (state.tournamentViewTab === 'statistics') {
      renderTournaments();
    }
  }
}, 4500);

renderAll();
void refreshAuthStatus();
