import {Board} from "./Board"
import { Player } from "./Player";
import {City} from "./City"
import {Card} from "./Card"

class Action {
    action: number
    option: number | undefined
    tradeWith: Player | undefined
    tradeCard: Card | undefined
    destination: City | undefined
    

    constructor(action: number) {
        this.action = action;
    }

    setOption(option:number) {
        this.option = option
    }

    setTradeWith(player: Player) {
        this.tradeWith = player
    }

    setDestination(city: City) {
        this.destination = city
    }

    setTradeCard(card:Card) {
        this.tradeCard = card
    }
}

export class Game {
    board: Board;
    currentPlayer: Player;

    constructor(board: Board) {
        this.board = board;
        this.currentPlayer = board.players[0]
    }

    drive(destination: City | undefined) {
        if (destination === undefined) {
            throw new Error("A destination is required")
        }
        const currCity = this.board.getPlayerCity(this.currentPlayer)
        const destCity = destination
        var playerIndex = currCity?.players.indexOf(this.currentPlayer)
        if (playerIndex !== -1) {
            currCity?.players.splice(playerIndex!, 1);
        }
        destCity.players.push(this.currentPlayer)  
    }

    buildRS() {
        var currCity = this.board.getPlayerCity(this.currentPlayer)
        currCity!.researchStation = true
    }

    treatDisease(color:number | undefined) {
        if (!color) {
            throw new Error("TreatDisease action requires a disease specification")
        }
        const currCity = this.board.getPlayerCity(this.currentPlayer)
        if (currCity === null) {
            throw new Error("couldn't find player location")
        }
        if (this.board.cured[color]) {
            var level = currCity.infectionLevel[color]
            this.board.addInfectionCubes(color, level)
            currCity.infectionLevel[color] = 0
        }
        else {
            if (this.currentPlayer.role === 2) {
                currCity.infectionLevel[color] = 0
                var level = currCity.infectionLevel[color]
                this.board.addInfectionCubes(color, level)
            }
            else {
                currCity.infectionLevel[color] -= 1
                this.board.addInfectionCubes(color, 1)
            }
        }
    
    }

    shareKnowledge(tradeWith: Player | undefined, card: Card | undefined) {
        if (tradeWith && card) {
            if (this.currentPlayer.hand.includes(card)) {
                var cardIndex = this.currentPlayer.hand.indexOf(card)
                if (cardIndex !== -1) {
                    this.currentPlayer.hand.splice(cardIndex, 1)
                }
                tradeWith.hand.push(card)
            } else {
                var cardIndex = tradeWith.hand.indexOf(card)
                if (cardIndex !== -1) {
                    tradeWith.hand.splice(cardIndex, 1)
                }
                this.currentPlayer.hand.push(card)
            }
        }
    }

    discoverCure(color: number | undefined) {
        if (color === undefined) {
            throw new Error("Need to specify color to cure")
        }
        this.board.cured[color] = true
        var gameOver = true
        for (var i = 0; i < 4; i++) {
            if (!this.board.cured[i]) {
                gameOver = false;
                break;
            }
        }
        if (gameOver) {
            this.board.endGame("All diseases cured!")
        }
    }

    getHumanAction() {
        return 0
    }

    getAiAction() {
        return 0
    }

    executeAction(action: Action) {
        switch (action.action) {
            case 0: // city to neighbor
                this.drive(action.destination) 
            case 1: // discard card, fly to discard
                this.drive(action.destination) 
            case 2: // discard card of curr city, fly to any
                this.drive(action.destination) 
            case 3: // fly from research station to research station
                this.drive(action.destination) 
            case 4: // discard card, build research station
                this.buildRS()
            case 5: // treat disease
                this.treatDisease(action.option)
            case 6: // share knowledge (curr city to player in same city / from player in same city)
                this.shareKnowledge(action.tradeWith, action.tradeCard)
            case 7: // discover cure
                this.discoverCure(action.option)
        }
    }
    
    getAction(player: Player) {
        if (player.type == 0) {
            var action = new Action(this.getHumanAction())
        }
        else {
            action = new Action(this.getAiAction())
        }
        return action
    }

    discardCards(hand: Card[]): Card[] {
        return []
    }

    play() {
        console.log("Starting the game...");
        // Implement the game loop here

        var playerIndex = 0
        while (!this.board.gameOver) {
            var currPlayer = this.board.players[playerIndex]
            var actions = 4
            while (actions > 0) {
                var action = this.getAction(currPlayer)
                this.executeAction(action)
                actions -= 1
            }
            if (this.board.gameOver) {
                break
            }

            // draw two cards
            var card = this.board.drawCard()
            if (!card) {
                this.board.endGame("The playerDeck is empty. you ran out of time. Game Over");
                this.board.gameOver = true;
                break;
            }
            if (card.name !== "Epidemic") {
                this.currentPlayer.hand.push(card)
            }
            else {
                this.board.triggerEpidemic()
            }

            var card = this.board.drawCard()
            if (!card) {
                this.board.endGame("The playerDeck is empty. you ran out of time. Game Over");
                this.board.gameOver = true;
                break;
            }
            if (card.name !== "Epidemic") {
                this.currentPlayer.hand.push(card)
            }
            else {
                this.board.triggerEpidemic()
            }
            

            if (this.currentPlayer.hand.length > 7) {
                this.currentPlayer.hand = this.discardCards(this.currentPlayer.hand)
            }

            // Infect cities
            
            for (let i = 0; i < this.board.infectionRate[this.board.infectionIndex]; i++) {
                const infectedCity = this.board.infectionDeck.pop()
                if (infectedCity) {
                    const color = this.board.getColorIndex(infectedCity.color);
                    this.board.infect(infectedCity, 1, color);
                    this.board.infectionDiscard.push(infectedCity);
                }
            }

            // transition player
            playerIndex += 1
            playerIndex = playerIndex % this.board.players.length
        }
    }
}