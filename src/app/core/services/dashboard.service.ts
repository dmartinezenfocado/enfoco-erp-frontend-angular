import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface DashboardMetrics {
  crm: {
    totalLeads: number;
    pipeline: {
      nuevo: number;
      calificado: number;
      propuesta: number;
      ganado: number;
    };
  };
  sales: {
    totalSales: number;
    recentSales: {
      id: string;
      reference: string;
      client: string;
      date: string;
      total: number;
      status: string;
    }[];
  };
  invoicing: {
    totalInvoiced: number;
    pendingCollect: number;
  };
  inventory: {
    lowStockCount: number;
  };
}

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/dashboard`;

  getMetrics(): Observable<DashboardMetrics> {
    return this.http.get<DashboardMetrics>(this.apiUrl);
  }
}
