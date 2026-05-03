<template>
  <div class="users-page">
    <el-card class="search-card">
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="昵称">
          <el-input
            v-model="searchForm.nickname"
            placeholder="请输入昵称"
            clearable
            style="width: 150px"
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input
            v-model="searchForm.phone"
            placeholder="请输入手机号"
            clearable
            style="width: 150px"
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item label="标签">
          <el-select
            v-model="searchForm.tag"
            placeholder="请选择标签"
            clearable
            style="width: 120px"
            @change="handleSearch"
          >
            <el-option
              v-for="tag in availableTags"
              :key="tag.tag_name"
              :label="`${tag.tag_name} (${tag.user_count})`"
              :value="tag.tag_name"
            />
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
          <span>用户列表</span>
        </div>
      </template>

      <el-table
        v-loading="loading"
        :data="users"
        style="width: 100%"
        stripe
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="nickname" label="昵称" min-width="120">
          <template #default="{ row }">
            {{ row.nickname || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="phone" label="手机号" width="140">
          <template #default="{ row }">
            {{ row.phone || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="tags" label="标签" min-width="200">
          <template #default="{ row }">
            <div class="tags-container">
              <el-tag
                v-for="tag in row.tags"
                :key="tag.id"
                type="success"
                size="small"
                style="margin-right: 5px; margin-bottom: 5px"
                closable
                @close="handleRemoveTag(row, tag)"
              >
                {{ tag.tag_name }}
              </el-tag>
              <el-button type="primary" link size="small" @click="handleAddTag(row)">
                <el-icon><Plus /></el-icon>
                添加标签
              </el-button>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="order_count" label="订单数" width="100" />
        <el-table-column prop="coupon_count" label="优惠券数" width="100" />
        <el-table-column prop="created_at" label="注册时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleViewDetail(row)">详情</el-button>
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
      v-model="tagDialogVisible"
      title="添加标签"
      width="400px"
      :close-on-click-modal="false"
    >
      <el-form :model="tagForm" label-width="80px">
        <el-form-item label="标签名称">
          <el-input
            v-model="tagForm.tag_name"
            placeholder="请输入标签名称，如：复购"
            clearable
          >
            <template #prepend>
              <el-select v-model="tagForm.selected_tag" placeholder="选择已有标签" @change="handleSelectTag">
                <el-option
                  v-for="tag in availableTags"
                  :key="tag.tag_name"
                  :label="tag.tag_name"
                  :value="tag.tag_name"
                />
              </el-select>
            </template>
          </el-input>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="tagDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleTagSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { userApi } from '@/api'
import { Search, Plus } from '@element-plus/icons-vue'

const router = useRouter()

const loading = ref(false)
const users = ref([])
const availableTags = ref([])

const searchForm = reactive({
  nickname: '',
  phone: '',
  tag: ''
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const tagDialogVisible = ref(false)
const currentUser = ref({})
const tagForm = reactive({
  tag_name: '',
  selected_tag: ''
})

const fetchUsers = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      pageSize: pagination.pageSize
    }

    if (searchForm.nickname) params.nickname = searchForm.nickname
    if (searchForm.phone) params.phone = searchForm.phone
    if (searchForm.tag) params.tag = searchForm.tag

    const result = await userApi.getUsers(params)
    users.value = result.data.users
    pagination.total = result.data.pagination.total
  } catch (error) {
    console.error('获取用户列表失败:', error)
  } finally {
    loading.value = false
  }
}

const fetchTags = async () => {
  try {
    const result = await userApi.getUserTags()
    availableTags.value = result.data
  } catch (error) {
    console.error('获取标签列表失败:', error)
  }
}

const handleSearch = () => {
  pagination.page = 1
  fetchUsers()
}

const handleReset = () => {
  searchForm.nickname = ''
  searchForm.phone = ''
  searchForm.tag = ''
  pagination.page = 1
  fetchUsers()
}

const handleViewDetail = (row) => {
  router.push(`/users/${row.id}`)
}

const handleAddTag = (row) => {
  currentUser.value = row
  tagForm.tag_name = ''
  tagForm.selected_tag = ''
  tagDialogVisible.value = true
}

const handleSelectTag = (value) => {
  tagForm.tag_name = value
}

const handleTagSubmit = async () => {
  if (!tagForm.tag_name.trim()) {
    ElMessage.warning('请输入标签名称')
    return
  }

  try {
    await userApi.addUserTag(currentUser.value.id, { tag_name: tagForm.tag_name.trim() })
    ElMessage.success('标签添加成功')
    tagDialogVisible.value = false
    fetchUsers()
    fetchTags()
  } catch (error) {
    console.error('添加标签失败:', error)
  }
}

const handleRemoveTag = async (row, tag) => {
  try {
    await ElMessageBox.confirm(
      `确定要移除标签「${tag.tag_name}」吗？`,
      '移除标签确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    await userApi.removeUserTag(row.id, tag.id)

    ElMessage.success('标签移除成功')
    fetchUsers()
    fetchTags()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('移除标签失败:', error)
    }
  }
}

const handleSizeChange = (val) => {
  pagination.pageSize = val
  fetchUsers()
}

const handleCurrentChange = (val) => {
  pagination.page = val
  fetchUsers()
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
  fetchUsers()
  fetchTags()
})
</script>

<style scoped>
.users-page {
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

.tags-container {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>
