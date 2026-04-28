import { ref, computed, onUnmounted } from 'vue'

export interface BuildingViewerOptions {
  totalFrames?: number
  framePrefix?: string
  frameExtension?: string
  frameDigits?: number
  autoRotateSpeed?: number
  sensitivity?: number
  minZoom?: number
  maxZoom?: number
}

export function useBuildingViewer(options: BuildingViewerOptions = {}) {
  const {
    totalFrames = 36,
    framePrefix = '/images/',
    frameExtension = '.png',
    frameDigits = 3,
    autoRotateSpeed = 80,
    sensitivity = 7,
    minZoom = 1.0,
    maxZoom = 3.0,
  } = options

  const currentFrame = ref(0)
  const zoom = ref(1.0)
  const isAutoRotating = ref(false)
  const isDragging = ref(false)
  const isLoading = ref(true)
  const loadedCount = ref(0)
  const images = ref<(HTMLImageElement | null)[]>([])

  let autoInterval: ReturnType<typeof setInterval> | null = null
  let dragStartX = 0
  let lastX = 0
  let dragStartFrame = 0
  let transitionRaf: number | null = null

  const angleDegrees = computed(() => Math.round((currentFrame.value / totalFrames) * 360))
  const loadProgress = computed(() => Math.round((loadedCount.value / totalFrames) * 100))
  const currentImage = computed(() => images.value[currentFrame.value] ?? null)

  function framePath(index: number): string {
    return `${framePrefix}${String(index).padStart(frameDigits, '0')}${frameExtension}`
  }

  function allFramePaths(): string[] {
    console.log(
      'all frames',
      Array.from({ length: totalFrames }, (_, i) => framePath(i)),
    )
    return Array.from({ length: totalFrames }, (_, i) => framePath(i))
  }

  function setFrame(index: number) {
    currentFrame.value = ((index % totalFrames) + totalFrames) % totalFrames
  }

  function stopFrameTransition() {
    if (transitionRaf !== null) {
      cancelAnimationFrame(transitionRaf)
      transitionRaf = null
    }
  }

  function transitionToFrame(targetFrame: number, duration = 260) {
    stopFrameTransition()
    const from = currentFrame.value
    const target = ((targetFrame % totalFrames) + totalFrames) % totalFrames
    if (from === target) return

    const forward = (target - from + totalFrames) % totalFrames
    const backward = (from - target + totalFrames) % totalFrames
    const stepSign = forward <= backward ? 1 : -1
    const steps = Math.min(forward, backward)
    if (steps === 0) return

    const stepDuration = Math.max(16, duration / steps)
    let lastStepTime = performance.now()
    let progressed = 0

    const tick = (now: number) => {
      if (now - lastStepTime >= stepDuration) {
        lastStepTime = now
        progressed += 1
        setFrame(from + stepSign * progressed)
      }

      if (progressed < steps) {
        transitionRaf = requestAnimationFrame(tick)
      } else {
        transitionRaf = null
      }
    }

    transitionRaf = requestAnimationFrame(tick)
  }

  function nextFrame() {
    setFrame(currentFrame.value + 1)
  }
  function prevFrame() {
    setFrame(currentFrame.value - 1)
  }

  function setZoom(value: number) {
    zoom.value = Math.min(maxZoom, Math.max(minZoom, value))
  }

  function reset() {
    setFrame(0)
    zoom.value = 1.0
    stopAutoRotate()
    stopFrameTransition()
  }

  function startAutoRotate() {
    if (autoInterval) return
    stopFrameTransition()
    isAutoRotating.value = true
    autoInterval = setInterval(nextFrame, autoRotateSpeed)
  }

  function stopAutoRotate() {
    isAutoRotating.value = false
    if (autoInterval) {
      clearInterval(autoInterval)
      autoInterval = null
    }
  }

  function toggleAutoRotate() {
    isAutoRotating.value ? stopAutoRotate() : startAutoRotate()
  }

  function onMouseDown(e: MouseEvent) {
    isDragging.value = true
    dragStartX = e.clientX
    lastX = e.clientX
    dragStartFrame = currentFrame.value
    stopAutoRotate()
    stopFrameTransition()
  }

  function onMouseMove(e: MouseEvent) {
    if (!isDragging.value) return
    lastX = e.clientX
    const delta = Math.round((lastX - dragStartX) / sensitivity)
    setFrame(dragStartFrame - delta)
  }

  function onMouseUp(e: MouseEvent) {
    if (!isDragging.value) return
    isDragging.value = false
    lastX = e.clientX
  }

  function onTouchStart(e: TouchEvent) {
    if (e.touches.length !== 1) return
    const touch = e.touches.item(0)
    if (!touch) return
    isDragging.value = true
    dragStartX = touch.clientX
    lastX = touch.clientX
    dragStartFrame = currentFrame.value
    stopAutoRotate()
    stopFrameTransition()
  }

  function onTouchMove(e: TouchEvent) {
    if (!isDragging.value || e.touches.length !== 1) return
    const touch = e.touches.item(0)
    if (!touch) return
    lastX = touch.clientX
    const delta = Math.round((lastX - dragStartX) / sensitivity)
    setFrame(dragStartFrame - delta)
  }

  function onTouchEnd() {
    if (!isDragging.value) return
    isDragging.value = false
  }

  function onWheel(e: WheelEvent) {
    e.preventDefault()
    setZoom(zoom.value - e.deltaY * 0.001)
  }

  async function preloadFrames() {
    isLoading.value = true
    loadedCount.value = 0
    images.value = new Array(totalFrames).fill(null)

    await Promise.all(
      allFramePaths().map(
        (src, i) =>
          new Promise<void>((resolve) => {
            const img = new Image()
            img.onload = () => {
              images.value[i] = img
              loadedCount.value++
              resolve()
            }
            img.onerror = () => {
              loadedCount.value++
              resolve()
            }
            img.src = src
          }),
      ),
    )
    isLoading.value = false
  }

  onUnmounted(() => {
    stopAutoRotate()
    stopFrameTransition()
  })

  return {
    currentFrame,
    zoom,
    isAutoRotating,
    isDragging,
    isLoading,
    loadedCount,
    loadProgress,
    images,
    currentImage,
    angleDegrees,
    totalFrames,
    setFrame,
    transitionToFrame,
    nextFrame,
    prevFrame,
    setZoom,
    reset,
    toggleAutoRotate,
    startAutoRotate,
    stopAutoRotate,
    preloadFrames,
    framePath,
    allFramePaths,
    onMouseDown,
    onMouseMove,
    onMouseUp,
    onTouchStart,
    onTouchMove,
    onTouchEnd,
    onWheel,
  }
}
