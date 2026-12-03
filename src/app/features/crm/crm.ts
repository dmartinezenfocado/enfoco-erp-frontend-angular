import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CrmService, Lead } from '../../core/services/crm.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { TranslationKey } from '../../core/i18n/translations/es';

type LeadStatus = Lead['status'];

const LEAD_STAGES: readonly LeadStatus[] = [
  'nuevo',
  'calificado',
  'propuesta',
  'ganado',
];

const STAGE_LABEL_KEYS: Record<LeadStatus, TranslationKey> = {
  nuevo: 'crm.stage.nuevo',
  calificado: 'crm.stage.calificado',
  propuesta: 'crm.stage.propuesta',
  ganado: 'crm.stage.ganado',
};

@Component({
  selector: 'app-crm',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  templateUrl: './crm.html',
  styleUrl: './crm.css',
})
export class CRM implements OnInit {
  private readonly crmService = inject(CrmService);
  private readonly i18n = inject(I18nService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  // Core reactive states
  public readonly leads = signal<Lead[]>([]);
  public readonly loading = signal<boolean>(true);
  public readonly errorMessage = signal<string | null>(null);

  // Modals visibility
  public readonly showCreateModal = signal<boolean>(false);
  public readonly showDetailModal = signal<boolean>(false);
  public readonly activeLead = signal<Lead | null>(null);

  // Create Form models
  public newTitle = '';
  public newCompany = '';
  public newValue = 0;
  public newEmail = '';
  public newPhone = '';
  public newTagStr = '';

  // Note Form model
  public newNoteText = '';

  ngOnInit(): void {
    this.loadLeads();
  }

  loadLeads(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.crmService.getLeads().subscribe({
      next: (data) => {
        this.leads.set(data);
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set(this.i18n.t('crm.error.load'));
        this.loading.set(false);
      },
    });
  }

  getLeadsByStatus(status: LeadStatus): Lead[] {
    return this.leads().filter((l) => l.status === status);
  }

  getStageLabel(status: LeadStatus): string {
    return this.i18n.t(STAGE_LABEL_KEYS[status]);
  }

  // HTML5 Native Drag & Drop Handlers
  onDragStart(event: DragEvent, leadId: string): void {
    if (event.dataTransfer) {
      event.dataTransfer.setData('text/plain', leadId);
      event.dataTransfer.effectAllowed = 'move';
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
  }

  onDrop(event: DragEvent, newStatus: LeadStatus): void {
    event.preventDefault();
    const leadId = event.dataTransfer?.getData('text/plain');
    if (!leadId) return;

    this.updateLeadStatus(leadId, newStatus);
  }

  // Accessible stage shifting buttons
  moveLeadStage(
    leadId: string,
    currentStatus: LeadStatus,
    direction: 'prev' | 'next',
  ): void {
    const idx = LEAD_STAGES.indexOf(currentStatus);
    if (idx === -1) return;

    const newIdx = direction === 'next' ? idx + 1 : idx - 1;
    if (newIdx >= 0 && newIdx < LEAD_STAGES.length) {
      this.updateLeadStatus(leadId, LEAD_STAGES[newIdx]);
    }
  }

  updateLeadStatus(leadId: string, newStatus: LeadStatus): void {
    const currentLeads = this.leads();
    const leadIdx = currentLeads.findIndex((l) => l.id === leadId);
    if (leadIdx === -1) return;

    const oldStatus = currentLeads[leadIdx].status;
    if (oldStatus === newStatus) return;

    // Optimistic UI update
    const updatedLeads = [...currentLeads];
    updatedLeads[leadIdx] = { ...updatedLeads[leadIdx], status: newStatus };
    this.leads.set(updatedLeads);

    this.crmService.updateLead(leadId, { status: newStatus }).subscribe({
      error: () => {
        // Rollback state on error
        const rolledBackLeads = [...this.leads()];
        const idx = rolledBackLeads.findIndex((l) => l.id === leadId);
        if (idx !== -1) {
          rolledBackLeads[idx] = { ...rolledBackLeads[idx], status: oldStatus };
          this.leads.set(rolledBackLeads);
        }
        this.errorMessage.set(this.i18n.t('crm.error.updateStage'));
      },
    });
  }

  // Modals operations
  openCreateModal(): void {
    this.showCreateModal.set(true);
  }

  closeCreateModal(): void {
    this.newTitle = '';
    this.newCompany = '';
    this.newValue = 0;
    this.newEmail = '';
    this.newPhone = '';
    this.newTagStr = '';
    this.showCreateModal.set(false);
  }

  submitCreate(event: Event): void {
    event.preventDefault();
    if (!this.newTitle || !this.newCompany) return;

    const tags = this.newTagStr
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const lead: Omit<Lead, 'notes'> = {
      title: this.newTitle,
      company: this.newCompany,
      value: this.newValue || 0,
      email: this.newEmail,
      phone: this.newPhone,
      status: 'nuevo',
      tags: tags.length > 0 ? tags : ['General'],
    };

    this.crmService.createLead(lead).subscribe({
      next: (createdLead) => {
        this.leads.update((current) => [createdLead, ...current]);
        this.closeCreateModal();
      },
      error: () => {
        this.errorMessage.set(this.i18n.t('crm.error.create'));
      },
    });
  }

  openDetailModal(lead: Lead): void {
    this.activeLead.set(lead);
    this.showDetailModal.set(true);
  }

  closeDetailModal(): void {
    this.activeLead.set(null);
    this.newNoteText = '';
    this.showDetailModal.set(false);
  }

  submitNote(event: Event): void {
    event.preventDefault();
    const lead = this.activeLead();
    if (!lead || !lead.id || !this.newNoteText.trim()) return;

    const noteText = this.newNoteText.trim();
    this.newNoteText = '';

    this.crmService.addNote(lead.id, noteText).subscribe({
      next: (newNote) => {
        const updatedNotes = [...(lead.notes || []), newNote];
        const updatedLead = { ...lead, notes: updatedNotes };
        this.activeLead.set(updatedLead);

        this.leads.update((current) =>
          current.map((item) => (item.id === lead.id ? updatedLead : item)),
        );
      },
      error: () => {
        this.errorMessage.set(this.i18n.t('crm.error.addNote'));
      },
    });
  }

  deleteNote(noteId: string): void {
    const lead = this.activeLead();
    if (!lead || !lead.id) return;

    this.crmService.deleteNote(lead.id, noteId).subscribe({
      next: () => {
        const updatedNotes = (lead.notes || []).filter((n) => n.id !== noteId);
        const updatedLead = { ...lead, notes: updatedNotes };
        this.activeLead.set(updatedLead);

        this.leads.update((current) =>
          current.map((item) => (item.id === lead.id ? updatedLead : item)),
        );
      },
      error: () => {
        this.errorMessage.set(this.i18n.t('crm.error.deleteNote'));
      },
    });
  }

  async deleteLead(leadId: string): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      message: this.i18n.t('crm.confirm.delete'),
      confirmText: this.i18n.t('common.delete'),
      danger: true,
    });
    if (!confirmed) return;

    this.crmService.deleteLead(leadId).subscribe({
      next: () => {
        this.leads.update((current) => current.filter((l) => l.id !== leadId));
        this.closeDetailModal();
      },
      error: () => {
        this.errorMessage.set(this.i18n.t('crm.error.delete'));
      },
    });
  }
}
