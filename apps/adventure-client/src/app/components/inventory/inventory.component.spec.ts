import { ComponentFixture, TestBed } from '@angular/core/testing';
import { InventoryComponent } from './inventory.component';
import { ComponentRef } from '@angular/core';

describe('InventoryComponent', () => {
  let component: InventoryComponent;
  let fixture: ComponentFixture<InventoryComponent>;
  let componentRef: ComponentRef<InventoryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [InventoryComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(InventoryComponent);
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;
  });

  it('should create', () => {
    componentRef.setInput('items', []);
    componentRef.setInput('coinCount', 0);
    fixture.detectChanges();
    expect(component).toBeTruthy();
  });

  it('should display empty state when no items', () => {
    componentRef.setInput('items', []);
    componentRef.setInput('coinCount', 0);
    fixture.detectChanges();
    const compiled = fixture.nativeElement;
    expect(compiled.querySelector('.empty-inventory')).toBeTruthy();
  });

  it('should display items when provided', () => {
    const testItems = ['rusty key', 'torch', 'gold coin'];
    componentRef.setInput('items', testItems);
    componentRef.setInput('coinCount', 0);
    fixture.detectChanges();
    const compiled = fixture.nativeElement;
    const itemElements = compiled.querySelectorAll('.item-name');
    expect(itemElements.length).toBe(3);
    expect(itemElements[0].textContent).toContain('rusty key');
    expect(itemElements[1].textContent).toContain('torch');
    expect(itemElements[2].textContent).toContain('gold coin');
  });

  it('should show inventory title', () => {
    componentRef.setInput('items', []);
    componentRef.setInput('coinCount', 0);
    fixture.detectChanges();
    const compiled = fixture.nativeElement;
    const title = compiled.querySelector('.inventory-title');
    expect(title.textContent).toBe('Inventory');
  });
});
