<template>
  <div class="products-page">
    <el-card class="search-card">
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="商品名称">
          <el-input
            v-model="searchForm.name"
            placeholder="请输入商品名称"
            clearable
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item label="商品ID">
          <el-input
            v-model="searchForm.id"
            placeholder="请输入商品ID"
            clearable
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item label="商品分类">
          <el-select
            v-model="searchForm.category_id"
            placeholder="请选择分类"
            clearable
            style="width: 200px"
          >
            <el-option
              v-for="category in categories"
              :key="category.id"
              :label="category.name"
              :value="category.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="商品状态">
          <el-select
            v-model="searchForm.status"
            placeholder="请选择状态"
            clearable
            style="width: 150px"
          >
            <el-option label="草稿" value="draft" />
            <el-option label="上架" value="on_sale" />
            <el-option label="下架" value="off_sale" />
            <el-option label="售罄" value="sold_out" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">
            <el-icon><Search /></el-icon>
            搜索
          </el-button>
          <el-button @click="handleReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card class="table-card">
      <template #header>
        <div class="card-header">
          <span>商品列表</span>
          <el-button type="primary" @click="handleAddProduct">
            <el-icon><Plus /></el-icon>
            发布商品
          </el-button>
        </div>
      </template>

      <el-table
        v-loading="loading"
        :data="products"
        style="width: 100%"
        stripe
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="title" label="商品标题" min-width="200" />
        <el-table-column prop="category_name" label="分类" width="120" />
        <el-table-column label="价格" width="180">
          <template #default="{ row }">
            <div class="price-info">
              <span class="original-price">¥{{ row.original_price }}</span>
              <span class="selling-price">¥{{ row.selling_price }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)">{{ getStatusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="is_recommended" label="推荐" width="80">
          <template #default="{ row }">
            <el-tag v-if="row.is_recommended" type="danger">推荐</el-tag>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="280" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
            <el-dropdown @command="(command) => handleStatusCommand(command, row)">
              <span class="el-dropdown-link">
                状态操作<el-icon class="el-icon--right"><ArrowDown /></el-icon>
              </span>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="on_sale" :disabled="row.status === 'on_sale'">上架</el-dropdown-item>
                  <el-dropdown-item command="off_sale" :disabled="row.status === 'off_sale'">下架</el-dropdown-item>
                  <el-dropdown-item command="sold_out" :disabled="row.status === 'sold_out'">售罄</el-dropdown-item>
                  <el-dropdown-item divided>
                    <span :style="{ color: row.is_recommended ? '#909399' : '#F56C6C' }">
                      {{ row.is_recommended ? '取消推荐' : '设为推荐' }}
                    </span>
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
            <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-container">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="pagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </el-card>

    <ProductPreviewDialog
      v-model="previewDialogVisible"
      :product-id="previewProductId"
      :operation="previewOperation"
      @confirm="handlePreviewConfirm"
    />
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { productApi, categoryApi } from '@/api'
import ProductPreviewDialog from '@/components/ProductPreviewDialog.vue'

const router = useRouter()

const loading = ref(false)
const products = ref([])
const categories = ref([])

const previewDialogVisible = ref(false)
const previewProductId = ref(null)
const previewOperation = ref('')
const pendingActionText = ref('')

const searchForm = reactive({
  name: '',
  id: '',
  category_id: '',
  status: ''
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const fetchProducts = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      pageSize: pagination.pageSize
    }

    if (searchForm.name) params.name = searchForm.name
    if (searchForm.id) params.id = searchForm.id
    if (searchForm.category_id) params.category_id = searchForm.category_id
    if (searchForm.status) params.status = searchForm.status

    const result = await productApi.getProducts(params)
    products.value = result.data.products
    pagination.total = result.data.pagination.total
  } catch (error) {
    console.error('获取商品列表失败:', error)
  } finally {
    loading.value = false
  }
}

const fetchCategories = async () => {
  try {
    const result = await categoryApi.getCategories()
    categories.value = result.data
  } catch (error) {
    console.error('获取分类列表失败:', error)
  }
}

const handleSearch = () => {
  pagination.page = 1
  fetchProducts()
}

const handleReset = () => {
  searchForm.name = ''
  searchForm.id = ''
  searchForm.category_id = ''
  searchForm.status = ''
  pagination.page = 1
  fetchProducts()
}

const handleAddProduct = () => {
  router.push('/products/add')
}

const handleEdit = (row) => {
  router.push(`/products/edit/${row.id}`)
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除商品「${row.title}」吗？`,
      '删除确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    await productApi.deleteProduct(row.id)
    ElMessage.success('删除成功')
    fetchProducts()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除商品失败:', error)
    }
  }
}

const handleStatusCommand = (command, row) => {
  let operation = ''
  let actionText = ''

  if (command === 'on_sale' || command === 'off_sale' || command === 'sold_out') {
    operation = command
    actionText = getStatusText(command)
  } else {
    operation = row.is_recommended ? 'unrecommend' : 'recommend'
    actionText = row.is_recommended ? '取消推荐' : '设为推荐'
  }

  previewProductId.value = row.id
  previewOperation.value = operation
  pendingActionText.value = actionText
  previewDialogVisible.value = true
}

const handlePreviewConfirm = async (data) => {
  try {
    await productApi.updateProductStatus(previewProductId.value, data)
    ElMessage.success(`${pendingActionText.value}成功`)
    fetchProducts()
  } catch (error) {
    console.error('更新状态失败:', error)
  }
}

const handleSizeChange = (val) => {
  pagination.pageSize = val
  fetchProducts()
}

const handleCurrentChange = (val) => {
  pagination.page = val
  fetchProducts()
}

const getStatusType = (status) => {
  const typeMap = {
    draft: 'info',
    on_sale: 'success',
    off_sale: 'warning',
    sold_out: 'danger'
  }
  return typeMap[status] || 'info'
}

const getStatusText = (status) => {
  const textMap = {
    draft: '草稿',
    on_sale: '上架',
    off_sale: '下架',
    sold_out: '售罄'
  }
  return textMap[status] || status
}

const formatDate = (dateString) => {
  if (!dateString) return '-'
  const date = new Date(dateString)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

onMounted(() => {
  fetchCategories()
  fetchProducts()
})
</script>

<style scoped>
.products-page {
  height: 100%;
}

.search-card {
  margin-bottom: 20px;
}

.search-form {
  display: flex;
  flex-wrap: wrap;
}

.table-card {
  min-height: calc(100vh - 300px);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.price-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.original-price {
  color: #909399;
  text-decoration: line-through;
  font-size: 12px;
}

.selling-price {
  color: #f56c6c;
  font-weight: bold;
  font-size: 14px;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.el-dropdown-link {
  cursor: pointer;
  color: #409eff;
  font-size: 14px;
}
</style>
