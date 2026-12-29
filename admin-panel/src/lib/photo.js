const LONGEST_SIDE = 1600

/** Makes a phone photo small enough to send, and returns it as base64 text. */
export async function smallPhoto(file) {
  let picture
  try {
    picture = await createImageBitmap(file)
  } catch {
    throw new Error('This picture cannot be opened. Choose a JPG or PNG picture, or a screenshot.')
  }
  const scale = Math.min(1, LONGEST_SIDE / Math.max(picture.width, picture.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(picture.width * scale)
  canvas.height = Math.round(picture.height * scale)
  const context = canvas.getContext('2d')
  context.fillStyle = '#fff' // see-through screenshots would turn black
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(picture, 0, 0, canvas.width, canvas.height)
  picture.close()
  return canvas.toDataURL('image/jpeg', 0.8).split(',')[1]
}
