import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import {
  SalesService,
  SalesOrder,
  SalesOrderItem,
} from '../../core/services/sales.service';
import {
  InventoryService,
  Product,
} from '../../core/services/inventory.service';
import { InvoicingService } from '../../core/services/invoicing.service';
import { ClientsService, Client } from '../../core/services/clients.service';
import { AuthService } from '../../core/services/auth.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { getHttpErrorMessage } from '../../core/utils/http-error.util';

@Component({
  selector: 'app-sales',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  templateUrl: './sales.html',
  styleUrl: './sales.css',
})
export class Sales implements OnInit {
  private readonly salesService = inject(SalesService);
  private readonly inventoryService = inject(InventoryService);
  private readonly invoicingService = inject(InvoicingService);
  private readonly clientsService = inject(ClientsService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly i18n = inject(I18nService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  // States
  public readonly salesOrders = signal<SalesOrder[]>([]);
  public readonly products = signal<Product[]>([]);
  public readonly clients = signal<Client[]>([]);
  public readonly loading = signal<boolean>(true);

  // Modals Visibility
  public readonly showCreateModal = signal<boolean>(false);
  public readonly showDetailModal = signal<boolean>(false);
  public readonly activeOrder = signal<SalesOrder | null>(null);

  // Operation flags
  public readonly isEditing = signal<boolean>(false);
  public readonly editingOrderId = signal<string | null>(null);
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

  // Form Fields
  public readonly client = signal<string>('');
  public readonly date = signal<string>('');
  public readonly salesperson = signal<string>('');
  public readonly items = signal<SalesOrderItem[]>([]);

  // Computed totals & KPIs
  public readonly orderTotal = computed(() =>
    this.items().reduce((sum, item) => sum + item.qty * item.price, 0),
  );

  public readonly draftsTotal = computed(() =>
    this.salesOrders()
      .filter((o) => o.status === 'draft')
      .reduce((sum, o) => sum + o.total, 0),
  );

  public readonly confirmedTotal = computed(() =>
    this.salesOrders()
      .filter((o) => o.status === 'sale')
      .reduce((sum, o) => sum + o.total, 0),
  );

  public readonly invoicedTotal = computed(() =>
    this.salesOrders()
      .filter((o) => o.status === 'sale' && o.invoicedStatus === 'invoiced')
      .reduce((sum, o) => sum + o.total, 0),
  );

  public readonly filteredSalesOrders = computed(() => {
    const term = this.searchTerm().toLowerCase().trim();
    const filter = this.statusFilter();

    return this.salesOrders().filter((o) => {
      const matchesSearch =
        o.reference.toLowerCase().includes(term) ||
        o.client.toLowerCase().includes(term) ||
        o.salesperson.toLowerCase().includes(term);

      const matchesStatus = filter === 'all' || o.status === filter;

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
      orders: this.salesService.getSalesOrders(),
      clients: this.clientsService.getClients().pipe(catchError(() => of([]))),
      products: this.inventoryService
        .getProducts()
        .pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ orders, clients, products }) => {
        this.salesOrders.set(orders);
        this.clients.set(clients);
        this.products.set(products);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.errorMessage.set(
          getHttpErrorMessage(err, this.i18n.t('sales.error.load')),
        );
        this.loading.set(false);
      },
    });
  }

  loadProducts(): void {
    this.inventoryService.getProducts().subscribe({
      next: (prods) => {
        this.products.set(prods);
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
    const user = this.authService.currentUser();
    const defaultSalesperson = user?.displayName || user?.email || '';

    this.isEditing.set(false);
    this.editingOrderId.set(null);
    this.client.set('');
    this.date.set(new Date().toISOString().split('T')[0]);
    this.salesperson.set(defaultSalesperson);
    this.items.set([{ productId: '', name: '', qty: 1, price: 0, subtotal: 0 }]);
    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.showCreateModal.set(true);
  }

  openEditModal(order: SalesOrder): void {
    if (order.status !== 'draft') {
      this.errorMessage.set(this.i18n.t('sales.error.editDraftOnly'));
      return;
    }
    this.isEditing.set(true);
    this.editingOrderId.set(order.id || null);
    this.client.set(order.client);
    this.date.set(order.date ? order.date.substring(0, 10) : '');
    this.salesperson.set(order.salesperson);
    this.items.set(order.items.map((item) => ({ ...item })));

    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.showDetailModal.set(false);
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

  submitCreateOrUpdate(event: Event): void {
    event.preventDefault();
    if (!this.client() || !this.date() || !this.salesperson()) {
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
      salesperson: this.salesperson(),
      items: this.items().map((item) => ({
        productId: item.productId,
        name: item.name,
        qty: item.qty,
        price: item.price,
        subtotal: item.qty * item.price,
      })),
      total: this.orderTotal(),
    };

    if (this.isEditing()) {
      const id = this.editingOrderId();
      if (!id) return;
      this.salesService.updateSalesOrder(id, payload).subscribe({
        next: (updatedOrder) => {
          this.salesOrders.update((orders) =>
            orders.map((o) => (o.id === id ? updatedOrder : o)),
          );
          this.closeCreateModal();
        },
        error: (err: unknown) => {
          this.errorMessage.set(
            getHttpErrorMessage(err, this.i18n.t('sales.error.update')),
          );
        },
      });
    } else {
      this.salesService.createSalesOrder(payload).subscribe({
        next: (createdOrder) => {
          this.salesOrders.update((orders) => [createdOrder, ...orders]);
          this.closeCreateModal();
        },
        error: (err: unknown) => {
          this.errorMessage.set(
            getHttpErrorMessage(err, this.i18n.t('sales.error.create')),
          );
        },
      });
    }
  }

  // Detail Modal & Workflow Buttons
  openDetailModal(order: SalesOrder): void {
    this.activeOrder.set(order);
    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.showDetailModal.set(true);
  }

  closeDetailModal(): void {
    this.showDetailModal.set(false);
    this.activeOrder.set(null);
  }

  confirmSalesOrder(id: string): void {
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.salesService.confirmSalesOrder(id).subscribe({
      next: (updatedOrder) => {
        this.salesOrders.update((orders) =>
          orders.map((o) => (o.id === id ? updatedOrder : o)),
        );
        this.activeOrder.set(updatedOrder);
        this.successMessage.set(
          this.i18n.t('sales.success.confirmed', {
            reference: updatedOrder.reference,
          }),
        );
        this.loadProducts();
      },
      error: (err: unknown) => {
        this.errorMessage.set(
          getHttpErrorMessage(err, this.i18n.t('sales.error.confirm')),
        );
      },
    });
  }

  async cancelSalesOrder(id: string): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      message: this.i18n.t('sales.confirm.cancel'),
      confirmText: this.i18n.t('common.confirm'),
      danger: true,
    });
    if (!confirmed) return;
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.salesService.cancelSalesOrder(id).subscribe({
      next: (updatedOrder) => {
        this.salesOrders.update((orders) =>
          orders.map((o) => (o.id === id ? updatedOrder : o)),
        );
        this.activeOrder.set(updatedOrder);
        this.successMessage.set(
          this.i18n.t('sales.success.cancelled', {
            reference: updatedOrder.reference,
          }),
        );
        this.loadProducts();
      },
      error: (err: unknown) => {
        this.errorMessage.set(
          getHttpErrorMessage(err, this.i18n.t('sales.error.cancel')),
        );
      },
    });
  }

  async deleteSalesOrder(id: string): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      message: this.i18n.t('sales.confirm.delete'),
      confirmText: this.i18n.t('common.delete'),
      danger: true,
    });
    if (!confirmed) return;
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.salesService.deleteSalesOrder(id).subscribe({
      next: () => {
        this.salesOrders.update((orders) => orders.filter((o) => o.id !== id));
        this.closeDetailModal();
      },
      error: (err: unknown) => {
        this.errorMessage.set(
          getHttpErrorMessage(err, this.i18n.t('sales.error.delete')),
        );
      },
    });
  }

  createInvoiceFromSalesOrder(salesOrderId: string): void {
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.invoicingService.createInvoiceFromSalesOrder(salesOrderId).subscribe({
      next: (invoice) => {
        this.salesOrders.update((orders) =>
          orders.map((o) =>
            o.id === salesOrderId ? { ...o, invoicedStatus: 'invoiced' } : o,
          ),
        );

        const active = this.activeOrder();
        if (active && active.id === salesOrderId) {
          this.activeOrder.set({ ...active, invoicedStatus: 'invoiced' });
        }

        this.successMessage.set(
          this.i18n.t('sales.success.invoiced', {
            reference: invoice.reference,
          }),
        );
        setTimeout(() => {
          this.closeDetailModal();
          void this.router.navigate(['/invoicing']);
        }, 1500);
      },
      error: (err: unknown) => {
        this.errorMessage.set(
          getHttpErrorMessage(err, this.i18n.t('sales.error.invoice')),
        );
      },
    });
  }
}
