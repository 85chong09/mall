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

export default api
