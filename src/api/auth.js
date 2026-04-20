import request from '@/utils/request'

export const login = (username, password) =>
  request.post('/auth/login', { username, password })

export const logout = () => request.post('/auth/logout')

export const getUserInfo = () => request.get('/auth/info')
