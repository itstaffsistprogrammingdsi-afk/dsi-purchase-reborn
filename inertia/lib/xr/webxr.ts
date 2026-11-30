import type { MeasureAxis } from '~/lib/measure-core'
import { distance3dM } from '~/lib/measure-core/geometry'

export type WebXrSupport = {
  supported: boolean
  reason: string
}

export type ArValues = Partial<Record<MeasureAxis, number>>

export type ArStatus = {
  message: string
  hit: boolean
  trackingQuality: 'good' | 'searching'
}

export type ArController = {
  setAxis: (axis: MeasureAxis) => void
  capture: () => 'A' | 'B' | false
  end: () => Promise<void>
}

export type ArHandlers = {
  overlayRoot: HTMLElement
  onReady: (controller: ArController) => void
  onStatus: (status: ArStatus) => void
  onMeasured: (
    axis: MeasureAxis,
    mm: number,
    values: ArValues,
    nextAxis: MeasureAxis | null
  ) => void
  onEnd: () => void
  onError: (message: string) => void
}

type Vec3 = { x: number; y: number; z: number }

type XrSystemLike = {
  isSessionSupported: (mode: string) => Promise<boolean>
  requestSession: (mode: string, init: Record<string, unknown>) => Promise<any>
}

function xrSystem(): XrSystemLike | null {
  return (navigator as Navigator & { xr?: XrSystemLike }).xr ?? null
}

export async function getWebXrSupport(): Promise<WebXrSupport> {
  const xr = xrSystem()
  if (!xr) {
    return {
      supported: false,
      reason: 'Browser ini belum mendukung WebXR. Gunakan mode referensi.',
    }
  }
  try {
    const supported = await xr.isSessionSupported('immersive-ar')
    return supported
      ? { supported: true, reason: 'WebXR AR siap digunakan.' }
      : {
          supported: false,
          reason:
            'Sesi AR belum didukung. WebXR butuh Chrome Android dengan ARCore aktif; di perangkat lain gunakan mode referensi.',
        }
  } catch {
    return { supported: false, reason: 'Pemeriksaan WebXR gagal. Gunakan mode referensi.' }
  }
}

function toVec(position: { x: number; y: number; z: number }): Vec3 {
  return { x: position.x, y: position.y, z: position.z }
}

function crossVertices(center: Vec3, size = 0.012) {
  return [
    center.x - size,
    center.y,
    center.z,
    center.x + size,
    center.y,
    center.z,
    center.x,
    center.y - size,
    center.z,
    center.x,
    center.y + size,
    center.z,
    center.x,
    center.y,
    center.z - size,
    center.x,
    center.y,
    center.z + size,
  ]
}

function createProgram(gl: WebGLRenderingContext) {
  const vertexSource = `
    attribute vec3 a_position;
    uniform mat4 u_projection;
    uniform mat4 u_view;
    void main() {
      gl_Position = u_projection * u_view * vec4(a_position, 1.0);
    }
  `
  const fragmentSource = `
    precision mediump float;
    uniform vec4 u_color;
    void main() {
      gl_FragColor = u_color;
    }
  `
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    return shader
  }
  const program = gl.createProgram()!
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexSource))
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource))
  gl.linkProgram(program)
  return program
}

