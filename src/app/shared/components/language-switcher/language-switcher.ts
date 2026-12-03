import { Component, inject } from '@angular/core';
import { I18nService } from '../../../core/i18n/i18n.service';
import { SupportedLanguage } from '../../../core/i18n/i18n.types';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';

@Component({
  selector: 'app-language-switcher',
  standalone: true,
  imports: [TranslatePipe],
  template: `
    <div
      class="lang-switcher"
      role="group"
      [attr.aria-label]="'common.switchLanguage' | t"
    >
      <button
        type="button"
        class="lang-option"
        lang="es"
        [class.active]="i18n.lang() === 'es'"
        [attr.aria-pressed]="i18n.lang() === 'es'"
        (click)="select('es')"
      >
        ES
      </button>
      <button
        type="button"
        class="lang-option"
        lang="en"
        [class.active]="i18n.lang() === 'en'"
        [attr.aria-pressed]="i18n.lang() === 'en'"
        (click)="select('en')"
      >
        EN
      </button>
    </div>
  `,
  styles: [
    `
      .lang-switcher {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        padding: 3px;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.04);
        border: 1px solid var(--border-color);
      }

      .lang-option {
        background: transparent;
        border: none;
        color: var(--text-secondary);
        font-family: var(--font-display);
        font-size: 0.72rem;
        font-weight: 700;
        letter-spacing: 0.04em;
        padding: 0.3rem 0.6rem;
        border-radius: 999px;
        cursor: pointer;
        transition: var(--transition-fast);
      }

      .lang-option:hover {
        color: var(--text-primary);
      }

      .lang-option.active {
        background: var(--grad-primary);
        color: #fff;
        box-shadow: 0 2px 10px var(--primary-glow);
      }

      .lang-option:focus-visible {
        outline: 2px solid var(--primary);
        outline-offset: 2px;
      }
    `,
  ],
})
export class LanguageSwitcher {
  protected readonly i18n = inject(I18nService);

  select(language: SupportedLanguage): void {
    this.i18n.setLanguage(language);
  }
}

