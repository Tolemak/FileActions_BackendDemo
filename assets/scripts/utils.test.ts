import Swal from 'sweetalert2';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { processFileAction } from './utils.js';

vi.mock('sweetalert2', () => ({ default: { fire: vi.fn() } }));
vi.mock('./bar.js', () => ({ showResult: vi.fn() }));

describe('processFileAction', () => {
    const load = vi.fn();
    const error = vi.fn();
    const send = (response: Promise<Response>) => {
        vi.stubGlobal('fetch', () => response);

        return processFileAction('http://localhost/file/sepia/80', 'filepond', new File(['x'], 'photo.png'), load, error);
    };

    beforeEach(() => {
        vi.stubGlobal('document', { body: { dataset: {} } });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.clearAllMocks();
    });

    it('returns the processed file', async () => {
        const headers = { 'Content-Disposition': 'attachment; filename=done.png' };
        const result = await send(Promise.resolve(new Response('ok', { headers })));

        expect(result?.filename).toBe('done.png');
        expect(load).toHaveBeenCalledOnce();
        expect(error).not.toHaveBeenCalled();
    });

    it('ends the loading state when the response body cannot be read', async () => {
        const response = new Response('ok');
        vi.spyOn(response, 'blob').mockRejectedValue(new TypeError('connection lost'));

        expect(await send(Promise.resolve(response))).toBeNull();
        expect(error).toHaveBeenCalledExactlyOnceWith('Network Error');
        expect(load).not.toHaveBeenCalled();
        expect(Swal.fire).toHaveBeenCalledOnce();
    });

    it('reports a server error with its message', async () => {
        expect(await send(Promise.resolve(new Response('Too large', { status: 413 })))).toBeNull();
        expect(error).toHaveBeenCalledExactlyOnceWith('HTTP 413');
        expect(load).not.toHaveBeenCalled();
        expect(Swal.fire).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ text: 'Too large' }));
    });

    it('reports one error when the connection drops during a server error', async () => {
        const response = new Response('Too large', { status: 413 });
        vi.spyOn(response, 'text').mockRejectedValue(new TypeError('connection lost'));

        expect(await send(Promise.resolve(response))).toBeNull();
        expect(error).toHaveBeenCalledExactlyOnceWith('Network Error');
    });

    it('reports a failed connection', async () => {
        expect(await send(Promise.reject(new TypeError('offline')))).toBeNull();
        expect(error).toHaveBeenCalledExactlyOnceWith('Network Error');
    });
});
