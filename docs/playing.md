# Playing Botcade

[Botcade](../README.md) · [Board games](#board-games) · [Card games](#card-games) · [Dice and more](#dice-and-more) · [Solo](#solo) · [Saved games](#saved-games)

Choose a game and a bot, or select **Quick play** for a random competitive matchup. The heart on each game adds it to **Favorites**. Solo games start as soon as you select them.

Open **How to play** for the goal, rules and current decision. Opening a dialog pauses the bots. Turn on **Settings → Show legal moves** to see move markers and previews where available.

Use **Settings → Gameplay speed** to choose **Slow**, **Normal** or **Fast**. Normal is the default. Cards stay visible a little longer than board moves. A purple bar shows when a bot is thinking or a finished trick is about to clear. Changing speed keeps your current game and applies to all bots in this browser.

## Keyboard controls

Press **Tab** to enter a board. Use the **arrow keys** to move between available squares, pits or edges, **Home** or **End** to jump to the first or last choice, and **Enter** or **Space** to play. Press **Tab** again to leave the board. In Chess and Checkers, choose a piece first and then its destination. **Escape** closes a dialog and returns focus to the button that opened it.

## Choose an opponent

Two bots share each difficulty level. Their choices can differ even when they hold the same cards.

| Bot    | Level  | Style      | What to expect                                                                             |
| ------ | ------ | ---------- | ------------------------------------------------------------------------------------------ |
| Pip    | Easy   | Curious    | Bids on a hunch and takes chances at 21.                                                   |
| Sprout | Easy   | Cautious   | Bids conservatively and often stands early in Blackjack.                                   |
| Byte   | Medium | Balanced   | Aims for a hard 17 and doubles on 11 against a weaker upcard.                              |
| Dash   | Medium | Aggressive | Leads high in President and doubles on 9, 10 or 11 in Blackjack.                           |
| Nova   | Hard   | Tactical   | Keeps pairs intact and saves high cards when a lower card can win.                         |
| Ace    | Hard   | Precise    | Adjusts to the dealer’s upcard and knocks more readily in Gin Rummy as the stock runs low. |

If your browser can’t calculate a move in the background, Botcade retries with a shorter search. Stronger bots may play a weaker move during recovery.

The levels are relative to Botcade. In four-player games, the bot you choose is your first rival and the one shown in the Stats filter. The other two seats have their own playing styles.

## Board games

- **Checkers** — Move coral pieces toward the far side. Captures are mandatory. If another jump is available, keep going with that piece. The note below the board shows the last move or required jump.
- **Four in a Row** — Pick a column to drop a disc. Connect four horizontally, vertically or diagonally.
- **Tic-Tac-Toe** — Play X and make a line of three. Try Ace for an opponent that can search to the end of the game.
- **Chess** — Select a white piece to see how many destinations are legal. Check the note below the board for the last move.
- **Reversi** — Trap opposing discs between your own. With hints enabled, hover over or focus a legal square to preview flips. The game passes automatically when a player has no move.
- **Mancala** — In this version of Kalah, each of the six pits on your side starts with four stones. Play the bottom row toward your store on the right. Hover or focus to preview where the last stone lands.
- **Dots & Boxes** — Select a gap between neighboring dots. Completing a box gives you another turn. Stars mark your boxes and hearts mark the bot’s.
- **Fleet Hunt** — Place three ships or shuffle the fleet. Spend one turn on sonar to count ship sections in a 3 × 3 region, including hits. A scan near the edge covers fewer cells. The bot hunts using only revealed information.
- **Dominoes** — Select a playable tile, then choose an end if it fits both. Draw until you can play. If both players pass, the lower pip total wins.

## Card games

### Following a trick

In Euchre, Hearts and Oh Hell, each active player plays one card to a **trick**. Gold outlines the card currently winning it. On your turn, choose **View last trick** to review the lead, the cards and the winner. **Back to current trick** returns to play.

Enable **Settings → Pause after each trick** to keep a finished trick and the updated scores visible. Select **Next trick** or **See hand scores** when ready. Both the setting and the paused trick survive a reload. Expand the last trick in the score panel or choose **Deal next hand**.

### Euchre

Your partner sits opposite you. The **Dealer** label and gold **D** identify the dealer, who rotates each hand. In a five-trick hand, the team that chooses trump must take at least three tricks.

1. **Order up** makes the face-up suit trump. The dealer picks up that card and discards one. **Pass** leaves the choice to the next player.
2. If everyone passes, the dealer turns the card down. Players may call a different suit. The dealer must choose if the others pass again.
3. The jack of trump beats every other card. The jack of the same color ranks second and counts as trump too. For example, with diamonds as trump, the jack of hearts is a diamond for following suit.
4. Taking three or four tricks earns one point. All five earn two, or four if you selected **Go alone** before calling and your partner sat out. Fewer than three gives the defenders two points. First team to ten wins.

### Hearts

Pass three cards left, right, across, then hold on the fourth hand. Each heart costs one point and the queen of spades costs thirteen. Take all 26 penalty points to give 26 to each rival instead. When anyone reaches 100, the lowest score wins.

### Oh Hell

Bid how many tricks you’ll win. The dealer’s bid cannot make the total equal the number of tricks available. Jacks keep their printed suits. The nine hands run from one card up to five and back to one. Score one point per trick and ten extra for an exact bid.

### President

Shed your cards before the other players do. Threes are low and twos are high. Passing sits you out until the pile clears. The last player to put down cards leads again, or the next player with cards leads if that player went out.

Each deal awards 3, 2, 1 and 0 points in finish order. The next deal starts with automatic exchanges based on those positions. The table shows your trade and who leads. Highest total after four deals wins.

### Gin Rummy

Build sets and runs. Select a discard to preview the points left in unmatched cards, called deadwood. Green outlines show scoring groups. Knock at ten or fewer points or go gin at zero. Botcade calculates layoffs automatically. Gin and undercuts earn 25 bonus points. Play to 100.

### Blackjack

You and a bot play five hands against the same dealer, who stands on soft 17. A win earns one point, a natural earns two and a push earns zero. A natural beats a 21 made with more than two cards. Doubling gives you one more card and doubles the points at stake.

### Crazy Eights

Start with seven cards. Match rank or suit, or play an eight to change the suit. Draw one card if blocked. When the deck runs out, earlier discards are reshuffled. Empty your hand first to win.

## Dice and more

- **Five Dice** — Tap dice to hold them between rolls. Choosing a score fills that row for the rest of the 12-round game, even for zero. A straight pays 30 for four consecutive values or 40 for five. Five alike pays 50. Gold marks the latest score.
- **Rock Paper Scissors** — First to three wins. W, L and T show the last nine results from your perspective. Stronger bots look for patterns in completed throws.

## Solo

**Minesweeper** has 71 safe cells on a 9 × 9 field. The first reveal and its neighbors are safe. Right-click or use **Flag** mode to mark a suspected mine. In **Reveal** mode, select an open number to clear its remaining neighbors once the adjacent flag count matches. A misplaced flag can expose a mine.

**FreeCell** and **Solitaire** both use two taps. Select a card or the start of a run, then the destination. Hints highlight legal destinations in green. Build down in alternating colors and move each suit to its foundation from ace to king. **Finish** appears when all remaining cards can go straight to the foundations.

- **FreeCell** gives you four spare cells. Empty cells and columns increase how many ordered cards you can move. Any card can start an empty column.
- **Solitaire** uses draw-one Klondike with unlimited passes and automatic flips. Only a king or a run starting with a king can fill an empty column.

## Saved games

Each game and opponent pairing has a separate save. Solo games each have their own save too. Random deals, racks and fleet layouts are saved before the first move. You can even return to a partially rolled hand of Five Dice.

Changes to favorites, preferences and saved matches appear in other tabs on the same site. If you open the same match twice, the tab where you play continues the game. The other tab returns to the library so it cannot overwrite your move.

**Undo** goes back up to 30 decisions since opening the current match. It works in Checkers, Chess, Four in a Row, Tic-Tac-Toe, Reversi, Mancala, Dots & Boxes, FreeCell and Solitaire. A sequence of forced jumps counts as one decision.

**Restart** starts a new match. Only completed games count toward **Stats**. Choose **Solo** there to see your solo results separately.

Your profile, favorites, settings, saves and results stay in this browser on this site. Changing the host or port opens a different set of saves. Clearing the site’s data removes them. There is no cloud sync.
