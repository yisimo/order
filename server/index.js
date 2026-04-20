const express = require('express')
const cors = require('cors')
const jwt = require('jsonwebtoken')
const bcrypt = require('bcryptjs')
const dayjs = require('dayjs')

const app = express()
const PORT = 3001
const JWT_SECRET = 'order-system-secret-2024'

app.use(cors())
app.use(express.json())

// ==================== 数据存储（内存模拟） ====================
let users = [
  { id: 1, username: 'admin', password: bcrypt.hashSync('admin123', 8), realName: '管理员', roleCode: 'admin', roleName: '管理员', roleId: 1, deptId: 1, deptName: '技术部', phone: '13800138000', email: 'admin@example.com', status: 1, createdAt: '2024-01-01 00:00:00' },
  { id: 2, username: 'xieq', password: bcrypt.hashSync('xq0000', 8), realName: '谢强', roleCode: 'user', roleName: '普通用户', roleId: 2, deptId: 1, deptName: '技术部', phone: '13800138001', email: 'xieq@example.com', status: 1, createdAt: '2024-01-02 00:00:00' },
  { id: 3, username: 'zhangsan', password: bcrypt.hashSync('123456', 8), realName: '张三', roleCode: 'handler', roleName: '处理人员', roleId: 3, deptId: 2, deptName: '运维部', phone: '13800138002', email: 'zhangsan@example.com', status: 1, createdAt: '2024-01-03 00:00:00' },
  { id: 4, username: 'lisi', password: bcrypt.hashSync('123456', 8), realName: '李四', roleCode: 'handler', roleName: '处理人员', roleId: 3, deptId: 2, deptName: '运维部', phone: '13800138003', email: 'lisi@example.com', status: 1, createdAt: '2024-01-04 00:00:00' },
]

let roles = [
  { id: 1, name: '管理员', code: 'admin', description: '系统管理员，拥有所有权限', userCount: 1, createdAt: '2024-01-01' },
  { id: 2, name: '普通用户', code: 'user', description: '可以创建和查看工单', userCount: 2, createdAt: '2024-01-01' },
  { id: 3, name: '处理人员', code: 'handler', description: '可以处理工单', userCount: 2, createdAt: '2024-01-01' },
]

let depts = [
  { id: 1, name: '总公司', code: 'HQ', parentId: null, managerName: '总经理', phone: '010-12345678', sort: 0 },
  { id: 2, name: '技术部', code: 'TECH', parentId: 1, managerName: '张三', phone: '010-12345679', sort: 1 },
  { id: 3, name: '运维部', code: 'OPS', parentId: 1, managerName: '李四', phone: '010-12345680', sort: 2 },
  { id: 4, name: '行政部', code: 'ADMIN', parentId: 1, managerName: '王五', phone: '010-12345681', sort: 3 },
]

let categories = [
  { id: 1, name: '网络故障', code: 'network', description: '网络连接、带宽等问题', sort: 1, status: 1 },
  { id: 2, name: '硬件故障', code: 'hardware', description: '电脑、打印机等硬件问题', sort: 2, status: 1 },
  { id: 3, name: '软件问题', code: 'software', description: '软件安装、使用问题', sort: 3, status: 1 },
  { id: 4, name: '账号权限', code: 'account', description: '账号申请、权限变更', sort: 4, status: 1 },
  { id: 5, name: '数据问题', code: 'data', description: '数据恢复、备份等', sort: 5, status: 1 },
]

let orders = generateMockOrders()
let orderLogs = {}
let nextOrderId = orders.length + 1

function generateMockOrders() {
  const titles = ['网络故障报修', '打印机无法使用', '系统账号申请', '软件安装请求', '数据恢复申请', '设备维修申请', '邮件系统故障', '权限申请', '服务器异常', '网络扩容申请', 'VPN连接问题', '电脑蓝屏故障', '文件共享权限', '系统升级申请', '备份恢复请求']
  const statuses = ['pending', 'processing', 'closed', 'pending', 'processing', 'closed', 'pending', 'closed', 'processing', 'pending', 'processing', 'closed', 'pending', 'processing', 'closed']
  const priorities = ['urgent', 'high', 'medium', 'low', 'medium', 'high', 'urgent', 'low', 'high', 'medium', 'low', 'high', 'medium', 'urgent', 'low']
  const catIds = [1, 2, 3, 4, 5, 2, 1, 4, 1, 1, 1, 2, 4, 3, 5]

  return titles.map((title, i) => ({
    id: i + 1,
    orderNo: `WD2024${String(i + 1).padStart(6, '0')}`,
    title,
    categoryId: catIds[i],
    categoryName: categories[catIds[i] - 1]?.name,
    priority: priorities[i],
    status: statuses[i],
    creatorId: 2,
    creatorName: '谢强',
    handlerId: statuses[i] !== 'pending' ? 3 : null,
    handlerName: statuses[i] !== 'pending' ? '张三' : null,
    deptId: 1,
    deptName: '技术部',
    description: `${title}，请尽快处理。详细情况：设备出现异常，影响正常工作，需要技术人员到场检查并解决问题。`,
    expectTime: dayjs().add(2, 'day').format('YYYY-MM-DD HH:mm:ss'),
    closedAt: statuses[i] === 'closed' ? dayjs().subtract(1, 'day').format('YYYY-MM-DD HH:mm:ss') : null,
    attachments: [],
    createdAt: dayjs().subtract(i, 'day').format('YYYY-MM-DD HH:mm:ss'),
    updatedAt: dayjs().subtract(i, 'day').format('YYYY-MM-DD HH:mm:ss'),
  }))
}

