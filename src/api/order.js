import request from '@/utils/request'

export const getOrderList = (params) => request.get('/order/list', { params })
export const getMyOrderList = (params) => request.get('/order/my', { params })
export const getOrderDetail = (id) => request.get(`/order/${id}`)
export const createOrder = (data) => request.post('/order/create', data)
export const updateOrder = (id, data) => request.put(`/order/${id}`, data)
export const processOrder = (id, data) => request.post(`/order/${id}/process`, data)
export const transferOrder = (id, data) => request.post(`/order/${id}/transfer`, data)
export const closeOrder = (id, data) => request.post(`/order/${id}/close`, data)
export const reopenOrder = (id) => request.post(`/order/${id}/reopen`)
export const deleteOrder = (id) => request.delete(`/order/${id}`)
export const getOrderStats = () => request.get('/order/stats')
export const getOrderLogs = (id) => request.get(`/order/${id}/logs`)
