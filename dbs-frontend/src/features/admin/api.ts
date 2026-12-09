import { http, listFrom, type BankUser } from '../../core/api'

export const adminApi = {
  users: async () =>
    listFrom((await http.get<BankUser[] | { users?: BankUser[]; items?: BankUser[] }>('/admin/users')).data),
  setAccountStatus: async (id: number, status: string) =>
    (await http.patch(`/admin/accounts/${id}/status`, { status })).data,
}
