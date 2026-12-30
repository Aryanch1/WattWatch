import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { firebaseConfigured } from './config';
import { savingsIdeas } from './energy';
import { auth, db, createUserWithEmailAndPassword, onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signOut as firebaseSignOut, updateProfile, type User } from './firebase';
import { doc, getDoc, setDoc, serverTimestamp } from './firebase';
import { signInWithGoogle } from './google';
import { DEFAULT_RATE_CENTS, type Appliance, type ApplianceInput, type HistoryEntry, type SavingsAction } from './types';

const HISTORY_KEY = 'wattwatch:history:v1';
const APPLIANCES_KEY = 'wattwatch:appliances:v1';
const ACTIONS_KEY = 'wattwatch:actions:v1';
const RATE_KEY = 'wattwatch:rate:v1';
const HISTORY_LIMIT = 40;
const APPLIANCES_LIMIT = 200;

/** Three seeded DEMO appliances, clearly labelled and removable. */
export function demoAppliances(): Appliance[] {
  const now = Date.now();
  const mk = (n: number, rest: ApplianceInput): Appliance => ({ ...rest, id: 'demo-' + n, demo: true, savedAt: now });
  return [
    mk(1, { name: 'Demo: space heater', room: 'Bedroom', watts: 1500, hoursPerDay: 5, daysPerMonth: 30, standbyWatts: 1 }),
    mk(2, { name: 'Demo: fridge', room: 'Kitchen', watts: 150, hoursPerDay: 12, daysPerMonth: 30, standbyWatts: 3 }),
    mk(3, { name: 'Demo: TV and console corner', room: 'Living room', watts: 220, hoursPerDay: 4, daysPerMonth: 30, standbyWatts: 18 }),
  ];
}

