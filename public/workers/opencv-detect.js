/* OpenCV.js reference detector. Runs off the main thread so the camera UI
   stays responsive. Input is a downscaled RGBA ImageData buffer. */
let cvReady = null

function loadOpenCv() {
  if (cvReady) return cvReady
  cvReady = new Promise((resolve, reject) => {
    try {
      importScripts('/vendor/opencv.js')
      const instance = self.cv
      if (!instance) {
        reject(new Error('OpenCV.js tidak termuat'))
        return
      }
      if (instance.Mat) {
        resolve(true)
        return
      }
      const previous = instance.onRuntimeInitialized
      instance.onRuntimeInitialized = () => {
        if (typeof previous === 'function') previous()
        resolve(true)
      }
      const poll = setInterval(() => {
        if (instance.Mat) {
          clearInterval(poll)
          resolve(true)
        }
      }, 100)
      setTimeout(() => reject(new Error('OpenCV.js timeout')), 40000)
    } catch (error) {
      reject(error)
    }
  })
  return cvReady
}

function orderCorners(points) {
  const sum = (point) => point.x + point.y
  const diff = (point) => point.y - point.x
  const sortedBySum = [...points].sort((a, b) => sum(a) - sum(b))
  const topLeft = sortedBySum[0]
  const bottomRight = sortedBySum[sortedBySum.length - 1]
  const remaining = points.filter((point) => point !== topLeft && point !== bottomRight)
  const topRight = remaining.sort((a, b) => diff(a) - diff(b))[0]
  const bottomLeft = remaining.find((point) => point !== topRight)
  return [topLeft, topRight, bottomRight, bottomLeft]
}

function sideLength(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function ratioScore(corners, expectedRatio) {
  const [tl, tr, br, bl] = corners
  const horizontal = (sideLength(tl, tr) + sideLength(bl, br)) / 2
  const vertical = (sideLength(tl, bl) + sideLength(tr, br)) / 2
  if (horizontal < 1 || vertical < 1) return null
  const ratio = horizontal / vertical
  const normalError = Math.abs(ratio - expectedRatio) / expectedRatio
  const swappedError = Math.abs(ratio - 1 / expectedRatio) * expectedRatio
  return {
    ratio,
    error: Math.min(normalError, swappedError),
    orientation: normalError <= swappedError ? 'normal' : 'swapped',
  }
}

function detect(cv, message) {
  const { buffer, width, height, expectedRatio, scale } = message
  const imageData = new ImageData(new Uint8ClampedArray(buffer), width, height)
  const source = cv.matFromImageData(imageData)
  const gray = new cv.Mat()
  const blurred = new cv.Mat()
  const edges = new cv.Mat()
  const kernel = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(3, 3))
  let best = null

  try {
    cv.cvtColor(source, gray, cv.COLOR_RGBA2GRAY)
    cv.GaussianBlur(gray, blurred, new cv.Size(5, 5), 0)

    // Two threshold levels help with white cards on light tables.
    for (const [low, high] of [
      [40, 120],
      [70, 180],
    ]) {
      cv.Canny(blurred, edges, low, high)
      cv.dilate(edges, edges, kernel)
      const contours = new cv.MatVector()
      const hierarchy = new cv.Mat()
      try {
        cv.findContours(edges, contours, hierarchy, cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE)
        const imageArea = width * height

        for (let index = 0; index < contours.size(); index += 1) {
          const contour = contours.get(index)
          const approx = new cv.Mat()
          try {
            const perimeter = cv.arcLength(contour, true)
            cv.approxPolyDP(contour, approx, 0.02 * perimeter, true)
            if (approx.rows !== 4 || !cv.isContourConvex(approx)) continue
            const points = []
            for (let pointIndex = 0; pointIndex < 4; pointIndex += 1) {
              points.push({
                x: approx.data32S[pointIndex * 2],
                y: approx.data32S[pointIndex * 2 + 1],
              })
            }
            const ordered = orderCorners(points)
            const area = Math.abs(cv.contourArea(approx))
            const areaRatio = area / imageArea
            if (areaRatio < 0.025) continue
            const ratio = ratioScore(ordered, expectedRatio)
            if (!ratio || ratio.error > 0.28) continue
            const score = ratio.error * 2 + (1 - Math.min(1, areaRatio)) * 0.55
            if (!best || score < best.score) {
              best = {
                corners: ordered.map((point) => ({
                  x: Number((point.x * scale).toFixed(1)),
                  y: Number((point.y * scale).toFixed(1)),
                })),
                ratio: Number(ratio.ratio.toFixed(4)),
                orientation: ratio.orientation,
                ratioError: Number((ratio.error * 100).toFixed(2)),
                areaRatio: Number((areaRatio * 100).toFixed(1)),
                confidence: Number(Math.max(0, 1 - ratio.error * 2).toFixed(2)),
                score,
              }
            }
          } finally {
            approx.delete()
            contour.delete()
          }
        }
      } finally {
        contours.delete()
        hierarchy.delete()
      }
    }
  } finally {
    source.delete()
    gray.delete()
    blurred.delete()
    edges.delete()
    kernel.delete()
  }

  return best
}

self.onmessage = async (event) => {
  const message = event.data
  if (!message || message.type !== 'detect') return
  try {
    await loadOpenCv()
    const cv = self.cv
    const result = detect(cv, message)
    if (!result) {
      self.postMessage({
        id: message.id,
        ok: false,
        error:
          'Bentuk referensi tidak terdeteksi. Pastikan seluruh referensi terlihat dan kontras.',
      })
      return
    }
    self.postMessage({ id: message.id, ok: true, ...result })
  } catch (error) {
    self.postMessage({
      id: message.id,
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    })
  }
}
