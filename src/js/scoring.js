const SHOT_TYPES = [
  'Steep Down-the-Line Smash',
  'Tight Net Hairpin',
  'Cross-Court Stick Smash',
  'Deceptive Hold Drop',
  'Flat Mid-Court Drive',
  'Backhand Clear Winner',
  'Net Tap Kill',
  'Body Attack Smash',
];

export function isSetWon(scoreA, scoreB) {
  if (scoreA >= 30) return 'A';
  if (scoreB >= 30) return 'B';
  if (scoreA >= 21 && scoreA - scoreB >= 2) return 'A';
  if (scoreB >= 21 && scoreB - scoreA >= 2) return 'B';
  return null;
}

export function getSetWins(sets) {
  let winsA = 0;
  let winsB = 0;
  for (const s of sets) {
    const winner = isSetWon(s.a, s.b);
    if (winner === 'A') winsA += 1;
    if (winner === 'B') winsB += 1;
  }
  return { winsA, winsB };
}

const COUNTRY_FLAGS = {
  IND: '🇮🇳',
  TBD: '🏳️',
};

export function getCountryFlag(countryCode) {
  return COUNTRY_FLAGS[String(countryCode || '').toUpperCase()] ?? '🏸';
}

export function getMatchStreak(match) {
  if (match.rallies.length === 0) return { side: null, count: 0 };
  const firstSide = match.rallies[0].winnerSide;
  let count = 0;
  for (const rally of match.rallies) {
    if (rally.winnerSide === firstSide) {
      count += 1;
    } else {
      break;
    }
  }
  return { side: firstSide, count };
}

export function getServiceBoxSide(serverScore) {
  return serverScore % 2 === 0 ? 'RIGHT' : 'LEFT';
}

export function awardPointToMatch(match, winnerSide, customShotType) {
  if (match.status === 'COMPLETED') return match;

  const updatedSets = match.sets.map((s) => ({ ...s }));
  let currentSetIndex = match.currentSetIndex;

  if (!updatedSets[currentSetIndex]) {
    updatedSets[currentSetIndex] = { a: 0, b: 0 };
  }

  if (isSetWon(updatedSets[currentSetIndex].a, updatedSets[currentSetIndex].b)) {
    const { winsA, winsB } = getSetWins(updatedSets);
    if (winsA >= 2 || winsB >= 2) {
      return { ...match, status: 'COMPLETED' };
    }
    currentSetIndex += 1;
    if (!updatedSets[currentSetIndex]) {
      updatedSets[currentSetIndex] = { a: 0, b: 0 };
    }
  }

  const targetSet = updatedSets[currentSetIndex];
  if (winnerSide === 'A') {
    targetSet.a += 1;
  } else {
    targetSet.b += 1;
  }

  const shotType =
    customShotType ?? SHOT_TYPES[Math.floor(Math.random() * SHOT_TYPES.length)];
  const isSmash = shotType.toLowerCase().includes('smash');
  const speedKmh = isSmash ? 345 + Math.floor(Math.random() * 75) : undefined;
  const zoneX =
    winnerSide === 'A'
      ? 62 + Math.floor(Math.random() * 28)
      : 10 + Math.floor(Math.random() * 28);
  const zoneY = 18 + Math.floor(Math.random() * 68);

  const nextMinute = match.elapsedMinutes + 1;
  const sec = String(Math.floor(Math.random() * 59)).padStart(2, '0');

  const rallyEvent = {
    id: `rally-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    setNumber: currentSetIndex + 1,
    scoreA: targetSet.a,
    scoreB: targetSet.b,
    winnerSide,
    shotType,
    speedKmh,
    timestamp: `${nextMinute}:${sec}`,
    courtZone: { x: zoneX, y: zoneY },
  };

  let newStatus = match.status === 'UPCOMING' ? 'LIVE' : match.status;
  let nextSetIndex = currentSetIndex;
  const setWinner = isSetWon(targetSet.a, targetSet.b);

  if (setWinner) {
    const { winsA, winsB } = getSetWins(updatedSets);
    if (winsA >= 2 || winsB >= 2) {
      newStatus = 'COMPLETED';
    } else if (updatedSets.length < 3) {
      updatedSets.push({ a: 0, b: 0 });
      nextSetIndex = updatedSets.length - 1;
    }
  }

  return {
    ...match,
    status: newStatus,
    elapsedMinutes: nextMinute,
    sets: updatedSets,
    currentSetIndex: nextSetIndex,
    server: winnerSide,
    fastestSmashKmh: speedKmh
      ? Math.max(match.fastestSmashKmh, speedKmh)
      : match.fastestSmashKmh,
    rallies: [rallyEvent, ...match.rallies].slice(0, 14),
  };
}
