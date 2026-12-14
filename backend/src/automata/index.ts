/**
 * The bots of the plan (docs/dev/plan.md, "Who plays"), one per strategy of
 * the game's rules. In the introduction and the results every bot says ready;
 * in a decision phase where it decides, it decides at once by its strategy,
 * from what its own snapshot shows it (nothing else).
 */
import { PhaseAwareScript, PhaseLayeredStrategy } from "@ibex-tudelft/ibex-core";
import type { AutomatonFactory, AutomatonRegistry, Layer } from "@ibex-tudelft/ibex-core";
import { DECISION } from "../components/decision/DecisionRuntime";
import type { BotView, Fields, Limit, Settled } from "../kit/types";
import { game as rules } from "../kit/game";

interface Snapshot {
  playerNumber: number;
  role: string;
  currentRound: number;
  properties: { primitive: Fields; computed: { own?: Record<string, BotView["own"]> } };
  results?: { settled: Settled }[];
  phaseSnapshot?: { key: { type: string }; value: { state: unknown } }[];
}

const readyLayer: Layer<unknown> = {
  onPhaseStart(_snapshot, send) {
    send("standard:ready", "ready", {});
  },
};

const decideLayer = (strategy: string, phase: string): Layer<Snapshot> => ({
  onPhaseStart(s, send) {
    const state = s.phaseSnapshot?.find((e) => e.key.type === DECISION)?.value.state as
      | { deciders: number[]; limits: Record<string, Limit>; context: Record<string, Fields> }
      | undefined;
    if (!state || !state.deciders.includes(s.playerNumber)) return;
    const me: BotView = {
      player: s.playerNumber,
      role: s.role,
      round: s.currentRound,
      primitive: s.properties.primitive,
      own: s.properties.computed.own?.[s.playerNumber] ?? { role: s.role, balance: 0 },
      limit: state.limits[s.playerNumber]!,
      context: state.context[s.playerNumber] ?? {},
      history: (s.results ?? []).map((r) => r.settled),
    };
    const value = rules.bots[strategy]?.(phase, me);
    if (value !== undefined) send(DECISION, "decide", { value });
  },
});

const bot = (strategy: string): AutomatonFactory => (getSnapshot) =>
  new PhaseAwareScript(getSnapshot, {
    introduction: new PhaseLayeredStrategy((raw) => raw, [readyLayer]),
    ...Object.fromEntries(Object.keys(rules.phases).map((phase) => [phase, new PhaseLayeredStrategy((raw) => raw as unknown as Snapshot, [decideLayer(strategy, phase)])])),
    results: new PhaseLayeredStrategy((raw) => raw, [readyLayer]),
  });

export const STRATEGIES = Object.keys(rules.bots);
export const automatons: AutomatonRegistry = Object.fromEntries(STRATEGIES.map((s) => [s, bot(s)]));
