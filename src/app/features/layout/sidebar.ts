import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { LayoutService } from '../../core/services/layout.service';
import { AuthService } from '../../core/services/auth.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, TranslatePipe],
  templateUrl: './sidebar.html',
  styleUrl: './sidebar.css',
})
export class Sidebar {
  private readonly layoutService = inject(LayoutService);
  private readonly authService = inject(AuthService);

  public readonly isCollapsed = this.layoutService.sidebarCollapsed;

  toggleSidebar(): void {
    this.layoutService.toggleSidebar();
  }

  async onLogout(): Promise<void> {
    await this.authService.logout();
  }
}
