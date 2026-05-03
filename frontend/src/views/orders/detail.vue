<template>
  <div class="order-detail-page">
    <el-card class="header-card">
      <div class="order-header">
        <div class="order-status-info">
          <el-tag :type="getOrderStatusType(order.order_status)" size="large">
            {{ getOrderStatusText(order.order_status) }}
          </el-tag>
          <span class="status-tip">{{ getOrderStatusTip(order.order_status) }}</span>
        </div>
        <div class="order-actions">
          <el-button type="primary" @click="handleBack">
            <el-icon><ArrowLeft /></el-icon>
            返回列表
          </el-button>
        </div>
      </div>
    </el-card>

    <el-row :gutter="20">
      <el-col :span="16">
        <el-card class="info-card">
          <template #header>
            <div class="card-title">
              <el-icon><Document /></el-icon>
              订单信息
            </div>
          </template>
          <el-descriptions :column="3" border>
            <el-descriptions-item label="订单号">
              {{ order.order_no }}
              <el-tooltip content="复制订单号">
                <el-button type="primary" link @click="copyOrderNo">
                  <el-icon><CopyDocument /></el-icon>
                </el-button>
              </el-tooltip>
            </el-descriptions-item>
            <el-descriptions-item label="创建时间">
              {{ formatDate(order.created_at) }}
            </el-descriptions-item>
            <el-descriptions-item label="支付时间">
              {{ formatDate(order.paid_at) || '未支付' }}
            </el-descriptions-item>
            <el-descriptions-item label="支付状态">
              <el-tag :type="getPayStatusType(order.pay_status)">
                {{ getPayStatusText(order.pay_status) }}
              </el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="订单状态">
              <el-tag :type="getOrderStatusType(order.order_status)">
                {{ getOrderStatusText(order.order_status) }}
              </el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="订单标签">
              <div class="tags-display">
                <el-tag
                  v-for="tag in order.tags"
                  :key="tag.id"
                  size="small"
                  closable
                  @close="handleRemoveTag(tag)"
                >
                  {{ tag.tag_name }}
                </el-tag>
                <el-button type="primary" link size="small" @click="handleAddTag">
                  <el-icon><Plus /></el-icon>
                  添加标签
                </el-button>
              </div>
            </el-descriptions-item>
          </el-descriptions>
        </el-card>

        <el-card class="info-card">
          <template #header>
            <div class="card-title">
              <el-icon><Goods /></el-icon>
              商品明细
            </div>
          </template>
          <el-table :data="order.items" style="width: 100%">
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
                <span class="subtotal-price">¥{{ row.subtotal }}</span>
              </template>
            </el-table-column>
          </el-table>
        </el-card>

        <el-card class="info-card">
          <template #header>
            <div class="card-title">
              <el-icon><Location /></el-icon>
              收货地址
            </div>
          </template>
          <el-descriptions :column="2" border>
            <el-descriptions-item label="收货人">
              {{ order.receiver_name }}
            </el-descriptions-item>
            <el-descriptions-item label="联系电话">
              {{ order.receiver_phone }}
            </el-descriptions-item>
            <el-descriptions-item label="收货地址" :span="2">
              {{ order.receiver_address }}
            </el-descriptions-item>
          </el-descriptions>
        </el-card>

        <el-card class="info-card">
          <template #header>
            <div class="card-title">
              <el-icon><Van /></el-icon>
              物流信息
            </div>
            <el-button
              v-if="order.order_status !== 'pending' && order.order_status !== 'cancelled'"
              type="primary"
              link
              size="small"
              @click="handleEditLogistics"
            >
              <el-icon><Edit /></el-icon>
              {{ order.logistics ? '编辑' : '录入' }}
            </el-button>
          </template>
          <el-descriptions v-if="order.logistics" :column="2" border>
            <el-descriptions-item label="物流公司">
              {{ order.logistics.logistics_company }}
            </el-descriptions-item>
            <el-descriptions-item label="物流单号">
              {{ order.logistics.tracking_number }}
            </el-descriptions-item>
            <el-descriptions-item label="物流状态">
              <el-tag :type="getLogisticsStatusType(order.logistics.status)">
                {{ getLogisticsStatusText(order.logistics.status) }}
              </el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="发货时间">
              {{ formatDate(order.logistics.shipped_at) }}
            </el-descriptions-item>
          </el-descriptions>
          <el-empty v-else description="暂无物流信息" />
        </el-card>

        <el-card v-if="order.refunds && order.refunds.length > 0" class="info-card">
          <template #header>
            <div class="card-title">
              <el-icon><Warning /></el-icon>
              售后记录
            </div>
          </template>
          <el-table :data="order.refunds" style="width: 100%">
            <el-table-column prop="refund_no" label="售后单号" width="200" />
            <el-table-column prop="refund_type" label="售后类型" width="100">
              <template #default="{ row }">
                <el-tag :type="row.refund_type === 'refund' ? 'warning' : 'danger'">
                  {{ row.refund_type === 'refund' ? '仅退款' : '退货退款' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="reason" label="售后原因" min-width="200" />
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
          </el-table>
        </el-card>
      </el-col>

      <el-col :span="8">
        <el-card class="price-card">
          <template #header>
            <div class="card-title">
              <el-icon><Money /></el-icon>
              价格信息
            </div>
          </template>
          <div class="price-info">
            <div class="price-item">
              <span class="price-label">商品总价</span>
              <span class="price-value">¥{{ order.total_amount }}</span>
            </div>
            <div class="price-item" v-if="order.discount_amount > 0">
              <span class="price-label">优惠金额</span>
              <span class="price-value discount">-¥{{ order.discount_amount }}</span>
            </div>
            <div class="price-divider"></div>
            <div class="price-item total">
              <span class="price-label">实付金额</span>
              <span class="price-value">¥{{ order.pay_amount }}</span>
            </div>
            <el-button
              v-if="order.pay_status === 'pending'"
              type="primary"
              class="edit-amount-btn"
              @click="handleEditAmount"
            >
              <el-icon><Edit /></el-icon>
              修改金额
            </el-button>
          </div>
        </el-card>

        <el-card class="action-card">
          <template #header>
            <div class="card-title">
              <el-icon><Operation /></el-icon>
              订单操作
            </div>
          </template>
          <div class="action-buttons">
            <el-button
              v-if="order.order_status === 'paid'"
              type="primary"
              @click="handleEditLogistics"
              class="action-btn"
            >
              <el-icon><Van /></el-icon>
              录入物流
            </el-button>
            <el-button
              v-if="order.pay_status === 'pending'"
              type="warning"
              @click="handleEditAmount"
              class="action-btn"
            >
              <el-icon><Money /></el-icon>
              修改金额
            </el-button>
            <el-button
              type="primary"
              @click="handleAddTag"
              class="action-btn"
            >
              <el-icon><CollectionTag /></el-icon>
              添加标签
            </el-button>
            <el-button
              v-if="order.pay_status === 'paid' && order.order_status !== 'refunded'"
              type="danger"
              @click="handleCreateRefund"
              class="action-btn"
            >
              <el-icon><Warning /></el-icon>
              发起售后
            </el-button>
          </div>
        </el-card>

        <el-card class="user-card">
          <template #header>
            <div class="card-title">
              <el-icon><User /></el-icon>
              用户信息
            </div>
          </template>
          <div class="user-info-detail">
            <div class="user-item">
              <span class="user-label">用户名</span>
              <span class="user-value">{{ order.user_name || '未绑定用户' }}</span>
            </div>
            <div class="user-item">
              <span class="user-label">联系电话</span>
              <span class="user-value">{{ order.user_phone || '-' }}</span>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-dialog
      v-model="logisticsDialogVisible"
      title="录入物流信息"
      width="500px"
    >
      <el-form :model="logisticsForm" label-width="100px">
        <el-form-item label="物流公司">
          <el-input v-model="logisticsForm.logistics_company" placeholder="请输入物流公司名称" />
        </el-form-item>
        <el-form-item label="物流单号">
          <el-input v-model="logisticsForm.tracking_number" placeholder="请输入物流单号" />
        </el-form-item>
        <el-form-item label="物流状态">
          <el-select v-model="logisticsForm.status" style="width: 100%">
            <el-option label="已发货" value="shipped" />
            <el-option label="运输中" value="transit" />
            <el-option label="已签收" value="delivered" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="logisticsDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitLogistics">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="amountDialogVisible"
      title="修改订单金额"
      width="500px"
    >
      <el-form :model="amountForm" label-width="100px">
        <el-form-item label="商品总价">
          <el-input-number
            v-model="amountForm.total_amount"
            :precision="2"
            :min="0"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="优惠金额">
          <el-input-number
            v-model="amountForm.discount_amount"
            :precision="2"
            :min="0"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="实付金额">
          <el-input-number
            v-model="amountForm.pay_amount"
            :precision="2"
            :min="0"
            style="width: 100%"
          />
          <div class="amount-tip">实付金额 = 商品总价 - 优惠金额</div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="amountDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitAmount">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="tagDialogVisible"
      title="添加订单标签"
      width="500px"
    >
      <el-form :model="tagForm" label-width="100px">
        <el-form-item label="标签名称">
          <el-input v-model="tagForm.tag_name" placeholder="请输入标签名称" />
        </el-form-item>
        <el-form-item label="常用标签">
          <el-checkbox-group v-model="selectedTags">
            <el-checkbox label="急单">急单</el-checkbox>
            <el-checkbox label="大客户">大客户</el-checkbox>
            <el-checkbox label="新用户">新用户</el-checkbox>
            <el-checkbox label="需要跟进">需要跟进</el-checkbox>
            <el-checkbox label="已电话确认">已电话确认</el-checkbox>
          </el-checkbox-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="tagDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitTag">确定</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="refundDialogVisible"
      title="发起售后申请"
      width="500px"
    >
      <el-form :model="refundForm" label-width="100px">
        <el-form-item label="售后类型">
          <el-radio-group v-model="refundForm.refund_type">
            <el-radio value="refund">仅退款</el-radio>
            <el-radio value="return">退货退款</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="退款金额">
          <el-input-number
            v-model="refundForm.amount"
            :precision="2"
            :min="0"
            :max="order.pay_amount"
            style="width: 100%"
          />
        </el-form-item>
        <el-form-item label="售后原因">
          <el-input
            v-model="refundForm.reason"
            type="textarea"
            :rows="4"
            placeholder="请输入售后原因"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="refundDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmitRefund">提交</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { orderApi } from '@/api'

const route = useRoute()
const router = useRouter()

const orderId = computed(() => route.params.id)

const order = ref({
  id: null,
  order_no: '',
  user_name: '',
  user_phone: '',
  total_amount: 0,
  discount_amount: 0,
  pay_amount: 0,
  pay_status: 'pending',
  order_status: 'pending',
  receiver_name: '',
  receiver_phone: '',
  receiver_address: '',
  remark: '',
  created_at: '',
  paid_at: '',
  items: [],
  logistics: null,
  tags: [],
  refunds: []
})

const logisticsDialogVisible = ref(false)
const amountDialogVisible = ref(false)
const tagDialogVisible = ref(false)
const refundDialogVisible = ref(false)

const logisticsForm = reactive({
  logistics_company: '',
  tracking_number: '',
  status: 'shipped'
})

const amountForm = reactive({
  total_amount: 0,
  discount_amount: 0,
  pay_amount: 0
})

const tagForm = reactive({
  tag_name: ''
})

const selectedTags = ref([])

const refundForm = reactive({
  refund_type: 'refund',
  amount: 0,
  reason: ''
})

const fetchOrderDetail = async () => {
  try {
    const result = await orderApi.getOrder(orderId.value)
    order.value = result.data
  } catch (error) {
    console.error('获取订单详情失败:', error)
    ElMessage.error('获取订单详情失败')
  }
}

const handleBack = () => {
  router.push('/orders')
}

const copyOrderNo = () => {
  navigator.clipboard.writeText(order.value.order_no)
    .then(() => {
      ElMessage.success('订单号已复制')
    })
    .catch(() => {
      ElMessage.error('复制失败')
    })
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

const handleEditLogistics = () => {
  if (order.value.logistics) {
    logisticsForm.logistics_company = order.value.logistics.logistics_company || ''
    logisticsForm.tracking_number = order.value.logistics.tracking_number || ''
    logisticsForm.status = order.value.logistics.status || 'shipped'
  } else {
    logisticsForm.logistics_company = ''
    logisticsForm.tracking_number = ''
    logisticsForm.status = 'shipped'
  }
  logisticsDialogVisible.value = true
}

const handleEditAmount = () => {
  amountForm.total_amount = order.value.total_amount
  amountForm.discount_amount = order.value.discount_amount || 0
  amountForm.pay_amount = order.value.pay_amount
  amountDialogVisible.value = true
}

const handleAddTag = () => {
  tagForm.tag_name = ''
  selectedTags.value = []
  tagDialogVisible.value = true
}

const handleRemoveTag = async (tag) => {
  try {
    await orderApi.removeOrderTag(orderId.value, tag.id)
    ElMessage.success('标签删除成功')
    fetchOrderDetail()
  } catch (error) {
    console.error('删除标签失败:', error)
  }
}

const handleCreateRefund = () => {
  refundForm.refund_type = 'refund'
  refundForm.amount = order.value.pay_amount
  refundForm.reason = ''
  refundDialogVisible.value = true
}

const handleSubmitLogistics = async () => {
  if (!logisticsForm.logistics_company || !logisticsForm.tracking_number) {
    ElMessage.warning('请填写物流公司和单号')
    return
  }

  try {
    await orderApi.updateOrderLogistics(orderId.value, logisticsForm)
    ElMessage.success('物流信息录入成功')
    logisticsDialogVisible.value = false
    fetchOrderDetail()
  } catch (error) {
    console.error('录入物流信息失败:', error)
  }
}

const handleSubmitAmount = async () => {
  try {
    await orderApi.updateOrderAmount(orderId.value, amountForm)
    ElMessage.success('订单金额修改成功')
    amountDialogVisible.value = false
    fetchOrderDetail()
  } catch (error) {
    console.error('修改订单金额失败:', error)
  }
}

const handleSubmitTag = async () => {
  const tagsToAdd = []
  if (tagForm.tag_name) {
    tagsToAdd.push(tagForm.tag_name)
  }
  tagsToAdd.push(...selectedTags.value)

  if (tagsToAdd.length === 0) {
    ElMessage.warning('请输入或选择标签')
    return
  }

  try {
    for (const tag of tagsToAdd) {
      if (tag) {
        await orderApi.addOrderTag(orderId.value, { tag_name: tag })
      }
    }
    ElMessage.success('标签添加成功')
    tagDialogVisible.value = false
    fetchOrderDetail()
  } catch (error) {
    console.error('添加标签失败:', error)
  }
}

const handleSubmitRefund = async () => {
  if (!refundForm.reason) {
    ElMessage.warning('请输入售后原因')
    return
  }

  try {
    await orderApi.createRefund(orderId.value, refundForm)
    ElMessage.success('售后申请提交成功')
    refundDialogVisible.value = false
    fetchOrderDetail()
  } catch (error) {
    console.error('提交售后申请失败:', error)
  }
}

const getPayStatusType = (status) => {
  const typeMap = {
    pending: 'warning',
    paid: 'success',
    refunded: 'info',
    cancelled: 'danger'
  }
  return typeMap[status] || 'info'
}

const getPayStatusText = (status) => {
  const textMap = {
    pending: '待支付',
    paid: '已支付',
    refunded: '已退款',
    cancelled: '已取消'
  }
  return textMap[status] || status
}

const getOrderStatusType = (status) => {
  const typeMap = {
    pending: 'info',
    paid: 'warning',
    shipped: 'primary',
    completed: 'success',
    cancelled: 'danger',
    refunded: 'info'
  }
  return typeMap[status] || 'info'
}

const getOrderStatusText = (status) => {
  const textMap = {
    pending: '待处理',
    paid: '待发货',
    shipped: '已发货',
    completed: '已完成',
    cancelled: '已取消',
    refunded: '已退款'
  }
  return textMap[status] || status
}

const getOrderStatusTip = (status) => {
  const tipMap = {
    pending: '用户未支付，请提醒用户支付或修改订单金额',
    paid: '用户已支付，请尽快安排发货',
    shipped: '商品已发货，等待用户签收',
    completed: '订单已完成',
    cancelled: '订单已取消',
    refunded: '订单已退款'
  }
  return tipMap[status] || ''
}

const getLogisticsStatusType = (status) => {
  const typeMap = {
    pending: 'info',
    shipped: 'warning',
    transit: 'primary',
    delivered: 'success'
  }
  return typeMap[status] || 'info'
}

const getLogisticsStatusText = (status) => {
  const textMap = {
    pending: '待发货',
    shipped: '已发货',
    transit: '运输中',
    delivered: '已签收'
  }
  return textMap[status] || status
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
  fetchOrderDetail()
})
</script>

<style scoped>
.order-detail-page {
  height: 100%;
}

.header-card {
  margin-bottom: 20px;
}

.order-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.order-status-info {
  display: flex;
  align-items: center;
  gap: 15px;
}

.status-tip {
  color: #909399;
  font-size: 14px;
}

.info-card {
  margin-bottom: 20px;
}

.card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
}

.tags-display {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  align-items: center;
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

.subtotal-price {
  color: #f56c6c;
  font-weight: bold;
}

.refund-amount {
  color: #f56c6c;
  font-weight: bold;
}

.price-card, .action-card, .user-card {
  margin-bottom: 20px;
}

.price-info {
  padding: 10px 0;
}

.price-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
}

.price-label {
  color: #606266;
  font-size: 14px;
}

.price-value {
  color: #303133;
  font-size: 14px;
}

.price-value.discount {
  color: #67c23a;
}

.price-divider {
  height: 1px;
  background: #ebeef5;
  margin: 10px 0;
}

.price-item.total {
  padding-top: 10px;
  border-top: 1px solid #ebeef5;
}

.price-item.total .price-label {
  font-size: 16px;
  color: #303133;
}

.price-item.total .price-value {
  font-size: 20px;
  color: #f56c6c;
  font-weight: bold;
}

.edit-amount-btn {
  width: 100%;
  margin-top: 15px;
}

.action-buttons {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.action-btn {
  width: 100%;
}

.user-info-detail {
  padding: 10px 0;
}

.user-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
}

.user-label {
  color: #606266;
  font-size: 14px;
}

.user-value {
  color: #303133;
  font-size: 14px;
}

.amount-tip {
  margin-top: 5px;
  font-size: 12px;
  color: #909399;
}
</style>
