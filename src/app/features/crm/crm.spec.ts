import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { CRM } from './crm';
import { CrmService, Lead } from '../../core/services/crm.service';
import { I18nService } from '../../core/i18n/i18n.service';

describe('CRM component', () => {
  let component: CRM;
  let crmServiceSpy: jasmine.SpyObj<CrmService>;

  const initialLead: Lead = {
    id: 'lead-1',
    title: 'Implementación ERP',
    company: 'Sistemas Globales',
    value: 12000,
    status: 'nuevo',
    tags: ['ERP'],
    email: 'info@sistemas.com',
    phone: '809-555-0100',
    notes: [],
  };

  beforeEach(async () => {
    crmServiceSpy = jasmine.createSpyObj<CrmService>('CrmService', [
      'getLeads',
      'createLead',
      'updateLead',
      'deleteLead',
      'addNote',
      'deleteNote',
    ]);
    crmServiceSpy.getLeads.and.returnValue(of([initialLead]));

    await TestBed.configureTestingModule({
      imports: [CRM],
      providers: [{ provide: CrmService, useValue: crmServiceSpy }],
    }).compileComponents();

    const fixture = TestBed.createComponent(CRM);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should move a lead to the next stage and persist the change', () => {
    crmServiceSpy.updateLead.and.returnValue(
      of({ ...initialLead, status: 'calificado' }),
    );

    component.moveLeadStage('lead-1', 'nuevo', 'next');

    expect(component.leads()[0].status).toBe('calificado');
    expect(crmServiceSpy.updateLead).toHaveBeenCalledWith('lead-1', {
      status: 'calificado',
    });
  });

  it('should roll back lead stage and expose errorMessage when update fails', () => {
    const i18n = TestBed.inject(I18nService);
    crmServiceSpy.updateLead.and.returnValue(
      throwError(() => new Error('Network error')),
    );

    component.moveLeadStage('lead-1', 'nuevo', 'next');

    expect(component.leads()[0].status).toBe('nuevo');
    expect(component.errorMessage()).toBe(i18n.t('crm.error.updateStage'));
  });
});

