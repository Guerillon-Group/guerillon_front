import { apiClient } from './api.service'
import { DashboardSummaryData } from '@/types/dashboard.types'

class DashboardService {
  private basePath = '/dashboard'

  async getSummary(role: 'agent' | 'proprietaire' | 'acheteur' = 'agent'): Promise<DashboardSummaryData> {
    const response = await apiClient.get<{ success: boolean; data: DashboardSummaryData }>(
      `${this.basePath}/summary`,
      { params: { role } },
    )
    if (!response.data?.success || !response.data.data) {
      throw new Error('Réponse de l’API invalide pour le tableau de bord.')
    }
    return response.data.data
  }
}

export const dashboardService = new DashboardService()
