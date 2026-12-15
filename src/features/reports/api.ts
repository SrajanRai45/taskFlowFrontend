import { apiRequest } from '../../lib/apiClient';
import type { ReportType, StudentReport } from '../../types/domain';

export function getUserReports(reportType?: ReportType): Promise<StudentReport[]> {
  return apiRequest<StudentReport[]>('/reports', {
    method: 'GET',
    query: reportType ? { report_type: reportType } : undefined,
  });
}
