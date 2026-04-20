<template>
  <div class="page-container">
    <el-row :gutter="16">
      <!-- 左侧：工单信息 -->
      <el-col :span="16">
        <el-card v-loading="loading">
          <template #header>
            <div class="card-header">
              <div style="display:flex;align-items:center;gap:12px;">
                <el-button :icon="ArrowLeft" @click="$router.back()">返回</el-button>
                <span class="order-no">{{ order.orderNo }}</span>
                <el-tag :type="ORDER_STATUS[order.status]?.type">{{ ORDER_STATUS[order.status]?.label }}</el-tag>
                <el-tag :type="ORDER_PRIORITY[order.priority]?.type" effect="plain">{{ ORDER_PRIORITY[order.priority]?.label }}</el-tag>
              </div>
              <div style="display:flex;gap:8px;">
                <el-button
                  v-if="order.status === 'pending'"
                  type="primary"
                  @click="showProcessDialog = true"
                >开始处理</el-button>
                <el-button
                  v-if="order.status === 'processing'"
                  type="success"
                  @click="showCloseDialog = true"
                >完成工单</el-button>
                <el-button
                  v-if="['pending','processing'].includes(order.status)"
                  @click="showTransferDialog = true"
                >转派</el-button>
                <el-button
                  v-if="order.status === 'closed'"
                  type="warning"
                  @click="handleReopen"
                >重新开启</el-button>
              </div>
            </div>
          </template>

          <el-descriptions :column="2" border>
            <el-descriptions-item label="工单标题" :span="2">{{ order.title }}</el-descriptions-item>
            <el-descriptions-item label="工单分类">{{ order.categoryName }}</el-descriptions-item>
            <el-descriptions-item label="优先级">
              <el-tag :type="ORDER_PRIORITY[order.priority]?.type" size="small">{{ ORDER_PRIORITY[order.priority]?.label }}</el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="创建人">{{ order.creatorName }}</el-descriptions-item>
            <el-descriptions-item label="处理人">{{ order.handlerName || '未指派' }}</el-descriptions-item>
            <el-descriptions-item label="创建时间">{{ order.createdAt }}</el-descriptions-item>
            <el-descriptions-item label="期望完成">{{ order.expectTime || '未设置' }}</el-descriptions-item>
            <el-descriptions-item label="完成时间">{{ order.closedAt || '-' }}</el-descriptions-item>
            <el-descriptions-item label="所属部门">{{ order.deptName || '-' }}</el-descriptions-item>
          </el-descriptions>

          <div class="section-title">工单描述</div>
          <div class="description-content">{{ order.description }}</div>

          <template v-if="order.attachments?.length">
            <div class="section-title">附件</div>
            <div class="attachments">
              <el-link
                v-for="file in order.attachments"
                :key="file.url"
                :href="file.url"
                target="_blank"
                type="primary"
              >
                <el-icon><Paperclip /></el-icon> {{ file.name }}
              </el-link>
            </div>
          </template>
        </el-card>

        <!-- 处理记录 -->
        <el-card style="margin-top: 16px;">
          <template #header><span>处理记录</span></template>
          <el-timeline>
            <el-timeline-item
              v-for="log in logs"
              :key="log.id"
              :timestamp="log.createdAt"
              :type="logType[log.action]"
              placement="top"
            >
              <div class="log-item">
                <span class="log-user">{{ log.operatorName }}</span>
                <span class="log-action">{{ logActionLabel[log.action] }}</span>
                <div v-if="log.content" class="log-content">{{ log.content }}</div>
              </div>
            </el-timeline-item>
          </el-timeline>
        </el-card>
      </el-col>

      <!-- 右侧：回复/评论 -->
      <el-col :span="8">
        <el-card>
          <template #header><span>回复工单</span></template>
          <el-input
            v-model="replyContent"
            type="textarea"
            :rows="5"
            placeholder="输入回复内容..."
          />
          <el-button
            type="primary"
            style="margin-top:12px;width:100%"
            :loading="replying"
            @click="handleReply"
          >提交回复</el-button>
        </el-card>

        <el-card style="margin-top: 16px;">
          <template #header><span>工单评论</span></template>
          <div v-if="!comments.length" class="empty-tip">暂无评论</div>
          <div v-for="c in comments" :key="c.id" class="comment-item">
            <div class="comment-header">
              <el-avatar :size="28" class="comment-avatar">{{ c.userName?.charAt(0) }}</el-avatar>
              <span class="comment-user">{{ c.userName }}</span>
              <span class="comment-time">{{ c.createdAt }}</span>
            </div>
            <div class="comment-content">{{ c.content }}</div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 处理对话框 -->
    <el-dialog v-model="showProcessDialog" title="开始处理" width="500px">
      <el-form :model="processForm" label-width="80px">
        <el-form-item label="处理说明">
          <el-input v-model="processForm.content" type="textarea" :rows="4" placeholder="请输入处理说明..." />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showProcessDialog = false">取消</el-button>
        <el-button type="primary" :loading="actionLoading" @click="handleProcess">确认处理</el-button>
      </template>
    </el-dialog>

    <!-- 完成对话框 -->
    <el-dialog v-model="showCloseDialog" title="完成工单" width="500px">
      <el-form :model="closeForm" label-width="80px">
        <el-form-item label="处理结果">
          <el-input v-model="closeForm.content" type="textarea" :rows="4" placeholder="请输入处理结果..." />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showCloseDialog = false">取消</el-button>
        <el-button type="success" :loading="actionLoading" @click="handleClose">确认完成</el-button>
      </template>
    </el-dialog>

    <!-- 转派对话框 -->
    <el-dialog v-model="showTransferDialog" title="转派工单" width="500px">
      <el-form :model="transferForm" label-width="80px">
        <el-form-item label="转派给">
          <el-select v-model="transferForm.handlerId" placeholder="请选择处理人" style="width:100%">
            <el-option v-for="u in users" :key="u.id" :label="u.realName" :value="u.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="转派说明">
          <el-input v-model="transferForm.content" type="textarea" :rows="3" placeholder="请输入转派原因..." />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showTransferDialog = false">取消</el-button>
        <el-button type="primary" :loading="actionLoading" @click="handleTransfer">确认转派</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft, Paperclip } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { getOrderDetail, getOrderLogs, processOrder, closeOrder, transferOrder, reopenOrder } from '@/api/order'