// ==================== 工具函数 ====================
function ok(res, data, message = 'success') {
  res.json({ code: 200, data, message })
}

function fail(res, message, code = 400) {
  res.json({ code, data: null, message })
}

function auth(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '')
  if (!token) return fail(res, '未登录', 401)
  try {
    req.user = jwt.verify(token, JWT_SECRET)
    next()
  } catch {
    fail(res, 'token已过期', 401)
  }
}

function paginate(list, page, pageSize) {
  const p = parseInt(page) || 1
  const ps = parseInt(pageSize) || 10
  const start = (p - 1) * ps
  return { list: list.slice(start, start + ps), total: list.length, page: p, pageSize: ps }
}

// ==================== 认证接口 ====================
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body
  const user = users.find(u => u.username === username)
  if (!user || !bcrypt.compareSync(password, user.password)) {
    return fail(res, '用户名或密码错误')
  }
  if (user.status !== 1) return fail(res, '账号已被禁用')
  const token = jwt.sign({ id: user.id, username: user.username, roleCode: user.roleCode }, JWT_SECRET, { expiresIn: '8h' })
  const { password: _, ...userInfo } = user
  ok(res, { token, userInfo })
})

app.post('/api/auth/logout', auth, (req, res) => ok(res, null, '退出成功'))
app.get('/api/auth/info', auth, (req, res) => {
  const user = users.find(u => u.id === req.user.id)
  const { password: _, ...userInfo } = user
  ok(res, userInfo)
})

// ==================== 工单接口 ====================
app.get('/api/order/stats', auth, (req, res) => {
  ok(res, {
    total: orders.length,
    pending: orders.filter(o => o.status === 'pending').length,
    processing: orders.filter(o => o.status === 'processing').length,
    closed: orders.filter(o => o.status === 'closed').length,
  })
})

app.get('/api/order/list', auth, (req, res) => {
  let list = [...orders]
  const { keyword, status, priority, categoryId, dateRange } = req.query
  if (keyword) list = list.filter(o => o.orderNo.includes(keyword) || o.title.includes(keyword))
  if (status) list = list.filter(o => o.status === status)
  if (priority) list = list.filter(o => o.priority === priority)
  if (categoryId) list = list.filter(o => o.categoryId === parseInt(categoryId))
  list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  ok(res, paginate(list, req.query.page, req.query.pageSize))
})

app.get('/api/order/my', auth, (req, res) => {
  let list = orders.filter(o => o.creatorId === req.user.id || o.handlerId === req.user.id)
  const { keyword, status, priority } = req.query
  if (keyword) list = list.filter(o => o.orderNo.includes(keyword) || o.title.includes(keyword))
  if (status) list = list.filter(o => o.status === status)
  if (priority) list = list.filter(o => o.priority === priority)
  list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
  ok(res, paginate(list, req.query.page, req.query.pageSize))
})

app.get('/api/order/:id', auth, (req, res) => {
  const order = orders.find(o => o.id === parseInt(req.params.id))
  if (!order) return fail(res, '工单不存在', 404)
  ok(res, order)
})

app.post('/api/order/create', auth, (req, res) => {
  const user = users.find(u => u.id === req.user.id)
  const cat = categories.find(c => c.id === parseInt(req.body.categoryId))
  const handler = req.body.handlerId ? users.find(u => u.id === parseInt(req.body.handlerId)) : null
  const order = {
    id: nextOrderId++,
    orderNo: `WD${dayjs().format('YYYY')}${String(nextOrderId).padStart(6, '0')}`,
    ...req.body,
    categoryName: cat?.name,
    status: 'pending',
    creatorId: user.id,
    creatorName: user.realName,
    handlerId: handler?.id || null,
    handlerName: handler?.realName || null,
    deptId: user.deptId,
    deptName: user.deptName,
    attachments: [],
    closedAt: null,
    createdAt: dayjs().format('YYYY-MM-DD HH:mm:ss'),
    updatedAt: dayjs().format('YYYY-MM-DD HH:mm:ss'),
  }
  orders.unshift(order)
  orderLogs[order.id] = [{ id: 1, action: 'create', operatorName: user.realName, content: '', createdAt: order.createdAt }]
  ok(res, order)
})

