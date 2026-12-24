// Each matrix is a sequence of width-sized rows. All scales precede all rows.
export function unpack(buffer, width) {
  if (buffer.byteLength % (width + 4) !== 0) throw new Error('Incomplete int8 checkpoint')
  const rows = buffer.byteLength / (width + 4)
  const scale = new Float32Array(buffer, 0, rows)
  const values = new Int8Array(buffer, rows * 4)
  return Float32Array.from(values, (v, i) => v * scale[Math.floor(i / width)])
}
