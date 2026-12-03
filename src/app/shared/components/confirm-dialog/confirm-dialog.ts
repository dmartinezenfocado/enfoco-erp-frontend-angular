import { Component, HostListener, inject } from '@angular/core';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { TranslatePipe } from '../../../core/i18n/translate.pipe';

@Component({
  selector: 'app-confirm-dialog',
  standalone: true,
  imports: [TranslatePipe],
  template: `
    @if (dialog.state(); as current) {
      <div class="confirm-overlay" (click)="dialog.cancel()">
        <div
          class="confirm-card glass animate-fade-in"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          aria-describedby="confirm-dialog-message"
          (click)="$event.stopPropagation()"
        >
          <div class="confirm-header">
            <h3 id="confirm-dialog-title">
              {{ current.title || ('common.confirmTitle' | t) }}
            </h3>
            <button
              type="button"
              class="confirm-close"
              (click)="dialog.cancel()"
              [attr.aria-label]="'common.cancel' | t"
            >
              &times;
            </button>
          </div>
          <p id="confirm-dialog-message" class="confirm-message">
            {{ current.message }}
          </p>
          <div class="confirm-actions">
            <button
              type="button"
              class="btn-secondary"
              (click)="dialog.cancel()"
            >
              {{ current.cancelText || ('common.cancel' | t) }}
            </button>
            <button
              type="button"
              [class]="current.danger ? 'btn-danger' : 'btn-primary'"
              (click)="dialog.accept()"
            >
              {{ current.confirmText || ('common.confirm' | t) }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [
    `
      .confirm-overlay {
        position: fixed;
        inset: 0;
        background: rgba(5, 8, 18, 0.72);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 1rem;
        z-index: 2000;
      }

      .confirm-card {
        width: 100%;
        max-width: 440px;
        padding: 1.5rem;
        display: flex;
        flex-direction: column;
        gap: 1rem;
        background: #131a2d;
        border: 1px solid var(--border-color-hover);
      }

      .confirm-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }

      .confirm-header h3 {
        font-size: 1.15rem;
        color: var(--text-primary);
      }

      .confirm-close {
        background: transparent;
        border: none;
        color: var(--text-secondary);
        font-size: 1.5rem;
        line-height: 1;
        cursor: pointer;
        padding: 0.25rem;
      }

      .confirm-close:hover {
        color: var(--text-primary);
      }

      .confirm-message {
        color: var(--text-secondary);
        font-size: 0.925rem;
        line-height: 1.5;
      }

      .confirm-actions {
        display: flex;
        justify-content: flex-end;
        gap: 0.75rem;
        margin-top: 0.5rem;
      }

      .btn-danger {
        background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
        color: #fff;
        border: none;
        padding: 0.75rem 1.5rem;
        font-family: var(--font-display);
        font-weight: 600;
        border-radius: 8px;
        cursor: pointer;
        transition: var(--transition-fast);
        box-shadow: 0 4px 14px rgba(239, 68, 68, 0.35);
      }

      .btn-danger:hover {
        transform: translateY(-1px);
        box-shadow: 0 6px 18px rgba(239, 68, 68, 0.5);
      }
    `,
  ],
})
export class ConfirmDialog {
  protected readonly dialog = inject(ConfirmDialogService);

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.dialog.state()) {
      this.dialog.cancel();
    }
  }
}

