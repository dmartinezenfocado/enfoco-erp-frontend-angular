import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface InvoiceItem {
  productId: string;
  name: string;
  qty: number;
  price: number;
  subtotal: number;
}

export interface Invoice {
  id?: string;
  reference: string;
  salesOrderId?: string;
  client: string;
  date: string;
  dueDate: string;
  total: number;
  amountPaid: number;
  amountDue: number;
  status: 'draft' | 'open' | 'paid' | 'overdue' | 'cancel';
  items: InvoiceItem[];
  createdAt?: string;
  updatedAt?: string;
}

@Injectable({
  providedIn: 'root'
})
export class InvoicingService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/invoicing`;

  getInvoices(): Observable<Invoice[]> {
    return this.http.get<Invoice[]>(this.apiUrl);
  }

  getInvoice(id: string): Observable<Invoice> {
    return this.http.get<Invoice>(`${this.apiUrl}/${id}`);
  }

  createInvoice(invoice: Omit<Invoice, 'id' | 'reference' | 'amountPaid' | 'amountDue' | 'status'>): Observable<Invoice> {
    return this.http.post<Invoice>(this.apiUrl, invoice);
  }

  deleteInvoice(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  payInvoice(id: string, amount: number): Observable<Invoice> {
    return this.http.post<Invoice>(`${this.apiUrl}/${id}/pay`, { amount });
  }

  cancelInvoice(id: string): Observable<Invoice> {
    return this.http.post<Invoice>(`${this.apiUrl}/${id}/cancel`, {});
  }

  createInvoiceFromSalesOrder(salesOrderId: string): Observable<Invoice> {
    return this.http.post<Invoice>(`${this.apiUrl}/create-from-sales-order/${salesOrderId}`, {});
  }
}
