#!/usr/bin/env node
// Draws a game's random elements in advance, from a seed, and writes them into
// an instance's configuration (properties.primitive), with the seed. The same
// seed, rounds, players and numbers always give the same draws; the game itself
// never draws, it reads them. What is drawn is the game's own (scripts/draws.mjs).
//
//   node scripts/draw.mjs <instance.json> --seed <whole number>
import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

/** mulberry32: a small, fixed generator, so the draws do not depend on the machine. */
export function generator(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The instance's primitive with the draws of this seed (and the seed) written in. */
export async function withDraws(instance, seed) {
  const { draw } = await import(new URL("./draws.mjs", import.meta.url).href);
  const players = instance.players.definitions.map((d) => ({ playerNumber: d.playerNumber, role: d.role })).sort((a, b) => a.playerNumber - b.playerNumber);
  const primitive = instance.properties?.primitive ?? {};
  return { ...primitive, ...draw(generator(seed), { rounds: instance.rounds, players, primitive }), seed };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [file, flag, seedText] = process.argv.slice(2);
  const seed = Number(seedText);
  if (!file || flag !== "--seed" || !Number.isInteger(seed)) {
    console.error("Usage: node scripts/draw.mjs <instance.json> --seed <whole number>");
    process.exit(1);
  }
  const instance = JSON.parse(fs.readFileSync(file, "utf-8"));
  (instance.properties ??= {}).primitive = await withDraws(instance, seed);
  fs.writeFileSync(file, JSON.stringify(instance, null, 2) + "\n");
  console.log(`${file}: drawn for ${instance.rounds} round(s) from seed ${seed}.`);
}
