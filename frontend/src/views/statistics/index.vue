<template>
  <div class="statistics-page">
    <el-row :gutter="20" class="dashboard-row">
      <el-col :span="6" v-for="item in dashboardData" :key="item.label">
        <el-card class="stat-card" :body-style="{ padding: '20px' }">
          <div class="stat-content">
            <div class="stat-icon" :style="{ background: item.color }">
              <el-icon :size="28" color="#fff">
                <component :is="item.icon" />
              </el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-value">{{ item.formatter ? item.formatter(item.value) : item.value }}</div>
              <div class="stat-label">{{ item.label }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="chart-row">
      <el-col :span="16">
        <el-card class="chart-card">
          <template #header>
            <div class="card-header">
              <span>销售趋势</span>
              <el-radio-group v-model="trendDays" size="small" @change="fetchSalesTrend">
                <el-radio-button :label="7">近7天</el-radio-button>
                <el-radio-button :label="30">近30天</el-radio-button>
              </el-radio-group>
            </div>
          </template>
          <div ref="salesChartRef" class="chart-container"></div>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card class="top-products-card">
          <template #header>
            <div class="card-header">
              <span>热门商品 TOP10</span>
            </div>
          </template>
          <div class="top-products-list">
            <div v-for="(product, index) in topProducts" :key="product.product_id" class="product-item">
              <div class="rank-index" :class="'rank-' + (index + 1)">
                {{ index + 1 }}
              </div>
              <div class="product-info">
                <div class="product-title">{{ product.product_title }}</div>
                <div class="product-stats">
                  销量: <span class="highlight">{{ product.total_quantity }}</span> 件
                </div>
              </div>
              <div class="product-sales">
                ¥{{ product.total_sales.toFixed(2) }}
              </div>
            </div>
            <div v-if="topProducts.length === 0" class="empty-tip">
              暂无数据
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="transaction-row">
      <el-col :span="24">
        <el-card class="transaction-card">
          <template #header>
            <span class="transaction-title">交易分析</span>
          </template>
          <div class="transaction-content">
            <div class="transaction-filter">
              <span class="filter-label">统计周期：</span>
              <span class="period-text">{{ transactionData.period_start }} 至 {{ transactionData.period_end }}</span>
              <el-date-picker
                v-model="dateRange"
                type="daterange"
                range-separator="至"
                start-placeholder="开始日期"
                end-placeholder="结束日期"
                value-format="YYYY-MM-DD"
                @change="fetchTransaction"
                size="small"
                class="date-picker"
              />
            </div>
            <div class="transaction-stats">
              <div class="stat-box stat-box-paid">
                <div class="stat-box-header">
                  <span class="stat-box-title">支付金额</span>
                </div>
                <div class="stat-box-value positive">¥{{ transactionData.total_paid.toFixed(2) }}</div>
                <div class="stat-box-footer">
                  <span class="stat-box-meta">订单数：{{ transactionData.order_count }}</span>
                </div>
              </div>
              <div class="stat-box stat-box-refund">
                <div class="stat-box-header">
                  <span class="stat-box-title">退款金额</span>
                </div>
                <div class="stat-box-value negative">-¥{{ transactionData.total_refund.toFixed(2) }}</div>
                <div class="stat-box-footer">
                  <span class="stat-box-meta">退款数：{{ transactionData.refund_count }}</span>
                </div>
              </div>
              <div class="stat-box stat-box-net">
                <div class="stat-box-header">
                  <span class="stat-box-title">净收入</span>
                </div>
                <div class="stat-box-value" :class="netAmount >= 0 ? 'positive' : 'negative'">
                  {{ netAmount >= 0 ? '+' : '' }}¥{{ Math.abs(netAmount).toFixed(2) }}
                </div>
                <div class="stat-box-footer">
                  <span class="stat-box-meta">
                    退款率：{{ transactionData.order_count > 0 ? (transactionData.refund_count / transactionData.order_count * 100).toFixed(1) : 0 }}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import { statisticsApi } from '@/api'

const salesChartRef = ref(null)
let salesChart = null

const trendDays = ref(7)
const dateRange = ref([])

const dashboardData = reactive([
  { label: '今日订单数', value: 0, icon: 'ShoppingCart', color: '#409eff', formatter: (v) => v + ' 单' },
  { label: '今日销售额', value: 0, icon: 'Goods', color: '#67c23a', formatter: (v) => '¥' + v.toFixed(2) },
  { label: '待发货', value: 0, icon: 'Box', color: '#e6a23c', formatter: (v) => v + ' 单' },
  { label: '已发货', value: 0, icon: 'Van', color: '#909399', formatter: (v) => v + ' 单' }
])

const salesTrendData = ref([])
const topProducts = ref([])

const transactionData = reactive({
  total_paid: 0,
  total_refund: 0,
  order_count: 0,
  refund_count: 0,
  period_start: '',
  period_end: ''
})

const netAmount = computed(() => {
  return transactionData.total_paid - transactionData.total_refund
})

const initChart = () => {
  if (!salesChartRef.value) return
  
  nextTick(() => {
    salesChart = echarts.init(salesChartRef.value)
    updateChart()
  })
}

const updateChart = () => {
  if (!salesChart) return

  const option = {
    tooltip: {
      trigger: 'axis',
      formatter: (params) => {
        const data = params[0]
        return `${data.name}<br/>销售额: ¥${data.value.toFixed(2)}`
      }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      top: '10%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: salesTrendData.value.map(item => item.date),
      axisLine: {
        lineStyle: {
          color: '#e4e7ed'
        }
      },
      axisLabel: {
        color: '#909399'
      }
    },
    yAxis: {
      type: 'value',
      axisLine: {
        show: false
      },
      axisTick: {
        show: false
      },
      splitLine: {
        lineStyle: {
          color: '#f0f2f5'
        }
      },
      axisLabel: {
        color: '#909399',
        formatter: (value) => '¥' + value
      }
    },
    series: [
      {
        name: '销售额',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        lineStyle: {
          color: '#409eff',
          width: 3
        },
        itemStyle: {
          color: '#409eff',
          borderColor: '#fff',
          borderWidth: 2
        },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(64, 158, 255, 0.3)' },
              { offset: 1, color: 'rgba(64, 158, 255, 0.05)' }
            ]
          }
        },
        data: salesTrendData.value.map(item => item.sales)
      }
    ]
  }

  salesChart.setOption(option)
}

