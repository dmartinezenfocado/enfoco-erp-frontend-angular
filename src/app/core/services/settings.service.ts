import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface CompanySettings {
  id?: string;
  companyName: string;
  rnc: string;
  address: string;
  phone: string;
  currency: string;
}

@Injectable({
  providedIn: 'root'
})
export class SettingsService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/settings`;

  getSettings(): Observable<CompanySettings> {
    return this.http.get<CompanySettings>(this.apiUrl);
  }

  updateSettings(settings: Partial<CompanySettings>): Observable<CompanySettings> {
    return this.http.post<CompanySettings>(this.apiUrl, settings);
  }
}
