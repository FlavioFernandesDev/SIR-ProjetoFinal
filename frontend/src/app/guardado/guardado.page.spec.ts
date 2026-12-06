import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';

import { GuardadoPage } from './guardado.page';

describe('GuardadoPage', () => {
  let component: GuardadoPage;
  let fixture: ComponentFixture<GuardadoPage>;

  beforeEach(async () => {
    fixture = TestBed.createComponent(GuardadoPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
