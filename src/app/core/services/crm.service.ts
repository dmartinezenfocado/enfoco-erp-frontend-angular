import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface LeadNote {
  id: string;
  text: string;
  createdAt: string;
}

export interface Lead {
  id?: string;
  title: string;
  company: string;
  value: number;
  status: 'nuevo' | 'calificado' | 'propuesta' | 'ganado';
  tags: string[];
  email: string;
  phone: string;
  notes: LeadNote[];
  createdAt?: string;
  updatedAt?: string;
}

@Injectable({
  providedIn: 'root'
})
export class CrmService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/crm`;

  getLeads(): Observable<Lead[]> {
    return this.http.get<Lead[]>(this.apiUrl);
  }

  getLead(id: string): Observable<Lead> {
    return this.http.get<Lead>(`${this.apiUrl}/${id}`);
  }

  createLead(lead: Omit<Lead, 'notes'>): Observable<Lead> {
    return this.http.post<Lead>(this.apiUrl, lead);
  }

  updateLead(id: string, lead: Partial<Lead>): Observable<Lead> {
    return this.http.put<Lead>(`${this.apiUrl}/${id}`, lead);
  }

  deleteLead(id: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  addNote(leadId: string, text: string): Observable<LeadNote> {
    return this.http.post<LeadNote>(`${this.apiUrl}/${leadId}/notes`, { text });
  }

  deleteNote(leadId: string, noteId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${leadId}/notes/${noteId}`);
  }
}
