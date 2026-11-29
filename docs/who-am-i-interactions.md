# Who am I interactions

Animals, insects, dinosaurs, Teeniepings, Punirunes and countries use the same picture gestures in both themes.

Countries use four clues in order: outline, relative size, capital city and flag. The size tile starts with the Netherlands. Tapping it cycles through Ireland, Taiwan and back to the Netherlands. The selected reference carries over to the next country. Solo answer buttons show country names. Learn mode highlights the country on an illustrated map of its continent above the four clue cards.

In one-player and two-player games, one clue fills the card. The existing bottom-row arrows move to the previous or next clue; there is no timed reveal. Clue captions and answer names remain, without round counters, clue counters or helper text.

- One player starts on the first clue, with three picture choices underneath. A correct choice advances the round. The next arrow is disabled on the final clue until the player answers; wrong choices retain the current clue and follow the existing mistake rules.
- Two players see the answer first, then each clue, then the answer again. The next arrow on the closing answer starts the next round or finishes the game. The previous arrow can revisit the last clue. Generic ability/appearance artwork is used during guessing where the collection provides it.
- Learn mode retains its picture grid, alphabet navigation and picture toggles. Teenieping play clues stay in theme, prop, magic, looks order; dinosaur abilities come last.

| Target                                         | Single click / tap                      | Double click                          |
| ---------------------------------------------- | --------------------------------------- | ------------------------------------- |
| Learning portrait with a real picture          | Switch cartoon / real picture           | Enlarge / restore the current picture |
| Learning portrait without an alternate picture | No change                               | Enlarge / restore                     |
| Learning ability clue                          | Switch creature / generic mascot        | Enlarge / restore the current clue    |
| Country size clue                              | Switch reference country                | Enlarge / restore the same comparison |
| Other clue cards                               | No change                               | Enlarge / restore                     |
| Two-player opening/closing portrait            | No change                               | Enlarge / restore the answer picture  |
| Answer choices and navigation controls         | Select the answer or perform the action | No separate double-click action       |

Enter or Space activates a picture's single-click action; on pictures without that action it toggles enlargement. Z toggles enlargement and Escape restores normal size. Single pointer actions wait briefly to distinguish a double-click. Pending actions are cancelled on navigation and unmount. Enlarging never changes the selected picture or reveals a hidden answer.

Picture gestures are centralized in `usePictureGestures.ts`; all portraits use `PicturePortrait.tsx`. Fact cards retain their shared in-grid enlargement, while portraits grow within the page.
