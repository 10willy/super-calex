import { RequestHandler } from "express";
import { DashboardStats, ApiResponse } from "@shared/api";

export const getDashboardStats: RequestHandler = (req, res) => {
  // Mock data for development - in production this would query the database
  const stats: DashboardStats = {
    todayAppointments: 12,
    pendingConsultations: 5,
    awaitingPayment: 8,
    ordersInProgress: 15,
    readyForPickup: 6,
    monthlyRevenue: 2450000, // 2,450,000 FCFA
    insuranceClaims: 23,
  };

  const response: ApiResponse<DashboardStats> = {
    success: true,
    data: stats
  };

  res.json(response);
};
