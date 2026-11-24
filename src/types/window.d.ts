export interface HarshConsoleApi {
  help: () => string;
  contact: () => string;
  stack: () => string;
  solve: (answer?: string) => string;
}

declare global {
  interface Window {
    __harsh?: HarshConsoleApi;
  }
}

