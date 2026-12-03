import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import {
  PurchasingService,
  PurchasingOrder,
  PurchasingOrderItem,
} from '../../core/services/purchasing.service';
import {
  InventoryService,
  Product,
} from '../../core/services/inventory.service';
import { AuthService } from '../../core/services/auth.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { getHttpErrorMessage } from '../../core/utils/http-error.util';

@Component({
  selector: 'app-purchasing',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  templateUrl: './purchasing.html',
  styleUrl: './purchasing.css',
})
export class Purchasing implements OnInit {
  private readonly purchasingService = inject(PurchasingService);
  private readonly inventoryService = inject(InventoryService);
  private readonly authService = inject(AuthService);
  private readonly i18n = inject(I18nService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  // States
  public readonly purchasingOrders = signal<PurchasingOrder[]>([]);
  public readonly products = signal<Product[]>([]);
  public readonly loading = signal<boolean>(true);

  // Modals Visibility
  public readonly showCreateModal = signal<boolean>(false);
  public readonly showDetailModal = signal<boolean>(false);
  public readonly activeOrder = signal<PurchasingOrder | null>(null);

  // Operation flags
  public readonly isEditing = signal<boolean>(false);
  public readonly editingOrderId = signal<string | null>(null);
  public readonly errorMessage = signal<string | null>(null);
  public readonly successMessage = signal<string | null>(null);

  // Search & Filter
  public readonly searchTerm = signal<string>('');
  public readonly statusFilter = signal<string>('all');

  // Form Fields
  public readonly supplier = signal<string>('');
  public readonly date = signal<string>('');
  public readonly purchaser = signal<string>('');
  public readonly status = signal<'draft' | 'ordered'>('draft');
  public readonly items = signal<PurchasingOrderItem[]>([]);

  // Computed totals & KPIs
  public readonly orderTotal = computed(() =>
    this.items().reduce((sum, item) => sum + item.qty * item.price, 0),
  );

  public readonly draftsTotal = computed(() =>
    this.purchasingOrders()
      .filter((o) => o.status === 'draft')
      .reduce((sum, o) => sum + o.total, 0),
  );

  public readonly orderedTotal = computed(() =>
    this.purchasingOrders()
      .filter((o) => o.status === 'ordered')
      .reduce((sum, o) => sum + o.total, 0),
  );

  public readonly receivedTotal = computed(() =>
    this.purchasingOrders()
      .filter((o) => o.status === 'received')
      .reduce((sum, o) => sum + o.total, 0),
  );

  public readonly filteredPurchasingOrders = computed(() => {
    const term = this.searchTerm().toLowerCase().trim();
    const filter = this.statusFilter();

    return this.purchasingOrders().filter((o) => {
      const matchesSearch =
        o.reference.toLowerCase().includes(term) ||
        o.supplier.toLowerCase().includes(term) ||
        o.purchaser.toLowerCase().includes(term);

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
      orders: this.purchasingService.getPurchasingOrders(),
      products: this.inventoryService
        .getProducts()
        .pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ orders, products }) => {
        this.purchasingOrders.set(orders);
        this.products.set(products);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.errorMessage.set(
          getHttpErrorMessage(err, this.i18n.t('purchasing.error.load')),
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

  // Form Operations
  openCreateModal(): void {
    const user = this.authService.currentUser();
    const defaultPurchaser = user?.displayName || user?.email || '';

    this.isEditing.set(false);
    this.editingOrderId.set(null);
    this.supplier.set('');
    this.date.set(new Date().toISOString().split('T')[0]);
    this.purchaser.set(defaultPurchaser);
    this.status.set('draft');
    this.items.set([{ productId: '', name: '', qty: 1, price: 0, subtotal: 0 }]);
    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.showCreateModal.set(true);
  }

  openEditModal(order: PurchasingOrder): void {
    if (order.status === 'received' || order.status === 'cancel') {
      this.errorMessage.set(this.i18n.t('purchasing.error.editOnlyOpen'));
      return;
    }
    this.isEditing.set(true);
    this.editingOrderId.set(order.id || null);
    this.supplier.set(order.supplier);
    this.date.set(order.date ? order.date.substring(0, 10) : '');
    this.purchaser.set(order.purchaser);
    this.status.set(order.status);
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
          price: selectedProd.cost || 0,
          subtotal: (newList[index].qty || 1) * (selectedProd.cost || 0),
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
    if (!this.supplier() || !this.date() || !this.purchaser()) {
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
      supplier: this.supplier(),
      date: this.date(),
      purchaser: this.purchaser(),
      status: this.status(),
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
      this.purchasingService.updatePurchasingOrder(id, payload).subscribe({
        next: (updatedOrder) => {
          this.purchasingOrders.update((orders) =>
            orders.map((o) => (o.id === id ? updatedOrder : o)),
          );
          this.closeCreateModal();
        },
        error: (err: unknown) => {
          this.errorMessage.set(
            getHttpErrorMessage(err, this.i18n.t('purchasing.error.update')),
          );
        },
      });
    } else {
      this.purchasingService.createPurchasingOrder(payload).subscribe({
        next: (createdOrder) => {
          this.purchasingOrders.update((orders) => [createdOrder, ...orders]);
          this.closeCreateModal();
        },
        error: (err: unknown) => {
          this.errorMessage.set(
            getHttpErrorMessage(err, this.i18n.t('purchasing.error.create')),
          );
        },
      });
    }
  }

  // Detail Modal & Workflow Buttons
  openDetailModal(order: PurchasingOrder): void {
    this.activeOrder.set(order);
    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.showDetailModal.set(true);
  }

  closeDetailModal(): void {
    this.showDetailModal.set(false);
    this.activeOrder.set(null);
  }

  receivePurchasingOrder(id: string): void {
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.purchasingService.receivePurchasingOrder(id).subscribe({
      next: (updatedOrder) => {
        this.purchasingOrders.update((orders) =>
          orders.map((o) => (o.id === id ? updatedOrder : o)),
        );
        this.activeOrder.set(updatedOrder);
        this.successMessage.set(
          this.i18n.t('purchasing.success.received', {
            reference: updatedOrder.reference,
          }),
        );
        this.loadProducts();
      },
      error: (err: unknown) => {
        this.errorMessage.set(
          getHttpErrorMessage(err, this.i18n.t('purchasing.error.receive')),
        );
      },
    });
  }

  async cancelPurchasingOrder(id: string): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      message: this.i18n.t('purchasing.confirm.cancel'),
      confirmText: this.i18n.t('common.confirm'),
      danger: true,
    });
    if (!confirmed) return;
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.purchasingService.cancelPurchasingOrder(id).subscribe({
      next: (updatedOrder) => {
        this.purchasingOrders.update((orders) =>
          orders.map((o) => (o.id === id ? updatedOrder : o)),
        );
        this.activeOrder.set(updatedOrder);
        this.successMessage.set(
          this.i18n.t('purchasing.success.cancelled', {
            reference: updatedOrder.reference,
          }),
        );
        this.loadProducts();
      },
      error: (err: unknown) => {
        this.errorMessage.set(
          getHttpErrorMessage(err, this.i18n.t('purchasing.error.cancel')),
        );
      },
    });
  }

  async deletePurchasingOrder(id: string): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      message: this.i18n.t('purchasing.confirm.delete'),
      confirmText: this.i18n.t('common.delete'),
      danger: true,
    });
    if (!confirmed) return;
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.purchasingService.deletePurchasingOrder(id).subscribe({
      next: () => {
        this.purchasingOrders.update((orders) =>
          orders.filter((o) => o.id !== id),
        );
        this.closeDetailModal();
      },
      error: (err: unknown) => {
        this.errorMessage.set(
          getHttpErrorMessage(err, this.i18n.t('purchasing.error.delete')),
        );
      },
    });
  }
}