const fetchDashboard = async () => {
  try {
    const result = await statisticsApi.getDashboard()
    dashboardData[0].value = result.data.today_orders
    dashboardData[1].value = result.data.today_sales
    dashboardData[2].value = result.data.pending_shipment
    dashboardData[3].value = result.data.shipped
  } catch (error) {
    console.error('获取看板数据失败:', error)
  }
}

const fetchSalesTrend = async () => {
  try {
    const result = await statisticsApi.getSalesTrend({ days: trendDays.value })
    salesTrendData.value = result.data
    if (salesChart) {
      updateChart()
    }
  } catch (error) {
    console.error('获取销售趋势数据失败:', error)
  }
}

const fetchTopProducts = async () => {
  try {
    const result = await statisticsApi.getTopProducts({ limit: 10 })
    topProducts.value = result.data
  } catch (error) {
    console.error('获取热门商品数据失败:', error)
  }
}

const fetchTransaction = async () => {
  try {
    const params = {}
    if (dateRange.value && dateRange.value.length === 2) {
      params.start_date = dateRange.value[0]
      params.end_date = dateRange.value[1]
    }
    const result = await statisticsApi.getTransaction(params)
    transactionData.total_paid = result.data.total_paid
    transactionData.total_refund = result.data.total_refund
    transactionData.order_count = result.data.order_count
    transactionData.refund_count = result.data.refund_count
    transactionData.period_start = result.data.period_start
    transactionData.period_end = result.data.period_end
  } catch (error) {
    console.error('获取交易分析数据失败:', error)
  }
}

const handleResize = () => {
  if (salesChart) {
    salesChart.resize()
  }
}

onMounted(() => {
  fetchDashboard()
  fetchSalesTrend()
  fetchTopProducts()
  fetchTransaction()
  initChart()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  if (salesChart) {
    salesChart.dispose()
    salesChart = null
  }
})
</script>

