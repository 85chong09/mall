<template>
  <div class="product-form-page">
    <el-card class="form-card">
      <el-form
        ref="formRef"
        :model="formData"
        :rules="rules"
        label-width="100px"
        v-loading="loading"
      >
        <el-form-item label="商品标题" prop="title">
          <el-input
            v-model="formData.title"
            placeholder="请输入商品标题"
            maxlength="200"
            show-word-limit
          />
        </el-form-item>

        <el-form-item label="商品分类" prop="category_id">
          <el-cascader
            v-model="formData.category_ids"
            :options="categoryTree"
            :props="{ value: 'id', label: 'name', children: 'children' }"
            placeholder="请选择商品分类"
            clearable
            style="width: 300px"
            @change="handleCategoryChange"
          />
        </el-form-item>

        <el-row :gutter="20">
          <el-col :span="8">
            <el-form-item label="原价" prop="original_price">
              <el-input-number
                v-model="formData.original_price"
                :min="0"
                :precision="2"
                placeholder="请输入原价"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="售价" prop="selling_price">
              <el-input-number
                v-model="formData.selling_price"
                :min="0"
                :precision="2"
                placeholder="请输入售价"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="商品状态" prop="status">
              <el-select v-model="formData.status" placeholder="请选择状态" style="width: 100%">
                <el-option label="草稿" value="draft" />
                <el-option label="上架" value="on_sale" />
                <el-option label="下架" value="off_sale" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="设为推荐">
          <el-switch v-model="formData.is_recommended" active-text="是" inactive-text="否" />
        </el-form-item>

        <el-form-item label="商品详情">
          <div class="detail-editor">
            <el-upload
              class="image-uploader"
              action="/api/products/upload"
              :auto-upload="true"
              :on-success="handleImageUploadSuccess"
              :on-error="handleImageUploadError"
              list-type="picture-card"
              accept="image/*"
              name="image"
            >
              <el-icon><Plus /></el-icon>
            </el-upload>
            <div class="image-list">
              <div
                v-for="(image, index) in formData.images"
                :key="index"
                class="image-item"
              >
                <img :src="image.url" alt="商品图片" />
                <div class="image-actions">
                  <el-button
                    type="primary"
                    link
                    size="small"
                    :disabled="index === 0"
                    @click="handleMoveImage(index, -1)"
                  >
                    上移
                  </el-button>
                  <el-button
                    type="primary"
                    link
                    size="small"
                    :disabled="index === formData.images.length - 1"
                    @click="handleMoveImage(index, 1)"
                  >
                    下移
                  </el-button>
                  <el-button
                    type="danger"
                    link
                    size="small"
                    @click="handleDeleteImage(index)"
                  >
                    删除
                  </el-button>
                </div>
              </div>
            </div>
          </div>
        </el-form-item>

        <el-form-item label="商品规格">
          <div class="specs-section">
            <div class="specs-header">
              <span>规格设置（不同规格可设置不同价格和库存）</span>
              <el-button type="primary" link @click="handleAddSpec">
                <el-icon><Plus /></el-icon>
                添加规格
              </el-button>
            </div>

            <div class="specs-list">
              <div
                v-for="(spec, index) in formData.specs"
                :key="index"
                class="spec-item"
              >
                <div class="spec-header">
                  <el-input
                    v-model="spec.name"
                    placeholder="规格名称，如：颜色"
                    style="width: 150px"
                  />
                  <span class="spec-label">规格值：</span>
                  <el-select
                    v-model="spec.values"
                    multiple
                    filterable
                    allow-create
                    default-first-option
                    placeholder="选择或输入规格值"
                    style="flex: 1; margin-right: 10px"
                  >
                    <el-option
                      v-for="value in getSpecValueOptions(spec.name)"
                      :key="value"
                      :label="value"
                      :value="value"
                    />
                  </el-select>
                  <el-button type="danger" link @click="handleDeleteSpec(index)">
                    <el-icon><Delete /></el-icon>
                  </el-button>
                </div>
              </div>
            </div>

            <div v-if="skuList.length > 0" class="sku-section">
              <div class="sku-header">SKU 列表</div>
              <el-table :data="skuList" border stripe>
                <el-table-column
                  v-for="spec in formData.specs"
                  :key="spec.name"
                  :prop="spec.name"
                  :label="spec.name"
                  width="120"
                />
                <el-table-column prop="price" label="价格" width="150">
                  <template #default="{ $index }">
                    <el-input-number
                      v-model="skuList[$index].price"
                      :min="0"
                      :precision="2"
                      size="small"
                      style="width: 100%"
                    />
                  </template>
                </el-table-column>
                <el-table-column prop="stock" label="库存" width="150">
                  <template #default="{ $index }">
                    <el-input-number
                      v-model="skuList[$index].stock"
                      :min="0"
                      size="small"
                      style="width: 100%"
                    />
                  </template>
                </el-table-column>
                <el-table-column prop="status" label="状态" width="120">
                  <template #default="{ $index }">
                    <el-select v-model="skuList[$index].status" size="small" style="width: 100%">
                      <el-option label="启用" value="active" />
                      <el-option label="禁用" value="inactive" />
                    </el-select>
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </div>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="handleSubmit" :loading="submitting">
            保存
          </el-button>
          <el-button @click="handleCancel">取消</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { productApi, categoryApi } from '@/api'

