// 工单状态、优先级等公共常量
export const ORDER_STATUS = {
  pending: { label: '待处理', type: 'warning' },
  processing: { label: '处理中', type: 'primary' },
  closed: { label: '已完成', type: 'success' },
  rejected: { label: '已拒绝', type: 'danger' },
}

export const ORDER_PRIORITY = {
  low: { label: '低', type: 'info' },
  medium: { label: '中', type: '' },
  high: { label: '高', type: 'warning' },
  urgent: { label: '紧急', type: 'danger' },
}

export const statusOptions = Object.entries(ORDER_STATUS).map(([value, { label }]) => ({ value, label }))
export const priorityOptions = Object.entries(ORDER_PRIORITY).map(([value, { label }]) => ({ value, label }))
