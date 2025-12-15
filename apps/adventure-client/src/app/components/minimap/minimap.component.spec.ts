import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MinimapComponent, MinimapData } from './minimap.component';
import { ComponentRef } from '@angular/core';

describe('MinimapComponent', () => {
  let component: MinimapComponent;
  let fixture: ComponentFixture<MinimapComponent>;
  let componentRef: ComponentRef<MinimapComponent>;

  const mockMinimapData: MinimapData = {
    playerX: 1,
    playerY: 1,
    visitedRooms: [
      { x: 1, y: 2 },
      { x: 1, y: 3 },
    ],
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MinimapComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(MinimapComponent);
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;
    componentRef.setInput('data', mockMinimapData);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display player position with X', () => {
    const content = component.getCellContent(1, 1);
    expect(content).toBe('X');
  });

  it('should display visited rooms with +', () => {
    expect(component.getCellContent(1, 2)).toBe('+');
    expect(component.getCellContent(1, 3)).toBe('+');
  });

  it('should display empty space for unvisited rooms', () => {
    const content = component.getCellContent(0, 0);
    expect(content).toBe(' ');
  });

  it('should use default grid size of 4', () => {
    expect(component.gridSize).toBe(4);
  });

  it('should use custom grid size when provided', () => {
    const customData: MinimapData = {
      ...mockMinimapData,
      gridSize: 5,
    };
    componentRef.setInput('data', customData);
    fixture.detectChanges();
    expect(component.gridSize).toBe(5);
  });

  it('should generate correct grid rows and columns', () => {
    expect(component.gridRows).toEqual([0, 1, 2, 3]);
    expect(component.gridCols).toEqual([0, 1, 2, 3]);
  });
});
