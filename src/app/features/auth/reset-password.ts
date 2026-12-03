import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { getFirebaseAuthErrorMessage } from '../../core/utils/firebase-error.util';
import { LanguageSwitcher } from '../../shared/components/language-switcher/language-switcher';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslatePipe, LanguageSwitcher],
  templateUrl: './reset-password.html',
  styleUrl: './reset-password.css',
})
export class ResetPassword {
  private readonly authService = inject(AuthService);
  private readonly i18n = inject(I18nService);

  public email = '';
  public errorMessage = '';
  public successMessage = '';
  public loading = false;

  async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    if (!this.email) return;

    this.loading = true;
    this.errorMessage = '';
    this.successMessage = '';

    try {
      await this.authService.sendPasswordReset(this.email);
      this.successMessage = this.i18n.t('auth.reset.success');
    } catch (error: unknown) {
      this.errorMessage = getFirebaseAuthErrorMessage(
        error,
        'auth.error.resetFallback',
        this.i18n,
      );
    } finally {
      this.loading = false;
    }
  }
}
