import api from './api';
import type { MonthlyStatsDto, YearlyStatsDto, CategoryStatsDto, ReadingInsightsDto } from '@/types/stats';

// 연도가 없으면(또는 0이면) 파라미터를 붙이지 않는다 → 서버 기본값(올해)
const yearParams = (year?: number) => (year ? { year } : undefined);

export const getMonthlyStats = async (year?: number): Promise<MonthlyStatsDto[]> => {
  const response = await api.get<MonthlyStatsDto[]>('/userbooks/stats/monthly', { params: yearParams(year) });
  return response.data;
};

export const getYearlyStats = async (): Promise<YearlyStatsDto[]> => {
  const response = await api.get<YearlyStatsDto[]>('/userbooks/stats/yearly');
  return response.data;
};

export const getCategoryStats = async (year?: number): Promise<CategoryStatsDto[]> => {
  const response = await api.get<CategoryStatsDto[]>('/userbooks/stats/category', { params: yearParams(year) });
  return response.data;
};

export const getReadingInsights = async (year?: number): Promise<ReadingInsightsDto> => {
  const response = await api.get<ReadingInsightsDto>('/userbooks/stats/insights', { params: yearParams(year) });
  return response.data;
};
