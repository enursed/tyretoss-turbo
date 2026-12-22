// One rule for player names, wherever they come from: typed in, loaded from a
// backup, read from the browser or sent by the server. Pure logic, no DOM.
// api/leaderboard.php has the same rule (cleanName()); keep both the same.

export const PLAYER_NAME_MAX = 16;

// Characters nobody can see: format and direction marks (zero width, bidi),
// halves of a cut emoji, private use, blank Hangul/Braille letters. They would
// make two names look alike or turn the text around.
const INVISIBLE = /[\p{Cf}\p{Cs}\p{Co}\u034F\u115F\u1160\u2800\u3164\uFFA0]/gu;
const BLANKS = /[\s\p{Cc}]+/gu; // line breaks and tabs too: a name is one line

// Returns the cleaned name, '' when nothing visible is left.
export function cleanPlayerName(value) {
  if (typeof value !== 'string') return '';
  return value
    .replace(INVISIBLE, '')
    .replace(BLANKS, ' ')
    .trim()
    .slice(0, PLAYER_NAME_MAX)
    .replace(INVISIBLE, '') // the cut may have left half an emoji
    .trim();
}
