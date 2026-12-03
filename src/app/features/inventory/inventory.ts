import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  InventoryService,
  Product,
} from '../../core/services/inventory.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { TranslationKey } from '../../core/i18n/translations/es';
import { getHttpErrorMessage } from '../../core/utils/http-error.util';

const CATEGORY_LABEL_KEYS: Record<Product['category'], TranslationKey> = {
  Hardware: 'inventory.category.Hardware',
  Licencias: 'inventory.category.Licencias',
  Servicios: 'inventory.category.Servicios',
  Consumibles: 'inventory.category.Consumibles',
  Otros: 'inventory.category.Otros',
};

@Component({
  selector: 'app-inventory',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  templateUrl: './inventory.html',
  styleUrl: './inventory.css',
})
export class Inventory implements OnInit {
  private readonly inventoryService = inject(InventoryService);
  private readonly i18n = inject(I18nService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  // Core signals
  public readonly products = signal<Product[]>([]);
  public readonly loading = signal<boolean>(true);
  public readonly errorMessage = signal<string>('');

  // Search & Filters
  public readonly searchTerm = signal<string>('');
  public readonly categoryFilter = signal<string>('Todos');

  // Modals Visibility
  public readonly showCreateModal = signal<boolean>(false);
  public readonly showAdjustModal = signal<boolean>(false);
  public readonly activeProduct = signal<Product | null>(null);

  // Product Form Bindings
  public prodName = '';
  public prodSku = '';
  public prodCategory: Product['category'] = 'Hardware';
  public prodPrice = 0;
  public prodCost = 0;
  public prodStock = 0;
  public prodMinStock = 0;
  public prodDescription = '';

  // Stock Adjustment Form Bindings
  public adjustQty = 1;
  public adjustReason = 'Recepción de mercancía';

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.inventoryService.getProducts().subscribe({
      next: (data) => {
        this.products.set(data);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.errorMessage.set(
          getHttpErrorMessage(err, this.i18n.t('inventory.error.load')),
        );
        this.loading.set(false);
      },
    });
  }

  getCategoryLabel(category: Product['category']): string {
    return this.i18n.t(CATEGORY_LABEL_KEYS[category]);
  }

  getFilteredProducts(): Product[] {
    const term = this.searchTerm().trim().toLowerCase();
    const cat = this.categoryFilter();

    return this.products().filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(term) ||
        p.sku.toLowerCase().includes(term);
      const matchesCat = cat === 'Todos' || p.category === cat;
      return matchesSearch && matchesCat;
    });
  }

  isStockLow(product: Product): boolean {
    if (product.category === 'Licencias' || product.category === 'Servicios') {
      return false;
    }
    return product.stock <= product.minStock;
  }

  // Dialog management
  openCreateModal(product?: Product): void {
    this.errorMessage.set('');
    if (product) {
      this.activeProduct.set(product);
      this.prodName = product.name;
      this.prodSku = product.sku;
      this.prodCategory = product.category;
      this.prodPrice = product.price;
      this.prodCost = product.cost;
      this.prodStock = product.stock;
      this.prodMinStock = product.minStock;
      this.prodDescription = product.description;
    } else {
      this.activeProduct.set(null);
      this.prodName = '';
      this.prodSku = '';
      this.prodCategory = 'Hardware';
      this.prodPrice = 0;
      this.prodCost = 0;
      this.prodStock = 0;
      this.prodMinStock = 5;
      this.prodDescription = '';
    }
    this.showCreateModal.set(true);
  }

  closeCreateModal(): void {
    this.showCreateModal.set(false);
    this.activeProduct.set(null);
  }

  submitProduct(event: Event): void {
    event.preventDefault();
    this.errorMessage.set('');

    if (!this.prodName || !this.prodSku) {
      this.errorMessage.set(this.i18n.t('inventory.error.nameSkuRequired'));
      return;
    }

    const data: Omit<Product, 'id'> = {
      name: this.prodName,
      sku: this.prodSku,
      category: this.prodCategory,
      price: this.prodPrice || 0,
      cost: this.prodCost || 0,
      stock: this.prodStock || 0,
      minStock: this.prodMinStock || 0,
      description: this.prodDescription,
    };

    const active = this.activeProduct();
    if (active && active.id) {
      this.inventoryService.updateProduct(active.id, data).subscribe({
        next: (updatedProd) => {
          this.products.update((list) =>
            list.map((p) => (p.id === active.id ? updatedProd : p)),
          );
          this.closeCreateModal();
        },
        error: (err: unknown) => {
          this.errorMessage.set(
            getHttpErrorMessage(err, this.i18n.t('inventory.error.update')),
          );
        },
      });
    } else {
      this.inventoryService.createProduct(data).subscribe({
        next: (createdProd) => {
          this.products.update((list) => [createdProd, ...list]);
          this.closeCreateModal();
        },
        error: (err: unknown) => {
          this.errorMessage.set(
            getHttpErrorMessage(err, this.i18n.t('inventory.error.create')),
          );
        },
      });
    }
  }

  openAdjustModal(product: Product, event: Event): void {
    event.stopPropagation();
    this.activeProduct.set(product);
    this.adjustQty = 1;
    this.adjustReason = 'Recepción de mercancía';
    this.showAdjustModal.set(true);
  }

  closeAdjustModal(): void {
    this.showAdjustModal.set(false);
    this.activeProduct.set(null);
  }

  submitAdjust(event: Event): void {
    event.preventDefault();
    const active = this.activeProduct();
    if (!active || !active.id) return;

    this.inventoryService
      .adjustStock(active.id, this.adjustQty, this.adjustReason)
      .subscribe({
        next: (updatedProd) => {
          this.products.update((list) =>
            list.map((p) => (p.id === active.id ? updatedProd : p)),
          );
          this.closeAdjustModal();
        },
        error: (err: unknown) => {
          this.errorMessage.set(
            getHttpErrorMessage(err, this.i18n.t('inventory.error.adjust')),
          );
        },
      });
  }

  async deleteProduct(product: Product, event: Event): Promise<void> {
    event.stopPropagation();
    if (!product.id) return;

    const confirmed = await this.confirmDialog.confirm({
      message: this.i18n.t('inventory.confirm.delete', { name: product.name }),
      confirmText: this.i18n.t('common.delete'),
      danger: true,
    });
    if (!confirmed) return;

    this.inventoryService.deleteProduct(product.id).subscribe({
      next: () => {
        this.products.update((list) => list.filter((p) => p.id !== product.id));
      },
      error: (err: unknown) => {
        this.errorMessage.set(
          getHttpErrorMessage(err, this.i18n.t('inventory.error.delete')),
        );
      },
    });
  }
}