app.post('/api/order/:id/process', auth, (req, res) => {
  const order = orders.find(o => o.id === parseInt(req.params.id))
  if (!order) return fail(res, '工单不存在', 404)
  const user = users.find(u => u.id === req.user.id)
  order.status = 'processing'
  order.handlerId = user.id
  order.handlerName = user.realName
  order.updatedAt = dayjs().format('YYYY-MM-DD HH:mm:ss')
  if (!orderLogs[order.id]) orderLogs[order.id] = []
  orderLogs[order.id].unshift({ id: Date.now(), action: 'process', operatorName: user.realName, content: req.body.content || '', createdAt: order.updatedAt })
  ok(res, order)
})

app.post('/api/order/:id/close', auth, (req, res) => {
  const order = orders.find(o => o.id === parseInt(req.params.id))
  if (!order) return fail(res, '工单不存在', 404)
  const user = users.find(u => u.id === req.user.id)
  order.status = 'closed'
  order.closedAt = dayjs().format('YYYY-MM-DD HH:mm:ss')
  order.updatedAt = order.closedAt
  if (!orderLogs[order.id]) orderLogs[order.id] = []
  orderLogs[order.id].unshift({ id: Date.now(), action: 'close', operatorName: user.realName, content: req.body.content || '', createdAt: order.closedAt })
  ok(res, order)
})

app.post('/api/order/:id/transfer', auth, (req, res) => {
  const order = orders.find(o => o.id === parseInt(req.params.id))
  if (!order) return fail(res, '工单不存在', 404)
  const user = users.find(u => u.id === req.user.id)
  const handler = users.find(u => u.id === parseInt(req.body.handlerId))
  if (!handler) return fail(res, '处理人不存在')
  order.handlerId = handler.id
  order.handlerName = handler.realName
  order.updatedAt = dayjs().format('YYYY-MM-DD HH:mm:ss')
  if (!orderLogs[order.id]) orderLogs[order.id] = []
  orderLogs[order.id].unshift({ id: Date.now(), action: 'transfer', operatorName: user.realName, content: `转派给 ${handler.realName}：${req.body.content || ''}`, createdAt: order.updatedAt })
  ok(res, order)
})

app.post('/api/order/:id/reopen', auth, (req, res) => {
  const order = orders.find(o => o.id === parseInt(req.params.id))
  if (!order) return fail(res, '工单不存在', 404)
  const user = users.find(u => u.id === req.user.id)
  order.status = 'pending'
  order.closedAt = null
  order.updatedAt = dayjs().format('YYYY-MM-DD HH:mm:ss')
  if (!orderLogs[order.id]) orderLogs[order.id] = []
  orderLogs[order.id].unshift({ id: Date.now(), action: 'reopen', operatorName: user.realName, content: '', createdAt: order.updatedAt })
  ok(res, order)
})

app.get('/api/order/:id/logs', auth, (req, res) => {
  const id = parseInt(req.params.id)
  const order = orders.find(o => o.id === id)
  if (!order) return fail(res, '工单不存在', 404)
  if (!orderLogs[id]) {
    const user = users.find(u => u.id === order.creatorId)
    orderLogs[id] = [{ id: 1, action: 'create', operatorName: user?.realName || '未知', content: '', createdAt: order.createdAt }]
  }
  ok(res, orderLogs[id])
})

// ==================== 系统管理接口 ====================
// 用户
app.get('/api/system/user/list', auth, (req, res) => {
  let list = users.map(({ password: _, ...u }) => u)
  const { keyword, deptId } = req.query
  if (keyword) list = list.filter(u => u.username.includes(keyword) || u.realName.includes(keyword))
  if (deptId) list = list.filter(u => u.deptId === parseInt(deptId))
  ok(res, paginate(list, req.query.page, req.query.pageSize))
})

app.post('/api/system/user', auth, (req, res) => {
  const dept = depts.find(d => d.id === parseInt(req.body.deptId))
  const role = roles.find(r => r.id === parseInt(req.body.roleId))
  const user = {
    id: users.length + 1,
    ...req.body,
    password: bcrypt.hashSync(req.body.password || '123456', 8),
    deptName: dept?.name,
    roleName: role?.name,
    roleCode: role?.code,
    createdAt: dayjs().format('YYYY-MM-DD HH:mm:ss'),
  }
  users.push(user)
  const { password: _, ...userInfo } = user
  ok(res, userInfo)
})

