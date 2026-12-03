import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { User } from 'firebase/auth';
import { Sales } from './sales';
import { SalesService, SalesOrder } from '../../core/services/sales.service';
import {
  InventoryService,
  Product,
} from '../../core/services/inventory.service';
import { InvoicingService } from '../../core/services/invoicing.service';
import { ClientsService } from '../../core/services/clients.service';
import { AuthService } from '../../core/services/auth.service';
import { I18nService } from '../../core/i18n/i18n.service';

describe('Sales component', () => {
  let component: Sales;
  let salesServiceSpy: jasmine.SpyObj<SalesService>;

  const sampleOrders: SalesOrder[] = [
    {
      id: 'so-1',
      reference: 'SO001',
      client: 'Acme Corp',
      date: '2026-12-01',
      salesperson: 'seller@enfoco.com',
      total: 1000,
      status: 'draft',
      invoicedStatus: 'nothing',
      items: [],
    },
    {
      id: 'so-2',
      reference: 'SO002',
      client: 'Beta SRL',
      date: '2026-12-02',
      salesperson: 'seller@enfoco.com',
      total: 2500,
      status: 'sale',
      invoicedStatus: 'invoiced',
      items: [],
    },
    {
      id: 'so-3',
      reference: 'SO003',
      client: 'Gamma LLC',
      date: '2026-12-03',
      salesperson: 'seller@enfoco.com',
      total: 800,
      status: 'sale',
      invoicedStatus: 'to_invoice',
      items: [],
    },
  ];

  const sampleProducts: Product[] = [
    {
      id: 'prod-1',
      name: 'Monitor 4K',
      sku: 'MON-001',
      category: 'Hardware',
      price: 450,
      cost: 300,
      stock: 10,
      minStock: 2,
      description: 'Monitor',
    },
  ];

  beforeEach(async () => {
    salesServiceSpy = jasmine.createSpyObj<SalesService>('SalesService', [
      'getSalesOrders',
      'createSalesOrder',
      'updateSalesOrder',
      'confirmSalesOrder',
      'cancelSalesOrder',
      'deleteSalesOrder',
    ]);
    salesServiceSpy.getSalesOrders.and.returnValue(of(sampleOrders));

    const inventoryServiceSpy = jasmine.createSpyObj<InventoryService>(
      'InventoryService',
      ['getProducts'],
    );
    inventoryServiceSpy.getProducts.and.returnValue(of(sampleProducts));

    const clientsServiceSpy = jasmine.createSpyObj<ClientsService>(
      'ClientsService',
      ['getClients', 'createClient'],
    );
    clientsServiceSpy.getClients.and.returnValue(of([]));

    const invoicingServiceSpy = jasmine.createSpyObj<InvoicingService>(
      'InvoicingService',
      ['createInvoiceFromSalesOrder'],
    );

    const mockUser = {
      displayName: 'María López',
      email: 'maria@enfoco.com',
    } as User;

    await TestBed.configureTestingModule({
      imports: [Sales],
      providers: [
        provideRouter([]),
        { provide: SalesService, useValue: salesServiceSpy },
        { provide: InventoryService, useValue: inventoryServiceSpy },
        { provide: ClientsService, useValue: clientsServiceSpy },
        { provide: InvoicingService, useValue: invoicingServiceSpy },
        {
          provide: AuthService,
          useValue: { currentUser: signal<User | null>(mockUser) },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(Sales);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should compute draft, confirmed, and invoiced KPI totals accurately', () => {
    expect(component.draftsTotal()).toBe(1000);
    expect(component.confirmedTotal()).toBe(3300);
    expect(component.invoicedTotal()).toBe(2500);
  });

  it('should filter orders by search term and status', () => {
    component.statusFilter.set('sale');
    component.searchTerm.set('beta');

    const filtered = component.filteredSalesOrders();
    expect(filtered.length).toBe(1);
    expect(filtered[0].reference).toBe('SO002');
  });

  it('should default salesperson to the authenticated user and compute line totals reactively', () => {
    component.openCreateModal();

    expect(component.salesperson()).toBe('María López');

    component.onProductSelect(0, 'prod-1');
    component.onQtyChange(0, 3);

    expect(component.items()[0].price).toBe(450);
    expect(component.items()[0].subtotal).toBe(1350);
    expect(component.orderTotal()).toBe(1350);
  });

  it('should block submission and set an error when required fields are missing', () => {
    const i18n = TestBed.inject(I18nService);
    component.openCreateModal();
    component.client.set('');

    component.submitCreateOrUpdate(new Event('submit'));

    expect(component.errorMessage()).toBe(i18n.t('common.requiredFields'));
    expect(salesServiceSpy.createSalesOrder).not.toHaveBeenCalled();
  });
});

