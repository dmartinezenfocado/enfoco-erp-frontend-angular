import { TestBed } from '@angular/core/testing';
import { ConfirmDialogService } from './confirm-dialog.service';

describe('ConfirmDialogService', () => {
  let service: ConfirmDialogService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ConfirmDialogService);
  });

  it('should resolve true when accepted and clear state', async () => {
    const promise = service.confirm({
      message: 'Delete item?',
      danger: true,
    });

    expect(service.state()?.message).toBe('Delete item?');
    service.accept();

    expect(await promise).toBe(true);
    expect(service.state()).toBeNull();
  });

  it('should resolve false when cancelled and clear state', async () => {
    const promise = service.confirm({ message: 'Cancel order?' });

    service.cancel();

    expect(await promise).toBe(false);
    expect(service.state()).toBeNull();
  });
});

