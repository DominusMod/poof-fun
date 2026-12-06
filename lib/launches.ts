"use client";

import type { Family } from "./mock";
import type { ChainId } from "./protocol";

/**
 * Local drafts created via Launch → New family, persisted to localStorage.
 * Mock only — nothing is deployed on-chain.
 */

const KEY = "poof-fun-families-v2";

export interface LaunchDraft {
  slug: string;
  name: string;
  description: string;
  chain: ChainId;
  createdAt: string;
  /** 1–10 names. The first is the main token (#1). */
  names: { name: string; ticker: string }[];
}

export function slugify(name: string): string {
  const base =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "family";
  return `${base}-${Date.now().toString(36)}`;
}

export function loadLaunches(): LaunchDraft[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addLaunch(draft: Omit<LaunchDraft, "slug" | "createdAt">): string {
  const full: LaunchDraft = {
    ...draft,
    slug: slugify(draft.name),
    createdAt: new Date().toISOString(),
  };
  const prev = loadLaunches();
  window.localStorage.setItem(KEY, JSON.stringify([full, ...prev]));
  return full.slug;
}

export function getLaunch(slug: string): LaunchDraft | undefined {
  return loadLaunches().find((l) => l.slug === slug);
}

/** A freshly launched family: nothing pre-minted, empty pot. */
export function draftToFamily(d: LaunchDraft): Family {
  return {
    slug: d.slug,
    name: d.name,
    description: d.description,
    chain: d.chain,
    createdAt: d.createdAt,
    volume24h: 0,
    change24h: 0,
    names: d.names.map((n) => ({ ...n, supply: 0, holders: 0 })),
    pot: 0,
    fees: 0,
  };
}
