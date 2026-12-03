import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import {
  InvoicingService,
  Invoice,
  InvoiceItem,
} from '../../core/services/invoicing.service';
import {
  InventoryService,
  Product,
} from '../../core/services/inventory.service';
import { ClientsService, Client } from '../../core/services/clients.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { getHttpErrorMessage } from '../../core/utils/http-error.util';

@Component({
  selector: 'app-invoicing',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  templateUrl: './invoicing.html',
  styleUrl: './invoicing.css',
})
export class Invoicing implements OnInit {
  private readonly invoicingService = inject(InvoicingService);
  private readonly inventoryService = inject(InventoryService);
  private readonly clientsService = inject(ClientsService);
  private readonly i18n = inject(I18nService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  // States
  public readonly invoices = signal<Invoice[]>([]);
  public readonly products = signal<Product[]>([]);
  public readonly clients = signal<Client[]>([]);
  public readonly loading = signal<boolean>(true);

  // Modals Visibility
  public readonly showCreateModal = signal<boolean>(false);
  public readonly showDetailModal = signal<boolean>(false);
  public readonly showPayModal = signal<boolean>(false);
  public readonly activeInvoice = signal<Invoice | null>(null);

  // Operation flags & alerts
  public readonly errorMessage = signal<string | null>(null);
  public readonly successMessage = signal<string | null>(null);

  // Quick Client Form States
  public readonly showQuickClientModal = signal<boolean>(false);
  public readonly quickClientType = signal<'individual' | 'company'>('company');
  public readonly quickCompanyName = signal<string>('');
  public readonly quickName = signal<string>('');
  public readonly quickEmail = signal<string>('');
  public readonly quickPhone = signal<string>('');

  // Search & Filter
  public readonly searchTerm = signal<string>('');
  public readonly statusFilter = signal<string>('all');

  // Form Fields (Direct Invoice)
  public readonly client = signal<string>('');
  public readonly date = signal<string>('');
  public readonly dueDate = signal<string>('');
  public readonly items = signal<InvoiceItem[]>([]);

  // Payment Form Fields
  public readonly paymentAmount = signal<number>(0);

  // Computed totals & KPIs
  public readonly orderTotal = computed(() =>
    this.items().reduce((sum, item) => sum + item.qty * item.price, 0),
  );

  public readonly monthInvoicedTotal = computed(() =>
    this.invoices()
      .filter((i) => i.status !== 'cancel')
      .reduce((sum, i) => sum + i.total, 0),
  );

  public readonly pendingCollectTotal = computed(() =>
    this.invoices()
      .filter((i) => i.status === 'open' || i.status === 'overdue')
      .reduce((sum, i) => sum + i.amountDue, 0),
  );

  public readonly overdueTotal = computed(() =>
    this.invoices()
      .filter((i) => i.status === 'overdue')
      .reduce((sum, i) => sum + i.amountDue, 0),
  );

  public readonly filteredInvoices = computed(() => {
    const term = this.searchTerm().toLowerCase().trim();
    const filter = this.statusFilter();

    return this.invoices().filter((i) => {
      const matchesSearch =
        i.reference.toLowerCase().includes(term) ||
        i.client.toLowerCase().includes(term);

      let matchesStatus = false;
      if (filter === 'all') {
        matchesStatus = true;
      } else if (filter === 'draft') {
        matchesStatus = i.status === 'draft';
      } else if (filter === 'paid') {
        matchesStatus = i.status === 'paid';
      } else if (filter === 'partial') {
        matchesStatus = i.status === 'open' && i.amountPaid > 0;
      } else if (filter === 'pending') {
        matchesStatus = i.status === 'open' && i.amountPaid === 0;
      } else if (filter === 'overdue') {
        matchesStatus = i.status === 'overdue';
      } else if (filter === 'cancel') {
        matchesStatus = i.status === 'cancel';
      }

      return matchesSearch && matchesStatus;
    });
  });

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      invoices: this.invoicingService.getInvoices(),
      clients: this.clientsService.getClients().pipe(catchError(() => of([]))),
      products: this.inventoryService
        .getProducts()
        .pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ invoices, clients, products }) => {
        this.invoices.set(invoices);
        this.clients.set(clients);
        this.products.set(products);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.errorMessage.set(
          getHttpErrorMessage(err, this.i18n.t('invoicing.error.load')),
        );
        this.loading.set(false);
      },
    });
  }

  // Quick Client Methods
  openQuickClientModal(): void {
    this.quickClientType.set('company');
    this.quickCompanyName.set('');
    this.quickName.set('');
    this.quickEmail.set('');
    this.quickPhone.set('');
    this.showQuickClientModal.set(true);
  }

  closeQuickClientModal(): void {
    this.showQuickClientModal.set(false);
  }

  submitQuickClient(event: Event): void {
    event.preventDefault();
    if (this.quickClientType() === 'company' && !this.quickCompanyName()) {
      return;
    }
    if (this.quickClientType() === 'individual' && !this.quickName()) return;
    if (!this.quickEmail()) return;

    const payload = {
      clientType: this.quickClientType(),
      email: this.quickEmail(),
      phone: this.quickPhone(),
      address: '',
      ...(this.quickClientType() === 'company'
        ? { companyName: this.quickCompanyName() }
        : { name: this.quickName() }),
    };

    this.clientsService.createClient(payload).subscribe({
      next: (created) => {
        this.clients.update((list) => [created, ...list]);
        const clientVal =
          created.clientType === 'company'
            ? created.companyName || ''
            : created.name || '';
        this.client.set(clientVal);
        this.closeQuickClientModal();
      },
      error: (err: unknown) => {
        this.errorMessage.set(
          getHttpErrorMessage(err, this.i18n.t('clients.error.create')),
        );
      },
    });
  }

  // Form Operations
  openCreateModal(): void {
    this.client.set('');
    const today = new Date().toISOString().split('T')[0];
    this.date.set(today);
    const creditDate = new Date(Date.now() + 30 * 24 * 3600 * 1000)
      .toISOString()
      .split('T')[0];
    this.dueDate.set(creditDate);
    this.items.set([{ productId: '', name: '', qty: 1, price: 0, subtotal: 0 }]);
    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.showCreateModal.set(true);
  }

  closeCreateModal(): void {
    this.showCreateModal.set(false);
  }

  addLineItem(): void {
    this.items.update((list) => [
      ...list,
      { productId: '', name: '', qty: 1, price: 0, subtotal: 0 },
    ]);
  }

  removeLineItem(index: number): void {
    this.items.update((list) => list.filter((_, i) => i !== index));
    if (this.items().length === 0) {
      this.addLineItem();
    }
  }

  onProductSelect(index: number, productId: string): void {
    const selectedProd = this.products().find((p) => p.id === productId);
    this.items.update((list) => {
      const newList = [...list];
      if (selectedProd) {
        newList[index] = {
          ...newList[index],
          productId,
          name: selectedProd.name,
          price: selectedProd.price,
          subtotal: (newList[index].qty || 1) * selectedProd.price,
        };
      } else {
        newList[index] = {
          ...newList[index],
          productId: '',
          name: '',
          price: 0,
          subtotal: 0,
        };
      }
      return newList;
    });
  }

  onQtyChange(index: number, qty: number): void {
    this.items.update((list) => {
      const newList = [...list];
      newList[index] = {
        ...newList[index],
        qty,
        subtotal: qty * (newList[index].price || 0),
      };
      return newList;
    });
  }

  onPriceChange(index: number, price: number): void {
    this.items.update((list) => {
      const newList = [...list];
      newList[index] = {
        ...newList[index],
        price,
        subtotal: (newList[index].qty || 0) * price,
      };
      return newList;
    });
  }

  submitCreate(event: Event): void {
    event.preventDefault();
    if (!this.client() || !this.date() || !this.dueDate()) {
      this.errorMessage.set(this.i18n.t('common.requiredFields'));
      return;
    }

    const invalidItem = this.items().some(
      (item) => !item.productId || item.qty <= 0 || item.price < 0,
    );
    if (invalidItem) {
      this.errorMessage.set(this.i18n.t('common.invalidItems'));
      return;
    }

    const payload = {
      client: this.client(),
      date: this.date(),
      dueDate: this.dueDate(),
      items: this.items().map((item) => ({
        productId: item.productId,
        name: item.name,
        qty: item.qty,
        price: item.price,
        subtotal: item.qty * item.price,
      })),
      total: this.orderTotal(),
    };

    this.invoicingService.createInvoice(payload).subscribe({
      next: (createdInvoice) => {
        this.invoices.update((list) => [createdInvoice, ...list]);
        this.closeCreateModal();
      },
      error: (err: unknown) => {
        this.errorMessage.set(
          getHttpErrorMessage(err, this.i18n.t('invoicing.error.create')),
        );
      },
    });
  }

  // Detail Modal & Workflow Buttons
  openDetailModal(invoice: Invoice): void {
    this.activeInvoice.set(invoice);
    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.showDetailModal.set(true);
  }

  closeDetailModal(): void {
    this.showDetailModal.set(false);
    this.activeInvoice.set(null);
  }

  // Payment operations
  openPayModal(): void {
    const invoice = this.activeInvoice();
    if (!invoice) return;
    this.paymentAmount.set(invoice.amountDue);
    this.showPayModal.set(true);
  }

  closePayModal(): void {
    this.showPayModal.set(false);
  }

  submitPayment(event: Event): void {
    event.preventDefault();
    const invoice = this.activeInvoice();
    if (!invoice || !invoice.id || this.paymentAmount() <= 0) return;

    this.invoicingService
      .payInvoice(invoice.id, this.paymentAmount())
      .subscribe({
        next: (updatedInvoice) => {
          this.invoices.update((list) =>
            list.map((i) => (i.id === invoice.id ? updatedInvoice : i)),
          );
          this.activeInvoice.set(updatedInvoice);
          this.successMessage.set(
            this.i18n.t('invoicing.success.payment', {
              amount: this.paymentAmount(),
              reference: updatedInvoice.reference,
            }),
          );
          this.closePayModal();
        },
        error: (err: unknown) => {
          this.errorMessage.set(
            getHttpErrorMessage(err, this.i18n.t('invoicing.error.payment')),
          );
        },
      });
  }

  async cancelInvoice(id: string): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      message: this.i18n.t('invoicing.confirm.cancel'),
      confirmText: this.i18n.t('common.confirm'),
      danger: true,
    });
    if (!confirmed) return;
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.invoicingService.cancelInvoice(id).subscribe({
      next: (updatedInvoice) => {
        this.invoices.update((list) =>
          list.map((i) => (i.id === id ? updatedInvoice : i)),
        );
        this.activeInvoice.set(updatedInvoice);
        this.successMessage.set(
          this.i18n.t('invoicing.success.cancelled', {
            reference: updatedInvoice.reference,
          }),
        );
      },
      error: (err: unknown) => {
        this.errorMessage.set(
          getHttpErrorMessage(err, this.i18n.t('invoicing.error.cancel')),
        );
      },
    });
  }

  async deleteInvoice(id: string): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      message: this.i18n.t('invoicing.confirm.delete'),
      confirmText: this.i18n.t('common.delete'),
      danger: true,
    });
    if (!confirmed) return;
    this.errorMessage.set(null);

    this.invoicingService.deleteInvoice(id).subscribe({
      next: () => {
        this.invoices.update((list) => list.filter((i) => i.id !== id));
        this.closeDetailModal();
      },
      error: (err: unknown) => {
        this.errorMessage.set(
          getHttpErrorMessage(err, this.i18n.t('invoicing.error.delete')),
        );
      },
    });
  }
}