import { getUserList } from '@/api/system'
import { ORDER_STATUS, ORDER_PRIORITY } from '@/utils/constants'

const route = useRoute()
const id = route.params.id
const loading = ref(false)
const order = ref({})
const logs = ref([])
const comments = ref([])
const users = ref([])
const replyContent = ref('')
const replying = ref(false)
const actionLoading = ref(false)
const showProcessDialog = ref(false)
const showCloseDialog = ref(false)
const showTransferDialog = ref(false)
const processForm = reactive({ content: '' })
const closeForm = reactive({ content: '' })
const transferForm = reactive({ handlerId: '', content: '' })

const logType = { create: 'primary', process: 'warning', close: 'success', transfer: 'info', reopen: 'warning', reply: '' }
const logActionLabel = { create: '创建了工单', process: '开始处理', close: '完成工单', transfer: '转派工单', reopen: '重新开启', reply: '回复了工单' }

onMounted(async () => {
  loading.value = true
  try {
    const [detail, logsData, usrs] = await Promise.all([
      getOrderDetail(id),
      getOrderLogs(id),
      getUserList({}),
    ])
    order.value = detail
    logs.value = logsData || []
    users.value = usrs?.list || []
  } catch {
    order.value = mockOrder()
    logs.value = mockLogs()
    users.value = [{ id: 1, realName: '张三' }, { id: 2, realName: '李四' }, { id: 3, realName: '王五' }]
  } finally {
    loading.value = false
  }
})

