<template>
  <el-dialog
    v-model="visible"
    :title="dialogTitle"
    width="600px"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
  >
    <div v-if="loading" class="loading-container">
      <el-icon class="is-loading"><Loading /></el-icon>
      <span>加载中...</span>
    </div>

    <div v-else-if="product" class="product-preview">
      <div class="product-image">
        <template v-if="hasImage">
          <el-image
            :src="productImageUrl"
            :preview-src-list="[productImageUrl]"
            fit="contain"
            style="width: 200px; height: 200px"
            :placeholder="'加载中...'"
            @error="handleImageError"
          >
            <template #placeholder>
              <div class="image-placeholder">
                <el-icon><Picture /></el-icon>
                <span>加载中...</span>
              </div>
            </template>
            <template #error>
              <div class="image-placeholder">
                <el-icon><Picture /></el-icon>
                <span>图片加载失败</span>
              </div>
            </template>
          </el-image>
        </template>
        <div v-else class="image-placeholder">
          <el-icon><Picture /></el-icon>
          <span>暂无图片</span>
        </div>
      </div>

      <div class="product-info">
        <h3 class="product-title">{{ product.title }}</h3>
        
        <div class="info-row">
          <span class="info-label">商品ID:</span>
          <span class="info-value">{{ product.id }}</span>
        </div>

        <div class="info-row">
          <span class="info-label">分类:</span>
          <span class="info-value">{{ product.category_name || '-' }}</span>
        </div>

        <div class="info-row price-row">
          <span class="info-label">原价:</span>
          <span class="info-value original-price">¥{{ product.original_price }}</span>
        </div>

        <div class="info-row price-row">
          <span class="info-label">售价:</span>
          <span class="info-value selling-price">¥{{ product.selling_price }}</span>
        </div>

        <div class="info-row">
          <span class="info-label">当前状态:</span>
          <el-tag :type="getStatusType(product.status)">
            {{ getStatusText(product.status) }}
          </el-tag>
        </div>

        <div class="info-row">
          <span class="info-label">推荐状态:</span>
          <el-tag v-if="product.is_recommended" type="danger">已推荐</el-tag>
          <span v-else>未推荐</span>
        </div>

        <div class="info-row" v-if="operationHint">
          <span class="info-label">操作提示:</span>
          <span class="operation-hint">{{ operationHint }}</span>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleCancel">取消</el-button>
        <el-button type="primary" @click="handleConfirm" :loading="confirmLoading">
          确认
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Loading, Picture } from '@element-plus/icons-vue'
import { productApi } from '@/api'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  productId: {
    type: [Number, String],
    default: null
  },
  operation: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['update:modelValue', 'confirm', 'cancel'])

const visible = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val)
})

const loading = ref(false)
const confirmLoading = ref(false)
const product = ref(null)

const operationMap = {
  on_sale: { text: '上架', hint: '确认上架后，商品将可以被用户查看和购买' },
  off_sale: { text: '下架', hint: '确认下架后，商品将不再显示在前台' },
  sold_out: { text: '售罄', hint: '确认设为售罄后，商品将显示为售罄状态' },
  recommend: { text: '设为推荐', hint: '确认后，商品将标记为推荐商品' },
  unrecommend: { text: '取消推荐', hint: '确认后，商品将取消推荐标记' }
}

const dialogTitle = computed(() => {
  const op = operationMap[props.operation]
  return op ? `${op.text}确认` : '商品预览'
})

const operationHint = computed(() => {
  const op = operationMap[props.operation]
  return op ? op.hint : ''
})

const productImageUrl = computed(() => {
  if (!product.value) return null
  
  if (product.value.images && product.value.images.length > 0) {
    const firstImage = product.value.images[0]
    return firstImage.image_url || firstImage.url || null
  }
  
  if (product.value.image_url) {
    return product.value.image_url
  }
  
  return null
})

const hasImage = computed(() => {
  return !!productImageUrl.value
})

const fetchProductDetail = async () => {
  if (!props.productId) return
  
  loading.value = true
  try {
    const result = await productApi.getProduct(props.productId)
    product.value = result.data
  } catch (error) {
    console.error('获取商品详情失败:', error)
    ElMessage.error('获取商品详情失败')
  } finally {
    loading.value = false
  }
}

const handleCancel = () => {
  emit('cancel')
  visible.value = false
}

const handleConfirm = async () => {
  confirmLoading.value = true
  try {
    let data = {}
    
    if (props.operation === 'on_sale' || props.operation === 'off_sale' || props.operation === 'sold_out') {
      data.status = props.operation
    } else if (props.operation === 'recommend') {
      data.is_recommended = 1
    } else if (props.operation === 'unrecommend') {
      data.is_recommended = 0
    }
    
    emit('confirm', data)
  } catch (error) {
    console.error('确认操作失败:', error)
  } finally {
    confirmLoading.value = false
    visible.value = false
  }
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

const handleImageError = () => {
  console.log('商品图片加载失败，URL:', productImageUrl.value)
}

watch(
  () => props.modelValue,
  (newVal) => {
    if (newVal && props.productId) {
      fetchProductDetail()
    } else if (!newVal) {
      product.value = null
    }
  }
)
</script>

<style scoped>
.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px;
  color: #909399;
  gap: 10px;
}

.loading-container .el-icon {
  font-size: 30px;
}

.product-preview {
  display: flex;
  gap: 24px;
}

.product-image {
  flex-shrink: 0;
}

.image-placeholder {
  width: 200px;
  height: 200px;
  background: #f5f7fa;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #c0c4cc;
  gap: 8px;
  border-radius: 4px;
}

.image-placeholder .el-icon {
  font-size: 40px;
}

.product-info {
  flex: 1;
  min-width: 0;
}

.product-title {
  margin: 0 0 16px 0;
  font-size: 18px;
  font-weight: 600;
  color: #303133;
  line-height: 1.5;
  word-break: break-all;
}

.info-row {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
  line-height: 24px;
}

.info-label {
  width: 80px;
  color: #909399;
  flex-shrink: 0;
}

.info-value {
  color: #303133;
  word-break: break-all;
}

.price-row .info-value {
  font-weight: 500;
}

.original-price {
  color: #909399;
  text-decoration: line-through;
}

.selling-price {
  color: #f56c6c;
  font-size: 16px;
}

.operation-hint {
  color: #e6a23c;
  font-weight: 500;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
</style>
