<template>
  <div class="bv-wrapper">
    <!-- ── Canvas area ─────────────────────────────── -->
    <div
      ref="canvasArea"
      class="bv-canvas"
      :class="{ 'is-dragging': isDragging, 'is-loaded': !isLoading }"
      @mousedown="onMouseDown"
      @mousemove="onMouseMove"
      @mouseup="onMouseUp"
      @mouseleave="onMouseUp"
      @touchstart.passive="onTouchStart"
      @touchmove.passive="onTouchMove"
      @touchend="onTouchEnd"
      @wheel.prevent="onWheel"
    >
      <!-- Background sky / ground gradient -->
      <div class="bv-bg" />

      <!-- Building image -->
      <transition name="fade">
        <canvas v-if="!isLoading" ref="mainCanvas" class="bv-image" :style="imageStyle" />
      </transition>

      <!-- Loading overlay -->
      <transition name="fade">
        <div v-if="isLoading" class="bv-loader">
          <div class="bv-loader__ring">
            <svg viewBox="0 0 44 44">
              <circle
                cx="22"
                cy="22"
                r="18"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-dasharray="113"
                :stroke-dashoffset="113 - (113 * loadProgress) / 100"
                stroke-linecap="round"
              />
            </svg>
          </div>
          <span class="bv-loader__label">{{ loadProgress }}%</span>
        </div>
      </transition>

      <!-- HUD badges -->
      <div class="bv-hud bv-hud--tl">
        <slot name="title">
          <span>360° View</span>
        </slot>
      </div>

      <div class="bv-hud bv-hud--tr">{{ angleDegrees }}°</div>
      <div class="bv-hud bv-hud--br">{{ zoom.toFixed(1) }}×</div>

      <!-- Drag hint -->
      <div v-if="!isLoading && showHint" class="bv-hint" @click="showHint = false">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M8 12h8M8 12l-3 3m3-3L5 9M16 12l3 3m-3-3 3-3" />
        </svg>
        Drag to rotate
      </div>
    </div>

    <!-- ── Filmstrip ──────────────────────────────── -->
    <!-- <div v-if="showStrip" class="bv-strip" ref="stripRef">
      <button
        v-for="(_, i) in totalFrames"
        :key="i"
        class="bv-thumb"
        :class="{ 'is-active': i === currentFrame }"
        @click="setFrame(i)"
      >
        <canvas :ref="(el) => registerThumb(el as HTMLCanvasElement | null, i)" />
      </button>
    </div> -->

    <!-- ── Controls ──────────────────────────────── -->
    <div class="bv-controls">
      <button class="bv-btn" aria-label="Previous frame" @click="prevFrame">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8">
          <polyline points="10,3 5,8 10,13" />
        </svg>
      </button>

      <div class="bv-slider-group">
        <span class="bv-label">Rotate</span>
        <input
          type="range"
          class="bv-slider"
          :min="0"
          :max="totalFrames - 1"
          :value="currentFrame"
          @input="(e) => setFrame(+(e.target as HTMLInputElement).value)"
        />
      </div>

      <button class="bv-btn" aria-label="Next frame" @click="nextFrame">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8">
          <polyline points="6,3 11,8 6,13" />
        </svg>
      </button>

      <div class="bv-divider" />

      <div class="bv-slider-group bv-slider-group--zoom">
        <span class="bv-label">Zoom</span>
        <input
          type="range"
          class="bv-slider"
          min="1.0"
          max="3.0"
          step="0.05"
          :value="zoom"
          @input="(e) => setZoom(+(e.target as HTMLInputElement).value)"
        />
      </div>

      <div class="bv-divider" />

      <button
        class="bv-btn bv-btn--auto"
        :class="{ 'is-active': isAutoRotating }"
        aria-label="Auto rotate"
        @click="toggleAutoRotate"
      >
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="8" cy="8" r="5.5" />
          <polyline points="8,5 8,8 10,10" />
        </svg>
        <span>Auto</span>
      </button>

      <button class="bv-btn" @click="handleReset">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
          <path d="M3 8a5 5 0 1 1 1.5 3.5" />
          <polyline points="3,4 3,8 7,8" />
        </svg>
        <span>Reset</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, nextTick } from 'vue'
import { useBuildingViewer } from '../composables/useBuildingViewer'

// ── Props ──────────────────────────────────────────────────────────────────
interface Props {
  /** Total number of frames (images) in your sequence */
  totalFrames?: number
  /** Path prefix, e.g. "/frames/building_" */
  framePrefix?: string
  /** File extension, e.g. ".png" or ".jpg" */
  frameExtension?: string
  /** Zero-padding digits, e.g. 3 → frame_001.png */
  frameDigits?: number
  /** Show the thumbnail filmstrip */
  showStrip?: boolean
  /** Auto-rotate interval in ms */
  autoRotateSpeed?: number
  /** Drag sensitivity – higher = fewer frames per pixel */
  sensitivity?: number
  /** Canvas area height in pixels */
  height?: number
}

