import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NavigationComponent } from './navigation.component';

describe('Navigation', () => {
  let component: NavigationComponent;
  let fixture: ComponentFixture<NavigationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NavigationComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(NavigationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render four directional buttons', () => {
    const buttons = fixture.nativeElement.querySelectorAll('button');
    expect(buttons.length).toBe(4);
  });

  it('should apply "direction-button" class to all directional buttons', () => {
    const buttons = fixture.nativeElement.querySelectorAll('button');
    buttons.forEach((button: HTMLElement) => {
      expect(button.classList.contains('direction-button')).toBe(true);
    });
  });

  it('should disable buttons for unavailable directions', () => {
    const testDirections = ['Up', 'Right']; // Only Up and Right are available
    fixture.componentRef.setInput('availableDirections', testDirections);
    fixture.detectChanges();

    const buttons = fixture.nativeElement.querySelectorAll('button');
    const upButton = buttons[0]; // Assuming order Up, Left, Right, Down
    const leftButton = buttons[1];
    const rightButton = buttons[2];
    const downButton = buttons[3];

    expect(upButton.disabled).toBe(false);
    expect(leftButton.disabled).toBe(true); // Should be disabled
    expect(rightButton.disabled).toBe(false);
    expect(downButton.disabled).toBe(true); // Should be disabled
  });

  it('should emit the chosen direction on button click', () => {
    jest.spyOn(component.navigate, 'emit'); // Corrected to use jest.spyOn
    fixture.componentRef.setInput('availableDirections', ['Up']); // Make 'Up' available
    fixture.detectChanges();

    const upButton = fixture.nativeElement.querySelector('button'); // The first button is 'Up'
    upButton.click();

    expect(component.navigate.emit).toHaveBeenCalledWith('Up');
  });
});
