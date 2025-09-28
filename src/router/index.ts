import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'overview', component: () => import('../views/OverviewView.vue') },
    { path: '/users', name: 'users', component: () => import('../views/UsersView.vue') },
    { path: '/users/:id', name: 'user-detail', component: () => import('../views/UserDetailView.vue'), props: true },
    { path: '/clocking', name: 'clocking', component: () => import('../views/ClockingView.vue') },
    { path: '/working-time', name: 'working-time', component: () => import('../views/WorkingTimeView.vue') },
  ],
})

export default router