const props = withDefaults(defineProps<Props>(), {
  totalFrames: 36,
  framePrefix: '/images/',
  frameExtension: '.jpg',
  frameDigits: 3,
  showStrip: true,
  autoRotateSpeed: 80,
  sensitivity: 7,
  height: 480,
})

// ── Composable ─────────────────────────────────────────────────────────────
const {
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
  nextFrame,
  prevFrame,
  setZoom,
  reset,
  toggleAutoRotate,
  preloadFrames,
  framePath,
  onMouseDown,
  onMouseMove,
  onMouseUp,
  onTouchStart,
  onTouchMove,
  onTouchEnd,
  onWheel,
} = useBuildingViewer({
  totalFrames: props.totalFrames,
  framePrefix: props.framePrefix,
  frameExtension: props.frameExtension,
  frameDigits: props.frameDigits,
  autoRotateSpeed: props.autoRotateSpeed,
  sensitivity: props.sensitivity,
})

// ── Refs ───────────────────────────────────────────────────────────────────
const canvasArea = ref<HTMLDivElement | null>(null)
const mainCanvas = ref<HTMLCanvasElement | null>(null)
const stripRef = ref<HTMLDivElement | null>(null)
const thumbRefs = ref<Map<number, HTMLCanvasElement>>(new Map())
const showHint = ref(true)

// ── Style ──────────────────────────────────────────────────────────────────
const imageStyle = computed(() => ({
  transform: `translate(-50%, -50%) scale(${zoom.value})`,
}))

// ── Draw current frame on main canvas ─────────────────────────────────────
function drawFrame() {
  const canvas = mainCanvas.value
  const img = currentImage.value
  if (!canvas || !img) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  canvas.width = img.naturalWidth
  canvas.height = img.naturalHeight
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(img, 0, 0)
}

watch([currentFrame, images], drawFrame, { flush: 'post' })

watch(isLoading, (loading) => {
  if (!loading) {
    nextTick(drawFrame)
  }
})

// ── Thumbs ─────────────────────────────────────────────────────────────────
function registerThumb(el: HTMLCanvasElement | null, index: number) {
  if (el) thumbRefs.value.set(index, el)
}

function drawThumbs() {
  thumbRefs.value.forEach((canvas, i) => {
    const img = images.value[i]
    if (!canvas || !img) return
    canvas.width = 56
    canvas.height = 40
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const iw = img.naturalWidth,
      ih = img.naturalHeight
    ctx.drawImage(img, 0, ih * 0.1, iw, ih * 0.8, 0, 0, 56, 40)
  })
}

watch(images, () => nextTick(drawThumbs), { deep: true })

// ── Scroll active thumb into view ──────────────────────────────────────────
watch(currentFrame, () => {
  nextTick(() => {
    const strip = stripRef.value
    if (!strip) return
    const active = strip.querySelector<HTMLElement>('.bv-thumb.is-active')
    active?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
  })
})

// ── Reset helper ───────────────────────────────────────────────────────────
function handleReset() {
  reset()
  showHint.value = true
}

// ── Mount ──────────────────────────────────────────────────────────────────
onMounted(preloadFrames)
</script>

<style scoped>
/* ── Container ─────────────────────────────────────────────────── */
.bv-wrapper {
  --bv-radius: 12px;
  --bv-ctrl-bg: #0f1117;
  --bv-ctrl-border: rgba(255, 255, 255, 0.08);
  --bv-btn-bg: rgba(255, 255, 255, 0.06);
  --bv-btn-hover: rgba(255, 255, 255, 0.12);
  --bv-accent: #4a9eff;
  --bv-text: #e8eaf0;
  --bv-muted: rgba(232, 234, 240, 0.45);

  font-family: 'DM Sans', 'Helvetica Neue', sans-serif;
  width: 100%;
  overflow: hidden;

  background: var(--bv-ctrl-bg);
  /*
  border-radius: var(--bv-radius);
  border: 1px solid var(--bv-ctrl-border);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.5);
  */
  user-select: none;
}

/* ── Canvas area ───────────────────────────────────────────────── */
.bv-canvas {
  position: relative;
  width: 100%;
  /*height: v-bind('`${props.height}px`'); */

  
   height: 100dvh; 
  overflow: hidden;
  cursor: grab;
}
.bv-canvas.is-dragging {
  cursor: grabbing;
}

