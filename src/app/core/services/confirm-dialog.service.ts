import { Injectable, signal } from '@angular/core';

export interface ConfirmDialogOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}

export interface ConfirmDialogState extends ConfirmDialogOptions {
  resolve: (confirmed: boolean) => void;
}

@Injectable({
  providedIn: 'root',
})
export class ConfirmDialogService {
  public readonly state = signal<ConfirmDialogState | null>(null);

  confirm(options: ConfirmDialogOptions): Promise<boolean> {
    const previous = this.state();
    if (previous) {
      previous.resolve(false);
    }

    return new Promise<boolean>((resolve) => {
      this.state.set({
        ...options,
        resolve,
      });
    });
  }

  accept(): void {
    const current = this.state();
    if (!current) return;
    this.state.set(null);
    current.resolve(true);
  }

  cancel(): void {
    const current = this.state();
    if (!current) return;
    this.state.set(null);
    current.resolve(false);
  }
}

