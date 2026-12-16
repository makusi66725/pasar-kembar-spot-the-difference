// Pasar Kembar — localStorage persistence for stars, best scores and mute.
// Everything is wrapped: private-mode browsers that refuse storage simply
// play without memory instead of crashing the game.

const KEY = 'pasar-kembar.v1';

const blank = () => ({ scenes: {}, muted: false });

export function loadProgress() {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return blank();
    const parsed = JSON.parse(raw);
    return { scenes: parsed.scenes || {}, muted: !!parsed.muted };
  } catch {
    return blank();
  }
}

export function saveProgress(progress) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(progress));
  } catch {
    // storage unavailable: progress lives for this session only
  }
}

/** Record a finished scene; returns true when it set a new best score. */
export function recordWin(progress, sceneId, score, stars, seconds) {
  const prev = progress.scenes[sceneId] || { best: 0, stars: 0, fastest: null };
  const isBest = score > prev.best;
  progress.scenes[sceneId] = {
    best: Math.max(prev.best, score),
    stars: Math.max(prev.stars, stars),
    fastest: prev.fastest === null ? seconds : Math.min(prev.fastest, seconds),
  };
  saveProgress(progress);
  return isBest;
}
