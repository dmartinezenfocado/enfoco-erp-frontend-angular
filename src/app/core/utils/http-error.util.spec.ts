import { HttpErrorResponse } from '@angular/common/http';
import { getHttpErrorMessage } from './http-error.util';

describe('getHttpErrorMessage', () => {
  it('should extract a string error message from HttpErrorResponse body', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: { message: 'Stock insuficiente para el producto.' },
    });

    expect(getHttpErrorMessage(error, 'Fallback')).toBe(
      'Stock insuficiente para el producto.',
    );
  });

  it('should join validation message arrays from NestJS error responses', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: { message: ['Campo requerido', 'Monto inválido'] },
    });

    expect(getHttpErrorMessage(error, 'Fallback')).toBe(
      'Campo requerido. Monto inválido',
    );
  });

  it('should return the fallback message for unknown non-Error values', () => {
    expect(getHttpErrorMessage(null, 'Error inesperado')).toBe(
      'Error inesperado',
    );
  });
});