.bv-bg {
  position: absolute;
  inset: 0;
  background: linear-gradient(175deg, #1a2535 0%, #2b3d52 35%, #3a4f3a 70%, #1e2b1e 100%);
}

/* ── Building image canvas ─────────────────────────────────────── */
.bv-image {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 100%;
    /*
  max-height: 90%;
  max-width: 80%;
  */

  width: auto;
  transform-origin: center center;
  pointer-events: none;
  will-change: transform;
  filter: drop-shadow(0 40px 60px rgba(0, 0, 0, 0.6));
  transition: transform 0.05s linear;
}

/* ── HUD badges ────────────────────────────────────────────────── */
.bv-hud {
  position: absolute;
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 8px;
  padding: 5px 11px;
  font-size: 12px;
  font-weight: 500;
  color: var(--bv-text);
  pointer-events: none;
  letter-spacing: 0.03em;
}
.bv-hud--tl {
  top: 14px;
  left: 14px;
}
.bv-hud--tr {
  top: 14px;
  right: 14px;
}
.bv-hud--br {
  bottom: 14px;
  right: 14px;
}

/* ── Drag hint ─────────────────────────────────────────────────── */
.bv-hint {
  position: absolute;
  bottom: 14px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 6px;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 20px;
  padding: 6px 14px;
  font-size: 12px;
  color: var(--bv-muted);
  cursor: pointer;
  animation: hint-pulse 2s ease-in-out infinite;
}
.bv-hint svg {
  width: 14px;
  height: 14px;
}

@keyframes hint-pulse {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

/* ── Loader ────────────────────────────────────────────────────── */
.bv-loader {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  background: rgba(10, 14, 20, 0.8);
  backdrop-filter: blur(4px);
}

.bv-loader__ring {
  width: 44px;
  height: 44px;
  color: var(--bv-accent);
}

.bv-loader__ring svg {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
  transition: stroke-dashoffset 0.3s ease;
}

.bv-loader__label {
  font-size: 13px;
  font-weight: 600;
  color: var(--bv-accent);
  letter-spacing: 0.05em;
}

/* ── Filmstrip ─────────────────────────────────────────────────── */
.bv-strip {
  display: flex;
  gap: 4px;
  padding: 8px 10px;
  background: rgba(0, 0, 0, 0.3);
  border-top: 1px solid var(--bv-ctrl-border);
  overflow-x: auto;
  scrollbar-width: thin;
  scrollbar-color: rgba(255, 255, 255, 0.15) transparent;
}

.bv-thumb {
  flex: 0 0 56px;
  height: 38px;
  padding: 0;
  border-radius: 5px;
  overflow: hidden;
  cursor: pointer;
  border: 2px solid transparent;
  background: rgba(255, 255, 255, 0.04);
  transition:
    border-color 0.15s,
    opacity 0.15s;
  opacity: 0.55;
}
.bv-thumb:hover {
  opacity: 0.85;
}
.bv-thumb.is-active {
  border-color: var(--bv-accent);
  opacity: 1;
}
.bv-thumb canvas {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* ── Controls bar ──────────────────────────────────────────────── */
.bv-controls {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  border-top: 1px solid var(--bv-ctrl-border);
  flex-wrap: wrap;
}

.bv-btn {
  display: flex;
  align-items: center;
  gap: 5px;
  background: var(--bv-btn-bg);
  border: 1px solid var(--bv-ctrl-border);
  border-radius: 8px;
  padding: 6px 10px;
  color: var(--bv-text);
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition:
    background 0.12s,
    border-color 0.12s;
  white-space: nowrap;
}
.bv-btn:hover {
  background: var(--bv-btn-hover);
}
.bv-btn svg {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
}

.bv-btn--auto.is-active {
  background: rgba(74, 158, 255, 0.2);
  border-color: var(--bv-accent);
  color: var(--bv-accent);
}

.bv-divider {
  width: 1px;
  height: 20px;
  background: var(--bv-ctrl-border);
  flex-shrink: 0;
}

/* ── Sliders ───────────────────────────────────────────────────── */
.bv-slider-group {
  display: flex;
  align-items: center;
  gap: 7px;
  flex: 1;
  min-width: 100px;
}
.bv-slider-group--zoom {
  flex: 0 0 auto;
  min-width: 80px;
}

.bv-label {
  font-size: 11px;
  font-weight: 500;
  color: var(--bv-muted);
  white-space: nowrap;
}

.bv-slider {
  flex: 1;
  -webkit-appearance: none;
  appearance: none;
  height: 3px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.12);
  outline: none;
  cursor: pointer;
}
.bv-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: var(--bv-accent);
  cursor: pointer;
  border: 2px solid #0f1117;
  box-shadow: 0 0 0 2px rgba(74, 158, 255, 0.3);
  transition: box-shadow 0.15s;
}
.bv-slider::-webkit-slider-thumb:hover {
  box-shadow: 0 0 0 4px rgba(74, 158, 255, 0.25);
}
.bv-slider::-moz-range-thumb {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: var(--bv-accent);
  border: 2px solid #0f1117;
  cursor: pointer;
}

/* ── Transitions ───────────────────────────────────────────────── */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* ── Responsive ────────────────────────────────────────────────── */
@media (max-width: 480px) {
  .bv-controls {
    gap: 4px;
    padding: 6px 8px;
  }
  .bv-btn span {
    display: none;
  }
  .bv-slider-group--zoom {
    min-width: 60px;
  }
}
</style>
