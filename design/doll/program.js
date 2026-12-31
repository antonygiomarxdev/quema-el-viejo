/* The program of the night: what happens at each second around midnight. It draws nothing, so the 3D, the words on the
   page and the tests all read the same times. With the same gunpowder it is the same on every phone.
   All the times are in seconds, and 0 is midnight, when he bursts. To change the rhythm, change the numbers here */

/* The fuse is lit and nobody adds anything else, so every phone gets the whole list before the show */
export const FUSE = -120;
/* Night falls, and the countdown takes over the sky */
export const SHOW = -60;
/* Everybody's gunpowder goes off in between, no matter how much there is, and he grows with each one */
export const POWDER_FROM = -56;
export const POWDER_TO = -12;
/* The big numbers. The last two are not shown: everything goes dark, and people say them out loud */
export const COUNT = -10;
export const SILENCE = -2;
/* After the blast, the wishes light up one by one until they form the new year, and then comes dawn */
export const WISHES = 8;
export const WISHES_TIME = 24;
export const YEAR = 6;
export const DAWN = 5;

/* The least time a gunpowder lasts, to read who it is from, and the time to read a wish */
const NAME = 2.2;
const WISH = 3.4;
/* When there are too many for one by one, they go in this many groups */
const VOLLEYS = 12;
const WISH_GROUPS = 7;

/* The positions of `list` in `groups` groups of about the same size, one after the other */
const share = (list, groups) =>
  Array.from({ length: groups }, (_, k) =>
    list.slice(Math.round((k * list.length) / groups), Math.round(((k + 1) * list.length) / groups)),
  );

/* `gifts` is the gunpowder in the order it was added: [{ type }]. `powder` is POWDER, for the weight and the length of
   each one. `wishes` is how many people left a wish: that is known before midnight, though not what they say.
   Returns
     turns    the gunpowder, from the smallest to the biggest, ending right before the count: [{ at, long, gifts }],
              where `gifts` are positions in the list
     wishes   the same for the wishes: [{ at, long, wishes }], in the order they were left
     year, dawn and end   when the new year is formed, when day breaks and when only the ashes are left */
export function programOf(gifts, powder, wishes = 0) {
  const known = (i) => powder[gifts[i].type] ?? Object.values(powder)[0],
    order = gifts.map((_, i) => i).sort((a, b) => known(a).weight - known(b).weight || a - b),
    lasts = (i) => Math.max(known(i).long + 0.4, NAME),
    alone = order.reduce((sum, i) => sum + lasts(i), 0),
    room = POWDER_TO - POWDER_FROM;
  /** @type {{ at: number, long: number, gifts: number[] }[]} */
  let turns;
  if (alone <= room) {
    let at = POWDER_TO - alone;
    turns = order.map((i) => {
      const turn = { at, long: lasts(i), gifts: [i] };
      at += turn.long;
      return turn;
    });
  } else {
    const n = Math.min(VOLLEYS, order.length),
      long = room / n;
    turns = share(order, n).map((some, k) => ({ at: POWDER_FROM + k * long, long, gifts: some }));
  }
  const groups = Math.min(WISH_GROUPS, wishes),
    long = Math.min(WISH, WISHES_TIME / (groups || 1)),
    all = Array.from({ length: wishes }, (_, i) => i),
    /** @type {{ at: number, long: number, wishes: number[] }[]} */
    read = share(all, groups).map((some, k) => ({ at: WISHES + k * long, long, wishes: some })),
    year = WISHES + groups * long;
  return { turns, wishes: read, year, dawn: year + YEAR, end: year + YEAR + DAWN };
}

/* The turn that is on at that second, or undefined. `turns` is either list of the program */
export const turnAt = (turns, second) => turns.findLast(({ at, long }) => second >= at && second < at + long);
