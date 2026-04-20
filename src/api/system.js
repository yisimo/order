import request from '@/utils/request'

// 用户
export const getUserList = (params) => request.get('/system/user/list', { params })
export const createUser = (data) => request.post('/system/user', data)
export const updateUser = (id, data) => request.put(`/system/user/${id}`, data)
export const deleteUser = (id) => request.delete(`/system/user/${id}`)
export const resetPassword = (id) => request.post(`/system/user/${id}/reset-password`)

// 角色
export const getRoleList = () => request.get('/system/role/list')
export const createRole = (data) => request.post('/system/role', data)
export const updateRole = (id, data) => request.put(`/system/role/${id}`, data)
export const deleteRole = (id) => request.delete(`/system/role/${id}`)

// 部门
export const getDeptList = () => request.get('/system/dept/list')
export const createDept = (data) => request.post('/system/dept', data)
export const updateDept = (id, data) => request.put(`/system/dept/${id}`, data)
export const deleteDept = (id) => request.delete(`/system/dept/${id}`)

// 工单分类
export const getCategoryList = () => request.get('/system/category/list')
export const createCategory = (data) => request.post('/system/category', data)
export const updateCategory = (id, data) => request.put(`/system/category/${id}`, data)
export const deleteCategory = (id) => request.delete(`/system/category/${id}`)
