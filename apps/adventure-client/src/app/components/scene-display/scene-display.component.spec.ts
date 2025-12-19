import { ComponentFixture, TestBed } from '@angular/core/testing';
import { SceneDisplayComponent } from './scene-display.component';

describe('SceneDisplayComponent', () => {
  let component: SceneDisplayComponent;
  let fixture: ComponentFixture<SceneDisplayComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SceneDisplayComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(SceneDisplayComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    // Set required inputs
    component.scene = {
      id: 1,
      text: 'Test scene',
      options: []
    };
    component.inventory = [];
    component.availableOptions = [];
    
    expect(component).toBeTruthy();
  });

  describe('hasRequiredItems', () => {
    it('should return true when player has all required items', () => {
      // Set up component with mock inventory
      component.inventory = ['rusty key', 'torch'];
      
      // Test with item IDs that should map to the friendly names
      const result = component.hasRequiredItems(['rustyKey', 'torch']);
      
      expect(result).toBe(true);
    });

    it('should return false when player is missing required items', () => {
      // Set up component with mock inventory
      component.inventory = ['rusty key'];
      
      // Test requiring two items
      const result = component.hasRequiredItems(['rustyKey', 'torch']);
      
      expect(result).toBe(false);
    });

    it('should return true when no items are required', () => {
      component.inventory = [];
      
      const result = component.hasRequiredItems([]);
      
      expect(result).toBe(true);
    });

    it('should handle unknown item IDs', () => {
      component.inventory = ['rusty key'];
      
      const result = component.hasRequiredItems(['unknownItem']);
      
      expect(result).toBe(false);
    });
  });
});
