<template>
  <el-config-provider :locale="zhCn">
    <div class="app-container">
      <el-container>
        <el-aside width="220px" class="sidebar">
          <div class="logo">
            <h2>电商管理后台</h2>
          </div>
          <el-menu
            :default-active="activeMenu"
            class="sidebar-menu"
            router
            background-color="#304156"
            text-color="#bfcbd9"
            active-text-color="#409EFF"
          >
            <el-menu-item index="/statistics">
              <el-icon><DataAnalysis /></el-icon>
              <span>数据统计</span>
            </el-menu-item>
            <el-menu-item index="/products">
              <el-icon><Goods /></el-icon>
              <span>商品管理</span>
            </el-menu-item>
            <el-menu-item index="/categories">
              <el-icon><Menu /></el-icon>
              <span>分类管理</span>
            </el-menu-item>
            <el-menu-item index="/orders">
              <el-icon><Document /></el-icon>
              <span>订单管理</span>
            </el-menu-item>
            <el-menu-item index="/refunds">
              <el-icon><Warning /></el-icon>
              <span>售后管理</span>
            </el-menu-item>
            <el-menu-item index="/notices">
              <el-icon><Bell /></el-icon>
              <span>通知管理</span>
            </el-menu-item>
            <el-menu-item index="/coupons">
              <el-icon><Ticket /></el-icon>
              <span>优惠券管理</span>
            </el-menu-item>
            <el-menu-item index="/users">
              <el-icon><User /></el-icon>
              <span>用户管理</span>
            </el-menu-item>
          </el-menu>
        </el-aside>
        <el-container>
          <el-header class="header">
            <div class="header-title">
              <span>{{ pageTitle }}</span>
            </div>
            <div class="header-user">
              <el-avatar :size="32" icon="UserFilled" />
              <span class="user-name">管理员</span>
            </div>
          </el-header>
          <el-main class="main-content">
            <router-view />
          </el-main>
        </el-container>
      </el-container>
    </div>
  </el-config-provider>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import { 
  Goods, 
  Menu, 
  Document, 
  Warning, 
  Bell, 
  Ticket,
  DataAnalysis,
  User
} from '@element-plus/icons-vue'

const route = useRoute()

const activeMenu = computed(() => {
  return route.path
})

const pageTitle = computed(() => {
  const titles = {
    '/statistics': '数据统计',
    '/products': '商品列表',
    '/products/add': '发布商品',
    '/products/edit': '编辑商品',
    '/categories': '分类管理',
    '/orders': '订单管理',
    '/refunds': '售后管理',
    '/notices': '通知管理',
    '/coupons': '优惠券管理',
    '/users': '用户管理'
  }
  if (route.path.startsWith('/orders/') && route.path !== '/orders') {
    return '订单详情'
  }
  if (route.path.startsWith('/users/') && route.path !== '/users') {
    return '用户详情'
  }
  return titles[route.path] || '电商管理后台'
})
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body {
  height: 100%;
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', Arial, sans-serif;
}

#app {
  height: 100%;
}

.app-container {
  height: 100%;
}

.el-container {
  height: 100%;
}

.sidebar {
  background-color: #304156;
  height: 100%;
  overflow: hidden;
}

.logo {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #2b3a4a;
}

.logo h2 {
  color: #fff;
  font-size: 18px;
  font-weight: 500;
}

.sidebar-menu {
  border-right: none;
}

.header {
  background-color: #fff;
  box-shadow: 0 1px 4px rgba(0, 21, 41, 0.08);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
}

.header-title {
  font-size: 16px;
  font-weight: 500;
  color: #303133;
}

.header-user {
  display: flex;
  align-items: center;
  gap: 10px;
}

.user-name {
  color: #606266;
  font-size: 14px;
}

.main-content {
  background-color: #f0f2f5;
  padding: 20px;
}
</style>
