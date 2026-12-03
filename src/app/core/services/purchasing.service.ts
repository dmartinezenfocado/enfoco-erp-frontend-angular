import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface PurchasingOrderItem {
  productId: string;
  name: string;
  qty: number;
  price: number;
  subtotal: number;
}

export interface PurchasingOrder {
  id?: string;
  reference: string;
  supplier: string;
  date: string;
  purchaser: string;
  total: number;
  status: 'draft' | 'ordered' | 'received' | 'cancel';
  items: PurchasingOrderItem[];
  createdAt?: string;
  updatedAt?: string;
}

@Injectable({
  providedIn: 'root'
})
export class PurchasingService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/purchasing`;

  getPurchasingOrders(): Observable<PurchasingOrder[]> {
    return this.http.get<PurchasingOrder[]>(this.apiUrl);
  }

  getPurchasingOrder(id: string): Observable<PurchasingOrder> {
    return this.http.get<PurchasingOrder>(`${this.apiUrl}/${id}`);
  }

  createPurchasingOrder(order: Omit<PurchasingOrder, 'id' | 'reference' | 'status'>): Observable<PurchasingOrder> {
    return this.http.post<PurchasingOrder>(this.apiUrl, order);
  }

  updatePurchasingOrder(id: string, order: Partial<PurchasingOrder>): Observable<PurchasingOrder> {
    return this.http.put<PurchasingOrder>(`${this.apiUrl}/${id}`, order);
  }

  deletePurchasingOrder(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  receivePurchasingOrder(id: string): Observable<PurchasingOrder> {
    return this.http.post<PurchasingOrder>(`${this.apiUrl}/${id}/receive`, {});
  }

  cancelPurchasingOrder(id: string): Observable<PurchasingOrder> {
    return this.http.post<PurchasingOrder>(`${this.apiUrl}/${id}/cancel`, {});
  }
}
