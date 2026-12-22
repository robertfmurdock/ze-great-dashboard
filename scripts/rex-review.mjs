import { readFileSync } from 'node:fs'
import { stdin, stdout } from 'node:process'

export function fitPair(images, { columns, rows, cellWidth, cellHeight }) {
  const scale = Math.min(
    2,
    ...images.flatMap(({ width, height }) => [
      (columns * cellWidth) / width,
      (rows * cellHeight) / height,
    ]),
  )
  return images.map(({ width, height }) => ({
    columns: Math.max(1, Math.round((width * scale) / cellWidth)),
    rows: Math.max(1, Math.round((height * scale) / cellHeight)),
  }))
}

function screenshot(label, path) {
  const png = readFileSync(path)
  if (png.length < 24 || png.toString('hex', 0, 8) !== '89504e470d0a1a0a') {
    throw Error(`Expected a PNG screenshot at ${path}`)
  }
  return {
    label: label.replace(/\p{Cc}/gu, ' '),
    width: png.readUInt32BE(16),
    height: png.readUInt32BE(20),
    data: png.toString('base64'),
  }
}

function draw(data, { columns, rows }) {
  // Kitty accepts at most 4096 base64 characters per chunk.
  const placement = `a=T,t=d,f=100,q=2,C=1,c=${columns},r=${rows},`
  for (let i = 0; i < data.length; i += 4096) {
    const more = i + 4096 < data.length ? 1 : 0
    const chunk = data.slice(i, i + 4096)
    stdout.write(`\x1b_G${i === 0 ? placement : ''}m=${more};${chunk}\x1b\\`)
  }
}

function review(pairs) {
  let index = 0
  let cellWidth = 8
  let cellHeight = 16
  function render() {
    stdout.write('\x1b_Ga=d,d=A,q=2\x1b\\\x1b[2J\x1b[H')
    const columns = Math.floor((stdout.columns - 4) / 2)
    const rows = stdout.rows - 4
    if (columns < 18 || rows < 2) {
      stdout.write('Enlarge pane or q')
      return
    }
    stdout.write(`${index + 1}/${pairs.length}   ← → switch   1–9 jump   q close`)
    const pair = pairs[index]
    const sizes = fitPair(pair, { columns, rows, cellWidth, cellHeight })
    pair.forEach(({ label, data }, side) => {
      const x = 2 + side * (columns + 2)
      stdout.write(`\x1b[3;${x}H${label.slice(0, columns)}\x1b[4;${x}H`)
      draw(data, sizes[side])
    })
  }
  function resize() {
    stdout.write('\x1b[16t')
    render()
  }
  stdin.setRawMode(true)
  stdout.write('\x1b[?1049h\x1b[?25l')
  process.on('exit', () => {
    stdin.setRawMode(false)
    stdout.write('\x1b[?25h\x1b[?1049l')
  })
  stdout.on('resize', resize)
  stdin.on('data', (bytes) => {
    const key = bytes.toString()
    const cell = key.startsWith('\x1b[6;') && key.slice(4).match(/^([1-9]\d*);([1-9]\d*)t$/)
    if (cell) {
      cellHeight = Number(cell[1])
      cellWidth = Number(cell[2])
    } else if (key === 'q' || key === '\x03') {
      stdin.pause()
      return
    } else if (key === '\x1b[D') index = (index + pairs.length - 1) % pairs.length
    else if (key === '\x1b[C') index = (index + 1) % pairs.length
    else if (/^[1-9]$/.test(key) && Number(key) <= pairs.length) index = Number(key) - 1
    else return
    render()
  })
  resize()
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  if (!stdin.isTTY || !stdout.isTTY || !args.length || args.length % 4) {
    console.error(
      'In Rex use node scripts/rex-review.mjs Before old.png After new.png [label file label file ...]',
    )
    process.exitCode = 1
  } else {
    const pairs = []
    for (let i = 0; i < args.length; i += 4) {
      pairs.push([screenshot(args[i], args[i + 1]), screenshot(args[i + 2], args[i + 3])])
    }
    review(pairs)
  }
}
