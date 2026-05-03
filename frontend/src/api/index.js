import axios from 'axios'
import { ElMessage } from 'element-plus'

const API_BASE_URL = '/api'

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
})

api.interceptors.response.use(
  response => {
    const { data } = response
    if (data.success) {
      return data
    } else {
      ElMessage.error(data.message || '请求失败')
      return Promise.reject(new Error(data.message || '请求失败'))
    }
  },
  error => {
    ElMessage.error(error.message || '网络错误')
    return Promise.reject(error)
  }
)

export const productApi = {
  getProducts: (params) => {
    return api.get('/products', { params })
  },

  getProduct: (id) => {
    return api.get(`/products/${id}`)
  },

  createProduct: (data) => {
    return api.post('/products', data)
  },

  updateProduct: (id, data) => {
    return api.put(`/products/${id}`, data)
  },

  deleteProduct: (id) => {
    return api.delete(`/products/${id}`)
  },

  updateProductStatus: (id, data) => {
    return api.put(`/products/${id}/status`, data)
  },

  uploadImage: (formData) => {
    return api.post('/products/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
  }
}

export const categoryApi = {
  getCategories: (params) => {
    return api.get('/categories', { params })
  },

  getCategoryTree: () => {
    return api.get('/categories/tree')
  },

  getCategory: (id) => {
    return api.get(`/categories/${id}`)
  },

  createCategory: (data) => {
    return api.post('/categories', data)
  },

  updateCategory: (id, data) => {
    return api.put(`/categories/${id}`, data)
  },

  deleteCategory: (id) => {
    return api.delete(`/categories/${id}`)
  }
}

export const orderApi = {
  getOrders: (params) => {
    return api.get('/orders', { params })
  },

  getOrder: (id) => {
    return api.get(`/orders/${id}`)
  },

  createOrder: (data) => {
    return api.post('/orders', data)
  },

  createBatchOrders: (data) => {
    return api.post('/orders/batch', data)
  },

  updateOrderAmount: (id, data) => {
    return api.put(`/orders/${id}/amount`, data)
  },

  updateOrderLogistics: (id, data) => {
    return api.put(`/orders/${id}/logistics`, data)
  },

  addOrderTag: (id, data) => {
    return api.post(`/orders/${id}/tags`, data)
  },

  removeOrderTag: (id, tagId) => {
    return api.delete(`/orders/${id}/tags/${tagId}`)
  },

  updateOrderStatus: (id, data) => {
    return api.put(`/orders/${id}/status`, data)
  },

  getRefunds: (params) => {
    return api.get('/orders/refunds/list', { params })
  },

  getRefund: (id) => {
    return api.get(`/orders/refunds/${id}`)
  },

  createRefund: (id, data) => {
    return api.post(`/orders/${id}/refunds`, data)
  },

  auditRefund: (id, data) => {
    return api.put(`/orders/refunds/${id}/audit`, data)
  }
}

export const noticeApi = {
  getNotices: (params) => {
    return api.get('/notices', { params })
  },

  getActiveNotices: (params) => {
    return api.get('/notices/active', { params })
  },

  getNotice: (id) => {
    return api.get(`/notices/${id}`)
  },

  createNotice: (data) => {
    return api.post('/notices', data)
  },

  updateNotice: (id, data) => {
    return api.put(`/notices/${id}`, data)
  },

  updateNoticeStatus: (id, data) => {
    return api.put(`/notices/${id}/status`, data)
  },

  deleteNotice: (id) => {
    return api.delete(`/notices/${id}`)
  }
}

export const couponApi = {
  getCoupons: (params) => {
    return api.get('/coupons', { params })
  },

  getPublicCoupons: () => {
    return api.get('/coupons/public')
  },

  getCoupon: (id) => {
    return api.get(`/coupons/${id}`)
  },

  createCoupon: (data) => {
    return api.post('/coupons', data)
  },

  updateCoupon: (id, data) => {
    return api.put(`/coupons/${id}`, data)
  },

  updateCouponStatus: (id, data) => {
    return api.put(`/coupons/${id}/status`, data)
  },

  deleteCoupon: (id) => {
    return api.delete(`/coupons/${id}`)
  },

  receiveCoupon: (id, data) => {
    return api.post(`/coupons/${id}/receive`, data)
  },

  distributeCoupon: (id, data) => {
    return api.post(`/coupons/${id}/distribute`, data)
  },

  getCouponUserCoupons: (id, params) => {
    return api.get(`/coupons/${id}/user-coupons`, { params })
  },

  getUserCoupons: (userId, params) => {
    return api.get(`/coupons/user/${userId}/list`, { params })
  }
}

export const statisticsApi = {
  getDashboard: () => {
    return api.get('/statistics/dashboard')
  },

  getSalesTrend: (params) => {
    return api.get('/statistics/sales-trend', { params })
  },

  getTopProducts: (params) => {
    return api.get('/statistics/top-products', { params })
  },

  getTransaction: (params) => {
    return api.get('/statistics/transaction', { params })
  }
}

export const userApi = {
  getUsers: (params) => {
    return api.get('/users', { params })
  },

  getUser: (id) => {
    return api.get(`/users/${id}`)
  },

  createUser: (data) => {
    return api.post('/users', data)
  },

  updateUser: (id, data) => {
    return api.put(`/users/${id}`, data)
  },

  addUserTag: (id, data) => {
    return api.post(`/users/${id}/tags`, data)
  },

  removeUserTag: (id, tagId) => {
    return api.delete(`/users/${id}/tags/${tagId}`)
  },

  searchUsers: (params) => {
    return api.get('/users/search/select', { params })
  },

  getUserTags: () => {
    return api.get('/users/tags/list')
  }
}

export default api
