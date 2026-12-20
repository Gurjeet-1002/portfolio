// Turns a font file into the JSON format that Three.js uses for 3D text.
// Usage: node scripts/make-typeface.mjs <font.woff> <out.json>
// Based on the conversion in three/examples/jsm/loaders/TTFLoader.js.
import { readFileSync, writeFileSync } from 'node:fs'
import opentype from 'opentype.js'

const [input, output] = process.argv.slice(2)
const buf = readFileSync(input)
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength))
const round = Math.round
const scale = 100000 / ((font.unitsPerEm || 2048) * 72)
const glyphs = {}

// Printable ASCII is all we need for names and words.
for (let code = 32; code < 127; code++) {
  const glyph = font.charToGlyph(String.fromCharCode(code))
  if (!glyph) continue
  const token = {
    ha: round(glyph.advanceWidth * scale),
    x_min: round((glyph.xMin ?? 0) * scale),
    x_max: round((glyph.xMax ?? 0) * scale),
    o: '',
  }
  for (const c of glyph.path.commands) {
    token.o += (c.type === 'C' ? 'b' : c.type.toLowerCase()) + ' '
    if (c.x !== undefined) token.o += round(c.x * scale) + ' ' + round(c.y * scale) + ' '
    if (c.x1 !== undefined) token.o += round(c.x1 * scale) + ' ' + round(c.y1 * scale) + ' '
    if (c.x2 !== undefined) token.o += round(c.x2 * scale) + ' ' + round(c.y2 * scale) + ' '
  }
  glyphs[String.fromCharCode(code)] = token
}

writeFileSync(
  output,
  JSON.stringify({
    glyphs,
    familyName: font.getEnglishName('fullName'),
    ascender: round(font.ascender * scale),
    descender: round(font.descender * scale),
    underlinePosition: font.tables.post.underlinePosition,
    underlineThickness: font.tables.post.underlineThickness,
    boundingBox: {
      xMin: font.tables.head.xMin,
      xMax: font.tables.head.xMax,
      yMin: font.tables.head.yMin,
      yMax: font.tables.head.yMax,
    },
    resolution: 1000,
  }),
)
console.log('wrote', output, Object.keys(glyphs).length, 'glyphs')