<style scoped>
.statistics-page {
  min-height: 100%;
  padding-bottom: 20px;
}

.dashboard-row {
  margin-bottom: 20px;
}

.stat-card {
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
}

.stat-content {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 16px;
}

.stat-icon {
  width: 56px;
  height: 56px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.stat-info {
  flex: 1;
  min-width: 0;
}

.stat-value {
  font-size: 24px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 4px;
  white-space: nowrap;
}

.stat-label {
  font-size: 14px;
  color: #909399;
}

.chart-row {
  margin-bottom: 20px;
}

.chart-card {
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
}

.chart-container {
  height: 350px;
  width: 100%;
}

.top-products-card {
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
  height: 100%;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 500;
  color: #303133;
}

.top-products-list {
  max-height: 350px;
  overflow-y: auto;
}

.product-item {
  display: flex;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid #f0f2f5;
}

.product-item:last-child {
  border-bottom: none;
}

.rank-index {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #f0f2f5;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 600;
  color: #909399;
  margin-right: 12px;
  flex-shrink: 0;
}

.rank-index.rank-1 {
  background: linear-gradient(135deg, #ffd700, #ff8c00);
  color: #fff;
}

.rank-index.rank-2 {
  background: linear-gradient(135deg, #c0c0c0, #a0a0a0);
  color: #fff;
}

.rank-index.rank-3 {
  background: linear-gradient(135deg, #cd7f32, #b87333);
  color: #fff;
}

.product-info {
  flex: 1;
  min-width: 0;
}

.product-title {
  font-size: 14px;
  color: #303133;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-bottom: 4px;
}

.product-stats {
  font-size: 12px;
  color: #909399;
}

.product-stats .highlight {
  color: #409eff;
  font-weight: 500;
}

.product-sales {
  font-size: 14px;
  font-weight: 600;
  color: #f56c6c;
  margin-left: 12px;
  flex-shrink: 0;
}

.empty-tip {
  text-align: center;
  padding: 40px 0;
  color: #909399;
  font-size: 14px;
}

.transaction-row {
  margin-bottom: 20px;
}

.transaction-card {
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05);
}

.transaction-title {
  font-weight: 500;
  color: #303133;
  font-size: 16px;
}

.transaction-content {
  padding: 0;
}

.transaction-filter {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  background: #fafafa;
  border-bottom: 1px solid #f0f2f5;
  flex-wrap: wrap;
}

.filter-label {
  font-size: 14px;
  color: #606266;
  font-weight: 500;
}

.period-text {
  font-size: 14px;
  color: #409eff;
}

.date-picker {
  margin-left: auto;
}

.transaction-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0;
  padding: 0;
}

.stat-box {
  padding: 24px 20px;
  text-align: center;
  border-right: 1px solid #f0f2f5;
  transition: background 0.3s ease;
}

.stat-box:last-child {
  border-right: none;
}

.stat-box:hover {
  background: #fafafa;
}

.stat-box-paid .stat-box-title {
  color: #67c23a;
}

.stat-box-refund .stat-box-title {
  color: #f56c6c;
}

.stat-box-net .stat-box-title {
  color: #409eff;
}

.stat-box-header {
  margin-bottom: 12px;
}

.stat-box-title {
  font-size: 14px;
  font-weight: 500;
}

.stat-box-value {
  font-size: 32px;
  font-weight: 600;
  margin-bottom: 8px;
  line-height: 1.2;
}

.stat-box-value.positive {
  color: #67c23a;
}

.stat-box-value.negative {
  color: #f56c6c;
}

.stat-box-footer {
  padding-top: 8px;
  border-top: 1px solid #f0f2f5;
}

.stat-box-meta {
  font-size: 13px;
  color: #909399;
}

@media (max-width: 1024px) {
  .transaction-stats {
    grid-template-columns: 1fr;
  }
  
  .stat-box {
    border-right: none;
    border-bottom: 1px solid #f0f2f5;
  }
  
  .stat-box:last-child {
    border-bottom: none;
  }
  
  .transaction-filter {
    flex-direction: column;
    align-items: flex-start;
  }
  
  .date-picker {
    margin-left: 0;
    width: 100%;
  }
}
</style>
