import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ChatPanelComponent, ChatMessage } from './chat-panel.component';
import { FormsModule } from '@angular/forms';

describe('ChatPanelComponent', () => {
  let component: ChatPanelComponent;
  let fixture: ComponentFixture<ChatPanelComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChatPanelComponent, FormsModule],
    }).compileComponents();

    fixture = TestBed.createComponent(ChatPanelComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should emit messageSent when sendMessage is called with valid input', () => {
    jest.spyOn(component.messageSent, 'emit');
    component.currentMessage = 'Hello AI';
    component.sendMessage();

    expect(component.messageSent.emit).toHaveBeenCalledWith('Hello AI');
    expect(component.currentMessage).toBe('');
  });

  it('should not emit messageSent when message is empty', () => {
    jest.spyOn(component.messageSent, 'emit');
    component.currentMessage = '   ';
    component.sendMessage();

    expect(component.messageSent.emit).not.toHaveBeenCalled();
  });

  it('should not emit messageSent when isLoading is true', () => {
    jest.spyOn(component.messageSent, 'emit');
    component.currentMessage = 'Hello';
    fixture.componentRef.setInput('isLoading', true);
    fixture.detectChanges();
    component.sendMessage();

    expect(component.messageSent.emit).not.toHaveBeenCalled();
  });

  it('should emit toggleCollapse when onToggle is called', () => {
    jest.spyOn(component.toggleCollapse, 'emit');
    component.onToggle();

    expect(component.toggleCollapse.emit).toHaveBeenCalled();
  });

  it('should send message on Enter key press', () => {
    jest.spyOn(component.messageSent, 'emit');
    component.currentMessage = 'Test message';

    const event = new KeyboardEvent('keydown', { key: 'Enter' });
    jest.spyOn(event, 'preventDefault');
    component.onKeyDown(event);

    expect(event.preventDefault).toHaveBeenCalled();
    expect(component.messageSent.emit).toHaveBeenCalledWith('Test message');
  });

  it('should not send message on Shift+Enter', () => {
    jest.spyOn(component.messageSent, 'emit');
    component.currentMessage = 'Test message';

    const event = new KeyboardEvent('keydown', {
      key: 'Enter',
      shiftKey: true,
    });
    component.onKeyDown(event);

    expect(component.messageSent.emit).not.toHaveBeenCalled();
  });

  it('should display messages correctly', () => {
    const messages: ChatMessage[] = [
      { role: 'user', content: 'Hello', timestamp: new Date() },
      { role: 'assistant', content: 'Hi there!', timestamp: new Date() },
    ];
    fixture.componentRef.setInput('messages', messages);
    fixture.detectChanges();

    const messageBubbles =
      fixture.nativeElement.querySelectorAll('.message-bubble');
    expect(messageBubbles.length).toBe(2);
  });

  it('should show typing indicator when isLoading is true', () => {
    fixture.componentRef.setInput('isLoading', true);
    fixture.detectChanges();

    const typingIndicator = fixture.nativeElement.querySelector('.typing');
    expect(typingIndicator).toBeTruthy();
  });

  it('should hide content when collapsed', () => {
    fixture.componentRef.setInput('isCollapsed', true);
    fixture.detectChanges();

    const messagesContainer = fixture.nativeElement.querySelector(
      '.messages-container'
    );
    expect(messagesContainer).toBeFalsy();
  });
});
