import { CARDS } from '../constants.js';

export class CardSystem {
  /**
   * @param {number[]} deck - array of unit type IDs the player chose
   */
  constructor(deck) {
    // Shuffle the deck so the starting hand varies each game
    this.deck = [...deck];
    for (let i = this.deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.deck[i], this.deck[j]] = [this.deck[j], this.deck[i]];
    }
    // Hand is always 4 cards (or fewer if deck is smaller)
    this.hand = this.deck.slice(0, 4);
    // Queue of remaining cards to rotate in
    this.queue = this.deck.slice(4);
  }

  getHand() {
    return this.hand;
  }

  getCardInfo(unitType) {
    return CARDS[unitType] || null;
  }

  /**
   * Play a card from hand by index. Returns the unit type, or null if invalid.
   * Rotates the next queued card into the hand slot.
   */
  playCard(handIndex) {
    if (handIndex < 0 || handIndex >= this.hand.length) return null;
    const unitType = this.hand[handIndex];

    // Put the played card at the back of the queue
    this.queue.push(unitType);
    // Pull the next card from the queue into this hand slot
    this.hand[handIndex] = this.queue.shift();

    return unitType;
  }

  getCost(handIndex) {
    if (handIndex < 0 || handIndex >= this.hand.length) return Infinity;
    const info = CARDS[this.hand[handIndex]];
    return info ? info.cost : Infinity;
  }
}
