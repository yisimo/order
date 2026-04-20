<template>
  <div class="page-container">
    <!-- 统计卡片 -->
    <el-row :gutter="16" class="stat-row">
      <el-col :span="6" v-for="item in statCards" :key="item.key">
        <div class="stat-card" :style="{ borderTopColor: item.color }">
          <div class="stat-icon" :style="{ background: item.color + '20', color: item.color }">
            <el-icon :size="28"><component :is="item.icon" /></el-icon>
          </div>
          <div class="stat-info">
            <div class="stat-value">{{ stats[item.key] ?? 0 }}</div>
            <div class="stat-label">{{ item.label }}</div>
          </div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="16" style="margin-top: 16px;">
      <!-- 工单趋势图 -->
      <el-col :span="16">
        <el-card>
          <template #header>
            <span>工单趋势（近7天）</span>
          </template>
          <div ref="trendChartRef" style="height: 280px;"></div>
        </el-card>
      </el-col>
      <!-- 工单状态分布 -->
      <el-col :span="8">
        <el-card>
          <template #header>
            <span>工单状态分布</span>
          </template>
          <div ref="pieChartRef" style="height: 280px;"></div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 最新工单 -->
    <el-card style="margin-top: 16px;">
      <template #header>
        <div class="card-header">
          <span>最新工单</span>
          <el-button text type="primary" @click="$router.push('/order/all')">查看全部</el-button>
        </div>
      </template>
      <el-table :data="recentOrders" stripe>
        <el-table-column prop="orderNo" label="工单编号" width="160" />
        <el-table-column prop="title" label="工单标题" min-width="200" show-overflow-tooltip />
        <el-table-column prop="categoryName" label="分类" width="120" />
        <el-table-column prop="priority" label="优先级" width="100">
          <template #default="{ row }">
            <el-tag :type="priorityType[row.priority]" size="small">{{ priorityLabel[row.priority] }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="statusType[row.status]" size="small">{{ statusLabel[row.status] }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="160" />
        <el-table-column label="操作" width="80">
          <template #default="{ row }">
            <el-button text type="primary" size="small" @click="$router.push(`/order/detail/${row.id}`)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import { getOrderStats, getOrderList } from '@/api/order'
import { Tickets, Clock, CircleCheck, Warning } from '@element-plus/icons-vue'

const stats = ref({ total: 0, pending: 0, processing: 0, closed: 0 })
const recentOrders = ref([])
const trendChartRef = ref()
const pieChartRef = ref()

const statCards = [
  { key: 'total', label: '工单总数', icon: 'Tickets', color: '#1a6fc4' },
  { key: 'pending', label: '待处理', icon: 'Clock', color: '#e6a23c' },
  { key: 'processing', label: '处理中', icon: 'Loading', color: '#409eff' },
  { key: 'closed', label: '已完成', icon: 'CircleCheck', color: '#67c23a' },
]

const statusType = { pending: 'warning', processing: 'primary', closed: 'success', rejected: 'danger' }
const statusLabel = { pending: '待处理', processing: '处理中', closed: '已完成', rejected: '已拒绝' }
const priorityType = { low: 'info', medium: '', high: 'warning', urgent: 'danger' }
const priorityLabel = { low: '低', medium: '中', high: '高', urgent: '紧急' }

onMounted(async () => {
  try {
    const [statsData, listData] = await Promise.all([
      getOrderStats(),
      getOrderList({ page: 1, pageSize: 8 }),
    ])
    stats.value = statsData
    recentOrders.value = listData.list || []
  } catch {
    // use mock data
    stats.value = { total: 128, pending: 23, processing: 45, closed: 60 }
    recentOrders.value = mockOrders()
  }
  await nextTick()
  initCharts()
})

function mockOrders() {
  return Array.from({ length: 6 }, (_, i) => ({
    id: i + 1,
    orderNo: `WD2024${String(i + 1).padStart(6, '0')}`,
    title: ['网络故障报修', '打印机无法使用', '系统账号申请', '软件安装请求', '数据恢复申请', '设备维修'][i],
    categoryName: ['网络', '硬件', '账号', '软件', '数据', '设备'][i],
    priority: ['urgent', 'high', 'medium', 'low', 'medium', 'high'][i],
    status: ['pending', 'processing', 'closed', 'pending', 'processing', 'closed'][i],
    createdAt: `2024-01-${15 + i} 10:00`,
  }))
}

function initCharts() {
  // 趋势图
  const trendChart = echarts.init(trendChartRef.value)
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - 6 + i)
    return `${d.getMonth() + 1}/${d.getDate()}`
  })
  trendChart.setOption({
    tooltip: { trigger: 'axis' },
    legend: { data: ['新建', '完成'] },
    grid: { left: 40, right: 20, top: 40, bottom: 30 },
    xAxis: { type: 'category', data: days },
    yAxis: { type: 'value' },
    series: [
      { name: '新建', type: 'line', smooth: true, data: [12, 8, 15, 10, 18, 14, 20], itemStyle: { color: '#1a6fc4' }, areaStyle: { opacity: 0.1 } },
      { name: '完成', type: 'line', smooth: true, data: [8, 10, 12, 9, 14, 11, 16], itemStyle: { color: '#67c23a' }, areaStyle: { opacity: 0.1 } },
    ],
  })

  // 饼图
  const pieChart = echarts.init(pieChartRef.value)
  pieChart.setOption({
    tooltip: { trigger: 'item' },
    legend: { bottom: 0 },
    series: [{
      type: 'pie',
      radius: ['40%', '65%'],
      center: ['50%', '45%'],
      data: [
        { value: 23, name: '待处理', itemStyle: { color: '#e6a23c' } },
        { value: 45, name: '处理中', itemStyle: { color: '#409eff' } },
        { value: 60, name: '已完成', itemStyle: { color: '#67c23a' } },
      ],
      label: { formatter: '{b}: {d}%' },
    }],
  })

  window.addEventListener('resize', () => {
    trendChart.resize()
    pieChart.resize()
  })
}
</script>

<style scoped>
.stat-row { margin-bottom: 0; }

.stat-card {
  background: #fff;
  border-radius: 8px;
  padding: 20px;
  display: flex;
  align-items: center;
  gap: 16px;
  border-top: 3px solid;
  box-shadow: 0 2px 8px rgba(0,0,0,0.06);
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

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: #1a1a2e;
  line-height: 1;
}

.stat-label {
  font-size: 13px;
  color: #999;
  margin-top: 6px;
}
</style>
