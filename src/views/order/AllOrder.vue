<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>全部工单</span>
          <el-button type="primary" :icon="Plus" @click="$router.push('/order/create')">新建工单</el-button>
        </div>
      </template>

      <el-form :model="query" inline class="search-form">
        <el-form-item label="关键词">
          <el-input v-model="query.keyword" placeholder="工单编号/标题" clearable style="width:200px" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="query.status" placeholder="全部" clearable style="width:120px">
            <el-option v-for="s in statusOptions" :key="s.value" :label="s.label" :value="s.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="优先级">
          <el-select v-model="query.priority" placeholder="全部" clearable style="width:120px">
            <el-option v-for="p in priorityOptions" :key="p.value" :label="p.label" :value="p.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="分类">
          <el-select v-model="query.categoryId" placeholder="全部" clearable style="width:140px">
            <el-option v-for="c in categories" :key="c.id" :label="c.name" :value="c.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="时间">
          <el-date-picker
            v-model="query.dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            value-format="YYYY-MM-DD"
            style="width:240px"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :icon="Search" @click="loadData">搜索</el-button>
          <el-button @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table v-loading="loading" :data="list" stripe border>
        <el-table-column prop="orderNo" label="工单编号" width="160" />
        <el-table-column prop="title" label="工单标题" min-width="200" show-overflow-tooltip />
        <el-table-column prop="categoryName" label="分类" width="120" />
        <el-table-column prop="priority" label="优先级" width="90">
          <template #default="{ row }">
            <el-tag :type="ORDER_PRIORITY[row.priority]?.type" size="small">
              {{ ORDER_PRIORITY[row.priority]?.label }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="ORDER_STATUS[row.status]?.type" size="small">
              {{ ORDER_STATUS[row.status]?.label }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="creatorName" label="创建人" width="100" />
        <el-table-column prop="handlerName" label="处理人" width="100" />
        <el-table-column prop="createdAt" label="创建时间" width="160" />
        <el-table-column label="操作" width="80" fixed="right">
          <template #default="{ row }">
            <el-button text type="primary" size="small" @click="$router.push(`/order/detail/${row.id}`)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-model:current-page="query.page"
        v-model:page-size="query.pageSize"
        :total="total"
        :page-sizes="[10, 20, 50]"
        layout="total, sizes, prev, pager, next"
        style="margin-top: 16px; justify-content: flex-end;"
        @change="loadData"
      />
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { Plus, Search } from '@element-plus/icons-vue'
import { getOrderList } from '@/api/order'
import { getCategoryList } from '@/api/system'
import { ORDER_STATUS, ORDER_PRIORITY, statusOptions, priorityOptions } from '@/utils/constants'

const loading = ref(false)
const list = ref([])
const total = ref(0)
const categories = ref([])
const query = reactive({ keyword: '', status: '', priority: '', categoryId: '', dateRange: [], page: 1, pageSize: 10 })

onMounted(async () => {
  try {
    const res = await getCategoryList()
    categories.value = res || []
  } catch {
    categories.value = [
      { id: 1, name: '网络' }, { id: 2, name: '硬件' }, { id: 3, name: '软件' },
      { id: 4, name: '账号' }, { id: 5, name: '数据' },
    ]
  }
  loadData()
})

async function loadData() {
  loading.value = true
  try {
    const res = await getOrderList(query)
    list.value = res.list || []
    total.value = res.total || 0
  } catch {
    list.value = mockList()
    total.value = 20
  } finally {
    loading.value = false
  }
}

function resetQuery() {
  Object.assign(query, { keyword: '', status: '', priority: '', categoryId: '', dateRange: [], page: 1 })
  loadData()
}

function mockList() {
  return Array.from({ length: 10 }, (_, i) => ({
    id: i + 1,
    orderNo: `WD2024${String(i + 1).padStart(6, '0')}`,
    title: ['网络故障报修', '打印机无法使用', '系统账号申请', '软件安装请求', '数据恢复申请', '设备维修申请', '邮件系统故障', '权限申请', '服务器异常', '网络扩容'][i],
    categoryName: ['网络', '硬件', '账号', '软件', '数据', '设备', '邮件', '权限', '服务器', '网络'][i],
    priority: ['urgent', 'high', 'medium', 'low', 'medium', 'high', 'urgent', 'low', 'high', 'medium'][i],
    status: ['pending', 'processing', 'closed', 'pending', 'processing', 'closed', 'pending', 'closed', 'processing', 'pending'][i],
    creatorName: '谢强',
    handlerName: ['张三', '李四', '王五', '', '张三', '李四', '', '王五', '张三', ''][i],
    createdAt: `2024-01-${10 + i} 09:${String(i * 5).padStart(2, '0')}`,
  }))
}
</script>
