"use client";
// Tiny client store persisted to localStorage, read through useSyncExternalStore so the
// server render (defaults) and the first client render match.
import { useSyncExternalStore } from "react";

const KEY = "loop:v1";
const DEFAULT = {
  liked: [], // short ids
  saved: [],
  following: [], // handles
  likedComments: [],
  notInterested: [],
  posts: [], // { id, caption, hashtags, poster, durationSec, source, createdAt }
  threadExtras: {}, // threadId -> messages appended locally
  readThreads: [],
  recentSearches: [],
  profile: { name: "You", handle: "you", bio: "Watching shorts about AI agents." },
  muted: true,
  coins: 500,
  session: "",
};

let state = DEFAULT;
let loaded = false;
const listeners = new Set();

// Object URLs for videos recorded/uploaded in this tab. Deliberately not persisted:
// they die with the page, which is why posts keep a poster frame in localStorage.
export const sessionMedia = new Map();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) state = { ...DEFAULT, ...JSON.parse(raw) };
  } catch {
    /* storage blocked: keep defaults */
  }
  if (!state.session) state = { ...state, session: Math.random().toString(36).slice(2, 10) };
}

function save() {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* quota or private mode */
  }
}

export function getState() {
  load();
  return state;
}

export function setState(patch) {
  load();
  const next = typeof patch === "function" ? patch(state) : patch;
  state = { ...state, ...next };
  save();
  for (const l of listeners) l();
}

function subscribe(l) {
  listeners.add(l);
  const onStorage = (e) => {
    if (e.key === KEY) {
      loaded = false;
      load();
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

const serverSnapshot = () => DEFAULT;

export function useStore() {
  return useSyncExternalStore(subscribe, getState, serverSnapshot);
}

export function toggleIn(listName, value) {
  let added = false;
  setState((s) => {
    const list = s[listName];
    added = !list.includes(value);
    return { [listName]: added ? [value, ...list] : list.filter((x) => x !== value) };
  });
  return added;
}

export const store = { get: getState, set: setState, toggleIn };
