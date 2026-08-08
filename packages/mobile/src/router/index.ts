import { createRouter, createWebHistory } from 'vue-router'
import MobileHomeView from '@/views/MobileHomeView.vue'
import MobileGameView from '@/views/MobileGameView.vue'
import MobileResultView from '@/views/MobileResultView.vue'

const routes = [
  { path: '/', name: 'home', component: MobileHomeView },
  { path: '/game/:levelId', name: 'game', component: MobileGameView },
  { path: '/result/:levelId', name: 'result', component: MobileResultView },
]

export default createRouter({ history: createWebHistory(), routes })
