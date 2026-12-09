import { http, listFrom, type Account, type Beneficiary } from '../../core/api'

export const accountsApi = {
  account: async () => (await http.get<Account>('/accounts/me')).data,
  beneficiaries: async () =>
    listFrom((await http.get<Beneficiary[] | { items?: Beneficiary[]; beneficiaries?: Beneficiary[] }>('/beneficiaries')).data),
  addBeneficiary: async (body: { beneficiary_account_number: string; nickname: string }) =>
    (await http.post<Beneficiary>('/beneficiaries', body)).data,
  updateBeneficiary: async (id: number, nickname: string) =>
    (await http.patch<Beneficiary>(`/beneficiaries/${id}`, { nickname })).data,
  deleteBeneficiary: async (id: number) => (await http.delete(`/beneficiaries/${id}`)).data,
}
