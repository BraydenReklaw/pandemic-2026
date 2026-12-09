import type { CityCard, EventCard } from "./Card";
import type { City } from "./City";
import type { Player } from "./Player";

// Disease colors are indices: 0 = blue, 1 = yellow, 2 = black, 3 = red.
export type Color = number;

/**
 * Every thing a player can spend one action on.
 *
 * `pawn` is the player whose token moves. For normal play it is the acting
 * player; the Dispatcher may name another player's pawn.
 */
export type Action =
    // --- movement ---------------------------------------------------------
    | { type: "drive"; pawn: Player; dest: City }
    | { type: "directFlight"; pawn: Player; dest: City; discard: CityCard }   // discard the destination's card
    | { type: "charterFlight"; pawn: Player; dest: City; discard: CityCard }  // discard the current city's card
    | { type: "shuttleFlight"; pawn: Player; dest: City }                     // station -> station
    // --- other standard actions ------------------------------------------
    | { type: "buildStation"; discard: CityCard | null }                      // null = free (Operations Expert)
    | { type: "treat"; color: Color }
    | { type: "share"; direction: "give" | "take"; other: Player; card: CityCard }
    | { type: "cure"; color: Color; discard: CityCard[] }
    // --- role-specific ------------------------------------------------------
    | { type: "dispatch"; pawn: Player; dest: City }                          // Dispatcher: pawn -> city holding another pawn
    | { type: "opsFlight"; dest: City; discard: CityCard }                    // Operations Expert special move
    | { type: "takeEvent"; card: EventCard }                                  // Contingency Planner
    | { type: "pass" };

/** Cheap, readable description for logging and debugging AI choices. */
export function describeAction(a: Action): string {
    switch (a.type) {
        case "drive":
        case "shuttleFlight":
        case "dispatch":
            return `${a.type}: ${a.pawn.name} -> ${a.dest.name}`;
        case "directFlight":
        case "charterFlight":
            return `${a.type}: ${a.pawn.name} -> ${a.dest.name} (discard ${a.discard.name})`;
        case "opsFlight":
            return `opsFlight -> ${a.dest.name} (discard ${a.discard.name})`;
        case "buildStation":
            return a.discard ? `buildStation (discard ${a.discard.name})` : "buildStation (free)";
        case "treat":
            return `treat color ${a.color}`;
        case "share":
            return `share: ${a.direction} ${a.card.name} ${a.direction === "give" ? "to" : "from"} ${a.other.name}`;
        case "cure":
            return `cure color ${a.color} (discard ${a.discard.map((c) => c.name).join(", ")})`;
        case "takeEvent":
            return `takeEvent: ${a.card.name}`;
        case "pass":
            return "pass";
    }
}