app.put('/api/system/user/:id', auth, (req, res) => {
  const idx = users.findIndex(u => u.id === parseInt(req.params.id))
  if (idx === -1) return fail(res, '用户不存在', 404)
  const dept = depts.find(d => d.id === parseInt(req.body.deptId))
  const role = roles.find(r => r.id === parseInt(req.body.roleId))
  users[idx] = { ...users[idx], ...req.body, deptName: dept?.name, roleName: role?.name, roleCode: role?.code }
  const { password: _, ...userInfo } = users[idx]
  ok(res, userInfo)
})

app.delete('/api/system/user/:id', auth, (req, res) => {
  const idx = users.findIndex(u => u.id === parseInt(req.params.id))
  if (idx === -1) return fail(res, '用户不存在', 404)
  users.splice(idx, 1)
  ok(res, null, '删除成功')
})

app.post('/api/system/user/:id/reset-password', auth, (req, res) => {
  const user = users.find(u => u.id === parseInt(req.params.id))
  if (!user) return fail(res, '用户不存在', 404)
  user.password = bcrypt.hashSync('123456', 8)
  ok(res, null, '密码已重置为 123456')
})

// 角色
app.get('/api/system/role/list', auth, (req, res) => ok(res, roles))
app.post('/api/system/role', auth, (req, res) => {
  const role = { id: roles.length + 1, ...req.body, userCount: 0, createdAt: dayjs().format('YYYY-MM-DD') }
  roles.push(role)
  ok(res, role)
})
app.put('/api/system/role/:id', auth, (req, res) => {
  const idx = roles.findIndex(r => r.id === parseInt(req.params.id))
  if (idx === -1) return fail(res, '角色不存在', 404)
  roles[idx] = { ...roles[idx], ...req.body }
  ok(res, roles[idx])
})
app.delete('/api/system/role/:id', auth, (req, res) => {
  const idx = roles.findIndex(r => r.id === parseInt(req.params.id))
  if (idx === -1) return fail(res, '角色不存在', 404)
  roles.splice(idx, 1)
  ok(res, null, '删除成功')
})

// 部门
app.get('/api/system/dept/list', auth, (req, res) => {
  const buildTree = (items, parentId = null) =>
    items.filter(d => d.parentId === parentId).map(d => ({ ...d, children: buildTree(items, d.id) }))
  ok(res, buildTree(depts))
})
app.post('/api/system/dept', auth, (req, res) => {
  const dept = { id: depts.length + 1, ...req.body }
  depts.push(dept)
  ok(res, dept)
})
app.put('/api/system/dept/:id', auth, (req, res) => {
  const idx = depts.findIndex(d => d.id === parseInt(req.params.id))
  if (idx === -1) return fail(res, '部门不存在', 404)
  depts[idx] = { ...depts[idx], ...req.body }
  ok(res, depts[idx])
})
app.delete('/api/system/dept/:id', auth, (req, res) => {
  const idx = depts.findIndex(d => d.id === parseInt(req.params.id))
  if (idx === -1) return fail(res, '部门不存在', 404)
  depts.splice(idx, 1)
  ok(res, null, '删除成功')
})

// 分类
app.get('/api/system/category/list', auth, (req, res) => ok(res, categories))
app.post('/api/system/category', auth, (req, res) => {
  const cat = { id: categories.length + 1, ...req.body }
  categories.push(cat)
  ok(res, cat)
})
app.put('/api/system/category/:id', auth, (req, res) => {
  const idx = categories.findIndex(c => c.id === parseInt(req.params.id))
  if (idx === -1) return fail(res, '分类不存在', 404)
  categories[idx] = { ...categories[idx], ...req.body }
  ok(res, categories[idx])
})
app.delete('/api/system/category/:id', auth, (req, res) => {
  const idx = categories.findIndex(c => c.id === parseInt(req.params.id))
  if (idx === -1) return fail(res, '分类不存在', 404)
  categories.splice(idx, 1)
  ok(res, null, '删除成功')
})

app.listen(PORT, () => {
  console.log(`\n✅ 工单系统后端服务已启动`)
  console.log(`   地址: http://localhost:${PORT}`)
  console.log(`\n   默认账号:`)
  console.log(`   管理员: admin / admin123`)
  console.log(`   普通用户: xieq / xq0000`)
  console.log(`   处理人员: zhangsan / 123456\n`)
})