const router = useRouter()
const route = useRoute()
const formRef = ref(null)

const loading = ref(false)
const submitting = ref(false)
const isEdit = ref(false)
const categoryTree = ref([])

const formData = reactive({
  title: '',
  category_ids: [],
  category_id: null,
  original_price: 0,
  selling_price: 0,
  status: 'draft',
  is_recommended: 0,
  specs: [],
  images: []
})

const rules = {
  title: [
    { required: true, message: '请输入商品标题', trigger: 'blur' },
    { min: 2, max: 200, message: '标题长度在 2 到 200 个字符', trigger: 'blur' }
  ],
  category_id: [
    { required: true, message: '请选择商品分类', trigger: 'change' }
  ],
  original_price: [
    { required: true, message: '请输入原价', trigger: 'blur' },
    { type: 'number', min: 0, message: '原价必须大于等于 0', trigger: 'blur' }
  ],
  selling_price: [
    { required: true, message: '请输入售价', trigger: 'blur' },
    { type: 'number', min: 0, message: '售价必须大于等于 0', trigger: 'blur' }
  ]
}

const skuList = computed(() => {
  if (formData.specs.length === 0) return []
  
  let result = []
  
  const generateCombinations = (specIndex, currentCombination) => {
    if (specIndex === formData.specs.length) {
      const sku = {
        specs: {},
        price: formData.selling_price,
        stock: 0,
        status: 'active'
      }
      
      for (let i = 0; i < formData.specs.length; i++) {
        const spec = formData.specs[i]
        sku.specs[spec.name] = currentCombination[i]
        sku[spec.name] = currentCombination[i]
      }
      
      const existingSku = findExistingSku(sku.specs)
      if (existingSku) {
        result.push(existingSku)
      } else {
        result.push(sku)
      }
      return
    }
    
    const spec = formData.specs[specIndex]
    const values = spec.values || []
    
    for (let value of values) {
      generateCombinations(specIndex + 1, [...currentCombination, value])
    }
  }
  
  generateCombinations(0, [])
  return result
})

const existingSkus = ref([])

const findExistingSku = (specs) => {
  return existingSkus.value.find(sku => {
    const skuSpecs = JSON.parse(sku.specs)
    return JSON.stringify(skuSpecs) === JSON.stringify(specs)
  })
}

const getSpecValueOptions = (specName) => {
  const commonValues = {
    '颜色': ['黑色', '白色', '红色', '蓝色', '绿色', '金色', '银色', '灰色'],
    '尺寸': ['S', 'M', 'L', 'XL', 'XXL', 'XXXL', '26', '27', '28', '29', '30'],
    '容量': ['64GB', '128GB', '256GB', '512GB', '1TB', '2TB'],
    '规格': ['标准版', '高配版', '旗舰版', '豪华版']
  }
  return commonValues[specName] || []
}

const fetchCategories = async () => {
  try {
    const result = await categoryApi.getCategoryTree()
    categoryTree.value = result.data
  } catch (error) {
    console.error('获取分类树失败:', error)
  }
}

const fetchProduct = async (id) => {
  loading.value = true
  try {
    const result = await productApi.getProduct(id)
    const product = result.data
    
    formData.title = product.title
    formData.category_id = product.category_id
    formData.original_price = product.original_price
    formData.selling_price = product.selling_price
    formData.status = product.status
    formData.is_recommended = product.is_recommended ? 1 : 0
    formData.images = product.images.map(img => ({ url: img.image_url }))
    
    if (product.category_id) {
      const categoryPath = await getCategoryPath(product.category_id)
      formData.category_ids = categoryPath
    }
    
    existingSkus.value = product.skus || []
    
    if (product.skus && product.skus.length > 0) {
      const specsMap = {}
      for (let sku of product.skus) {
        const specs = JSON.parse(sku.specs)
        for (let key in specs) {
          if (!specsMap[key]) {
            specsMap[key] = new Set()
          }
          specsMap[key].add(specs[key])
        }
      }
      
      formData.specs = Object.entries(specsMap).map(([name, values]) => ({
        name,
        values: Array.from(values)
      }))
    }
  } catch (error) {
    console.error('获取商品详情失败:', error)
    ElMessage.error('获取商品详情失败')
  } finally {
    loading.value = false
  }
}

