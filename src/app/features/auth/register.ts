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
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslatePipe, LanguageSwitcher],
  templateUrl: './register.html',
  styleUrl: './register.css',
})
export class Register {
  private readonly authService = inject(AuthService);
  private readonly i18n = inject(I18nService);

  public email = '';
  public password = '';
  public confirmPassword = '';
  public errorMessage = '';
  public readonly loading = this.authService.loading;

  async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    if (!this.email || !this.password || !this.confirmPassword) return;

    if (this.password !== this.confirmPassword) {
      this.errorMessage = this.i18n.t('auth.error.passwordsMismatch');
      return;
    }

    const strongPasswordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
    if (!strongPasswordPattern.test(this.password)) {
      this.errorMessage = this.i18n.t('auth.error.passwordMinLength');
      return;
    }

    try {
      this.errorMessage = '';
      await this.authService.register(this.email, this.password);
    } catch (error: unknown) {
      this.errorMessage = getFirebaseAuthErrorMessage(
        error,
        'auth.error.registerFallback',
        this.i18n,
      );
    }
  }
}
