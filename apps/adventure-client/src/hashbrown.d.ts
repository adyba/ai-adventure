declare module 'hashbrown' {
  export interface HashbrownConfig {
    sandbox?: 'wasm' | 'iframe' | 'vm';
    securityLevel?: 'high' | 'medium' | 'low';
    [key: string]: any;
  }

  export function init(config?: HashbrownConfig): Promise<void>;
  export function generate(prompt: string, context?: any): Promise<string>;
}
