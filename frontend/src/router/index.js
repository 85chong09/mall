import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    redirect: '/statistics'
  },
  {
    path: '/statistics',
    name: 'Statistics',
    component: () => import('@/views/statistics/index.vue')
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
  },
  {
    path: '/orders',
    name: 'Orders',
    component: () => import('@/views/orders/index.vue')
  },
  {
    path: '/orders/:id',
    name: 'OrderDetail',
    component: () => import('@/views/orders/detail.vue')
  },
  {
    path: '/refunds',
    name: 'Refunds',
    component: () => import('@/views/orders/refunds.vue')
  },
  {
    path: '/notices',
    name: 'Notices',
    component: () => import('@/views/notices/index.vue')
  },
  {
    path: '/coupons',
    name: 'Coupons',
    component: () => import('@/views/coupons/index.vue')
  },
  {
    path: '/users',
    name: 'Users',
    component: () => import('@/views/users/index.vue')
  },
  {
    path: '/users/:id',
    name: 'UserDetail',
    component: () => import('@/views/users/detail.vue')
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