export async function startArMeasurement(handlers: ArHandlers): Promise<void> {
  const xr = xrSystem()
  if (!xr) {
    handlers.onError('Browser ini belum mendukung WebXR.')
    return
  }

  let session: any
  try {
    session = await xr.requestSession('immersive-ar', {
      requiredFeatures: ['hit-test', 'dom-overlay'],
      optionalFeatures: ['local-floor', 'light-estimation'],
      domOverlay: { root: handlers.overlayRoot },
    })
  } catch {
    handlers.onError(
      'Sesi AR gagal dimulai. Pastikan memakai HTTPS, Chrome Android, ARCore aktif, dan izin kamera diberikan.'
    )
    return
  }

  const canvas = document.createElement('canvas')
  canvas.style.cssText =
    'position:fixed;inset:0;width:100%;height:100%;z-index:2147482000;pointer-events:none;background:transparent'
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight
  document.body.appendChild(canvas)

  let ended = false
  let rafId = 0
  let hitTestSource: any = null
  let localSpace: any = null
  let activeAxis: MeasureAxis = 'length'
  let currentHit: Vec3 | null = null
  let pendingA: Vec3 | null = null
  let endNotified = false
  const values: ArValues = {}
  const segments: Partial<Record<MeasureAxis, [Vec3, Vec3]>> = {}
  let lastStatus = ''

  const notifyEnd = () => {
    if (endNotified) return
    endNotified = true
    handlers.onEnd()
  }

  const cleanup = () => {
    if (ended) return
    ended = true
    if (rafId) session.cancelAnimationFrame?.(rafId)
    hitTestSource?.cancel?.()
    canvas.remove()
    notifyEnd()
  }

  const end = async () => {
    if (ended) return
    cleanup()
    await session.end().catch(() => undefined)
  }

  session.addEventListener('end', cleanup)

  try {
    const gl = canvas.getContext('webgl', {
      xrCompatible: true,
      alpha: true,
      antialias: true,
    }) as WebGLRenderingContext | null
    if (!gl) throw new Error('WebGL tidak tersedia.')
    await (gl as any).makeXRCompatible?.()
    const layer = new (window as any).XRWebGLLayer(session, gl)
    session.updateRenderState({ baseLayer: layer })

    const viewerSpace = await session.requestReferenceSpace('viewer')
    localSpace = await session.requestReferenceSpace('local')
    hitTestSource = await session.requestHitTestSource({ space: viewerSpace })

    const program = createProgram(gl)
    const positionLocation = gl.getAttribLocation(program, 'a_position')
    const projectionLocation = gl.getUniformLocation(program, 'u_projection')
    const viewLocation = gl.getUniformLocation(program, 'u_view')
    const colorLocation = gl.getUniformLocation(program, 'u_color')
    const buffer = gl.createBuffer()
    gl.enable(gl.DEPTH_TEST)

    const draw = (
      vertices: number[],
      color: [number, number, number, number],
      projection: Float32Array,
      view: Float32Array
    ) => {
      if (!vertices.length) return
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.DYNAMIC_DRAW)
      gl.enableVertexAttribArray(positionLocation)
      gl.vertexAttribPointer(positionLocation, 3, gl.FLOAT, false, 0, 0)
      gl.uniformMatrix4fv(projectionLocation, false, projection)
      gl.uniformMatrix4fv(viewLocation, false, view)
      gl.uniform4fv(colorLocation, color)
      gl.drawArrays(gl.LINES, 0, vertices.length / 3)
    }

    const controller: ArController = {
      setAxis(axis) {
        activeAxis = axis
        pendingA = null
      },
      capture() {
        if (!currentHit) return false
        if (!pendingA) {
          pendingA = currentHit
          return 'A'
        }
        const distance = distance3dM(pendingA, currentHit) * 1000
        if (!Number.isFinite(distance) || distance < 5) {
          pendingA = null
          return 'A'
        }
        const measuredAxis = activeAxis
        const mm = Number(distance.toFixed(1))
        values[measuredAxis] = mm
        segments[measuredAxis] = [pendingA, currentHit]
        pendingA = null
        const next = (['length', 'width', 'height'] as MeasureAxis[]).find(
          (axis) => values[axis] === undefined
        )
        if (next) activeAxis = next
        handlers.onMeasured(measuredAxis, mm, { ...values }, next ?? null)
        return 'B'
      },
      end,
    }

    const frame = (_time: number, xrFrame: any) => {
      if (ended) return
      const viewerPose = xrFrame.getViewerPose(localSpace)
      const results = xrFrame.getHitTestResults(hitTestSource)
      const hitPose = results.length ? results[0].getPose(localSpace) : null
      currentHit = hitPose ? toVec(hitPose.transform.position) : null

      if (viewerPose) {
        const baseLayer = session.renderState.baseLayer
        gl.bindFramebuffer(gl.FRAMEBUFFER, baseLayer.framebuffer)
        gl.clearColor(0, 0, 0, 0)
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)

        for (const view of viewerPose.views) {
          const viewport = baseLayer.getViewport(view)
          gl.viewport(viewport.x, viewport.y, viewport.width, viewport.height)
          const projection = view.projectionMatrix
          const viewMatrix = view.transform.inverse.matrix

          if (currentHit) {
            draw(crossVertices(currentHit, 0.02), [0.29, 0.87, 0.5, 1], projection, viewMatrix)
          }

          for (const axis of ['length', 'width', 'height'] as MeasureAxis[]) {
            const segment = segments[axis]
            if (!segment) continue
            const color: [number, number, number, number] =
              axis === 'length'
                ? [0.58, 0.2, 0.93, 1]
                : axis === 'width'
                  ? [0.97, 0.45, 0.09, 1]
                  : [0.15, 0.39, 0.92, 1]
            draw(
              [segment[0].x, segment[0].y, segment[0].z, segment[1].x, segment[1].y, segment[1].z],
              color,
              projection,
              viewMatrix
            )
            draw(crossVertices(segment[0], 0.016), color, projection, viewMatrix)
            draw(crossVertices(segment[1], 0.016), color, projection, viewMatrix)
          }

          if (pendingA && currentHit) {
            draw(
              [pendingA.x, pendingA.y, pendingA.z, currentHit.x, currentHit.y, currentHit.z],
              [1, 1, 1, 0.8],
              projection,
              viewMatrix
            )
            draw(crossVertices(pendingA, 0.018), [1, 1, 1, 1], projection, viewMatrix)
          }
        }
      }

      const message = currentHit ? 'Permukaan terdeteksi' : 'Arahkan kamera ke permukaan'
      if (message !== lastStatus) {
        lastStatus = message
        handlers.onStatus({
          message,
          hit: Boolean(currentHit),
          trackingQuality: currentHit ? 'good' : 'searching',
        })
      }
      rafId = session.requestAnimationFrame(frame)
    }

    rafId = session.requestAnimationFrame(frame)
    handlers.onReady(controller)
  } catch (error) {
    cleanup()
    await session.end().catch(() => undefined)
    handlers.onError(
      error instanceof Error
        ? `AR gagal disiapkan: ${error.message}`
        : 'AR gagal disiapkan di perangkat ini.'
    )
  }
}
