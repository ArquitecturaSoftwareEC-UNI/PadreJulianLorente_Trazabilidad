import { ErrorOperacionNoImplementada } from '../../../../src/utilitarios/validaciones/operacion-no-implementada';

describe('ErrorOperacionNoImplementada', () => {
  const error = new ErrorOperacionNoImplementada('TareaIssue', 'validarRespaldoEnCodigo');

  it('es un error con nombre propio', () => {
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('ErrorOperacionNoImplementada');
  });

  it('identifica la clase y la operación', () => {
    expect(error.clase).toBe('TareaIssue');
    expect(error.operacion).toBe('validarRespaldoEnCodigo');
    expect(error.message).toContain('TareaIssue.validarRespaldoEnCodigo');
  });
});
