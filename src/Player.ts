import { Card } from "./Card";
import { Role, NoRole } from "./Role";

export class Player {
    name: string;
    type: number;
    hand: Card[];
    role: Role;

    // type: 0 is human, 1 is AI
    // role: [contingency planner, dispatcher, medic, operations expert, quarantine specialist, researcher, scientist]
    // 0,1,2,3,4,5,6
    constructor(name: string, type: number) {
        this.name = name;
        this.type = type;
        this.hand = [];
        this.role = new NoRole();
    }

    setRole(role: Role) {
        this.role = role;
    }
}