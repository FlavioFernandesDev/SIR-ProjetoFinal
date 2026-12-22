import type { ValidatorFn } from '@angular/forms';

/** O campo tem de ser igual ao campo "password" do mesmo formulário. */
export const igualAPassword: ValidatorFn = (controlo) =>
  controlo.value === controlo.parent?.get('password')?.value ? null : { diferente: true };
