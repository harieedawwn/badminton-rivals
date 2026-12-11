// Pure scoring + serve rules (singles, rally point, one game = the match). Unit-tested.
import { COURT, MATCH } from '../config.js';

export function capFor(winPoints) { return winPoints >= 21 ? 30 : 15; }

export function createScore(winPoints = MATCH.winPoints, firstServer = 0) {
  return { winPoints, cap: capFor(winPoints), score: [0, 0], server: firstServer, over: false, winner: -1 };
}

export function isWon(s, side) {
  const a = s.score[side], b = s.score[1 - side];
  return a >= s.cap || (a >= s.winPoints && a - b >= 2);
}

// Would winning the next rally end the match for `side`?
export function atGamePoint(s, side) {
  const a = s.score[side] + 1, b = s.score[1 - side];
  return a >= s.cap || (a >= s.winPoints && a - b >= 2);
}

// Award a rally. Returns event names: 'switchServe', 'matchPoint', 'gameOver'.
export function pointTo(s, side) {
  if (s.over) return [];
  const ev = [];
  s.score[side]++;
  if (isWon(s, side)) { s.over = true; s.winner = side; ev.push('gameOver'); return ev; }
  if (s.server !== side) { s.server = side; ev.push('switchServe'); }
  // one game = the match, so a game point is always `Điểm trận`
  if (atGamePoint(s, s.server)) ev.push('matchPoint');
  return ev;
}

// +1 = server's right court. Near player faces −Z so their right is +X; far player's right is −X.
export function serveCourtSign(s) {
  const right = s.score[s.server] % 2 === 0;
  const nearRightSign = right ? 1 : -1;
  return s.server === 0 ? nearRightSign : -nearRightSign;   // x sign of the server's court
}

// Valid singles serve landing: diagonal court, beyond the short service line, inside singles lines/baseline.
export function serveIn(land, serverSide, serverXSign) {
  const [x, z] = land;
  const recvZ = serverSide === 0 ? -z : z;               // depth into receiver half (positive)
  if (recvZ < COURT.shortService || recvZ > COURT.halfLen + 0.02) return false;
  if (Math.abs(x) > COURT.singlesHalfWidth + 0.02) return false;
  return x * serverXSign <= 0.02;                        // opposite side of the centre line (diagonal)
}
