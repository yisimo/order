<template>
  <div class="page-container">
    <el-card style="max-width: 800px; margin: 0 auto;">
      <template #header>
        <div class="card-header">
          <span>新建工单</span>
          <el-button @click="$router.back()">返回</el-button>
        </div>
      </template>

      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="工单标题" prop="title">
          <el-input v-model="form.title" placeholder="请输入工单标题" maxlength="100" show-word-limit />
        </el-form-item>
        <el-form-item label="工单分类" prop="categoryId">
          <el-select v-model="form.categoryId" placeholder="请选择分类" style="width:100%">
            <el-option v-for="c in categories" :key="c.id" :label="c.name" :value="c.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="优先级" prop="priority">
          <el-radio-group v-model="form.priority">
            <el-radio-button v-for="p in priorityOptions" :key="p.value" :value="p.value">
              {{ p.label }}
            </el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="指派给" prop="handlerId">
          <el-select v-model="form.handlerId" placeholder="请选择处理人" clearable style="width:100%">
            <el-option v-for="u in users" :key="u.id" :label="u.realName" :value="u.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="期望完成时间">
          <el-date-picker
            v-model="form.expectTime"
            type="datetime"
            placeholder="请选择期望完成时间"
            value-format="YYYY-MM-DD HH:mm:ss"
            style="width:100%"
          />
        </el-form-item>
        <el-form-item label="工单描述" prop="description">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="6"
            placeholder="请详细描述问题或需求..."
            maxlength="2000"
            show-word-limit
          />
        </el-form-item>
        <el-form-item label="附件">
          <el-upload
            action="/api/upload"
            :headers="uploadHeaders"
            multiple
            :file-list="form.attachments"
            :on-success="handleUploadSuccess"
            :on-remove="handleUploadRemove"
          >
            <el-button :icon="Upload">点击上传</el-button>
            <template #tip>
              <div class="el-upload__tip">支持任意格式文件，单个文件不超过 20MB</div>
            </template>
          </el-upload>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="submitting" @click="handleSubmit">提交工单</el-button>
          <el-button @click="$router.back()">取消</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { Upload } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { createOrder } from '@/api/order'
import { getCategoryList, getUserList } from '@/api/system'
import { priorityOptions } from '@/utils/constants'

const router = useRouter()
const formRef = ref()
const submitting = ref(false)
const categories = ref([])
const users = ref([])

const form = reactive({
  title: '',
  categoryId: '',
  priority: 'medium',
  handlerId: '',
  expectTime: '',
  description: '',
  attachments: [],
})

const rules = {
  title: [{ required: true, message: '请输入工单标题', trigger: 'blur' }],
  categoryId: [{ required: true, message: '请选择工单分类', trigger: 'change' }],
  priority: [{ required: true, message: '请选择优先级', trigger: 'change' }],
  description: [{ required: true, message: '请输入工单描述', trigger: 'blur' }],
}

const uploadHeaders = computed(() => ({
  Authorization: `Bearer ${localStorage.getItem('token')}`,
}))

onMounted(async () => {
  try {
    const [cats, usrs] = await Promise.all([getCategoryList(), getUserList({})])
    categories.value = cats || []
    users.value = usrs?.list || []
  } catch {
    categories.value = [
      { id: 1, name: '网络' }, { id: 2, name: '硬件' }, { id: 3, name: '软件' },
      { id: 4, name: '账号' }, { id: 5, name: '数据' },
    ]
    users.value = [
      { id: 1, realName: '张三' }, { id: 2, realName: '李四' }, { id: 3, realName: '王五' },
    ]
  }
})

function handleUploadSuccess(res, file, fileList) {
  form.attachments = fileList
}

function handleUploadRemove(file, fileList) {
  form.attachments = fileList
}

async function handleSubmit() {
  await formRef.value.validate()
  submitting.value = true
  try {
    await createOrder(form)
    ElMessage.success('工单提交成功')
    router.push('/order/my')
  } catch {
    // error handled in interceptor
  } finally {
    submitting.value = false
  }
}
</script>
