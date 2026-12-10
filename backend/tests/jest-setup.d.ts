import 'jest';

declare global {
  namespace jest {
    interface Matchers<R> {
      toBe(expected: any): R;
      toEqual(expected: any): R;
      toHaveBeenCalled(): R;
      toHaveBeenCalledWith(...args: any[]): R;
      toHaveBeenCalledTimes(count: number): R;
      toThrow(message?: string | RegExp): R;
      toThrowError(message?: string): R;
      toBeNull(): R;
      toBeUndefined(): R;
      toBeDefined(): R;
      toBeTruthy(): R;
      toBeFalsy(): R;
      toContain(expected: any): R;
      toMatch(pattern: string | RegExp): R;
      toBeInstanceOf(expected: any): R;
      toHaveLength(length: number): R;
      toBeGreaterThan(expected: number): R;
      toBeLessThan(expected: number): R;
      toBeGreaterThanOrEqual(expected: number): R;
      toBeLessThanOrEqual(expected: number): R;
      toBeCloseTo(expected: number, precision?: number): R;
      toHaveProperty(propPath: string | (string | number)[], value?: any): R;
      toMatchObject(expected: any): R;
      toMatchSnapshot(): R;
      toMatchInlineSnapshot(): R;
    }
  }
}

// Extend Jest mock types to accept any parameters
declare module 'jest' {
  interface Mock<TArgs extends any[], TReturn extends any = any> {
    (...args: TArgs): TReturn;
    mock: {
      calls: Array<{ args: TArgs; return: TReturn }>;
      instances: any[];
      results: Array<{ type: 'return' | 'throw'; value: TReturn }>;
      clear(): void;
      reset(): void;
      resetMocks(): void;
      restore(): void;
    };
    mockImplementation(fn: (...args: TArgs) => TReturn): this;
    mockImplementationOnce(fn: (...args: TArgs) => TReturn): this;
    mockName(name: string): this;
    mockReturnThis(): this;
    mockReturnValue(value: TReturn): this;
    mockReturnValueOnce(value: TReturn): this;
    mockResolvedValue(value: TReturn): this;
    mockResolvedValueOnce(value: TReturn): this;
    mockRejectedValue(value: any): this;
    mockRejectedValueOnce(value: any): this;
  }

  interface MockedClass<T> {
    new (...args: any[]): T;
  }

  interface MockedFunction<T extends Function> {
    (...args: Parameters<T>): ReturnType<T>;
    mock: {
      calls: Array<{ args: Parameters<T>; return: ReturnType<T> }>;
      instances: any[];
      results: Array<{ type: 'return' | 'throw'; value: ReturnType<T> }>;
      clear(): void;
      reset(): void;
      resetMocks(): void;
      restore(): void;
    };
    mockImplementation(fn: T): this;
    mockImplementationOnce(fn: T): this;
    mockName(name: string): this;
    mockReturnThis(): this;
    mockReturnValue(value: ReturnType<T>): this;
    mockReturnValueOnce(value: ReturnType<T>): this;
    mockResolvedValue(value: ReturnType<T>): this;
    mockResolvedValueOnce(value: ReturnType<T>): this;
    mockRejectedValue(value: any): this;
    mockRejectedValueOnce(value: any): this;
  }
}

export {};
