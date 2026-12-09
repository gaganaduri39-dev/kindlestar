/**
 * store.ts — holds the current state and runs commands through reduce().
 *
 * WHAT: dispatch(command) updates the state, records the command in a log, and
 * tells every listener which events happened.
 * WHY: one object the whole game shares. Scenes subscribe to events (to play a
 * sound or show "+30 XP") and read `store.state`; they never write to it.
 */
import { reduce, type Command, type GameEvent } from './commands';
import { initialState, type GameState } from './state';

export type Listener = (events: GameEvent[], state: GameState) => void;

export class Store {
  state: GameState = initialState();
  /** Every command since the game started: an exact record of the playthrough. */
  readonly log: Command[] = [];
  private listeners = new Set<Listener>();

  dispatch(cmd: Command): GameEvent[] {
    const { state, events } = reduce(this.state, cmd);
    this.state = state;
    this.log.push(cmd);
    for (const listener of this.listeners) listener(events, state);
    return events;
  }

  /** Replace the whole state (used when loading a save). */
  load(state: GameState): void {
    this.state = state;
    this.log.length = 0;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}
