import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    redirect: '/products'
  },
  {
    path: '/products',
    name: 'Products',
    component: () => import('@/views/products/index.vue')
  },
  {
    path: '/products/add',
    name: 'ProductAdd',
    component: () => import('@/views/products/form.vue')
  },
  {
    path: '/products/edit/:id',
    name: 'ProductEdit',
    component: () => import('@/views/products/form.vue')
  },
  {
    path: '/categories',
    name: 'Categories',
    component: () => import('@/views/categories/index.vue')
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