export interface AuthUser { uid: string; name: string | null; email: string | null; photo: string | null; provider: string | null; }
export interface AppState {
  history: HistoryEntry[]; appliances: Appliance[]; actions: SavingsAction[];
  rateCents: number; demoActive: boolean;
  user: AuthUser | null; authReady: boolean; guest: boolean;
  signIn: () => Promise<void>; signInWithEmail: (e: string, p: string) => Promise<void>;
  signUpWithEmail: (n: string, e: string, p: string) => Promise<void>;
  updateDisplayName: (n: string) => Promise<void>; setAvatarData: (d: string) => Promise<void>;
  sendPasswordReset: () => Promise<void>; resetPasswordForEmail: (e: string) => Promise<void>;
  signOut: () => Promise<void>; continueAsGuest: () => void;
  addAppliance: (input: ApplianceInput) => Appliance;
  updateAppliance: (id: string, patch: Partial<ApplianceInput>) => void;
  deleteAppliance: (id: string) => void; clearDemo: () => void; loadDemo: () => void;
  setRateCents: (v: number) => void;
  refreshActions: () => void; toggleAction: (id: string) => void;
  recordHistory: (title: string, kind: HistoryEntry['kind'], detail?: string | null) => void;
  clearHistory: () => void;
}
const AppContext = createContext<AppState | null>(null);
function loadJson<T>(raw: string | null): T | null { if (!raw) return null; try { return JSON.parse(raw) as T; } catch { return null; } }
function uid(prefix: string): string { return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8); }
function withoutDemo(list: Appliance[]): Appliance[] { const out: Appliance[] = []; for (const a of list) if (!a.demo) out.push(a); return out; }
async function upsertProfile(u: User): Promise<void> {
  if (!firebaseConfigured) return;
  try { const ref = doc(db, 'users', u.uid); const snap = await getDoc(ref); const base = { displayName: u.displayName ?? '', email: u.email ?? '', photoURL: u.photoURL ?? '', lastLoginAt: serverTimestamp() }; if (!snap.exists()) await setDoc(ref, { ...base, createdAt: serverTimestamp() }); else await setDoc(ref, base, { merge: true }); } catch { /* best effort */ }
}
export function AppProvider({ children }: { children: React.ReactNode }) {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  // Appliances, actions and rate persist on device (and under
  // users/{uid} once Firebase is configured). Form and coach
  // selections are per visit and start fresh.
  const [appliances, setAppliances] = useState<Appliance[]>(() => demoAppliances());
  const [actions, setActions] = useState<SavingsAction[]>([]);
  const [rateCents, setRateCentsState] = useState<number>(DEFAULT_RATE_CENTS);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [guest, setGuest] = useState(false);
  const loadedRef = useRef(false);
  useEffect(() => { void (async () => {
    const [hRaw, aRaw, actRaw, rRaw] = await Promise.all([
      AsyncStorage.getItem(HISTORY_KEY), AsyncStorage.getItem(APPLIANCES_KEY),
      AsyncStorage.getItem(ACTIONS_KEY), AsyncStorage.getItem(RATE_KEY),
    ]);
    setHistory(loadJson<HistoryEntry[]>(hRaw) ?? []);
    const saved = loadJson<Appliance[]>(aRaw);
    if (saved) setAppliances(saved);
    setActions(loadJson<SavingsAction[]>(actRaw) ?? []);
    const rate = loadJson<number>(rRaw);
    if (rate && rate > 0) setRateCentsState(rate);
    loadedRef.current = true;
  })(); }, []);
  useEffect(() => { if (!loadedRef.current) return; AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(history)).catch(() => undefined); }, [history]);
  useEffect(() => { if (!loadedRef.current) return; AsyncStorage.setItem(APPLIANCES_KEY, JSON.stringify(appliances)).catch(() => undefined); }, [appliances]);
  useEffect(() => { if (!loadedRef.current) return; AsyncStorage.setItem(ACTIONS_KEY, JSON.stringify(actions)).catch(() => undefined); }, [actions]);
  useEffect(() => { if (!loadedRef.current) return; AsyncStorage.setItem(RATE_KEY, JSON.stringify(rateCents)).catch(() => undefined); }, [rateCents]);
  useEffect(() => {
    let alive = true; void auth.authStateReady().then(() => { if (alive) setAuthReady(true); });
    const unsub = onAuthStateChanged(auth, (u) => {
      if (!u) { setUser(null); return; }
      setUser({ uid: u.uid, name: u.displayName, email: u.email, photo: u.photoURL, provider: u.providerData[0]?.providerId ?? null }); void upsertProfile(u);
      if (!firebaseConfigured) return;
      void (async () => { try { const snap = await getDoc(doc(db, 'users', u.uid)); if (snap.exists()) { const d = snap.data(); setUser((prev) => (prev && prev.uid === u.uid ? { ...prev, name: (d.displayName as string) || prev.name, photo: (d.photoData as string) || prev.photo } : prev)); } } catch { /* keep */ } })();
    });
    return () => { alive = false; unsub(); };
  }, []);
  const signIn = useCallback(async () => { await signInWithGoogle(); }, []);
  const signInWithEmail = useCallback(async (e: string, p: string) => { await signInWithEmailAndPassword(auth, e.trim(), p); }, []);
  const signUpWithEmail = useCallback(async (n: string, e: string, p: string) => { const cred = await createUserWithEmailAndPassword(auth, e.trim(), p); const clean = n.trim(); if (clean) { await updateProfile(cred.user, { displayName: clean }); setUser({ uid: cred.user.uid, name: clean, email: cred.user.email, photo: null, provider: 'password' }); } }, []);
  const updateDisplayName = useCallback(async (n: string) => { const cu = auth.currentUser; if (!cu) return; const clean = n.trim(); await updateProfile(cu, { displayName: clean }); if (firebaseConfigured) await setDoc(doc(db, 'users', cu.uid), { displayName: clean }, { merge: true }); setUser((prev) => (prev ? { ...prev, name: clean } : prev)); }, []);
  const setAvatarData = useCallback(async (d: string) => { const cu = auth.currentUser; if (!cu) return; if (firebaseConfigured) await setDoc(doc(db, 'users', cu.uid), { photoData: d }, { merge: true }); setUser((prev) => (prev ? { ...prev, photo: d } : prev)); }, []);
  const sendPasswordReset = useCallback(async () => { const cu = auth.currentUser; if (!cu?.email) return; await sendPasswordResetEmail(auth, cu.email); }, []);
  const resetPasswordForEmail = useCallback(async (e: string) => { await sendPasswordResetEmail(auth, e.trim()); }, []);
  const signOut = useCallback(async () => { await firebaseSignOut(auth); setGuest(false); }, []);
  const continueAsGuest = useCallback(() => { setGuest(true); }, []);
  const recordHistory = useCallback((title: string, kind: HistoryEntry['kind'], detail: string | null = null) => {
    setHistory((prev) => [{ id: uid('h'), at: Date.now(), title, kind, detail }, ...prev].slice(0, HISTORY_LIMIT));
  }, []);
  const addAppliance = useCallback((input: ApplianceInput): Appliance => {
    const item: Appliance = { ...input, id: uid('a'), savedAt: Date.now() };
    setAppliances((prev) => [item, ...prev].slice(0, APPLIANCES_LIMIT));
    return item;
  }, []);
  const updateAppliance = useCallback((id: string, patch: Partial<ApplianceInput>) => {
    setAppliances((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  }, []);
  const deleteAppliance = useCallback((id: string) => {
    setAppliances((prev) => { const out: Appliance[] = []; for (const i of prev) if (i.id !== id) out.push(i); return out; });
  }, []);
  const clearDemo = useCallback(() => { setAppliances((prev) => withoutDemo(prev)); }, []);
  const loadDemo = useCallback(() => { setAppliances((prev) => [...demoAppliances(), ...withoutDemo(prev)]); }, []);
  const setRateCents = useCallback((v: number) => { setRateCentsState(v); }, []);
  /** Rebuild the savings checklist from current numbers, keeping done state by title. */
  const refreshActions = useCallback(() => {
    setActions((prev) => {
      const ideas = savingsIdeas(appliances, rateCents);
      return ideas.map((idea) => {
        const old = prev.find((p) => p.title === idea.title);
        return {
          id: old ? old.id : uid('act'), title: idea.title, detail: idea.detail,
          estMonthlySaving: idea.estMonthlySaving,
          done: old ? old.done : false, doneAt: old ? old.doneAt : null,
        };
      });
    });
  }, [appliances, rateCents]);
  const toggleAction = useCallback((id: string) => {
    setActions((prev) => prev.map((a) => (a.id === id
      ? { ...a, done: !a.done, doneAt: !a.done ? Date.now() : null }
      : a)));
  }, []);
  const clearHistory = useCallback(() => setHistory([]), []);
  const demoActive = appliances.some((i) => i.demo);
  const value: AppState = useMemo(() => ({ history, appliances, actions, rateCents, demoActive, user, authReady, guest, signIn, signInWithEmail, signUpWithEmail, updateDisplayName, setAvatarData, sendPasswordReset, resetPasswordForEmail, signOut, continueAsGuest, addAppliance, updateAppliance, deleteAppliance, clearDemo, loadDemo, setRateCents, refreshActions, toggleAction, recordHistory, clearHistory }), [history, appliances, actions, rateCents, demoActive, user, authReady, guest, signIn, signInWithEmail, signUpWithEmail, updateDisplayName, setAvatarData, sendPasswordReset, resetPasswordForEmail, signOut, continueAsGuest, addAppliance, updateAppliance, deleteAppliance, clearDemo, loadDemo, setRateCents, refreshActions, toggleAction, recordHistory, clearHistory]);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
export function useApp(): AppState { const ctx = useContext(AppContext); if (!ctx) throw new Error('useApp must be used inside AppProvider'); return ctx; }
