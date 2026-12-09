import { accountsApi } from './accounts/api'
import { adminApi } from './admin/api'
import { transactionsApi } from './transactions/api'

export const api = { ...accountsApi, ...adminApi, ...transactionsApi }
