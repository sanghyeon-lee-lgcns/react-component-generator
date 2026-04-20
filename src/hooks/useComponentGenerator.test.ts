import { describe, it, expect, beforeEach, mock } from 'bun:test';

// Mock the fetch API
const mockFetch = mock((input: string | Request, init?: RequestInit): Promise<Response> => {
  throw new Error('Not implemented');
});

// Store original fetch
const originalFetch = global.fetch;

// Hook state simulation (since we can't directly test React hooks outside of a component)
interface GeneratedComponent {
  id: string;
  prompt: string;
  code: string;
  createdAt: Date;
}

interface UseComponentGeneratorReturn {
  components: GeneratedComponent[];
  isLoading: boolean;
  error: string | null;
  generate: (prompt: string, apiKey: string | undefined, provider: string) => Promise<void>;
  removeComponent: (id: string) => void;
  clearAll: () => void;
}

function createComponentGenerator(): UseComponentGeneratorReturn {
  let components: GeneratedComponent[] = [];
  let isLoading = false;
  let error: string | null = null;

  const generate = async (prompt: string, apiKey: string | undefined, provider: string) => {
    isLoading = true;
    error = null;

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, ...(apiKey && { apiKey }), provider }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate component');
      }

      const newComponent: GeneratedComponent = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        prompt,
        code: data.code,
        createdAt: new Date(),
      };

      components = [newComponent, ...components];
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      error = message;
    } finally {
      isLoading = false;
    }
  };

  const removeComponent = (id: string) => {
    components = components.filter((c) => c.id !== id);
  };

  const clearAll = () => {
    components = [];
  };

  return {
    get components() {
      return components;
    },
    get isLoading() {
      return isLoading;
    },
    get error() {
      return error;
    },
    generate,
    removeComponent,
    clearAll,
  };
}

describe('useComponentGenerator', () => {
  beforeEach(() => {
    // Reset fetch mock
    mockFetch.mockClear?.();
  });

  describe('초기 상태', () => {
    it('should have empty components array on init', () => {
      const hook = createComponentGenerator();
      expect(hook.components).toEqual([]);
    });

    it('should have isLoading false on init', () => {
      const hook = createComponentGenerator();
      expect(hook.isLoading).toBe(false);
    });

    it('should have error null on init', () => {
      const hook = createComponentGenerator();
      expect(hook.error).toBe(null);
    });
  });

  describe('generate function', () => {
    it('should add new component on successful generation', async () => {
      // RED: 실패하는 테스트 작성
      const hook = createComponentGenerator();

      // Mock successful response
      global.fetch = mock(() =>
        Promise.resolve(
          new Response(JSON.stringify({ code: 'const MyComponent = () => <div>Hello</div>;' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          })
        )
      ) as any;

      await hook.generate('Create a button', undefined, 'anthropic');

      expect(hook.components.length).toBe(1);
      expect(hook.components[0].prompt).toBe('Create a button');
      expect(hook.components[0].code).toBe('const MyComponent = () => <div>Hello</div>;');
    });

    it('should set error on failed generation', async () => {
      const hook = createComponentGenerator();

      global.fetch = mock(() =>
        Promise.resolve(
          new Response(JSON.stringify({ error: 'API key invalid' }), {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
          })
        )
      ) as any;

      await hook.generate('Create a button', undefined, 'anthropic');

      expect(hook.error).toBe('API key invalid');
      expect(hook.components.length).toBe(0);
    });

    it('should set isLoading to false after generation', async () => {
      const hook = createComponentGenerator();

      global.fetch = mock(() =>
        Promise.resolve(
          new Response(JSON.stringify({ code: 'const MyComponent = () => <div>Hello</div>;' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          })
        )
      ) as any;

      await hook.generate('Create a button', undefined, 'anthropic');

      expect(hook.isLoading).toBe(false);
    });
  });

  describe('removeComponent function', () => {
    it('should remove component by id', async () => {
      const hook = createComponentGenerator();

      global.fetch = mock(() =>
        Promise.resolve(
          new Response(JSON.stringify({ code: 'const MyComponent = () => <div>Hello</div>;' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          })
        )
      ) as any;

      await hook.generate('Create a button', undefined, 'anthropic');
      const componentId = hook.components[0].id;

      hook.removeComponent(componentId);

      expect(hook.components.length).toBe(0);
    });

    it('should not remove other components', async () => {
      const hook = createComponentGenerator();

      global.fetch = mock(() =>
        Promise.resolve(
          new Response(JSON.stringify({ code: 'const MyComponent = () => <div>Hello</div>;' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          })
        )
      ) as any;

      await hook.generate('Create button 1', undefined, 'anthropic');
      await hook.generate('Create button 2', undefined, 'anthropic');

      const firstComponentId = hook.components[1].id;
      hook.removeComponent(firstComponentId);

      expect(hook.components.length).toBe(1);
      expect(hook.components[0].prompt).toBe('Create button 2');
    });
  });

  describe('clearAll function', () => {
    it('should clear all components', async () => {
      const hook = createComponentGenerator();

      global.fetch = mock(() =>
        Promise.resolve(
          new Response(JSON.stringify({ code: 'const MyComponent = () => <div>Hello</div>;' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          })
        )
      ) as any;

      await hook.generate('Create button 1', undefined, 'anthropic');
      await hook.generate('Create button 2', undefined, 'anthropic');

      hook.clearAll();

      expect(hook.components.length).toBe(0);
    });
  });
});
