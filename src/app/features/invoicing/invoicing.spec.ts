import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Invoicing } from './invoicing';
import {
  InvoicingService,
  Invoice,
} from '../../core/services/invoicing.service';
import { InventoryService } from '../../core/services/inventory.service';
import { ClientsService } from '../../core/services/clients.service';

describe('Invoicing component', () => {
  let component: Invoicing;

  const sampleInvoices: Invoice[] = [
    {
      id: 'inv-1',
      reference: 'INV/2026/001',
      client: 'Acme Corp',
      date: '2026-12-01',
      dueDate: '2026-12-31',
      total: 1000,
      amountPaid: 1000,
      amountDue: 0,
      status: 'paid',
      items: [],
    },
    {
      id: 'inv-2',
      reference: 'INV/2026/002',
      client: 'Beta SRL',
      date: '2026-12-01',
      dueDate: '2026-12-31',
      total: 2000,
      amountPaid: 500,
      amountDue: 1500,
      status: 'open',
      items: [],
    },
    {
      id: 'inv-3',
      reference: 'INV/2026/003',
      client: 'Gamma LLC',
      date: '2026-11-01',
      dueDate: '2026-11-20',
      total: 750,
      amountPaid: 0,
      amountDue: 750,
      status: 'overdue',
      items: [],
    },
    {
      id: 'inv-4',
      reference: 'INV/2026/004',
      client: 'Cancelada SA',
      date: '2026-12-01',
      dueDate: '2026-12-31',
      total: 9999,
      amountPaid: 0,
      amountDue: 9999,
      status: 'cancel',
      items: [],
    },
  ];

  beforeEach(async () => {
    const invoicingSpy = jasmine.createSpyObj<InvoicingService>(
      'InvoicingService',
      ['getInvoices', 'createInvoice', 'payInvoice', 'cancelInvoice', 'deleteInvoice'],
    );
    invoicingSpy.getInvoices.and.returnValue(of(sampleInvoices));

    const inventorySpy = jasmine.createSpyObj<InventoryService>(
      'InventoryService',
      ['getProducts'],
    );
    inventorySpy.getProducts.and.returnValue(of([]));

    const clientsSpy = jasmine.createSpyObj<ClientsService>('ClientsService', [
      'getClients',
      'createClient',
    ]);
    clientsSpy.getClients.and.returnValue(of([]));

    await TestBed.configureTestingModule({
      imports: [Invoicing],
      providers: [
        { provide: InvoicingService, useValue: invoicingSpy },
        { provide: InventoryService, useValue: inventorySpy },
        { provide: ClientsService, useValue: clientsSpy },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(Invoicing);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should exclude cancelled invoices from totals and calculate pending and overdue KPIs', () => {
    expect(component.monthInvoicedTotal()).toBe(3750);
    expect(component.pendingCollectTotal()).toBe(2250);
    expect(component.overdueTotal()).toBe(750);
  });

  it('should distinguish partial payments from unpaid open invoices in filters', () => {
    component.statusFilter.set('partial');
    expect(component.filteredInvoices().map((i) => i.id)).toEqual(['inv-2']);

    component.statusFilter.set('overdue');
    expect(component.filteredInvoices().map((i) => i.id)).toEqual(['inv-3']);

    component.statusFilter.set('all');
    component.searchTerm.set('acme');
    expect(component.filteredInvoices().map((i) => i.id)).toEqual(['inv-1']);
  });
});

