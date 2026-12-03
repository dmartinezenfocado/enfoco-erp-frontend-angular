import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  DashboardService,
  DashboardMetrics,
} from '../../core/services/dashboard.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { getHttpErrorMessage } from '../../core/utils/http-error.util';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslatePipe],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  private readonly dashboardService = inject(DashboardService);
  private readonly i18n = inject(I18nService);

  public readonly metrics = signal<DashboardMetrics | null>(null);
  public readonly loading = signal<boolean>(true);
  public readonly errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.loadMetrics();
  }

  loadMetrics(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.dashboardService.getMetrics().subscribe({
      next: (data) => {
        this.metrics.set(data);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.errorMessage.set(
          getHttpErrorMessage(err, this.i18n.t('dashboard.loadError')),
        );
        this.loading.set(false);
      },
    });
  }

  getPipelinePercentage(count: number): number {
    const data = this.metrics();
    if (!data || !data.crm.totalLeads) return 0;
    return Math.round((count / data.crm.totalLeads) * 100);
  }
}
