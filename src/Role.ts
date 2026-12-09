import type { Action, Color } from "./Action";
import type { Board } from "./Board";
import { CityCard, EventCard } from "./Card";
import type { City } from "./City";
import type { Game } from "./Game";
import type { Player } from "./Player";

/**
 * A role is the default Pandemic rules plus a few overrides.
 * The rules engine (Game / Board) asks the acting player's role at each point
 * where roles differ, so no code outside this file needs `if (role === ...)`.
 */
export abstract class Role {
    abstract readonly name: string;

    /** Number of same-color city cards needed to discover a cure. */
    cardsToCure(): number {
        return 5;
    }

    /** How many cubes one Treat Disease action removes. */
    cubesRemovedByTreat(cubesInCity: number, cured: boolean): number {
        return cured ? cubesInCity : Math.min(1, cubesInCity);
    }

    /** Can this player build a research station without discarding the city card? */
    buildsStationFree(): boolean {
        return false;
    }

    /**
     * Can `giver` hand over this card in `city` during Share Knowledge?
     * Default rule: only the card matching the city you are standing in.
     */
    canShareCard(giver: Player, card: CityCard, city: City): boolean {
        return card.name === city.name;
    }

    /** Does this holder stop `color` cubes from being placed in `city`? */
    preventsInfection(_board: Board, _holder: Player, _city: City, _color: Color): boolean {
        return false;
    }

    /** Called after any pawn of the holder enters `city`. */
    onEnterCity(_game: Game, _holder: Player, _city: City): void {}

    /** Called when a disease is cured. */
    onCureDiscovered(_game: Game, _holder: Player, _color: Color): void {}

    /** Called at the start of the holder's turn (reset once-per-turn state here). */
    onTurnStart(_holder: Player): void {}

    /** Extra legal actions that only this role has. */
    extraActions(_game: Game, _holder: Player): Action[] {
        return [];
    }

    /** Roles can carry state, so the AI needs copies when it simulates ahead. */
    clone(): Role {
        return Object.assign(Object.create(Object.getPrototypeOf(this)), this);
    }
}

/** Plain role used for tests and for any player without a special role. */
export class NoRole extends Role {
    readonly name = "None";
}

export class Scientist extends Role {
    readonly name = "Scientist";

    cardsToCure(): number {
        return 4;
    }
}

export class Researcher extends Role {
    readonly name = "Researcher";

    canShareCard(_giver: Player, _card: CityCard, _city: City): boolean {
        return true;
    }
}

export class OperationsExpert extends Role {
    readonly name = "Operations Expert";
    private usedSpecialMove = false;

    buildsStationFree(): boolean {
        return true;
    }

    onTurnStart(): void {
        this.usedSpecialMove = false;
    }

    /** Call this when an "opsFlight" action is executed. */
    markSpecialMoveUsed(): void {
        this.usedSpecialMove = true;
    }

    extraActions(game: Game, holder: Player): Action[] {
        const here = game.board.getPlayerCity(holder);
        if (this.usedSpecialMove || !here || !here.researchStation) return [];

        const actions: Action[] = [];
        for (const card of holder.hand) {
            if (!(card instanceof CityCard)) continue;
            for (const dest of game.board.cities) {
                if (dest !== here) {
                    actions.push({ type: "opsFlight", dest, discard: card });
                }
            }
        }
        return actions;
    }
}

export class Dispatcher extends Role {
    readonly name = "Dispatcher";

    extraActions(game: Game, holder: Player): Action[] {
        const actions: Action[] = [];
        const board = game.board;

        for (const pawn of board.players) {
            const from = board.getPlayerCity(pawn);
            if (!from) continue;

            // Move any pawn to a city that contains another pawn.
            for (const other of board.players) {
                if (other === pawn) continue;
                const dest = board.getPlayerCity(other);
                if (dest && dest !== from) {
                    actions.push({ type: "dispatch", pawn, dest });
                }
            }

            // Drive another player's pawn like your own.
            // (Direct / charter / shuttle flights for other pawns use the
            // Dispatcher's cards and can be generated the same way.)
            if (pawn !== holder) {
                for (const dest of from.connectedCities) {
                    actions.push({ type: "drive", pawn, dest });
                }
            }
        }
        return actions;
    }
}

export class Medic extends Role {
    readonly name = "Medic";

    cubesRemovedByTreat(cubesInCity: number): number {
        return cubesInCity;
    }

    /** Cured diseases never get new cubes in the Medic's city. */
    preventsInfection(board: Board, holder: Player, city: City, color: Color): boolean {
        return board.cured[color] === true && board.getPlayerCity(holder) === city;
    }

    /** Entering a city auto-removes cubes of every cured disease. */
    onEnterCity(game: Game, _holder: Player, city: City): void {
        for (let color = 0; color < 4; color++) {
            if (game.board.cured[color]) this.clearCubes(game, city, color);
        }
    }

    /** Curing a disease while standing on cubes clears them too. */
    onCureDiscovered(game: Game, holder: Player, color: Color): void {
        const city = game.board.getPlayerCity(holder);
        if (city) this.clearCubes(game, city, color);
    }

    private clearCubes(game: Game, city: City, color: Color): void {
        const cubes = city.infectionLevel[color] ?? 0;
        if (cubes > 0) {
            game.board.addInfectionCubes(color, cubes);
            city.infectionLevel[color] = 0;
        }
    }
}

export class QuarantineSpecialist extends Role {
    readonly name = "Quarantine Specialist";

    /** No cubes or outbreaks in the holder's city or any city next to it. */
    preventsInfection(board: Board, holder: Player, city: City, _color: Color): boolean {
        const here = board.getPlayerCity(holder);
        if (!here) return false;
        return here === city || here.connectedCities.includes(city);
    }
}

export class ContingencyPlanner extends Role {
    readonly name = "Contingency Planner";
    storedEvent: EventCard | null = null;

    extraActions(game: Game): Action[] {
        if (this.storedEvent) return [];
        // Requires `playerDiscard: Card[]` on Board (see notes).
        return game.board.playerDiscard
            .filter((c): c is EventCard => c instanceof EventCard && c.name !== "Epidemic")
            .map((card) => ({ type: "takeEvent", card }) as Action);
    }
}

/** Fresh instances of all seven roles (index order matches your Player.ts comment). */
export function allRoles(): Role[] {
    return [
        new ContingencyPlanner(),
        new Dispatcher(),
        new Medic(),
        new OperationsExpert(),
        new QuarantineSpecialist(),
        new Researcher(),
        new Scientist(),
    ];
}

/** Deal distinct random roles to the players. */
export function assignRoles(players: Player[], shuffle: <T>(a: T[]) => T[] = (a) => a): void {
    const pool = shuffle(allRoles());
    players.forEach((p, i) => {
        p.role = pool[i]!;
    });
}