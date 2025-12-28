import {
  Component,
  input,
  output,
  ViewChild,
  ElementRef,
  effect,
  ChangeDetectionStrategy,
  SecurityContext,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { marked } from 'marked';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  final?: boolean; // true when message is complete, false during streaming
}

@Component({
  selector: 'app-chat-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './chat-panel.component.html',
  styleUrl: './chat-panel.component.scss',
})
export class ChatPanelComponent {
  // Signal inputs (Angular 20+)
  messages = input<ChatMessage[]>([]);
  isLoading = input(false);
  isCollapsed = input(false);

  // Signal outputs (Angular 20+)
  messageSent = output<string>();
  toggleCollapse = output<void>();

  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;

  currentMessage = '';
  private markdownCache = new Map<string, SafeHtml>();

  constructor(private sanitizer: DomSanitizer) {
    // Auto-scroll when messages change using effect
    effect(() => {
      const msgs = this.messages();
      if (msgs.length > 0) {
        // Use setTimeout to ensure DOM is updated
        setTimeout(() => this.scrollToBottom(), 0);
      }
    });
  }

  /**
   * Render markdown content as safe HTML with caching
   */
  renderMarkdown(content: string): SafeHtml {
    if (!this.markdownCache.has(content)) {
      const html = marked.parse(content, { async: false }) as string;
      const sanitized =
        this.sanitizer.sanitize(SecurityContext.HTML, html) || '';
      this.markdownCache.set(content, sanitized);
    }
    return this.markdownCache.get(content)!;
  }

  sendMessage(): void {
    const trimmed = this.currentMessage.trim();
    if (trimmed && !this.isLoading()) {
      this.messageSent.emit(trimmed);
      this.currentMessage = '';
    }
  }

  onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  onToggle(): void {
    this.toggleCollapse.emit();
  }

  /**
   * TrackBy function for message list optimization
   */
  trackByMessage(index: number, message: ChatMessage): string {
    return `${message.timestamp.getTime()}-${message.role}`;
  }

  private scrollToBottom(): void {
    if (this.messagesContainer) {
      const el = this.messagesContainer.nativeElement;
      el.scrollTop = el.scrollHeight;
    }
  }
}