async function handleProcess() {
  actionLoading.value = true
  try {
    await processOrder(id, processForm)
    ElMessage.success('已开始处理')
    showProcessDialog.value = false
    order.value.status = 'processing'
    logs.value.unshift({ id: Date.now(), action: 'process', operatorName: '当前用户', content: processForm.content, createdAt: new Date().toLocaleString() })
  } finally {
    actionLoading.value = false
  }
}

async function handleClose() {
  actionLoading.value = true
  try {
    await closeOrder(id, closeForm)
    ElMessage.success('工单已完成')
    showCloseDialog.value = false
    order.value.status = 'closed'
    logs.value.unshift({ id: Date.now(), action: 'close', operatorName: '当前用户', content: closeForm.content, createdAt: new Date().toLocaleString() })
  } finally {
    actionLoading.value = false
  }
}

async function handleTransfer() {
  if (!transferForm.handlerId) return ElMessage.warning('请选择处理人')
  actionLoading.value = true
  try {
    await transferOrder(id, transferForm)
    ElMessage.success('工单已转派')
    showTransferDialog.value = false
    const user = users.value.find(u => u.id === transferForm.handlerId)
    order.value.handlerName = user?.realName
    logs.value.unshift({ id: Date.now(), action: 'transfer', operatorName: '当前用户', content: `转派给 ${user?.realName}：${transferForm.content}`, createdAt: new Date().toLocaleString() })
  } finally {
    actionLoading.value = false
  }
}

async function handleReopen() {
  await reopenOrder(id)
  ElMessage.success('工单已重新开启')
  order.value.status = 'pending'
}

async function handleReply() {
  if (!replyContent.value.trim()) return ElMessage.warning('请输入回复内容')
  replying.value = true
  try {
    comments.value.unshift({ id: Date.now(), userName: '当前用户', content: replyContent.value, createdAt: new Date().toLocaleString() })
    replyContent.value = ''
    ElMessage.success('回复成功')
  } finally {
    replying.value = false
  }
}

function mockOrder() {
  return {
    id, orderNo: `WD2024000001`, title: '网络故障报修', categoryName: '网络',
    priority: 'urgent', status: 'processing', creatorName: '谢强', handlerName: '张三',
    createdAt: '2024-01-15 09:00:00', expectTime: '2024-01-16 18:00:00', closedAt: '',
    deptName: '技术部', description: '办公室网络无法连接，影响正常办公，请尽快处理。',
    attachments: [],
  }
}

function mockLogs() {
  return [
    { id: 1, action: 'process', operatorName: '张三', content: '已收到工单，正在排查网络问题', createdAt: '2024-01-15 10:30:00' },
    { id: 2, action: 'create', operatorName: '谢强', content: '', createdAt: '2024-01-15 09:00:00' },
  ]
}
</script>

<style scoped>
.order-no { font-weight: 600; font-size: 15px; }
.section-title { font-weight: 600; color: #333; margin: 20px 0 10px; padding-left: 8px; border-left: 3px solid #1a6fc4; }
.description-content { background: #f9f9f9; padding: 16px; border-radius: 6px; line-height: 1.8; color: #555; white-space: pre-wrap; }
.attachments { display: flex; flex-wrap: wrap; gap: 12px; }
.log-item { line-height: 1.6; }
.log-user { font-weight: 600; color: #333; margin-right: 6px; }
.log-action { color: #666; }
.log-content { margin-top: 4px; color: #888; font-size: 13px; background: #f5f5f5; padding: 8px; border-radius: 4px; }
.empty-tip { text-align: center; color: #ccc; padding: 20px 0; }
.comment-item { padding: 12px 0; border-bottom: 1px solid #f0f0f0; }
.comment-item:last-child { border-bottom: none; }
.comment-header { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
.comment-avatar { background: #1a6fc4; color: #fff; font-size: 12px; }
.comment-user { font-weight: 600; font-size: 13px; }
.comment-time { font-size: 12px; color: #999; margin-left: auto; }
.comment-content { font-size: 14px; color: #555; padding-left: 36px; }
</style>
