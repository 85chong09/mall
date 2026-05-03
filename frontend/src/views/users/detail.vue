<template>
  <div class="user-detail-page">
    <el-card class="header-card">
      <div class="user-header">
        <div class="user-info-summary">
          <el-avatar :size="64" icon="UserFilled" />
          <div class="user-info-text">
            <div class="user-name">{{ user.nickname || '未设置昵称' }}</div>
            <div class="user-phone">{{ user.phone || '未绑定手机号' }}</div>
            <div class="user-tags">
              <el-tag
                v-for="tag in user.tags"
                :key="tag.id"
                type="success"
                size="small"
                style="margin-right: 5px; margin-bottom: 5px"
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
          </div>
        </div>
        <div class="user-actions">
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
              <el-icon><User /></el-icon>
              基本信息
            </div>
          </template>
          <el-descriptions :column="3" border>
            <el-descriptions-item label="用户ID">
              {{ user.id }}
            </el-descriptions-item>
            <el-descriptions-item label="昵称">
              {{ user.nickname || '-' }}
            </el-descriptions-item>
            <el-descriptions-item label="手机号">
              {{ user.phone || '-' }}
            </el-descriptions-item>
            <el-descriptions-item label="注册时间">
              {{ formatDate(user.created_at) }}
            </el-descriptions-item>
            <el-descriptions-item label="订单数">
              {{ user.order_count || 0 }}
            </el-descriptions-item>
            <el-descriptions-item label="优惠券数">
              {{ user.coupon_count || 0 }}
            </el-descriptions-item>
          </el-descriptions>
        </el-card>

        <el-card class="info-card">
          <template #header>
            <div class="card-title">
              <el-icon><Location /></el-icon>
              收货地址
            </div>
          </template>
          <el-table
            v-if="user.addresses && user.addresses.length > 0"
            :data="user.addresses"
            style="width: 100%"
          >
            <el-table-column prop="receiver_name" label="收货人" width="120" />
            <el-table-column prop="receiver_phone" label="联系电话" width="140" />
            <el-table-column prop="receiver_address" label="收货地址" min-width="300" />
          </el-table>
          <el-empty v-else description="暂无收货地址" />
        </el-card>

        <el-card class="info-card">
          <template #header>
            <div class="card-title">
              <el-icon><Document /></el-icon>
              订单历史
            </div>
          </template>
          <el-table
            v-if="user.orders && user.orders.length > 0"
            :data="user.orders"
            style="width: 100%"
          >
            <el-table-column prop="order_no" label="订单号" width="200">
              <template #default="{ row }">
                <el-button type="primary" link @click="handleViewOrder(row)">
                  {{ row.order_no }}
                </el-button>
              </template>
            </el-table-column>
            <el-table-column prop="total_amount" label="订单金额" width="100">
              <template #default="{ row }">
                ¥{{ row.total_amount }}
              </template>
            </el-table-column>
            <el-table-column prop="discount_amount" label="优惠金额" width="100">
              <template #default="{ row }">
                <span v-if="row.discount_amount > 0">-¥{{ row.discount_amount }}</span>
                <span v-else>-</span>
              </template>
            </el-table-column>
            <el-table-column prop="pay_amount" label="实付金额" width="100">
              <template #default="{ row }">
                <span class="pay-amount">¥{{ row.pay_amount }}</span>
              </template>
            </el-table-column>
            <el-table-column prop="pay_status" label="支付状态" width="100">
              <template #default="{ row }">
                <el-tag :type="getPayStatusType(row.pay_status)">
                  {{ getPayStatusText(row.pay_status) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="order_status" label="订单状态" width="100">
              <template #default="{ row }">
                <el-tag :type="getOrderStatusType(row.order_status)">
                  {{ getOrderStatusText(row.order_status) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="created_at" label="下单时间" width="180">
              <template #default="{ row }">
                {{ formatDate(row.created_at) }}
              </template>
            </el-table-column>
            <el-table-column label="操作" width="100">
              <template #default="{ row }">
                <el-button type="primary" link @click="handleViewOrder(row)">
                  详情
                </el-button>
              </template>
            </el-table-column>
          </el-table>
          <el-empty v-else description="暂无订单记录" />
        </el-card>
      </el-col>

      <el-col :span="8">
        <el-card class="coupon-card">
          <template #header>
            <div class="card-title">
              <el-icon><Ticket /></el-icon>
              可用优惠券
            </div>
          </template>
          <div
            v-if="user.unusedCoupons && user.unusedCoupons.length > 0"
            class="coupon-list"
          >
            <div
              v-for="coupon in user.unusedCoupons"
              :key="coupon.id"
              class="coupon-item unused"
            >
              <div class="coupon-left">
                <div class="coupon-value">
                  <span v-if="coupon.type === 'full_reduction'">
                    ¥{{ coupon.discount_value }}
                  </span>
                  <span v-else>
                    {{ coupon.discount_value }}折
                  </span>
                </div>
                <div class="coupon-type">
                  {{ getCouponTypeText(coupon.type) }}
                </div>
              </div>
              <div class="coupon-right">
                <div class="coupon-name">{{ coupon.name }}</div>
                <div class="coupon-condition">
                  {{ coupon.min_amount > 0 ? `满${coupon.min_amount}元可用` : '无门槛' }}
                </div>
                <div class="coupon-time">
                  有效期：{{ getCouponValidity(coupon) }}
                </div>
              </div>
            </div>
          </div>
          <el-empty v-else description="暂无可用优惠券" :image-size="80" />
        </el-card>

        <el-card class="coupon-card">
          <template #header>
            <div class="card-title">
              <el-icon><CircleCheck /></el-icon>
              已使用优惠券
            </div>
          </template>
          <div
            v-if="user.usedCoupons && user.usedCoupons.length > 0"
            class="coupon-list"
          >
            <div
              v-for="coupon in user.usedCoupons"
              :key="coupon.id"
              class="coupon-item used"
            >
              <div class="coupon-left">
                <div class="coupon-value">
                  <span v-if="coupon.type === 'full_reduction'">
                    ¥{{ coupon.discount_value }}
                  </span>
                  <span v-else>
                    {{ coupon.discount_value }}折
                  </span>
                </div>
                <div class="coupon-type">
                  {{ getCouponTypeText(coupon.type) }}
                </div>
              </div>
              <div class="coupon-right">
                <div class="coupon-name">{{ coupon.name }}</div>
                <div class="coupon-condition">
                  {{ coupon.min_amount > 0 ? `满${coupon.min_amount}元可用` : '无门槛' }}
                </div>
                <div class="coupon-used-time">
                  使用时间：{{ formatDate(coupon.used_at) }}
                </div>
              </div>
            </div>
          </div>
          <el-empty v-else description="暂无已使用优惠券" :image-size="80" />
        </el-card>

        <el-card v-if="user.expiredCoupons && user.expiredCoupons.length > 0" class="coupon-card">
          <template #header>
            <div class="card-title">
              <el-icon><Clock /></el-icon>
              已过期优惠券
            </div>
          </template>
          <div class="coupon-list">
            <div
              v-for="coupon in user.expiredCoupons"
              :key="coupon.id"
              class="coupon-item expired"
            >
              <div class="coupon-left">
                <div class="coupon-value">
                  <span v-if="coupon.type === 'full_reduction'">
                    ¥{{ coupon.discount_value }}
                  </span>
                  <span v-else>
                    {{ coupon.discount_value }}折
                  </span>
                </div>
                <div class="coupon-type">
                  {{ getCouponTypeText(coupon.type) }}
                </div>
              </div>
              <div class="coupon-right">
                <div class="coupon-name">{{ coupon.name }}</div>
                <div class="coupon-condition">
                  {{ coupon.min_amount > 0 ? `满${coupon.min_amount}元可用` : '无门槛' }}
                </div>
                <div class="coupon-expire-time">
                  过期时间：{{ formatDate(coupon.end_time) }}
                </div>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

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
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { userApi } from '@/api'
import { ArrowLeft, Plus, User, Location, Document, Ticket, CircleCheck, Clock } from '@element-plus/icons-vue'

const route = useRoute()
const router = useRouter()

const userId = computed(() => route.params.id)

const user = ref({
  id: null,
  nickname: '',
  phone: '',
  created_at: '',
  tags: [],
  order_count: 0,
  coupon_count: 0,
  addresses: [],
  orders: [],
  unusedCoupons: [],
  usedCoupons: [],
  expiredCoupons: []
})

const availableTags = ref([])
const tagDialogVisible = ref(false)

const tagForm = reactive({
  tag_name: '',
  selected_tag: ''
})

const fetchUserDetail = async () => {
  try {
    const result = await userApi.getUser(userId.value)
    user.value = result.data
  } catch (error) {
    console.error('获取用户详情失败:', error)
    ElMessage.error('获取用户详情失败')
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

const handleBack = () => {
  router.push('/users')
}

const handleViewOrder = (row) => {
  router.push(`/orders/${row.id}`)
}

const handleAddTag = () => {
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
    await userApi.addUserTag(userId.value, { tag_name: tagForm.tag_name.trim() })
    ElMessage.success('标签添加成功')
    tagDialogVisible.value = false
    fetchUserDetail()
    fetchTags()
  } catch (error) {
    console.error('添加标签失败:', error)
  }
}

const handleRemoveTag = async (tag) => {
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

    await userApi.removeUserTag(userId.value, tag.id)

    ElMessage.success('标签移除成功')
    fetchUserDetail()
    fetchTags()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('移除标签失败:', error)
    }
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

const getCouponTypeText = (type) => {
  const textMap = {
    full_reduction: '满减券',
    discount: '折扣券'
  }
  return textMap[type] || type
}

const getCouponValidity = (coupon) => {
  if (!coupon.start_time && !coupon.end_time) {
    return '永久有效'
  }
  let validity = ''
  if (coupon.start_time) {
    validity += formatDate(coupon.start_time).split(' ')[0]
  }
  if (coupon.end_time) {
    validity += ' 至 ' + formatDate(coupon.end_time).split(' ')[0]
  }
  return validity || '-'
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
  fetchUserDetail()
  fetchTags()
})
</script>

<style scoped>
.user-detail-page {
  height: 100%;
}

.header-card {
  margin-bottom: 20px;
}

.user-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.user-info-summary {
  display: flex;
  align-items: center;
  gap: 20px;
}

.user-info-text {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.user-name {
  font-size: 20px;
  font-weight: 600;
  color: #303133;
}

.user-phone {
  font-size: 14px;
  color: #606266;
}

.user-tags {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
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

.pay-amount {
  color: #f56c6c;
  font-weight: bold;
}

.coupon-card {
  margin-bottom: 20px;
}

.coupon-list {
  max-height: 400px;
  overflow-y: auto;
}

.coupon-item {
  display: flex;
  margin-bottom: 15px;
  border-radius: 8px;
  overflow: hidden;
  position: relative;
}

.coupon-item.unused {
  background: linear-gradient(135deg, #ff6b6b 0%, #feca57 100%);
}

.coupon-item.used {
  background: linear-gradient(135deg, #95a5a6 0%, #bdc3c7 100%);
  opacity: 0.8;
}

.coupon-item.expired {
  background: linear-gradient(135deg, #95a5a6 0%, #bdc3c7 100%);
  opacity: 0.6;
}

.coupon-item::before {
  content: '';
  position: absolute;
  left: 25%;
  top: -5px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #f0f2f5;
}

.coupon-item::after {
  content: '';
  position: absolute;
  left: 25%;
  bottom: -5px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #f0f2f5;
}

.coupon-left {
  width: 28%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 15px 10px;
  position: relative;
}

.coupon-left::after {
  content: '';
  position: absolute;
  right: 0;
  top: 10%;
  bottom: 10%;
  width: 1px;
  background: rgba(255, 255, 255, 0.3);
}

.coupon-value {
  font-size: 28px;
  font-weight: bold;
  color: #fff;
}

.coupon-type {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.9);
  margin-top: 5px;
}

.coupon-right {
  width: 72%;
  padding: 15px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  background: #fff;
}

.coupon-name {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 5px;
}

.coupon-condition {
  font-size: 12px;
  color: #606266;
  margin-bottom: 5px;
}

.coupon-time,
.coupon-used-time,
.coupon-expire-time {
  font-size: 11px;
  color: #909399;
}
</style>