const getCategoryPath = async (categoryId) => {
  const path = []
  let currentId = categoryId
  
  while (currentId > 0) {
    const result = await categoryApi.getCategory(currentId)
    if (result.data) {
      path.unshift(result.data.id)
      currentId = result.data.parent_id
    } else {
      break
    }
  }
  
  return path
}

const handleCategoryChange = (value) => {
  if (value && value.length > 0) {
    formData.category_id = value[value.length - 1]
  } else {
    formData.category_id = null
  }
}

const handleImageUploadSuccess = (response) => {
  if (response.success) {
    formData.images.push({ url: response.data.url })
    ElMessage.success('图片上传成功')
  } else {
    ElMessage.error(response.message || '上传失败')
  }
}

const handleImageUploadError = (error) => {
  console.error('图片上传失败:', error)
  ElMessage.error('图片上传失败')
}

const handleMoveImage = (index, direction) => {
  const newIndex = index + direction
  if (newIndex < 0 || newIndex >= formData.images.length) return
  
  const temp = formData.images[index]
  formData.images[index] = formData.images[newIndex]
  formData.images[newIndex] = temp
}

const handleDeleteImage = (index) => {
  formData.images.splice(index, 1)
}

const handleAddSpec = () => {
  formData.specs.push({
    name: '',
    values: []
  })
}

const handleDeleteSpec = (index) => {
  formData.specs.splice(index, 1)
}

const handleSubmit = async () => {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    
    submitting.value = true
    try {
      const productData = {
        title: formData.title,
        category_id: formData.category_id,
        original_price: formData.original_price,
        selling_price: formData.selling_price,
        status: formData.status,
        is_recommended: formData.is_recommended,
        skus: skuList.value.map(sku => ({
          specs: sku.specs,
          price: sku.price,
          stock: sku.stock,
          status: sku.status
        })),
        images: formData.images.map(img => ({ url: img.url }))
      }
      
      if (isEdit.value) {
        await productApi.updateProduct(route.params.id, productData)
        ElMessage.success('商品更新成功')
      } else {
        await productApi.createProduct(productData)
        ElMessage.success('商品创建成功')
      }
      
      router.push('/products')
    } catch (error) {
      console.error('保存商品失败:', error)
    } finally {
      submitting.value = false
    }
  })
}

const handleCancel = () => {
  router.push('/products')
}

onMounted(() => {
  fetchCategories()
  
  if (route.params.id) {
    isEdit.value = true
    fetchProduct(route.params.id)
  }
})
</script>

<style scoped>
.product-form-page {
  height: 100%;
}

.form-card {
  max-width: 1000px;
  margin: 0 auto;
}

.detail-editor {
  width: 100%;
}

.image-uploader {
  margin-bottom: 20px;
}

.image-list {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
}

.image-item {
  width: 200px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  overflow: hidden;
}

.image-item img {
  width: 100%;
  height: 150px;
  object-fit: cover;
}

.image-actions {
  display: flex;
  justify-content: center;
  gap: 10px;
  padding: 10px;
  border-top: 1px solid #dcdfe6;
}

.specs-section {
  width: 100%;
}

.specs-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
  padding: 10px;
  background-color: #f5f7fa;
  border-radius: 4px;
}

.specs-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
  margin-bottom: 20px;
}

.spec-item {
  padding: 15px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
}

.spec-header {
  display: flex;
  align-items: center;
  gap: 10px;
}

.spec-label {
  color: #606266;
  white-space: nowrap;
}

.sku-section {
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid #ebeef5;
}

.sku-header {
  font-weight: bold;
  margin-bottom: 15px;
  color: #303133;
}

.image-uploader :deep(.el-upload) {
  border: 1px dashed #d9d9d9;
  border-radius: 6px;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  transition: var(--el-transition-duration-fast);
}

.image-uploader :deep(.el-upload:hover) {
  border-color: var(--el-color-primary);
}

.image-uploader :deep(.el-upload-list--picture-card .el-upload-list__item) {
  width: 148px;
  height: 148px;
}

.image-uploader :deep(.el-upload--picture-card) {
  width: 148px;
  height: 148px;
}
</style>
