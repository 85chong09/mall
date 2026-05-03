<template>
  <div class="categories-page">
    <el-card class="categories-card">
      <template #header>
        <div class="card-header">
          <span>分类管理</span>
          <el-button type="primary" @click="handleAddRootCategory">
            <el-icon><Plus /></el-icon>
            添加一级分类
          </el-button>
        </div>
      </template>

      <el-table
        v-loading="loading"
        :data="categoryTree"
        row-key="id"
        border
        default-expand-all
        :tree-props="{ children: 'children', hasChildren: 'hasChildren' }"
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="分类名称" min-width="200">
          <template #default="{ row }">
            <div class="category-name">
              <span v-if="row.parent_id > 0" class="indent">├─</span>
              <span>{{ row.name }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="parent_id" label="父级分类" width="120">
          <template #default="{ row }">
            {{ getParentCategoryName(row.parent_id) }}
          </template>
        </el-table-column>
        <el-table-column prop="sort_order" label="排序" width="100" />
        <el-table-column prop="created_at" label="创建时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleAddSubCategory(row)">
              添加子分类
            </el-button>
            <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
            <el-button type="danger" link @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="formRef"
        :model="formData"
        :rules="rules"
        label-width="100px"
      >
        <el-form-item label="分类名称" prop="name">
          <el-input
            v-model="formData.name"
            placeholder="请输入分类名称"
            maxlength="50"
            show-word-limit
          />
        </el-form-item>
        <el-form-item label="父级分类" prop="parent_id">
          <el-cascader
            v-model="formData.parent_ids"
            :options="parentCategoryOptions"
            :props="{ value: 'id', label: 'name', children: 'children', checkStrictly: true }"
            placeholder="请选择父级分类（不选则为一级分类）"
            clearable
            style="width: 100%"
            @change="handleParentChange"
          />
        </el-form-item>
        <el-form-item label="排序" prop="sort_order">
          <el-input-number
            v-model="formData.sort_order"
            :min="0"
            placeholder="数字越小越靠前"
            style="width: 200px"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitting">
          确定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { categoryApi } from '@/api'

const loading = ref(false)
const submitting = ref(false)
const dialogVisible = ref(false)
const isEdit = ref(false)
const formRef = ref(null)

const categoryTree = ref([])
const allCategories = ref([])

const formData = reactive({
  id: null,
  name: '',
  parent_id: 0,
  parent_ids: [],
  sort_order: 0
})

const rules = {
  name: [
    { required: true, message: '请输入分类名称', trigger: 'blur' },
    { min: 1, max: 50, message: '分类名称长度在 1 到 50 个字符', trigger: 'blur' }
  ]
}

const dialogTitle = computed(() => {
  return isEdit.value ? '编辑分类' : '添加分类'
})

const parentCategoryOptions = computed(() => {
  const filterById = (categories, excludeId) => {
    return categories
      .filter(cat => cat.id !== excludeId)
      .map(cat => ({
        ...cat,
        children: cat.children ? filterById(cat.children, excludeId) : undefined
      }))
  }
  
  const options = JSON.parse(JSON.stringify(categoryTree.value))
  
  if (isEdit.value && formData.id) {
    return filterById(options, formData.id)
  }
  
  return options
})

const fetchCategories = async () => {
  loading.value = true
  try {
    const [treeResult, listResult] = await Promise.all([
      categoryApi.getCategoryTree(),
      categoryApi.getCategories()
    ])
    categoryTree.value = treeResult.data
    allCategories.value = listResult.data
  } catch (error) {
    console.error('获取分类列表失败:', error)
  } finally {
    loading.value = false
  }
}

const getParentCategoryName = (parentId) => {
  if (!parentId || parentId === 0) return '一级分类'
  const parent = allCategories.value.find(cat => cat.id === parentId)
  return parent ? parent.name : '未知'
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

const resetForm = () => {
  formData.id = null
  formData.name = ''
  formData.parent_id = 0
  formData.parent_ids = []
  formData.sort_order = 0
}

const handleAddRootCategory = () => {
  isEdit.value = false
  resetForm()
  dialogVisible.value = true
}

const handleAddSubCategory = (row) => {
  isEdit.value = false
  resetForm()
  formData.parent_id = row.id
  formData.parent_ids = getCategoryPath(row.id)
  dialogVisible.value = true
}

const getCategoryPath = (categoryId) => {
  const path = []
  let currentId = categoryId
  
  const findPath = (categories, targetId, currentPath = []) => {
    for (let cat of categories) {
      if (cat.id === targetId) {
        return [...currentPath, cat.id]
      }
      if (cat.children && cat.children.length > 0) {
        const found = findPath(cat.children, targetId, [...currentPath, cat.id])
        if (found) return found
      }
    }
    return null
  }
  
  return findPath(categoryTree.value, currentId) || [currentId]
}

const handleEdit = (row) => {
  isEdit.value = true
  formData.id = row.id
  formData.name = row.name
  formData.parent_id = row.parent_id
  formData.sort_order = row.sort_order
  
  if (row.parent_id > 0) {
    formData.parent_ids = getCategoryPath(row.parent_id)
  } else {
    formData.parent_ids = []
  }
  
  dialogVisible.value = true
}

const handleParentChange = (value) => {
  if (value && value.length > 0) {
    formData.parent_id = value[value.length - 1]
  } else {
    formData.parent_id = 0
  }
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除分类「${row.name}」吗？`,
      '删除确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    await categoryApi.deleteCategory(row.id)
    ElMessage.success('删除成功')
    fetchCategories()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除分类失败:', error)
    }
  }
}

const handleSubmit = async () => {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    
    submitting.value = true
    try {
      const data = {
        name: formData.name,
        parent_id: formData.parent_id,
        sort_order: formData.sort_order
      }
      
      if (isEdit.value) {
        await categoryApi.updateCategory(formData.id, data)
        ElMessage.success('分类更新成功')
      } else {
        await categoryApi.createCategory(data)
        ElMessage.success('分类创建成功')
      }
      
      dialogVisible.value = false
      fetchCategories()
    } catch (error) {
      console.error('保存分类失败:', error)
    } finally {
      submitting.value = false
    }
  })
}

onMounted(() => {
  fetchCategories()
})
</script>

<style scoped>
.categories-page {
  height: 100%;
}

.categories-card {
  min-height: calc(100vh - 180px);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.category-name {
  display: flex;
  align-items: center;
}

.indent {
  color: #c0c4cc;
  margin-right: 5px;
}
</style>
