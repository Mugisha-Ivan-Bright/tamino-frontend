import * as faceapi from '@vladmandic/face-api'
import type { Challenge } from './LivenessChallenge'
import { sleep } from './utils'

const MATCH_THRESHOLD = 0.45
const MIN_QUALITY = 0.65
const MIN_LIVENESS = 0.80
const ENROLL_FRAMES = 15
const AUTH_FRAMES = 8
const EAR_BLINK_THRESHOLD = 0.22
const YAW_TURN_THRESHOLD = 25
const SMILE_THRESHOLD = 0.65

export { MATCH_THRESHOLD, MIN_QUALITY, MIN_LIVENESS, ENROLL_FRAMES, AUTH_FRAMES }

export interface FaceQuality {
  score: number
  brightness: number
  sharpness: number
  faceSize: number
  isCentered: boolean
  isFrontal: boolean
  feedback: string
}

export interface ScanFrame {
  descriptor: Float32Array
  quality: FaceQuality
  timestamp: number
}

export type ScannerStatus =
  | 'idle'
  | 'loading-models'
  | 'starting-camera'
  | 'waiting-for-face'
  | 'quality-check'
  | 'liveness-challenge'
  | 'capturing'
  | 'processing'
  | 'complete'
  | 'error'

export interface ScannerState {
  status: ScannerStatus
  quality: FaceQuality | null
  challenge: Challenge | null
  framesCollected: number
  framesNeeded: number
  errorMessage: string | null
  livenessScore: number
}

type FaceDetectionResult = NonNullable<
  Awaited<
    ReturnType<ReturnType<ReturnType<ReturnType<typeof faceapi.detectSingleFace>['withFaceLandmarks']>['withFaceDescriptor']>['withFaceExpressions']>
  >
>

export class FaceScanner {
  private video: HTMLVideoElement
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private stream: MediaStream | null = null
  private modelsLoaded = false
  private frameVarianceBuffer: number[] = []
  private onStateChange: ((state: ScannerState) => void) | null = null
  private animationId: number | null = null
  private currentState: ScannerState = {
    status: 'idle',
    quality: null,
    challenge: null,
    framesCollected: 0,
    framesNeeded: ENROLL_FRAMES,
    errorMessage: null,
    livenessScore: 0,
  }

  constructor(video: HTMLVideoElement, canvas: HTMLCanvasElement) {
    this.video = video
    this.canvas = canvas
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Could not get 2d context from canvas')
    this.ctx = ctx
  }

  onUpdate(handler: (state: ScannerState) => void): void {
    this.onStateChange = handler
  }

  private setState(partial: Partial<ScannerState>): void {
    this.currentState = { ...this.currentState, ...partial }
    if (this.onStateChange) {
      this.onStateChange(this.currentState)
    }
  }

