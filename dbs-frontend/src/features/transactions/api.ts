import { http, listFrom, type BankTransaction } from '../../core/api'

export const transactionsApi = {
  history: async () =>
    listFrom((await http.get<BankTransaction[] | { items?: BankTransaction[]; transactions?: BankTransaction[] }>('/transactions/history')).data),
  // The backend independently verifies the OTP before posting a transfer.
  transfer: async (body: { receiver_account_number: string; amount: number; description: string; otp: string }) =>
    (await http.post('/transactions/transfer', body)).data,
  request: async (body: { transaction_type: 'deposit' | 'withdraw'; amount: number; description: string }) =>
    (await http.post('/transactions/request', body)).data,
  pending: async () =>
    listFrom((await http.get<BankTransaction[] | { items?: BankTransaction[]; transactions?: BankTransaction[] }>('/admin/transactions/pending')).data),
  review: async (id: number, approve: boolean) =>
    (await http.patch(`/admin/transactions/${id}/approve`, { approved: approve })).data,
}
