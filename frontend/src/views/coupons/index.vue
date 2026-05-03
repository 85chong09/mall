<template>
  <div class="coupons-page">
    <el-card class="search-card">
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="优惠券类型">
          <el-select
            v-model="searchForm.type"
            placeholder="请选择类型"
            clearable
            style="width: 150px"
          >
            <el-option label="满减券" value="full_reduction" />
            <el-option label="折扣券" value="discount" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select
            v-model="searchForm.status"
            placeholder="请选择状态"
            clearable
            style="width: 120px"
          >
            <el-option label="启用" value="active" />
            <el-option label="停用" value="inactive" />
          </el-select>
        </el-form-item>
        <el-form-item label="发放方式">
          <el-select
            v-model="searchForm.distribution_type"
            placeholder="请选择发放方式"
            clearable
            style="width: 150px"
          >
            <el-option label="全场领取" value="public" />
            <el-option label="手动发放" value="manual" />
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
          <span>优惠券列表</span>
          <el-button type="primary" @click="handleAddCoupon">
            <el-icon><Plus /></el-icon>
            创建优惠券
          </el-button>
        </div>
      </template>

      <el-table
        v-loading="loading"
        :data="coupons"
        style="width: 100%"
        stripe
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="优惠券名称" min-width="200" />
        <el-table-column prop="type" label="类型" width="100">
          <template #default="{ row }">
            <el-tag :type="row.type === 'full_reduction' ? 'danger' : 'success'">
              {{ getTypeText(row.type) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="discount_value" label="优惠值" width="120">
          <template #default="{ row }">
            <span v-if="row.type === 'full_reduction'">
              减 ¥{{ row.discount_value }}
            </span>
            <span v-else>
              {{ row.discount_value }} 折
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="min_amount" label="使用门槛" width="100">
          <template #default="{ row }">
            {{ row.min_amount > 0 ? `满 ¥${row.min_amount}` : '无门槛' }}
          </template>
        </el-table-column>
        <el-table-column prop="total_count" label="发放进度" width="150">
          <template #default="{ row }">
            <div class="progress-container">
              <el-progress 
                :percentage="getReceivePercentage(row)" 
                :stroke-width="10"
                :text-inside="true"
              />
              <span class="progress-text">{{ row.receive_count }}/{{ row.total_count }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="distribution_type" label="发放方式" width="100">
          <template #default="{ row }">
            <el-tag :type="row.distribution_type === 'public' ? 'primary' : 'warning'">
              {{ getDistributionTypeText(row.distribution_type) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status === 'active' ? 'success' : 'info'">
              {{ row.status === 'active' ? '启用' : '停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="validity" label="有效期" width="200">
          <template #default="{ row }">
            <div class="validity-text">
              <div v-if="row.start_time || row.end_time">
                <span v-if="row.start_time">{{ formatDate(row.start_time) }}</span>
                <span v-if="row.start_time && row.end_time"> 至 </span>
                <span v-if="row.end_time">{{ formatDate(row.end_time) }}</span>
              </div>
              <span v-else class="no-limit">永久有效</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="280" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleEdit(row)">编辑</el-button>
            <el-button 
              v-if="row.distribution_type === 'manual'" 
              type="success" 
              link 
              @click="handleDistribute(row)"
            >
              发放
            </el-button>
            <el-button type="warning" link @click="handleViewRecords(row)">领取记录</el-button>
            <el-button
              :type="row.status === 'active' ? 'warning' : 'success'"
              link
              @click="handleToggleStatus(row)"
            >
              {{ row.status === 'active' ? '停用' : '启用' }}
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
      :close-on-click-modal="false"
    >
      <el-form :model="couponForm" :rules="couponRules" ref="couponFormRef" label-width="120px">
        <el-form-item label="优惠券名称" prop="name">
          <el-input v-model="couponForm.name" placeholder="请输入优惠券名称" maxlength="50" show-word-limit />
        </el-form-item>
        
        <el-form-item label="优惠券类型" prop="type">
          <el-radio-group v-model="couponForm.type">
            <el-radio value="full_reduction">满减券</el-radio>
            <el-radio value="discount">折扣券</el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="优惠值" prop="discount_value">
          <el-input-number 
            v-model="couponForm.discount_value" 
            :min="0.1" 
            :max="couponForm.type === 'discount' ? 10 : 99999"
            :precision="couponForm.type === 'discount' ? 1 : 2"
            :step="couponForm.type === 'discount' ? 0.1 : 1"
          />
          <span class="unit-text">
            {{ couponForm.type === 'full_reduction' ? '元' : '折' }}
          </span>
          <el-text class="tip-text" type="info">
            （折扣券范围：0.1-10折，如 8.5 表示8.5折）
          </el-text>
        </el-form-item>

        <el-form-item label="使用门槛" prop="min_amount">
          <el-input-number 
            v-model="couponForm.min_amount" 
            :min="0" 
            :max="99999"
            :precision="2"
          />
          <span class="unit-text">元</span>
          <el-text class="tip-text" type="info">
            （0 表示无门槛）
          </el-text>
        </el-form-item>

        <el-form-item label="有效期开始">
          <el-date-picker
            v-model="couponForm.start_time"
            type="datetime"
            placeholder="选择开始日期时间"
            value-format="YYYY-MM-DD HH:mm:ss"
            style="width: 220px"
          />
          <el-text class="tip-text" type="info">
            （不选表示无开始时间限制）
          </el-text>
        </el-form-item>

        <el-form-item label="有效期结束">
          <el-date-picker
            v-model="couponForm.end_time"
            type="datetime"
            placeholder="选择结束日期时间"
            value-format="YYYY-MM-DD HH:mm:ss"
            style="width: 220px"
          />
          <el-text class="tip-text" type="info">
            （不选表示永久有效）
          </el-text>
        </el-form-item>

        <el-form-item label="发放数量" prop="total_count">
          <el-input-number 
            v-model="couponForm.total_count" 
            :min="1" 
            :max="999999"
          />
          <span class="unit-text">张</span>
        </el-form-item>

        <el-form-item label="每人限领" prop="per_user_limit">
          <el-input-number 
            v-model="couponForm.per_user_limit" 
            :min="1" 
            :max="999"
          />
          <span class="unit-text">张</span>
        </el-form-item>

        <el-form-item label="发放方式" prop="distribution_type">
          <el-radio-group v-model="couponForm.distribution_type">
            <el-radio value="public">全场领取</el-radio>
            <el-radio value="manual">手动发放</el-radio>
          </el-radio-group>
          <el-text class="tip-text" type="info">
            （全场领取：用户可主动领取；手动发放：仅管理员可发放给指定用户）
          </el-text>
        </el-form-item>

        <el-form-item label="状态">
          <el-switch
            v-model="couponForm.status"
            active-text="启用"
            inactive-text="停用"
            active-value="active"
            inactive-value="inactive"
          />
        </el-form-item>

        <el-form-item label="描述">
          <el-input
            v-model="couponForm.description"
            type="textarea"
            :rows="3"
            placeholder="请输入优惠券描述（选填）"
            maxlength="500"
            show-word-limit
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="distributeDialogVisible"
      title="手动发放优惠券"
      width="600px"
      :close-on-click-modal="false"
    >
      <el-form :model="distributeForm" :rules="distributeRules" ref="distributeFormRef" label-width="100px">
        <el-form-item label="发放数量">
          <el-input-number 
            v-model="distributeForm.quantity" 
            :min="1" 
            :max="currentCoupon.total_count - currentCoupon.receive_count"
          />
          <span class="unit-text">张</span>
          <el-text class="tip-text" type="info">
            （剩余：{{ currentCoupon.total_count - currentCoupon.receive_count }} 张）
          </el-text>
        </el-form-item>
        
        <el-form-item label="选择用户" prop="selectedUsers">
          <el-select
            v-model="distributeForm.selectedUserIds"
            multiple
            filterable
            remote
            reserve-keyword
            placeholder="请输入昵称或手机号搜索用户"
            :remote-method="searchUsers"
            :loading="userSearchLoading"
            style="width: 100%"
          >
            <el-option
              v-for="item in userOptions"
              :key="item.id"
              :label="`${item.nickname || '未设置昵称'} (${item.phone || '未绑定手机'})`"
              :value="item.id"
            />
          </el-select>
          <el-text class="tip-text" type="info" style="display: block; margin-top: 8px;">
            提示：只能选择已存在的用户进行发放。如需发放给新用户，请先在用户管理中添加。
          </el-text>
        </el-form-item>

        <el-form-item v-if="distributeForm.selectedUserIds.length > 0" label="已选用户">
          <div class="selected-users-container">
            <el-tag
              v-for="userId in distributeForm.selectedUserIds"
              :key="userId"
              closable
              @close="removeSelectedUser(userId)"
              style="margin-right: 8px; margin-bottom: 8px;"
            >
              {{ getUserDisplayText(userId) }}
            </el-tag>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="distributeDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleDistributeSubmit">确认发放</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="recordsDialogVisible"
      title="优惠券领取记录"
      width="900px"
    >
      <div class="records-info">
        <el-descriptions :column="4" border>
          <el-descriptions-item label="优惠券名称">{{ currentCoupon.name }}</el-descriptions-item>
          <el-descriptions-item label="类型">{{ getTypeText(currentCoupon.type) }}</el-descriptions-item>
          <el-descriptions-item label="优惠值">
            {{ currentCoupon.type === 'full_reduction' ? `减 ¥${currentCoupon.discount_value}` : `${currentCoupon.discount_value} 折` }}
          </el-descriptions-item>
          <el-descriptions-item label="领取进度">
            {{ currentCoupon.receive_count }}/{{ currentCoupon.total_count }}
          </el-descriptions-item>
        </el-descriptions>
      </div>

      <el-table
        v-loading="recordsLoading"
        :data="userCoupons"
        style="width: 100%; margin-top: 20px"
        stripe
      >
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="user_id" label="用户ID" width="100" />
        <el-table-column prop="user_name" label="用户名" width="120">
          <template #default="{ row }">
            {{ row.user_name || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="user_phone" label="手机号" width="130">
          <template #default="{ row }">
            {{ row.user_phone || '-' }}
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getUserCouponStatusType(row.status)">
              {{ getUserCouponStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="received_at" label="领取时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.received_at) }}
          </template>
        </el-table-column>
        <el-table-column prop="used_at" label="使用时间" width="180">
          <template #default="{ row }">
            {{ row.used_at ? formatDate(row.used_at) : '-' }}
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-container">
        <el-pagination
          v-model:current-page="recordsPagination.page"
          v-model:page-size="recordsPagination.pageSize"
          :page-sizes="[10, 20, 50]"
          :total="recordsPagination.total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleRecordsSizeChange"
          @current-change="handleRecordsCurrentChange"
        />
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { couponApi, userApi } from '@/api'
import { Search, Plus } from '@element-plus/icons-vue'

const loading = ref(false)
const coupons = ref([])
const dialogVisible = ref(false)
const couponFormRef = ref(null)
const editingId = ref(null)

const searchForm = reactive({
  type: '',
  status: '',
  distribution_type: ''
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const couponForm = reactive({
  name: '',
  type: 'full_reduction',
  discount_value: 10,
  min_amount: 0,
  start_time: null,
  end_time: null,
  total_count: 100,
  per_user_limit: 1,
  distribution_type: 'public',
  status: 'active',
  description: ''
})

const couponRules = {
  name: [
    { required: true, message: '请输入优惠券名称', trigger: 'blur' },
    { max: 50, message: '名称不能超过50个字符', trigger: 'blur' }
  ],
  type: [
    { required: true, message: '请选择优惠券类型', trigger: 'change' }
  ],
  discount_value: [
    { required: true, message: '请输入优惠值', trigger: 'blur' }
  ],
  total_count: [
    { required: true, message: '请输入发放数量', trigger: 'blur' },
    { type: 'number', min: 1, message: '发放数量至少为1', trigger: 'blur' }
  ],
  distribution_type: [
    { required: true, message: '请选择发放方式', trigger: 'change' }
  ]
}

const dialogTitle = computed(() => {
  return editingId.value ? '编辑优惠券' : '创建优惠券'
})

const distributeDialogVisible = ref(false)
const distributeFormRef = ref(null)
const currentCoupon = ref({})
const userSearchLoading = ref(false)
const userOptions = ref([])
const selectedUsersMap = ref(new Map())

const distributeForm = reactive({
  quantity: 1,
  selectedUserIds: []
})

const distributeRules = {
  selectedUserIds: [
    { 
      validator: (rule, value, callback) => {
        if (!value || value.length === 0) {
          callback(new Error('请至少选择一个用户'))
        } else {
          callback()
        }
      },
      trigger: 'change'
    }
  ]
}

const recordsDialogVisible = ref(false)
const recordsLoading = ref(false)
const userCoupons = ref([])

const recordsPagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const fetchCoupons = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      pageSize: pagination.pageSize
    }

    if (searchForm.type) params.type = searchForm.type
    if (searchForm.status) params.status = searchForm.status
    if (searchForm.distribution_type) params.distribution_type = searchForm.distribution_type

    const result = await couponApi.getCoupons(params)
    coupons.value = result.data.coupons
    pagination.total = result.data.pagination.total
  } catch (error) {
    console.error('获取优惠券列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.page = 1
  fetchCoupons()
}

const handleReset = () => {
  searchForm.type = ''
  searchForm.status = ''
  searchForm.distribution_type = ''
  pagination.page = 1
  fetchCoupons()
}

const handleAddCoupon = () => {
  editingId.value = null
  resetCouponForm()
  dialogVisible.value = true
}

const handleEdit = (row) => {
  editingId.value = row.id
  couponForm.name = row.name
  couponForm.type = row.type
  couponForm.discount_value = row.discount_value
  couponForm.min_amount = row.min_amount
  couponForm.start_time = row.start_time || null
  couponForm.end_time = row.end_time || null
  couponForm.total_count = row.total_count
  couponForm.per_user_limit = row.per_user_limit
  couponForm.distribution_type = row.distribution_type
  couponForm.status = row.status
  couponForm.description = row.description || ''
  
  dialogVisible.value = true
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除优惠券「${row.name}」吗？`,
      '删除确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    await couponApi.deleteCoupon(row.id)
    ElMessage.success('删除成功')
    fetchCoupons()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除优惠券失败:', error)
    }
  }
}

const handleToggleStatus = async (row) => {
  try {
    const newStatus = row.status === 'active' ? 'inactive' : 'active'
    const actionText = newStatus === 'active' ? '启用' : '停用'
    
    await couponApi.updateCouponStatus(row.id, { status: newStatus })
    ElMessage.success(`${actionText}成功`)
    fetchCoupons()
  } catch (error) {
    console.error('更新状态失败:', error)
  }
}

const handleSubmit = async () => {
  if (!couponFormRef.value) return
  
  await couponFormRef.value.validate(async (valid) => {
    if (valid) {
      try {
        const data = {
          name: couponForm.name,
          type: couponForm.type,
          discount_value: couponForm.discount_value,
          min_amount: couponForm.min_amount,
          start_time: couponForm.start_time,
          end_time: couponForm.end_time,
          total_count: couponForm.total_count,
          per_user_limit: couponForm.per_user_limit,
          distribution_type: couponForm.distribution_type,
          status: couponForm.status,
          description: couponForm.description
        }

        if (editingId.value) {
          await couponApi.updateCoupon(editingId.value, data)
          ElMessage.success('更新成功')
        } else {
          await couponApi.createCoupon(data)
          ElMessage.success('创建成功')
        }
        dialogVisible.value = false
        fetchCoupons()
      } catch (error) {
        console.error('提交失败:', error)
      }
    }
  })
}

const resetCouponForm = () => {
  couponForm.name = ''
  couponForm.type = 'full_reduction'
  couponForm.discount_value = 10
  couponForm.min_amount = 0
  couponForm.start_time = null
  couponForm.end_time = null
  couponForm.total_count = 100
  couponForm.per_user_limit = 1
  couponForm.distribution_type = 'public'
  couponForm.status = 'active'
  couponForm.description = ''
}

const handleSizeChange = (val) => {
  pagination.pageSize = val
  fetchCoupons()
}

const handleCurrentChange = (val) => {
  pagination.page = val
  fetchCoupons()
}

const handleDistribute = (row) => {
  currentCoupon.value = row
  distributeForm.quantity = 1
  distributeForm.selectedUserIds = []
  userOptions.value = []
  selectedUsersMap.value.clear()
  distributeDialogVisible.value = true
}

const searchUsers = async (query) => {
  if (!query || query.trim() === '') {
    userOptions.value = []
    return
  }

  userSearchLoading.value = true
  try {
    const result = await userApi.searchUsers({ keyword: query, page: 1, pageSize: 20 })
    userOptions.value = result.data.users || []
    
    // 缓存用户信息
    for (const user of userOptions.value) {
      selectedUsersMap.value.set(user.id, user)
    }
  } catch (error) {
    console.error('搜索用户失败:', error)
    userOptions.value = []
  } finally {
    userSearchLoading.value = false
  }
}

const getUserDisplayText = (userId) => {
  const user = selectedUsersMap.value.get(userId)
  if (user) {
    return `${user.nickname || '未设置昵称'} (${user.phone || '未绑定手机'})`
  }
  return `用户ID: ${userId}`
}

const removeSelectedUser = (userId) => {
  const index = distributeForm.selectedUserIds.indexOf(userId)
  if (index > -1) {
    distributeForm.selectedUserIds.splice(index, 1)
  }
}

const handleDistributeSubmit = async () => {
  if (!distributeFormRef.value) return
  
  await distributeFormRef.value.validate(async (valid) => {
    if (!valid) return

    if (distributeForm.selectedUserIds.length === 0) {
      ElMessage.warning('请至少选择一个用户')
      return
    }

    if (distributeForm.selectedUserIds.length > currentCoupon.value.total_count - currentCoupon.value.receive_count) {
      ElMessage.warning('发放数量不能超过剩余数量')
      return
    }

    const users = distributeForm.selectedUserIds.map(userId => ({
      user_id: userId
    }))

    try {
      const result = await couponApi.distributeCoupon(currentCoupon.value.id, { users })
      ElMessage.success(result.data.message)
      distributeDialogVisible.value = false
      fetchCoupons()
    } catch (error) {
      console.error('发放失败:', error)
    }
  })
}

const handleViewRecords = (row) => {
  currentCoupon.value = row
  userCoupons.value = []
  recordsPagination.page = 1
  recordsPagination.pageSize = 10
  recordsPagination.total = 0
  recordsDialogVisible.value = true
  fetchUserCoupons()
}

const fetchUserCoupons = async () => {
  recordsLoading.value = true
  try {
    const params = {
      page: recordsPagination.page,
      pageSize: recordsPagination.pageSize
    }

    const result = await couponApi.getCouponUserCoupons(currentCoupon.value.id, params)
    userCoupons.value = result.data.userCoupons
    recordsPagination.total = result.data.pagination.total
  } catch (error) {
    console.error('获取用户优惠券失败:', error)
  } finally {
    recordsLoading.value = false
  }
}

const handleRecordsSizeChange = (val) => {
  recordsPagination.pageSize = val
  fetchUserCoupons()
}

const handleRecordsCurrentChange = (val) => {
  recordsPagination.page = val
  fetchUserCoupons()
}

const getTypeText = (type) => {
  const textMap = {
    full_reduction: '满减券',
    discount: '折扣券'
  }
  return textMap[type] || type
}

const getDistributionTypeText = (type) => {
  const textMap = {
    public: '全场领取',
    manual: '手动发放'
  }
  return textMap[type] || type
}

const getReceivePercentage = (row) => {
  if (row.total_count === 0) return 0
  return Math.round((row.receive_count / row.total_count) * 100)
}

const getUserCouponStatusText = (status) => {
  const textMap = {
    unused: '未使用',
    used: '已使用',
    expired: '已过期'
  }
  return textMap[status] || status
}

const getUserCouponStatusType = (status) => {
  const typeMap = {
    unused: 'primary',
    used: 'success',
    expired: 'info'
  }
  return typeMap[status] || 'info'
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
  fetchCoupons()
})
</script>

<style scoped>
.coupons-page {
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

.progress-container {
  width: 120px;
}

.progress-text {
  font-size: 12px;
  color: #909399;
  text-align: center;
  margin-top: 4px;
}

.validity-text {
  font-size: 12px;
  color: #606266;
  line-height: 1.5;
}

.no-limit {
  color: #909399;
}

.unit-text {
  margin-left: 8px;
  margin-right: 8px;
  color: #606266;
}

.tip-text {
  font-size: 12px;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.user-list-container {
  width: 100%;
}

.user-item {
  display: flex;
  align-items: center;
  margin-bottom: 10px;
}

.records-info {
  margin-bottom: 10px;
}
</style>