  async initialize(): Promise<void> {
    this.setState({ status: 'loading-models' })
    if (!this.modelsLoaded) {
      const modelPath = '/models'
      await faceapi.nets.tinyFaceDetector.loadFromUri(modelPath)
      await faceapi.nets.faceLandmark68Net.loadFromUri(modelPath)
      await faceapi.nets.faceRecognitionNet.loadFromUri(modelPath)
      await faceapi.nets.faceExpressionNet.loadFromUri(modelPath)
      this.modelsLoaded = true
    }

    this.setState({ status: 'starting-camera' })
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user',
          frameRate: { ideal: 30 },
        },
      })
    } catch (err: unknown) {
      if (err instanceof DOMException) {
        if (err.name === 'NotAllowedError') {
          throw new Error('Camera access denied. Please allow camera access in your browser settings.')
        }
        if (err.name === 'NotFoundError') {
          throw new Error('No camera found. Please connect a camera to use face biometrics.')
        }
      }
      throw new Error('Could not start camera. Please check your camera permissions.')
    }

    this.video.srcObject = this.stream
    await new Promise<void>((resolve) => {
      this.video.onloadedmetadata = () => {
        this.video.play()
        resolve()
      }
    })

    this.canvas.width = this.video.videoWidth
    this.canvas.height = this.video.videoHeight
    this.setState({ status: 'waiting-for-face' })
  }

  dispose(): void {
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId)
      this.animationId = null
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop())
      this.stream = null
    }
  }

  private async detectFace(): Promise<FaceDetectionResult | null> {
    const options = new faceapi.TinyFaceDetectorOptions({ inputSize: 512, scoreThreshold: 0.6 })
    try {
      const result = await faceapi
        .detectSingleFace(this.video, options)
        .withFaceLandmarks()
        .withFaceDescriptor()
        .withFaceExpressions()
      return result || null
    } catch {
      return null
    }
  }

  private assessQuality(result: NonNullable<FaceDetectionResult>): FaceQuality {
    const { videoWidth, videoHeight } = this.video
    const detection = result.detection
    const box = detection.box
    const landmarks = result.landmarks

    const faceArea = box.width * box.height
    const frameArea = videoWidth * videoHeight
    const faceSize = faceArea / frameArea

    let faceSizeScore: number
    let feedback = ''

    if (faceSize < 0.08) {
      faceSizeScore = faceSize / 0.15
      feedback = 'Move closer to the camera'
    } else if (faceSize > 0.65) {
      faceSizeScore = Math.max(0, 1 - (faceSize - 0.65) / 0.35)
      feedback = 'Move back from the camera'
    } else {
      faceSizeScore = 1
    }

    const faceCenterX = box.x + box.width / 2
    const faceCenterY = box.y + box.height / 2
    const centerXNorm = faceCenterX / videoWidth
    const centerYNorm = faceCenterY / videoHeight
    const isCenteredX = centerXNorm >= 0.2 && centerXNorm <= 0.8
    const isCenteredY = centerYNorm >= 0.15 && centerYNorm <= 0.85
    const isCentered = isCenteredX && isCenteredY

    if (!isCentered) {
      if (centerXNorm < 0.2) feedback = feedback || 'Move face right'
      else if (centerXNorm > 0.8) feedback = feedback || 'Move face left'
      if (centerYNorm < 0.15) feedback = feedback || 'Move face down'
      else if (centerYNorm > 0.85) feedback = feedback || 'Move face up'
    }

    const centeredScore = isCentered ? 1 : 0.5

    const nosePoints = landmarks.getNose()
    const leftEye = landmarks.getLeftEye()
    const rightEye = landmarks.getRightEye()

    const leftEyeCenter = {
      x: leftEye.reduce((s, p) => s + p.x, 0) / leftEye.length,
      y: leftEye.reduce((s, p) => s + p.y, 0) / leftEye.length,
    }
    const rightEyeCenter = {
      x: rightEye.reduce((s, p) => s + p.x, 0) / rightEye.length,
      y: rightEye.reduce((s, p) => s + p.y, 0) / rightEye.length,
    }
    const eyeMidX = (leftEyeCenter.x + rightEyeCenter.x) / 2
    const noseTipPoint = nosePoints[nosePoints.length - 1]
    const noseOffset = (noseTipPoint.x - eyeMidX) / box.width
    const isFrontal = Math.abs(noseOffset) < 0.15

    if (!isFrontal) {
      feedback = feedback || 'Turn face toward the camera'
    }
    const frontalScore = isFrontal ? 1 : Math.max(0, 1 - Math.abs(noseOffset) / 0.3)

    this.ctx.drawImage(this.video, 0, 0, this.canvas.width, this.canvas.height)
    const imageData = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height)
    const pixels = imageData.data
    let sum = 0
    for (let i = 0; i < pixels.length; i += 4) {
      sum += pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114
    }
    const avgLuminance = sum / (pixels.length / 4) / 255
    const brightness = avgLuminance

    let brightnessScore: number
    if (brightness < 0.3) {
      brightnessScore = brightness / 0.3
      feedback = feedback || 'Find better lighting — too dark'
    } else if (brightness > 0.7) {
      brightnessScore = Math.max(0, 1 - (brightness - 0.7) / 0.3)
      feedback = feedback || 'Reduce lighting — too bright'
    } else {
      brightnessScore = 1
    }

    const faceImgData = this.ctx.getImageData(
      Math.max(0, Math.floor(box.x)),
      Math.max(0, Math.floor(box.y)),
      Math.min(Math.ceil(box.width), videoWidth),
      Math.min(Math.ceil(box.height), videoHeight),
    )
    const grayData = new Uint8Array(
      Math.ceil(box.width) * Math.ceil(box.height),
    )
    for (let i = 0; i < grayData.length; i++) {
      const idx = i * 4
      grayData[i] = Math.round(
        faceImgData.data[idx] * 0.299 +
          faceImgData.data[idx + 1] * 0.587 +
          faceImgData.data[idx + 2] * 0.114,
      )
    }

    const kernelSize = 1
    let laplacianSum = 0
    let kernelCount = 0
    const w = Math.ceil(box.width)
    for (let y = kernelSize; y < Math.ceil(box.height) - kernelSize; y++) {
      for (let x = kernelSize; x < w - kernelSize; x++) {
        const idx = y * w + x
        const laplacian =
          grayData[idx] * 4 -
          grayData[idx - 1] -
          grayData[idx + 1] -
          grayData[idx - w] -
          grayData[idx + w]
        laplacianSum += laplacian * laplacian
        kernelCount++
      }
    }
    const laplacianVariance = kernelCount > 0 ? laplacianSum / kernelCount : 0
    const sharpnessNorm = Math.min(laplacianVariance / 500, 1)
    const sharpnessScore = sharpnessNorm

    if (sharpnessNorm < 0.3) {
      feedback = feedback || 'Hold still — image is blurry'
    }

    if (!feedback) {
      feedback = 'Hold still'
    }

    const score =
      faceSizeScore * 0.25 +
      centeredScore * 0.25 +
      frontalScore * 0.20 +
      brightnessScore * 0.15 +
      sharpnessScore * 0.15

    return {
      score,
      brightness,
      sharpness: sharpnessNorm,
      faceSize,
      isCentered,
      isFrontal,
      feedback,
    }
  }

  private dist(a: faceapi.Point, b: faceapi.Point): number {
    const dx = a.x - b.x
    const dy = a.y - b.y
    return Math.sqrt(dx * dx + dy * dy)
  }

  private computeEAR(eye: faceapi.Point[]): number {
    const p1 = this.dist(eye[1], eye[5])
    const p2 = this.dist(eye[2], eye[4])
    const p3 = this.dist(eye[0], eye[3])
    return (p1 + p2) / (2 * p3)
  }

  private updateFrameVariance(): void {
    this.ctx.drawImage(
      this.video,
      0, 0, this.canvas.width, this.canvas.height,
      0, 0, 64, 64,
    )
    const thumb = this.ctx.getImageData(0, 0, 64, 64)
    const pixels = thumb.data
    let sum = 0
    let sumSq = 0
    const count = pixels.length / 4
    for (let i = 0; i < pixels.length; i += 4) {
      const lum = pixels[i] * 0.299 + pixels[i + 1] * 0.587 + pixels[i + 2] * 0.114
      sum += lum
      sumSq += lum * lum
    }
    const mean = sum / count
    const variance = sumSq / count - mean * mean

    this.frameVarianceBuffer.push(variance)
    if (this.frameVarianceBuffer.length > 30) {
      this.frameVarianceBuffer.shift()
    }
  }

  private computePassiveLivenessScore(): number {
    if (this.frameVarianceBuffer.length === 0) return 0
    const mean = this.frameVarianceBuffer.reduce((a, b) => a + b, 0) / this.frameVarianceBuffer.length
    if (mean < 10) return 0.1
    if (mean > 2000) return 0.3
    return Math.min(mean / 500, 1.0)
  }

  async awaitChallenge(challenge: Challenge): Promise<boolean> {
    const startTime = Date.now()
    const timeout = challenge.timeoutMs

    return new Promise<boolean>((resolve) => {
      const poll = async () => {
        if (Date.now() - startTime >= timeout) {
          resolve(false)
          return
        }
        const detection = await this.detectFace()
        if (!detection) {
          this.animationId = requestAnimationFrame(poll)
          return
        }

        const landmarks = detection.landmarks
        const expressions = detection.expressions
        let conditionMet = false

        switch (challenge.type) {
          case 'blink': {
            const leftEAR = this.computeEAR(landmarks.getLeftEye())
            const rightEAR = this.computeEAR(landmarks.getRightEye())
            conditionMet = leftEAR < EAR_BLINK_THRESHOLD && rightEAR < EAR_BLINK_THRESHOLD
            break
          }
          case 'turn-left': {
            const jaw = landmarks.getJawOutline()
            const nose = landmarks.getNose()
            const jawCenterX = (jaw[0].x + jaw[16].x) / 2
            const noseTipX = nose[nose.length - 1]?.x || 0
            conditionMet = noseTipX < jawCenterX - YAW_TURN_THRESHOLD
            break
          }
          case 'turn-right': {
            const jawR = landmarks.getJawOutline()
            const noseR = landmarks.getNose()
            const jawCenterXR = (jawR[0].x + jawR[16].x) / 2
            const noseTipXR = noseR[noseR.length - 1]?.x || 0
            conditionMet = noseTipXR > jawCenterXR + YAW_TURN_THRESHOLD
            break
          }
          case 'smile': {
            conditionMet = (expressions.happy || 0) > SMILE_THRESHOLD
            break
          }
          case 'look-up': {
            const leftEye = landmarks.getLeftEye()
            const rightEye = landmarks.getRightEye()
            const leftEyeCenterY = leftEye.reduce((s, p) => s + p.y, 0) / leftEye.length
            const rightEyeCenterY = rightEye.reduce((s, p) => s + p.y, 0) / rightEye.length
            const eyeMidY = (leftEyeCenterY + rightEyeCenterY) / 2
            const nose = landmarks.getNose()
            const noseTipY = nose[nose.length - 1]?.y || 0
            conditionMet = noseTipY < eyeMidY - 12
            break
          }
        }

        if (conditionMet) {
          resolve(true)
        } else {
          this.animationId = requestAnimationFrame(poll)
        }
      }

      this.animationId = requestAnimationFrame(poll)
    })
  }

  async runLivenessWithChallenges(challenges: Challenge[]): Promise<number> {
    for (const challenge of challenges) {
      challenge.startedAt = Date.now()
      this.setState({ status: 'liveness-challenge', challenge })
      const passed = await this.awaitChallenge(challenge)
      if (passed) {
        challenge.completed = true
        challenge.completedAt = Date.now()
      }
      await sleep(600)
    }

    const activeLiveness = challenges.length > 0
      ? challenges.filter((c) => c.completed).length / challenges.length
      : 0
    const passiveLiveness = this.computePassiveLivenessScore()
    const score = activeLiveness * 0.7 + passiveLiveness * 0.3
    this.setState({ livenessScore: score })
    return score
  }

  async captureFrames(count: number): Promise<ScanFrame[]> {
    this.setState({ status: 'capturing', framesNeeded: count, framesCollected: 0 })
    const frames: ScanFrame[] = []

    while (frames.length < count) {
      await sleep(120)
      const detection = await this.detectFace()
      if (!detection) continue

      this.updateFrameVariance()
      const quality = this.assessQuality(detection)
      if (quality.score < MIN_QUALITY) {
        this.setState({ quality })
        continue
      }

      frames.push({ descriptor: detection.descriptor, quality, timestamp: Date.now() })
      this.setState({ framesCollected: frames.length, quality })
    }

    return frames
  }

  generateDescriptors(frames: ScanFrame[]): Float32Array[] {
    return frames.map((f) => f.descriptor)
  }

  averageDescriptor(descriptors: Float32Array[]): Float32Array {
    if (descriptors.length === 0) return new Float32Array(128)
    const avg = new Float32Array(128)
    for (const desc of descriptors) {
      for (let i = 0; i < 128; i++) {
        avg[i] += desc[i]
      }
    }
    for (let i = 0; i < 128; i++) {
      avg[i] /= descriptors.length
    }
    return avg
  }

  normalizeDescriptor(v: Float32Array): Float32Array {
    let l2 = 0
    for (let i = 0; i < v.length; i++) {
      l2 += v[i] * v[i]
    }
    l2 = Math.sqrt(l2)
    if (l2 === 0) return new Float32Array(v.length)
    const normalized = new Float32Array(v.length)
    for (let i = 0; i < v.length; i++) {
      normalized[i] = v[i] / l2
    }
    return normalized
  }

  computeDistance(a: Float32Array, b: Float32Array): number {
    let sum = 0
    for (let i = 0; i < a.length; i++) {
      const diff = a[i] - b[i]
      sum += diff * diff
    }
    return Math.sqrt(sum)
  }

  isMatch(live: Float32Array, stored: Float32Array, threshold = MATCH_THRESHOLD): boolean {
    return this.computeDistance(live, stored) < threshold
  }
}
