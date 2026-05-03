<template>
  <div class="refunds-page">
    <el-card class="search-card">
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="订单号">
          <el-input
            v-model="searchForm.order_no"
            placeholder="请输入订单号"
            clearable
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item label="售后类型">
          <el-select
            v-model="searchForm.refund_type"
            placeholder="请选择售后类型"
            clearable
            style="width: 150px"
          >
            <el-option label="仅退款" value="refund" />
            <el-option label="退货退款" value="return" />
          </el-select>
        </el-form-item>
        <el-form-item label="审核状态">
          <el-select
            v-model="searchForm.status"
            placeholder="请选择审核状态"
            clearable
            style="width: 150px"
          >
            <el-option label="待审核" value="pending" />
            <el-option label="已通过" value="approved" />
            <el-option label="已拒绝" value="rejected" />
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
          <span>售后管理</span>
        </div>
      </template>

      <el-table
        v-loading="loading"
        :data="refunds"
        style="width: 100%"
        stripe
      >
        <el-table-column prop="refund_no" label="售后单号" width="220" />
        <el-table-column prop="order_no" label="订单号" width="220" />
        <el-table-column label="用户信息" width="180">
          <template #default="{ row }">
            <div class="user-info">
              <div class="user-name">{{ row.receiver_name || '匿名用户' }}</div>
              <div class="user-phone">{{ row.receiver_phone }}</div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="refund_type" label="售后类型" width="120">
          <template #default="{ row }">
            <el-tag :type="row.refund_type === 'refund' ? 'warning' : 'danger'">
              {{ row.refund_type === 'refund' ? '仅退款' : '退货退款' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="reason" label="售后原因" min-width="200">
          <template #default="{ row }">
            <div class="reason-text">
              {{ row.reason }}
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="amount" label="退款金额" width="120">
          <template #default="{ row }">
            <span class="refund-amount">¥{{ row.amount }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="审核状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getRefundStatusType(row.status)">
              {{ getRefundStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="apply_time" label="申请时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.apply_time) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleViewDetail(row)">
              详情
            </el-button>
            <el-button
              v-if="row.status === 'pending'"
              type="success"
              link
              @click="handleAudit(row, 'approved')"
            >
              通过
            </el-button>
            <el-button
              v-if="row.status === 'pending'"
              type="danger"
              link
              @click="handleAudit(row, 'rejected')"
            >
              拒绝
            </el-button>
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
      v-model="detailDialogVisible"
      title="售后详情"
      width="600px"
    >
      <el-descriptions :column="2" border>
        <el-descriptions-item label="售后单号">
          {{ currentRefund.refund_no }}
        </el-descriptions-item>
        <el-descriptions-item label="订单号">
          {{ currentRefund.order_no }}
        </el-descriptions-item>
        <el-descriptions-item label="售后类型">
          <el-tag :type="currentRefund.refund_type === 'refund' ? 'warning' : 'danger'">
            {{ currentRefund.refund_type === 'refund' ? '仅退款' : '退货退款' }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="审核状态">
          <el-tag :type="getRefundStatusType(currentRefund.status)">
            {{ getRefundStatusText(currentRefund.status) }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="退款金额">
          <span class="refund-amount">¥{{ currentRefund.amount }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="订单实付">
          ¥{{ currentRefund.pay_amount }}
        </el-descriptions-item>
        <el-descriptions-item label="申请时间" :span="2">
          {{ formatDate(currentRefund.apply_time) }}
        </el-descriptions-item>
        <el-descriptions-item label="售后原因" :span="2">
          {{ currentRefund.reason }}
        </el-descriptions-item>
        <el-descriptions-item v-if="currentRefund.audit_time" label="审核时间" :span="2">
          {{ formatDate(currentRefund.audit_time) }}
        </el-descriptions-item>
        <el-descriptions-item v-if="currentRefund.audit_remark" label="审核备注" :span="2">
          {{ currentRefund.audit_remark }}
        </el-descriptions-item>
      </el-descriptions>

      <el-divider v-if="currentRefund.items && currentRefund.items.length > 0">
        商品明细
      </el-divider>
      <el-table v-if="currentRefund.items && currentRefund.items.length > 0" :data="currentRefund.items" style="width: 100%">
        <el-table-column prop="product_title" label="商品名称" min-width="200" />
        <el-table-column label="规格" width="150">
          <template #default="{ row }">
            <div v-if="row.sku_specs" class="sku-specs">
              <span v-for="(value, key) in parseSkuSpecs(row.sku_specs)" :key="key">
                {{ key }}: {{ value }}
              </span>
            </div>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="price" label="单价" width="100">
          <template #default="{ row }">
            ¥{{ row.price }}
          </template>
        </el-table-column>
        <el-table-column prop="quantity" label="数量" width="80" />
        <el-table-column prop="subtotal" label="小计" width="100">
          <template #default="{ row }">
            ¥{{ row.subtotal }}
          </template>
        </el-table-column>
      </el-table>
      <template #footer>
        <el-button @click="detailDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="auditDialogVisible"
      :title="auditStatus === 'approved' ? '通过售后申请' : '拒绝售后申请'"
      width="500px"
    >
      <el-form :model="auditForm" label-width="100px">
        <el-form-item label="审核备注">
          <el-input
            v-model="auditForm.audit_remark"
            type="textarea"
            :rows="4"
            placeholder="请输入审核备注（可选）"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="auditDialogVisible = false">取消</el-button>
        <el-button :type="auditStatus === 'approved' ? 'success' : 'danger'" @click="handleSubmitAudit">
          确认{{ auditStatus === 'approved' ? '通过' : '拒绝' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { orderApi } from '@/api'

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const refunds = ref([])

const searchForm = reactive({
  order_no: '',
  refund_type: '',
  status: ''
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const detailDialogVisible = ref(false)
const auditDialogVisible = ref(false)
const currentRefund = ref({})
const currentRefundId = ref(null)
const auditStatus = ref('approved')

const auditForm = reactive({
  audit_remark: ''
})

const fetchRefunds = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      pageSize: pagination.pageSize
    }

    if (searchForm.order_no) params.order_no = searchForm.order_no
    if (searchForm.refund_type) params.refund_type = searchForm.refund_type
    if (searchForm.status) params.status = searchForm.status

    const result = await orderApi.getRefunds(params)
    refunds.value = result.data.refunds
    pagination.total = result.data.pagination.total
  } catch (error) {
    console.error('获取售后列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.page = 1
  fetchRefunds()
}

const handleReset = () => {
  searchForm.order_no = ''
  searchForm.refund_type = ''
  searchForm.status = ''
  pagination.page = 1
  fetchRefunds()
}

const handleSizeChange = (val) => {
  pagination.pageSize = val
  fetchRefunds()
}

const handleCurrentChange = (val) => {
  pagination.page = val
  fetchRefunds()
}

const handleViewDetail = async (row) => {
  try {
    const result = await orderApi.getRefund(row.id)
    currentRefund.value = result.data
    detailDialogVisible.value = true
  } catch (error) {
    console.error('获取售后详情失败:', error)
    ElMessage.error('获取售后详情失败')
  }
}

const handleAudit = (row, status) => {
  currentRefundId.value = row.id
  auditStatus.value = status
  auditForm.audit_remark = ''
  auditDialogVisible.value = true
}

const handleSubmitAudit = async () => {
  try {
    await orderApi.auditRefund(currentRefundId.value, {
      status: auditStatus.value,
      audit_remark: auditForm.audit_remark
    })
    ElMessage.success(auditStatus.value === 'approved' ? '售后审核通过' : '售后审核拒绝')
    auditDialogVisible.value = false
    fetchRefunds()
  } catch (error) {
    console.error('审核售后失败:', error)
  }
}

const parseSkuSpecs = (specs) => {
  try {
    if (!specs) return {}
    let parsed = JSON.parse(specs)
    if (typeof parsed === 'string') {
      try {
        parsed = JSON.parse(parsed)
      } catch (e) {
        return {}
      }
    }
    return parsed
  } catch (e) {
    return {}
  }
}

const getRefundStatusType = (status) => {
  const typeMap = {
    pending: 'warning',
    approved: 'success',
    rejected: 'danger'
  }
  return typeMap[status] || 'info'
}

const getRefundStatusText = (status) => {
  const textMap = {
    pending: '待审核',
    approved: '已通过',
    rejected: '已拒绝'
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
  const orderId = route.query.order_id
  if (orderId) {
    searchForm.order_no = orderId
  }
  fetchRefunds()
})
</script>

<style scoped>
.refunds-page {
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

.user-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.user-name {
  font-size: 14px;
  color: #303133;
}

.user-phone {
  font-size: 12px;
  color: #909399;
}

.reason-text {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
}

.refund-amount {
  color: #f56c6c;
  font-weight: bold;
  font-size: 14px;
}

.pagination-container {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

.sku-specs {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.sku-specs span {
  font-size: 12px;
  color: #606266;
  background: #f5f7fa;
  padding: 2px 6px;
  border-radius: 3px;
}
</style>
