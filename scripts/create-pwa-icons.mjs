import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'

function crc32(buffer) {
  let crc = 0xffffffff
  for (const value of buffer) {
    crc ^= value
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1))
  }
  return (crc ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const typeBuffer = Buffer.from(type)
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])))
  return Buffer.concat([length, typeBuffer, data, crc])
}

function createIcon(size) {
  const pixels = Buffer.alloc((size * 4 + 1) * size)
  for (let y = 0; y < size; y += 1) {
    pixels[y * (size * 4 + 1)] = 0
    for (let x = 0; x < size; x += 1) {
      const offset = y * (size * 4 + 1) + 1 + x * 4
      const blend = (x + y) / (size * 2)
      pixels[offset] = Math.round(8 + blend * 11)
      pixels[offset + 1] = Math.round(25 + blend * 30)
      pixels[offset + 2] = Math.round(27 + blend * 36)
      pixels[offset + 3] = 255
      const center = size / 2
      const distance = Math.hypot(x - center, y - center)
      const horizontal = Math.abs(y - center) < size * 0.035 || Math.abs(y - (center - size * 0.14)) < size * 0.035 || Math.abs(y - (center + size * 0.14)) < size * 0.035
      if (distance < size * 0.31 && horizontal) {
        pixels[offset] = 171
        pixels[offset + 1] = 255
        pixels[offset + 2] = 224
      }
    }
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header[8] = 8
  header[9] = 6
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', deflateSync(pixels)), chunk('IEND', Buffer.alloc(0))])
}

mkdirSync('public/icons', { recursive: true })
for (const size of [192, 512]) writeFileSync(`public/icons/icon-${size}.png`, createIcon(size))
