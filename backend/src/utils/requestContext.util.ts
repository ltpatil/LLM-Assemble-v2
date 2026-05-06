import { AsyncLocalStorage } from 'node:async_hooks';

type RequestContext = {
    correlationId: string;
};

export const asyncLocalStorage = new AsyncLocalStorage<RequestContext>();

export function getCorrelationId(): string {
    const store = asyncLocalStorage.getStore();
    return store?.correlationId || 'no-correlation-id';
}
