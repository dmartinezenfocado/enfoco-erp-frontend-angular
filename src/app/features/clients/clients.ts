import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ClientsService, Client } from '../../core/services/clients.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { getHttpErrorMessage } from '../../core/utils/http-error.util';

@Component({
  selector: 'app-clients',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  templateUrl: './clients.html',
  styleUrl: './clients.css',
})
export class Clients implements OnInit {
  private readonly clientsService = inject(ClientsService);
  private readonly i18n = inject(I18nService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  // States
  public readonly clients = signal<Client[]>([]);
  public readonly loading = signal<boolean>(true);

  // Modals Visibility
  public readonly showCreateModal = signal<boolean>(false);
  public readonly showDetailModal = signal<boolean>(false);
  public readonly activeClient = signal<Client | null>(null);

  // Operation flags
  public readonly isEditing = signal<boolean>(false);
  public readonly editingClientId = signal<string | null>(null);
  public readonly errorMessage = signal<string | null>(null);
  public readonly successMessage = signal<string | null>(null);

  // Search & Filter
  public readonly searchTerm = signal<string>('');
  public readonly typeFilter = signal<string>('all');

  // Form Fields
  public readonly clientType = signal<'individual' | 'company'>('company');
  public readonly name = signal<string>('');
  public readonly documentId = signal<string>('');
  public readonly companyName = signal<string>('');
  public readonly rnc = signal<string>('');
  public readonly contactPerson = signal<string>('');
  public readonly email = signal<string>('');
  public readonly phone = signal<string>('');
  public readonly address = signal<string>('');

  // Computed Totals & KPIs
  public readonly totalClients = computed(() => this.clients().length);

  public readonly companiesCount = computed(
    () => this.clients().filter((c) => c.clientType === 'company').length,
  );

  public readonly individualsCount = computed(
    () => this.clients().filter((c) => c.clientType === 'individual').length,
  );

  public readonly filteredClients = computed(() => {
    const term = this.searchTerm().toLowerCase().trim();
    const type = this.typeFilter();

    return this.clients().filter((c) => {
      const nameMatch =
        c.clientType === 'company'
          ? c.companyName?.toLowerCase().includes(term) ||
            c.contactPerson?.toLowerCase().includes(term)
          : c.name?.toLowerCase().includes(term);

      const docMatch =
        c.clientType === 'company'
          ? c.rnc?.includes(term)
          : c.documentId?.includes(term);

      const emailMatch = c.email.toLowerCase().includes(term);
      const matchesSearch = Boolean(nameMatch || docMatch || emailMatch);
      const matchesType = type === 'all' || c.clientType === type;

      return matchesSearch && matchesType;
    });
  });

  ngOnInit(): void {
    this.loadClients();
  }

  loadClients(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.clientsService.getClients().subscribe({
      next: (data) => {
        this.clients.set(data);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.errorMessage.set(
          getHttpErrorMessage(err, this.i18n.t('clients.error.load')),
        );
        this.loading.set(false);
      },
    });
  }

  getAvatarInitials(c: Client): string {
    if (c.clientType === 'company') {
      const name = c.companyName || '';
      return name.substring(0, 2).toUpperCase() || 'CO';
    }
    const name = c.name || '';
    const parts = name.split(' ').filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase() || 'CL';
  }

  // Form Modals Operations
  openCreateModal(): void {
    this.isEditing.set(false);
    this.editingClientId.set(null);
    this.clientType.set('company');
    this.name.set('');
    this.documentId.set('');
    this.companyName.set('');
    this.rnc.set('');
    this.contactPerson.set('');
    this.email.set('');
    this.phone.set('');
    this.address.set('');
    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.showCreateModal.set(true);
  }

  openEditModal(c: Client): void {
    this.isEditing.set(true);
    this.editingClientId.set(c.id || null);
    this.clientType.set(c.clientType);
    this.name.set(c.name || '');
    this.documentId.set(c.documentId || '');
    this.companyName.set(c.companyName || '');
    this.rnc.set(c.rnc || '');
    this.contactPerson.set(c.contactPerson || '');
    this.email.set(c.email);
    this.phone.set(c.phone);
    this.address.set(c.address);
    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.showDetailModal.set(false);
    this.showCreateModal.set(true);
  }

  closeCreateModal(): void {
    this.showCreateModal.set(false);
  }

  submitCreateOrUpdate(event: Event): void {
    event.preventDefault();

    if (this.clientType() === 'company' && !this.companyName()) {
      this.errorMessage.set(this.i18n.t('clients.error.companyNameRequired'));
      return;
    }
    if (this.clientType() === 'individual' && !this.name()) {
      this.errorMessage.set(this.i18n.t('clients.error.nameRequired'));
      return;
    }
    if (!this.email()) {
      this.errorMessage.set(this.i18n.t('clients.error.emailRequired'));
      return;
    }

    const payload: Omit<Client, 'id'> = {
      clientType: this.clientType(),
      email: this.email(),
      phone: this.phone(),
      address: this.address(),
      ...(this.clientType() === 'company'
        ? {
            companyName: this.companyName(),
            rnc: this.rnc(),
            contactPerson: this.contactPerson(),
          }
        : {
            name: this.name(),
            documentId: this.documentId(),
          }),
    };

    if (this.isEditing()) {
      const id = this.editingClientId();
      if (!id) return;
      this.clientsService.updateClient(id, payload).subscribe({
        next: (updatedClient) => {
          this.clients.update((list) =>
            list.map((c) => (c.id === id ? updatedClient : c)),
          );
          this.closeCreateModal();
        },
        error: (err: unknown) => {
          this.errorMessage.set(
            getHttpErrorMessage(err, this.i18n.t('clients.error.update')),
          );
        },
      });
    } else {
      this.clientsService.createClient(payload).subscribe({
        next: (createdClient) => {
          this.clients.update((list) => [createdClient, ...list]);
          this.closeCreateModal();
        },
        error: (err: unknown) => {
          this.errorMessage.set(
            getHttpErrorMessage(err, this.i18n.t('clients.error.create')),
          );
        },
      });
    }
  }

  // Detail Modal Operations
  openDetailModal(c: Client): void {
    this.activeClient.set(c);
    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.showDetailModal.set(true);
  }

  closeDetailModal(): void {
    this.showDetailModal.set(false);
    this.activeClient.set(null);
  }

  async deleteClient(id: string): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      message: this.i18n.t('clients.confirm.delete'),
      confirmText: this.i18n.t('common.delete'),
      danger: true,
    });
    if (!confirmed) return;
    this.errorMessage.set(null);

    this.clientsService.deleteClient(id).subscribe({
      next: () => {
        this.clients.update((list) => list.filter((c) => c.id !== id));
        this.closeDetailModal();
      },
      error: (err: unknown) => {
        this.errorMessage.set(
          getHttpErrorMessage(err, this.i18n.t('clients.error.delete')),
        );
      },
    });
  }
}
