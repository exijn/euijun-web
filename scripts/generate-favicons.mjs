import { readFile, writeFile } from 'node:fs/promises'
import { URL } from 'node:url'
import sharp from 'sharp'

const source = await readFile(new URL('../public/favicon.svg', import.meta.url))
const png = async (size, name) => {
  const output = await sharp(source).resize(size, size).png().toBuffer()
  await writeFile(new URL(`../public/${name}`, import.meta.url), output)
  return output
}

const small = await png(16, 'favicon-16x16.png')
const large = await png(32, 'favicon-32x32.png')
await png(180, 'apple-touch-icon.png')

// ICO entries can contain PNG payloads; the two sizes share one source artwork.
const header = Buffer.alloc(6)
header.writeUInt16LE(2, 4)
const entry = (size, data, offset) => {
  const value = Buffer.alloc(16)
  value.writeUInt8(size, 0)
  value.writeUInt8(size, 1)
  value.writeUInt16LE(1, 4)
  value.writeUInt16LE(32, 6)
  value.writeUInt32LE(data.length, 8)
  value.writeUInt32LE(offset, 12)
  return value
}
await writeFile(new URL('../public/favicon.ico', import.meta.url), Buffer.concat([
  header, entry(16, small, 38), entry(32, large, 38 + small.length), small, large,
]))
