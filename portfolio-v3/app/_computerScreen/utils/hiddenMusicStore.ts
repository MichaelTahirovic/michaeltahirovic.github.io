"use client";

import { useSyncExternalStore } from "react";

let unlocked = false;
const listeners = new Set<() => void>();

export function getHiddenMusicUnlocked(): boolean {
  return unlocked;
}

export function unlockHiddenMusic(): void {
  if (unlocked) return;
  unlocked = true;
  listeners.forEach((listener) => listener());
}

export function subscribeHiddenMusic(cb: () => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function useHiddenMusicUnlocked(): boolean {
  return useSyncExternalStore(
    subscribeHiddenMusic,
    getHiddenMusicUnlocked,
    () => false
  );
}
