import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';

import { AvariasPage } from './avarias.page';

describe('AvariasPage', () => {
  let component: AvariasPage;
  let fixture: ComponentFixture<AvariasPage>;

  beforeEach(async () => {
    fixture = TestBed.createComponent(AvariasPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
