<template>
  <main class="demo-page">
    <!-- <header class="demo-header">
      <h1>Parkline Residences</h1>
      <p>Drag · Scroll to zoom · Use controls below</p>
    </header> -->

    <div class="demo-viewer">
      <BuildingViewer
        :total-frames="125"
        frame-prefix="/images/"
        frame-extension=".jpg"
        :frame-digits="3"
        :show-strip="true"
        :auto-rotate-speed="80"
        :sensitivity="7"
        :height="520"
      >
        <template #title>
          <span>Parkline Tower · A</span>
        </template>
      </BuildingViewer>
    </div>

    <!-- <section class="demo-info">
      <div class="demo-card">
        <h3>How to use</h3>
        <ul>
          <li>🖱 <strong>Drag</strong> left/right to rotate the building</li>
          <li>🖱 <strong>Scroll</strong> to zoom in and out</li>
          <li>📱 <strong>Swipe</strong> on touch devices</li>
          <li>🎞 Click a <strong>thumbnail</strong> to jump to that angle</li>
          <li>▶ Hit <strong>Auto</strong> for continuous rotation</li>
        </ul>
      </div>

      <div class="demo-card">
        <h3>Setup guide</h3>
        <p>
          Export <strong>36 PNG renders</strong> from your 3D software (Blender, SketchUp, Lumion,
          etc.) at 10° intervals. Name them <code>frame_000.png</code> →
          <code>frame_035.png</code> and place them in <code>public/frames/</code>.
        </p>
      </div>
    </section> -->
  </main>
</template>

<script setup lang="ts">
import BuildingViewer from '@/components/BuildingViewer.vue'
</script>

<style scoped>
.demo-page {
  min-height: 100vh;
  background: #080b10;
  color: #e8eaf0;
  font-family: 'DM Sans', 'Helvetica Neue', sans-serif;
  /* padding: 40px 20px 80px; */
}

.demo-header {
  text-align: center;
  margin-bottom: 32px;
}

.demo-header h1 {
  font-size: clamp(28px, 5vw, 48px);
  font-weight: 700;
  letter-spacing: -0.03em;
  background: linear-gradient(135deg, #e8eaf0 0%, #6ca3d8 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.demo-header p {
  margin-top: 8px;
  font-size: 14px;
  color: rgba(232, 234, 240, 0.45);
  letter-spacing: 0.04em;
}

.demo-viewer {
  /* max-width: 820px; */
  width: 100%;
  height: 100%;
  min-height: 100dvh;
  /* margin: 0 auto 40px; */
}

.demo-info {
  max-width: 820px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

@media (max-width: 600px) {
  .demo-info {
    grid-template-columns: 1fr;
  }
}

.demo-card {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 12px;
  padding: 20px 24px;
}

.demo-card h3 {
  font-size: 14px;
  font-weight: 600;
  color: #4a9eff;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  margin-bottom: 12px;
}

.demo-card ul {
  list-style: none;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.demo-card li {
  font-size: 13px;
  color: rgba(232, 234, 240, 0.7);
}

.demo-card p {
  font-size: 13px;
  line-height: 1.7;
  color: rgba(232, 234, 240, 0.7);
}

.demo-card code {
  background: rgba(74, 158, 255, 0.15);
  color: #4a9eff;
  border-radius: 4px;
  padding: 1px 5px;
  font-size: 12px;
  font-family: 'JetBrains Mono', 'Fira Code', monospace;
}
</style>
