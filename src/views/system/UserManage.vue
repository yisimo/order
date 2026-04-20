<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>用户管理</span>
          <el-button type="primary" :icon="Plus" @click="openDialog()">���增用户</el-button>
        </div>
      </template>

      <el-form :model="query" inline>
        <el-form-item label="关键词">
          <el-input v-model="query.keyword" placeholder="用户名/姓名" clearable style="width:200px" />
        </el-form-item>
        <el-form-item label="部门">
          <el-select v-model="query.deptId" placeholder="全部" clearable style="width:140px">
            <el-option v-for="d in depts" :key="d.id" :label="d.name" :value="d.id" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :icon="Search" @click="loadData">搜索</el-button>
          <el-button @click="resetQuery">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table v-loading="loading" :data="list" stripe border>
        <el-table-column prop="username" label="用户名" width="120" />
        <el-table-column prop="realName" label="姓名" width="100" />
        <el-table-column prop="deptName" label="部门" width="120" />
        <el-table-column prop="roleName" label="角色" width="120" />
        <el-table-column prop="phone" label="手机号" width="130" />
        <el-table-column prop="email" label="邮箱" min-width="160" />
        <el-table-column prop="status" label="状态" width="80">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'danger'" size="small">
              {{ row.status === 1 ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="创建时间" width="160" />
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button text type="primary" size="small" @click="openDialog(row)">编辑</el-button>
            <el-button text type="warning" size="small" @click="handleReset(row)">重置密码</el-button>
            <el-button text type="danger" size="small" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-model:current-page="query.page"
        v-model:page-size="query.pageSize"
        :total="total"
        layout="total, sizes, prev, pager, next"
        style="margin-top:16px;justify-content:flex-end"
        @change="loadData"
      />
    </el-card>

    <!-- 新增/编辑对话框 -->
    <el-dialog v-model="dialogVisible" :title="editId ? '编辑用户' : '新增用户'" width="520px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="80px">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" :disabled="!!editId" placeholder="请输入用户名" />
        </el-form-item>
        <el-form-item v-if="!editId" label="密码" prop="password">
          <el-input v-model="form.password" type="password" placeholder="请输入密码" show-password />
        </el-form-item>
        <el-form-item label="姓名" prop="realName">
          <el-input v-model="form.realName" placeholder="请输入真实姓名" />
        </el-form-item>
        <el-form-item label="部门" prop="deptId">
          <el-select v-model="form.deptId" placeholder="请选择部门" style="width:100%">
            <el-option v-for="d in depts" :key="d.id" :label="d.name" :value="d.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="角色" prop="roleId">
          <el-select v-model="form.roleId" placeholder="请选择角色" style="width:100%">
            <el-option v-for="r in roles" :key="r.id" :label="r.name" :value="r.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="form.phone" placeholder="请输入手机号" />
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input v-model="form.email" placeholder="请输入邮箱" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="form.status" :active-value="1" :inactive-value="0" active-text="启用" inactive-text="禁用" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { Plus, Search } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getUserList, createUser, updateUser, deleteUser, resetPassword } from '@/api/system'
import { getDeptList, getRoleList } from '@/api/system'

const loading = ref(false)
const saving = ref(false)
const list = ref([])
const total = ref(0)
const depts = ref([])
const roles = ref([])
const dialogVisible = ref(false)
const editId = ref(null)
const formRef = ref()
const query = reactive({ keyword: '', deptId: '', page: 1, pageSize: 10 })
const form = reactive({ username: '', password: '', realName: '', deptId: '', roleId: '', phone: '', email: '', status: 1 })

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
  realName: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  deptId: [{ required: true, message: '请选择部门', trigger: 'change' }],
  roleId: [{ required: true, message: '请选择角色', trigger: 'change' }],
}

onMounted(async () => {
  try {
    const [d, r] = await Promise.all([getDeptList(), getRoleList()])
    depts.value = d || []
    roles.value = r || []
  } catch {
    depts.value = [{ id: 1, name: '技术部' }, { id: 2, name: '运维部' }, { id: 3, name: '行政部' }]
    roles.value = [{ id: 1, name: '管理员' }, { id: 2, name: '普通用户' }, { id: 3, name: '处理人员' }]
  }
  loadData()
})

async function loadData() {
  loading.value = true
  try {
    const res = await getUserList(query)
    list.value = res.list || []
    total.value = res.total || 0
  } catch {
    list.value = mockUsers()
    total.value = mockUsers().length
  } finally {
    loading.value = false
  }
}

function resetQuery() {
  Object.assign(query, { keyword: '', deptId: '', page: 1 })
  loadData()
}

function openDialog(row = null) {
  editId.value = row?.id || null
  if (row) {
    Object.assign(form, { username: row.username, realName: row.realName, deptId: row.deptId, roleId: row.roleId, phone: row.phone, email: row.email, status: row.status })
  } else {
    Object.assign(form, { username: '', password: '', realName: '', deptId: '', roleId: '', phone: '', email: '', status: 1 })
  }
  dialogVisible.value = true
}

async function handleSave() {
  await formRef.value.validate()
  saving.value = true
  try {
    if (editId.value) {
      await updateUser(editId.value, form)
    } else {
      await createUser(form)
    }
    ElMessage.success('保存成功')
    dialogVisible.value = false
    loadData()
  } finally {
    saving.value = false
  }
}

async function handleReset(row) {
  await ElMessageBox.confirm(`确定重置用户「${row.realName}」的密码为默认密码吗？`, '提示', { type: 'warning' })
  await resetPassword(row.id)
  ElMessage.success('密码已重置为：123456')
}

async function handleDelete(row) {
  await ElMessageBox.confirm(`确定删除用户「${row.realName}」吗？`, '提示', { type: 'warning' })
  await deleteUser(row.id)
  ElMessage.success('删除成功')
  loadData()
}

function mockUsers() {
  return [
    { id: 1, username: 'admin', realName: '管理员', deptId: 1, deptName: '技术部', roleId: 1, roleName: '管理员', phone: '13800138000', email: 'admin@example.com', status: 1, createdAt: '2024-01-01 00:00:00' },
    { id: 2, username: 'xieq', realName: '谢强', deptId: 1, deptName: '技术部', roleId: 2, roleName: '普通用户', phone: '13800138001', email: 'xieq@example.com', status: 1, createdAt: '2024-01-02 00:00:00' },
    { id: 3, username: 'zhangsan', realName: '张三', deptId: 2, deptName: '运维部', roleId: 3, roleName: '处理人员', phone: '13800138002', email: 'zhangsan@example.com', status: 1, createdAt: '2024-01-03 00:00:00' },
  ]
}
</script>
