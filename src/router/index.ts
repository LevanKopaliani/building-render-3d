import { createRouter, createWebHistory } from 'vue-router'
import BuildingView from '@/views/BuildingView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'Building',
      component: BuildingView,
    },
  ],
})

export default router
