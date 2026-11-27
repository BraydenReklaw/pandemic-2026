import { Card } from "./Card";

export class Player {
    name: string;
    type: number;
    hand: Card[];
    role: number;

    // type: 0 is human, 1 is AI
    // role: [contingency planner, dispatcher, medic, operations expert, quarantine specialist, researcher, scientist]
    // 0,1,2,3,4,5,6
    constructor(name: string, type: number) {
        this.name = name;
        this.type = type;
        this.hand = [];
        this.role = -1;
    }

    setRole(role: number) {
        this.role = role
    }
}