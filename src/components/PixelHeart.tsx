/**
 * An 18×18 pixel-art anatomical heart, used for a sprint's lives. It's an original drawing
 * (art/heart-original.svg), squashed to 72% of its height so the heart is about square, then
 * pixelated by taking each cell's most common colour and touched up by hand: blue venae cavae
 * and pulmonary trunk, a pink aortic arch, dark red atria, and a red body lit from the left with
 * a coronary vessel.
 */
const GRID = [
  '...........b......',
  '..ee....bbcccb....',
  '..fe....ccccccc...',
  '..fe...cdccacccc..',
  '..fe...dccaaacceee',
  '..fe...dcaaeeeee..',
  '.gggg..cceeeeeeee.',
  'gggghhhhfeeehhhge.',
  'gggiihhheeehhjjhgg',
  'ggiiihhhekhhhjjhg.',
  '.giiihhhhkhhhjjj..',
  '..iiihhhhkhhhjjj..',
  '..hiihhhhkhhhjjj..',
  '...iihhhhhkhhjjh..',
  '...hhhhhhhkhhjj...',
  '.....hhhhhkhjj....',
  '.......hhhhhj.....',
  '.........hhh......',
];

const PALETTE: Record<string, string> = {
  a: '#8a2131', // back of the heart, under the arch
  b: '#ec8a8d', // aortic branches
  c: '#f0a0a3', // aortic arch
  d: '#fcc9c9', // arch highlight
  e: '#5e86d6', // venae cavae and pulmonary trunk
  f: '#9bbdf0', // blue highlight
  g: '#a92a3a', // atria
  h: '#e2574c', // ventricles
  i: '#f07b69', // lit side
  j: '#c13f3e', // shaded side
  k: '#962634', // coronary vessel
};

const WIDTH = GRID[0]!.length;
const HEIGHT = GRID.length;

/** Each row as runs of one colour, so a heart is a hundred-odd rects rather than 500. */
const RUNS = GRID.flatMap((row, y) => {
  const runs: { x: number; y: number; width: number; fill: string }[] = [];
  for (let x = 0; x < row.length; ) {
    const key = row[x]!;
    let end = x + 1;
    while (end < row.length && row[end] === key) end++;
    const fill = PALETTE[key];
    if (fill) runs.push({ x, y, width: end - x, fill });
    x = end;
  }
  return runs;
});

export function PixelHeart({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} shapeRendering="crispEdges" aria-hidden="true">
      {RUNS.map((run) => (
        <rect key={`${run.x},${run.y}`} x={run.x} y={run.y} width={run.width} height={1} fill={run.fill} />
      ))}
    </svg>
  );
}
