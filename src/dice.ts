// Platform-independent demonstrator. Full RayNeo motion/physics port is a later step.
export function rollDie(sides: number, nextUint32 = () => crypto.getRandomValues(new Uint32Array(1))[0]): number {
  if (!Number.isInteger(sides) || sides < 2 || sides > 100) throw new RangeError('sides must be an integer from 2 to 100')
  const limit = Math.floor(2 ** 32 / sides) * sides
  let n: number
  do { n = nextUint32() } while (n >= limit)
  return n % sides + 1
}
