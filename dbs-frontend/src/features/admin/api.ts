import { http, listFrom, type BankUser, type StaffAuthResponse } from '../../core/api'

export const adminApi = {
  login: async (body: { staff_id: string; password: string }) =>
    (await http.post<StaffAuthResponse>('/admin/auth/login', body)).data,
  users: async () =>
    listFrom((await http.get<BankUser[] | { users?: BankUser[]; items?: BankUser[] }>('/admin/users')).data),
  setAccountStatus: async (id: number, status: string) =>
    (await http.patch(`/admin/accounts/${id}/status`, { status })).data,
}
