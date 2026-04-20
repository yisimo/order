<template>
  <div class="page-container">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>部门管理</span>
          <el-button type="primary" :icon="Plus" @click="openDialog()">新增部门</el-button>
        </div>
      </template>
      <el-table v-loading="loading" :data="list" stripe border row-key="id" :tree-props="{ children: 'children' }">
        <el-table-column prop="name" label="部门名称" min-width="200" />
        <el-table-column prop="code" label="部门编码" width="160" />
        <el-table-column prop="managerName" label="负责人" width="120" />
        <el-table-column prop="phone" label="联系电话" width="140" />
        <el-table-column prop="sort" label="排序" width="80" />
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button text type="primary" size="small" @click="openDialog(row)">编辑</el-button>
            <el-button text type="success" size="small" @click="openDialog(null, row.id)">添加子部门</el-button>
            <el-button text type="danger" size="small" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="editId ? '编辑部门' : '新增部门'" width="480px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="上级部门">
          <el-tree-select
            v-model="form.parentId"
            :data="treeData"
            :props="{ label: 'name', value: 'id' }"
            placeholder="请选择上级部门（不选则为顶级）"
            clearable
            check-strictly
            style="width:100%"
          />
        </el-form-item>
        <el-form-item label="部门名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入部门名称" />
        </el-form-item>
        <el-form-item label="部门编码">
          <el-input v-model="form.code" placeholder="请输入部门编码" />
        </el-form-item>
        <el-form-item label="负责人">
          <el-input v-model="form.managerName" placeholder="请输入负责人姓名" />
        </el-form-item>
        <el-form-item label="联系电话">
          <el-input v-model="form.phone" placeholder="请输入联系电话" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sort" :min="0" :max="999" />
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
import { ref, reactive, computed, onMounted } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getDeptList, createDept, updateDept, deleteDept } from '@/api/system'

const loading = ref(false)
const saving = ref(false)
const list = ref([])
const dialogVisible = ref(false)
const editId = ref(null)
const formRef = ref()
const form = reactive({ parentId: null, name: '', code: '', managerName: '', phone: '', sort: 0 })
const rules = { name: [{ required: true, message: '请输入部门名称', trigger: 'blur' }] }

const treeData = computed(() => list.value)

onMounted(loadData)

async function loadData() {
  loading.value = true
  try {
    list.value = await getDeptList() || []
  } catch {
    list.value = [
      { id: 1, name: '总公司', code: 'HQ', managerName: '总经理', phone: '010-12345678', sort: 0, children: [
        { id: 2, name: '技术部', code: 'TECH', managerName: '张三', phone: '010-12345679', sort: 1, children: [] },
        { id: 3, name: '运维部', code: 'OPS', managerName: '李四', phone: '010-12345680', sort: 2, children: [] },
        { id: 4, name: '行政部', code: 'ADMIN', managerName: '王五', phone: '010-12345681', sort: 3, children: [] },
      ]},
    ]
  } finally {
    loading.value = false
  }
}

function openDialog(row = null, parentId = null) {
  editId.value = row?.id || null
  Object.assign(form, row
    ? { parentId: row.parentId, name: row.name, code: row.code, managerName: row.managerName, phone: row.phone, sort: row.sort }
    : { parentId, name: '', code: '', managerName: '', phone: '', sort: 0 }
  )
  dialogVisible.value = true
}

async function handleSave() {
  await formRef.value.validate()
  saving.value = true
  try {
    editId.value ? await updateDept(editId.value, form) : await createDept(form)
    ElMessage.success('保存成功')
    dialogVisible.value = false
    loadData()
  } finally {
    saving.value = false
  }
}

async function handleDelete(row) {
  await ElMessageBox.confirm(`确定删除部门「${row.name}」吗？`, '提示', { type: 'warning' })
  await deleteDept(row.id)
  ElMessage.success('删除成功')
  loadData()
}
</script>
