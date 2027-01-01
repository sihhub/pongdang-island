// 단위는 칸과 초. 아이템 확률의 남은 부분은 빈 상자.
export const W = 15, H = 13, N = W * H;
export const T = {
  tick: 60, snapshot: 20, maxPlayers: 6, dropAfter: 25,
  seconds: 120, flood: 90, ring: 4.8, warning: 2.5,
  speed: 4.55, boost: .63, corner: .68, hit: .435, touch: .73,
  fuse: 2.6, jetStep: .05, wet: .38, gap: .16, kickSpeed: 10, kickReach: .12, swell: .52,
  bubble: 5, drift: .68, safe: 1, toss: 6, flight: .44, cursor: 6, tossRange: 1,
  base: { count: 1, range: 1, speed: 1, pin: 0, kick: 0 },
  max: { count: 5, range: 6, speed: 5, pin: 1, kick: 1 },
  chance: { count: .22, range: .25, speed: .18, pin: .045, kick: .05 },
  drop: .5,
  bot: { delay: .11, jitter: .15, grace: 15, mistake: .095, aim: .69,
    start: .52, openingJitter: .55, gap: .88, gapJitter: .65, hesitate: .55,
    margin: .24, chase: .92, lookAhead: .12, escapeMargin: .4,
    pathTimeout: 1.7, avoidFlood: 4, tideMargin: 1.15, pinDelay: .33,
    driftDelay: .55, tossRetry: 1, pursuit: 5,
    lootScore: 14, boxScore: 6, extraBox: .9, trapScore: 25, opponentScore: 10,
    distanceCost: 1.55, stepCost: 1.14, tideScore: 1.45, noise: 1.1 },
};
export const names = ['모찌','삐오','집게','초록','빙수','귤이'];
export const items = {count:'풍선',range:'물줄기',speed:'빠르기',pin:'바늘',kick:'발차기'};
