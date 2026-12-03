import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { LanguageSwitcher } from '../../shared/components/language-switcher/language-switcher';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, TranslatePipe, LanguageSwitcher],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);

  getEmail(): string {
    const user = this.authService.currentUser();
    return user?.email || this.i18n.t('header.noSession');
  }

  getInitials(): string {
    const user = this.authService.currentUser();
    if (!user?.email) return '?';
    return user.email.substring(0, 2).toUpperCase();
  }

  getActiveModule(): string {
    const url = this.router.url;
    if (url === '/' || url === '/dashboard') {
      return this.i18n.t('nav.dashboard');
    }
    if (url.startsWith('/crm')) return this.i18n.t('nav.crm');
    if (url.startsWith('/clients')) return this.i18n.t('nav.clients');
    if (url.startsWith('/sales')) return this.i18n.t('nav.sales');
    if (url.startsWith('/purchasing')) return this.i18n.t('nav.purchasing');
    if (url.startsWith('/inventory')) return this.i18n.t('nav.inventory');
    if (url.startsWith('/invoicing')) return this.i18n.t('nav.invoicing');
    if (url.startsWith('/employees')) return this.i18n.t('nav.employees');
    if (url.startsWith('/settings')) return this.i18n.t('nav.settings');
    return 'Enfoco ERP';
  }
}
