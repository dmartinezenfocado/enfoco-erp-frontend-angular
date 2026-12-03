import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  EmployeesService,
  Employee,
} from '../../core/services/employees.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { ConfirmDialogService } from '../../core/services/confirm-dialog.service';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { TranslationKey } from '../../core/i18n/translations/es';
import { getHttpErrorMessage } from '../../core/utils/http-error.util';

const DEPARTMENT_LABEL_KEYS: Record<Employee['department'], TranslationKey> = {
  Ventas: 'employees.department.Ventas',
  TI: 'employees.department.TI',
  Adquisiciones: 'employees.department.Adquisiciones',
  Administración: 'employees.department.Administración',
  Finanzas: 'employees.department.Finanzas',
  'Recursos Humanos': 'employees.department.Recursos Humanos',
};

@Component({
  selector: 'app-employees',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  templateUrl: './employees.html',
  styleUrl: './employees.css',
})
export class Employees implements OnInit {
  private readonly employeesService = inject(EmployeesService);
  private readonly i18n = inject(I18nService);
  private readonly confirmDialog = inject(ConfirmDialogService);

  // States
  public readonly employees = signal<Employee[]>([]);
  public readonly loading = signal<boolean>(true);

  // Modals Visibility
  public readonly showCreateModal = signal<boolean>(false);
  public readonly showDetailModal = signal<boolean>(false);
  public readonly activeEmployee = signal<Employee | null>(null);

  // Operation flags
  public readonly isEditing = signal<boolean>(false);
  public readonly editingEmployeeId = signal<string | null>(null);
  public readonly errorMessage = signal<string | null>(null);
  public readonly successMessage = signal<string | null>(null);

  // Search & Filter
  public readonly searchTerm = signal<string>('');
  public readonly departmentFilter = signal<string>('all');

  // Form Fields
  public readonly name = signal<string>('');
  public readonly role = signal<string>('');
  public readonly department = signal<Employee['department']>('Ventas');
  public readonly email = signal<string>('');
  public readonly phone = signal<string>('');
  public readonly salary = signal<number>(0);
  public readonly status = signal<Employee['status']>('active');

  // Computed Totals & KPIs
  public readonly totalEmployees = computed(() => this.employees().length);

  public readonly payrollCost = computed(() =>
    this.employees()
      .filter((e) => e.status !== 'inactive')
      .reduce((sum, e) => sum + e.salary, 0),
  );

  public readonly activeCount = computed(
    () => this.employees().filter((e) => e.status === 'active').length,
  );

  public readonly filteredEmployees = computed(() => {
    const term = this.searchTerm().toLowerCase().trim();
    const dept = this.departmentFilter();

    return this.employees().filter((e) => {
      const matchesSearch =
        e.name.toLowerCase().includes(term) ||
        e.role.toLowerCase().includes(term) ||
        e.email.toLowerCase().includes(term);

      const matchesDept = dept === 'all' || e.department === dept;

      return matchesSearch && matchesDept;
    });
  });

  ngOnInit(): void {
    this.loadEmployees();
  }

  loadEmployees(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.employeesService.getEmployees().subscribe({
      next: (data) => {
        this.employees.set(data);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.errorMessage.set(
          getHttpErrorMessage(err, this.i18n.t('employees.error.load')),
        );
        this.loading.set(false);
      },
    });
  }

  getDepartmentLabel(department: Employee['department']): string {
    return this.i18n.t(DEPARTMENT_LABEL_KEYS[department]);
  }

  getAvatarInitials(fullName: string): string {
    if (!fullName) return 'EM';
    const parts = fullName.split(' ').filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return fullName.substring(0, 2).toUpperCase();
  }

  // Form Modals Operations
  openCreateModal(): void {
    this.isEditing.set(false);
    this.editingEmployeeId.set(null);
    this.name.set('');
    this.role.set('');
    this.department.set('Ventas');
    this.email.set('');
    this.phone.set('');
    this.salary.set(0);
    this.status.set('active');
    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.showCreateModal.set(true);
  }

  openEditModal(emp: Employee): void {
    this.isEditing.set(true);
    this.editingEmployeeId.set(emp.id || null);
    this.name.set(emp.name);
    this.role.set(emp.role);
    this.department.set(emp.department);
    this.email.set(emp.email);
    this.phone.set(emp.phone);
    this.salary.set(emp.salary);
    this.status.set(emp.status);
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
    if (!this.name() || !this.role() || !this.department() || !this.email()) {
      this.errorMessage.set(this.i18n.t('common.requiredFields'));
      return;
    }

    const payload = {
      name: this.name(),
      role: this.role(),
      department: this.department(),
      email: this.email(),
      phone: this.phone(),
      salary: this.salary() || 0,
      status: this.status(),
    };

    if (this.isEditing()) {
      const id = this.editingEmployeeId();
      if (!id) return;
      this.employeesService.updateEmployee(id, payload).subscribe({
        next: (updatedEmp) => {
          this.employees.update((list) =>
            list.map((e) => (e.id === id ? updatedEmp : e)),
          );
          this.closeCreateModal();
        },
        error: (err: unknown) => {
          this.errorMessage.set(
            getHttpErrorMessage(err, this.i18n.t('employees.error.update')),
          );
        },
      });
    } else {
      this.employeesService.createEmployee(payload).subscribe({
        next: (createdEmp) => {
          this.employees.update((list) => [createdEmp, ...list]);
          this.closeCreateModal();
        },
        error: (err: unknown) => {
          this.errorMessage.set(
            getHttpErrorMessage(err, this.i18n.t('employees.error.create')),
          );
        },
      });
    }
  }

  // Detail Modal Operations
  openDetailModal(emp: Employee): void {
    this.activeEmployee.set(emp);
    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.showDetailModal.set(true);
  }

  closeDetailModal(): void {
    this.showDetailModal.set(false);
    this.activeEmployee.set(null);
  }

  async deleteEmployee(id: string): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      message: this.i18n.t('employees.confirm.delete'),
      confirmText: this.i18n.t('common.delete'),
      danger: true,
    });
    if (!confirmed) return;
    this.errorMessage.set(null);

    this.employeesService.deleteEmployee(id).subscribe({
      next: () => {
        this.employees.update((list) => list.filter((e) => e.id !== id));
        this.closeDetailModal();
      },
      error: (err: unknown) => {
        this.errorMessage.set(
          getHttpErrorMessage(err, this.i18n.t('employees.error.delete')),
        );
      },
    });
  }
}
