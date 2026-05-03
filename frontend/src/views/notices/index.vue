<template>
  <div class="notices-page">
    <el-card class="search-card">
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="标题">
          <el-input
            v-model="searchForm.title"
            placeholder="请输入标题"
            clearable
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item label="类型">
          <el-select
            v-model="searchForm.type"
            placeholder="请选择类型"
            clearable
            style="width: 180px"
          >
            <el-option label="系统公告" value="system_notice" />
            <el-option label="物流通知" value="logistics_notice" />
            <el-option label="退换货政策" value="refund_policy" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select
            v-model="searchForm.is_active"
            placeholder="请选择状态"
            clearable
            style="width: 120px"
          >
            <el-option label="启用" :value="1" />
            <el-option label="禁用" :value="0" />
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
          <span>通知列表</span>
          <el-button type="primary" @click="handleAddNotice">
            <el-icon><Plus /></el-icon>
            发布通知
          </el-button>
        </div>
      </template>

      <el-table
        v-loading="loading"
        :data="notices"
        style="width: 100%"
        stripe
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="type" label="类型" width="120">
          <template #default="{ row }">
            <el-tag :type="getTypeTagType(row.type)">
              {{ getTypeText(row.type) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="title" label="标题" min-width="250" />
        <el-table-column prop="content" label="内容预览" min-width="300">
          <template #default="{ row }">
            <div class="content-preview">{{ row.content || '-' }}</div>
          </template>
        </el-table-column>
        <el-table-column prop="sort_order" label="排序" width="80" />
        <el-table-column prop="is_active" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.is_active ? 'success' : 'info'">
              {{ row.is_active ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
            <el-button
              :type="row.is_active ? 'warning' : 'success'"
              link
              @click="handleToggleStatus(row)"
            >
              {{ row.is_active ? '禁用' : '启用' }}
            </el-button>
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

    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="700px"
    >
      <el-form :model="noticeForm" :rules="noticeRules" ref="noticeFormRef" label-width="100px">
        <el-form-item label="类型" prop="type">
          <el-select v-model="noticeForm.type" style="width: 100%">
            <el-option label="系统公告" value="system_notice" />
            <el-option label="物流通知" value="logistics_notice" />
            <el-option label="退换货政策" value="refund_policy" />
          </el-select>
        </el-form-item>
        <el-form-item label="标题" prop="title">
          <el-input v-model="noticeForm.title" placeholder="请输入标题" maxlength="100" show-word-limit />
        </el-form-item>
        <el-form-item label="内容">
          <el-input
            v-model="noticeForm.content"
            type="textarea"
            :rows="8"
            placeholder="请输入通知内容"
            maxlength="5000"
            show-word-limit
          />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="noticeForm.sort_order" :min="0" :max="999" />
          <span class="sort-tip">数值越小越靠前</span>
        </el-form-item>
        <el-form-item label="状态">
          <el-switch
            v-model="noticeForm.is_active"
            active-text="启用"
            inactive-text="禁用"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { noticeApi } from '@/api'

const loading = ref(false)
const notices = ref([])
const dialogVisible = ref(false)
const noticeFormRef = ref(null)
const editingId = ref(null)

const searchForm = reactive({
  title: '',
  type: '',
  is_active: null
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const noticeForm = reactive({
  type: 'system_notice',
  title: '',
  content: '',
  sort_order: 0,
  is_active: 1
})

const noticeRules = {
  type: [
    { required: true, message: '请选择类型', trigger: 'change' }
  ],
  title: [
    { required: true, message: '请输入标题', trigger: 'blur' },
    { max: 100, message: '标题不能超过100个字符', trigger: 'blur' }
  ]
}

const dialogTitle = computed(() => {
  return editingId.value ? '编辑通知' : '发布通知'
})

const fetchNotices = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      pageSize: pagination.pageSize
    }

    if (searchForm.title) params.title = searchForm.title
    if (searchForm.type) params.type = searchForm.type
    if (searchForm.is_active !== null) params.is_active = searchForm.is_active

    const result = await noticeApi.getNotices(params)
    notices.value = result.data.notices
    pagination.total = result.data.pagination.total
  } catch (error) {
    console.error('获取通知列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.page = 1
  fetchNotices()
}

const handleReset = () => {
  searchForm.title = ''
  searchForm.type = ''
  searchForm.is_active = null
  pagination.page = 1
  fetchNotices()
}

const handleAddNotice = () => {
  editingId.value = null
  resetNoticeForm()
  dialogVisible.value = true
}

const handleEdit = (row) => {
  editingId.value = row.id
  noticeForm.type = row.type
  noticeForm.title = row.title
  noticeForm.content = row.content || ''
  noticeForm.sort_order = row.sort_order
  noticeForm.is_active = row.is_active
  dialogVisible.value = true
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除通知「${row.title}」吗？`,
      '删除确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    await noticeApi.deleteNotice(row.id)
    ElMessage.success('删除成功')
    fetchNotices()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除通知失败:', error)
    }
  }
}

const handleToggleStatus = async (row) => {
  try {
    const newStatus = row.is_active ? 0 : 1
    const actionText = newStatus ? '启用' : '禁用'
    
    await noticeApi.updateNoticeStatus(row.id, { is_active: newStatus })
    ElMessage.success(`${actionText}成功`)
    fetchNotices()
  } catch (error) {
    console.error('更新状态失败:', error)
  }
}

const handleSubmit = async () => {
  if (!noticeFormRef.value) return
  
  await noticeFormRef.value.validate(async (valid) => {
    if (valid) {
      try {
        if (editingId.value) {
          await noticeApi.updateNotice(editingId.value, noticeForm)
          ElMessage.success('更新成功')
        } else {
          await noticeApi.createNotice(noticeForm)
          ElMessage.success('创建成功')
        }
        dialogVisible.value = false
        fetchNotices()
      } catch (error) {
        console.error('提交失败:', error)
      }
    }
  })
}

const resetNoticeForm = () => {
  noticeForm.type = 'system_notice'
  noticeForm.title = ''
  noticeForm.content = ''
  noticeForm.sort_order = 0
  noticeForm.is_active = 1
}

const handleSizeChange = (val) => {
  pagination.pageSize = val
  fetchNotices()
}

const handleCurrentChange = (val) => {
  pagination.page = val
  fetchNotices()
}

const getTypeText = (type) => {
  const textMap = {
    system_notice: '系统公告',
    logistics_notice: '物流通知',
    refund_policy: '退换货政策'
  }
  return textMap[type] || type
}

const getTypeTagType = (type) => {
  const typeMap = {
    system_notice: 'danger',
    logistics_notice: 'primary',
    refund_policy: 'success'
  }
  return typeMap[type] || 'info'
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
  fetchNotices()
})
</script>

<style scoped>
.notices-page {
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

.content-preview {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #606266;
  font-size: 13px;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.sort-tip {
  margin-left: 10px;
  font-size: 12px;
  color: #909399;
}
</style>
