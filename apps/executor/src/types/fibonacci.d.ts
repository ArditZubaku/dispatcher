declare module 'fibonacci' {
  export interface FibonacciResult {
    number: string;
    length: number;
    iterations: string;
    ms: number;
  }

  export function iterate(limit?: number): FibonacciResult;
  export function kill(): void;
}
