<template>
  <div class="orders-page">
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
        <el-form-item label="用户信息">
          <el-input
            v-model="searchForm.user_name"
            placeholder="用户名/收货人"
            clearable
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item label="联系电话">
          <el-input
            v-model="searchForm.user_phone"
            placeholder="手机号"
            clearable
            @keyup.enter="handleSearch"
          />
        </el-form-item>
        <el-form-item label="支付状态">
          <el-select
            v-model="searchForm.pay_status"
            placeholder="请选择支付状态"
            clearable
            style="width: 150px"
          >
            <el-option label="待支付" value="pending" />
            <el-option label="已支付" value="paid" />
            <el-option label="已退款" value="refunded" />
            <el-option label="已取消" value="cancelled" />
          </el-select>
        </el-form-item>
        <el-form-item label="订单状态">
          <el-select
            v-model="searchForm.order_status"
            placeholder="请选择订单状态"
            clearable
            style="width: 150px"
          >
            <el-option label="待处理" value="pending" />
            <el-option label="待发货" value="paid" />
            <el-option label="已发货" value="shipped" />
            <el-option label="已完成" value="completed" />
            <el-option label="已取消" value="cancelled" />
            <el-option label="已退款" value="refunded" />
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
          <span>订单列表</span>
          <el-dropdown>
            <el-button type="primary">
              <el-icon><Plus /></el-icon>
              模拟下单
              <el-icon class="el-icon--right"><ArrowDown /></el-icon>
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="handleAddTestOrder">
                  生成单个测试订单
                </el-dropdown-item>
                <el-dropdown-item @click="handleBatchOrders(5)">
                  批量生成5个订单（各种状态）
                </el-dropdown-item>
                <el-dropdown-item @click="handleBatchOrders(10)">
                  批量生成10个订单（各种状态）
                </el-dropdown-item>
                <el-dropdown-item @click="handleBatchOrders(20)">
                  批量生成20个订单（各种状态）
                </el-dropdown-item>
                <el-dropdown-item divided @click="handleBatchOrdersDialog">
                  自定义数量生成
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </template>

      <el-table
        v-loading="loading"
        :data="orders"
        style="width: 100%"
        stripe
      >
        <el-table-column prop="order_no" label="订单号" width="220" />
        <el-table-column label="用户信息" width="180">
          <template #default="{ row }">
            <div class="user-info">
              <div class="user-name">{{ row.user_name || row.receiver_name || '匿名用户' }}</div>
              <div class="user-phone">{{ row.user_phone || row.receiver_phone }}</div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="商品信息" min-width="200">
          <template #default="{ row }">
            <div class="product-info">
              <div v-for="(item, index) in row.items.slice(0, 2)" :key="index" class="product-item">
                {{ item.product_title }} x {{ item.quantity }}
              </div>
              <div v-if="row.items.length > 2" class="more-product">
                等{{ row.items.length }}件商品
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="支付金额" width="120">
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
        <el-table-column label="标签" width="120">
          <template #default="{ row }">
            <div class="tags-container">
              <el-tag
                v-for="tag in row.tags.slice(0, 2)"
                :key="tag.id"
                size="small"
                class="order-tag"
              >
                {{ tag.tag_name }}
              </el-tag>
              <el-tag v-if="row.tags.length > 2" size="small" type="info">
                +{{ row.tags.length - 2 }}
              </el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="180">
          <template #default="{ row }">
            {{ formatDate(row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="280" fixed="right">
          <template #default="{ row }">
            <el-button type="primary" link @click="handleViewDetail(row)">
              详情
            </el-button>
            <el-dropdown @command="(command) => handleCommand(command, row)">
              <span class="el-dropdown-link">
                更多操作<el-icon class="el-icon--right"><ArrowDown /></el-icon>
              </span>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="logistics" :disabled="row.order_status === 'pending' || row.order_status === 'cancelled'">
                    录入物流
                  </el-dropdown-item>
                  <el-dropdown-item command="editAmount" :disabled="row.pay_status !== 'pending'">
                    修改金额
                  </el-dropdown-item>
                  <el-dropdown-item command="addTag">
                    添加标签
                  </el-dropdown-item>
                  <el-dropdown-item divided command="refund" :disabled="row.pay_status !== 'paid' || row.order_status === 'refunded'">
                    售后处理
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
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
      v-model="batchOrdersDialogVisible"
      title="批量生成订单"
      width="500px"
    >
      <el-form :model="batchForm" label-width="120px">
        <el-form-item label="生成数量">
          <el-input-number
            v-model="batchForm.count"
            :min="1"
            :max="100"
            :step="1"
          />
          <span class="tip-text">建议每次不超过50个</span>
        </el-form-item>
        <el-form-item label="状态说明">
          <div class="status-desc">
            <p>系统将随机生成以下各种状态的订单：</p>
            <ul>
              <li><el-tag size="small" type="warning">待支付</el-tag> - 订单已创建，等待用户支付</li>
              <li><el-tag size="small" type="warning">待发货</el-tag> - 已支付，等待发货</li>
              <li><el-tag size="small" type="primary">已发货</el-tag> - 已发货，含物流信息</li>
              <li><el-tag size="small" type="success">已完成</el-tag> - 已签收，订单完成</li>
              <li><el-tag size="small" type="danger">已取消</el-tag> - 订单已取消</li>
              <li><el-tag size="small" type="info">已退款</el-tag> - 含售后审核记录</li>
            </ul>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="batchOrdersDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleConfirmBatchOrders" :loading="batchLoading">
          开始生成
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { orderApi, productApi } from '@/api'

const router = useRouter()

const loading = ref(false)
const orders = ref([])

const searchForm = reactive({
  order_no: '',
  user_name: '',
  user_phone: '',
  pay_status: '',
  order_status: ''
})

const pagination = reactive({
  page: 1,
  pageSize: 10,
  total: 0
})

const logisticsDialogVisible = ref(false)
const amountDialogVisible = ref(false)
const tagDialogVisible = ref(false)
const currentOrderId = ref(null)

const logisticsForm = reactive({
  logistics_company: '',
  tracking_number: ''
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

const batchOrdersDialogVisible = ref(false)
const batchLoading = ref(false)
const batchForm = reactive({
  count: 10
})

const fetchOrders = async () => {
  loading.value = true
  try {
    const params = {
      page: pagination.page,
      pageSize: pagination.pageSize
    }

    if (searchForm.order_no) params.order_no = searchForm.order_no
    if (searchForm.user_name) params.user_name = searchForm.user_name
    if (searchForm.user_phone) params.user_phone = searchForm.user_phone
    if (searchForm.pay_status) params.pay_status = searchForm.pay_status
    if (searchForm.order_status) params.order_status = searchForm.order_status

    const result = await orderApi.getOrders(params)
    orders.value = result.data.orders
    pagination.total = result.data.pagination.total
  } catch (error) {
    console.error('获取订单列表失败:', error)
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.page = 1
  fetchOrders()
}

const handleReset = () => {
  searchForm.order_no = ''
  searchForm.user_name = ''
  searchForm.user_phone = ''
  searchForm.pay_status = ''
  searchForm.order_status = ''
  pagination.page = 1
  fetchOrders()
}

const handleSizeChange = (val) => {
  pagination.pageSize = val
  fetchOrders()
}

const handleCurrentChange = (val) => {
  pagination.page = val
  fetchOrders()
}

const handleViewDetail = (row) => {
  router.push(`/orders/${row.id}`)
}

const handleCommand = (command, row) => {
  currentOrderId.value = row.id
  switch (command) {
    case 'logistics':
      logisticsForm.logistics_company = row.logistics?.logistics_company || ''
      logisticsForm.tracking_number = row.logistics?.tracking_number || ''
      logisticsDialogVisible.value = true
      break
    case 'editAmount':
      amountForm.total_amount = row.total_amount
      amountForm.discount_amount = row.discount_amount || 0
      amountForm.pay_amount = row.pay_amount
      amountDialogVisible.value = true
      break
    case 'addTag':
      tagForm.tag_name = ''
      selectedTags.value = []
      tagDialogVisible.value = true
      break
    case 'refund':
      router.push(`/refunds?order_id=${row.id}`)
      break
  }
}

const handleSubmitLogistics = async () => {
  if (!logisticsForm.logistics_company || !logisticsForm.tracking_number) {
    ElMessage.warning('请填写物流公司和单号')
    return
  }

  try {
    await orderApi.updateOrderLogistics(currentOrderId.value, logisticsForm)
    ElMessage.success('物流信息录入成功')
    logisticsDialogVisible.value = false
    fetchOrders()
  } catch (error) {
    console.error('录入物流信息失败:', error)
  }
}

const handleSubmitAmount = async () => {
  try {
    await orderApi.updateOrderAmount(currentOrderId.value, amountForm)
    ElMessage.success('订单金额修改成功')
    amountDialogVisible.value = false
    fetchOrders()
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
        await orderApi.addOrderTag(currentOrderId.value, { tag_name: tag })
      }
    }
    ElMessage.success('标签添加成功')
    tagDialogVisible.value = false
    fetchOrders()
  } catch (error) {
    console.error('添加标签失败:', error)
  }
}

const handleAddTestOrder = async () => {
  try {
    const productsResult = await productApi.getProducts({ page: 1, pageSize: 3 })
    const products = productsResult.data.products

    if (products.length === 0) {
      ElMessage.warning('请先添加商品')
      return
    }

    const orderData = {
      user_name: '测试用户',
      user_phone: '13800138000',
      receiver_name: '张三',
      receiver_phone: '13800138000',
      receiver_address: '北京市朝阳区测试街道123号',
      items: []
    }

    let totalAmount = 0
    for (const product of products.slice(0, 2)) {
      const quantity = Math.floor(Math.random() * 2) + 1
      
      let price = product.selling_price
      let sku_specs = null
      let sku_id = null
      
      if (product.skus && product.skus.length > 0) {
        const selectedSku = product.skus[0]
        price = selectedSku.price
        sku_specs = selectedSku.specs
        sku_id = selectedSku.id
      }
      
      const subtotal = price * quantity
      totalAmount += subtotal

      orderData.items.push({
        product_id: product.id,
        sku_id: sku_id,
        product_title: product.title,
        sku_specs: sku_specs,
        price: price,
        quantity: quantity,
        subtotal: subtotal
      })
    }

    orderData.total_amount = totalAmount
    orderData.pay_amount = totalAmount

    const result = await orderApi.createOrder(orderData)
    ElMessage.success('模拟下单成功，订单号：' + result.data.order_no)
    fetchOrders()
  } catch (error) {
    console.error('模拟下单失败:', error)
  }
}

const handleBatchOrders = async (count) => {
  try {
    batchLoading.value = true
    const result = await orderApi.createBatchOrders({ count })
    ElMessage.success(result.message)
    fetchOrders()
  } catch (error) {
    console.error('批量生成订单失败:', error)
  } finally {
    batchLoading.value = false
  }
}

const handleBatchOrdersDialog = () => {
  batchForm.count = 10
  batchOrdersDialogVisible.value = true
}

const handleConfirmBatchOrders = async () => {
  try {
    batchLoading.value = true
    const result = await orderApi.createBatchOrders({ count: batchForm.count })
    ElMessage.success(result.message)
    batchOrdersDialogVisible.value = false
    fetchOrders()
  } catch (error) {
    console.error('批量生成订单失败:', error)
  } finally {
    batchLoading.value = false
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
  fetchOrders()
})
</script>

<style scoped>
.orders-page {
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

.product-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.product-item {
  font-size: 12px;
  color: #606266;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.more-product {
  font-size: 12px;
  color: #909399;
}

.pay-amount {
  color: #f56c6c;
  font-weight: bold;
  font-size: 14px;
}

.tags-container {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.order-tag {
  max-width: 80px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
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

.amount-tip {
  margin-top: 5px;
  font-size: 12px;
  color: #909399;
}

.tip-text {
  margin-left: 10px;
  font-size: 12px;
  color: #909399;
}

.status-desc {
  font-size: 13px;
  color: #606266;
}

.status-desc p {
  margin-bottom: 10px;
  font-weight: 500;
  color: #303133;
}

.status-desc ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

.status-desc li {
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
}
</style>
