import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface SalesOrderItem {
  productId: string;
  name: string;
  qty: number;
  price: number;
  subtotal: number;
}

export interface SalesOrder {
  id?: string;
  reference: string;
  client: string;
  date: string;
  salesperson: string;
  total: number;
  status: 'draft' | 'sale' | 'cancel';
  invoicedStatus: 'nothing' | 'to_invoice' | 'invoiced';
  items: SalesOrderItem[];
  createdAt?: string;
  updatedAt?: string;
}

@Injectable({
  providedIn: 'root'
})
export class SalesService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/sales`;

  getSalesOrders(): Observable<SalesOrder[]> {
    return this.http.get<SalesOrder[]>(this.apiUrl);
  }

  getSalesOrder(id: string): Observable<SalesOrder> {
    return this.http.get<SalesOrder>(`${this.apiUrl}/${id}`);
  }

  createSalesOrder(order: Omit<SalesOrder, 'id' | 'reference' | 'status' | 'invoicedStatus'>): Observable<SalesOrder> {
    return this.http.post<SalesOrder>(this.apiUrl, order);
  }

  updateSalesOrder(id: string, order: Partial<SalesOrder>): Observable<SalesOrder> {
    return this.http.put<SalesOrder>(`${this.apiUrl}/${id}`, order);
  }

  deleteSalesOrder(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  confirmSalesOrder(id: string): Observable<SalesOrder> {
    return this.http.post<SalesOrder>(`${this.apiUrl}/${id}/confirm`, {});
  }

  cancelSalesOrder(id: string): Observable<SalesOrder> {
    return this.http.post<SalesOrder>(`${this.apiUrl}/${id}/cancel`, {});
  }
}
