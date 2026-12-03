import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../environments/environment';
import { SettingsService } from '../../core/services/settings.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { getHttpErrorMessage } from '../../core/utils/http-error.util';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  templateUrl: './settings.html',
  styleUrl: './settings.css',
})
export class Settings implements OnInit {
  private readonly settingsService = inject(SettingsService);
  private readonly i18n = inject(I18nService);

  public readonly projectId = environment.firebase.projectId;
  public readonly authDomain = environment.firebase.authDomain;
  public readonly errorMessage = signal<string | null>(null);
  public readonly successMessage = signal<string | null>(null);

  // Company Details
  public companyName = '';
  public rnc = '';
  public address = '';
  public phone = '';
  public currency = 'DOP';

  ngOnInit(): void {
    this.loadSettings();
  }

  loadSettings(): void {
    this.errorMessage.set(null);
    this.settingsService.getSettings().subscribe({
      next: (data) => {
        this.companyName = data.companyName;
        this.rnc = data.rnc;
        this.address = data.address;
        this.phone = data.phone;
        this.currency = data.currency;
      },
      error: (err: unknown) => {
        this.errorMessage.set(
          getHttpErrorMessage(err, this.i18n.t('settings.error.load')),
        );
      },
    });
  }

  onSave(event: Event): void {
    event.preventDefault();
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const payload = {
      companyName: this.companyName,
      rnc: this.rnc,
      address: this.address,
      phone: this.phone,
      currency: this.currency,
    };

    this.settingsService.updateSettings(payload).subscribe({
      next: () => {
        this.successMessage.set(this.i18n.t('settings.success.saved'));
      },
      error: (err: unknown) => {
        this.errorMessage.set(
          getHttpErrorMessage(err, this.i18n.t('settings.error.save')),
        );
      },
    });
  }
}
