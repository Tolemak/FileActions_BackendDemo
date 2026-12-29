import type { FilePondOptions } from 'filepond';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { processFileAction, saveBlobAsFile } from '../utils.js';

const { create, removeFiles } = vi.hoisted(() => {
    const removeFiles = vi.fn();

    return { removeFiles, create: vi.fn((_element: unknown, _options: FilePondOptions) => ({ removeFiles })) };
});

vi.mock('filepond', () => ({ create }));
vi.mock('sweetalert2', () => ({ default: { fire: vi.fn() } }));
vi.mock('../app.js', () => ({}));
vi.mock('../bar.js', () => ({ clearFile: vi.fn(), showFile: vi.fn() }));
vi.mock('../utils.js', () => ({ getTranslations: vi.fn(), processFileAction: vi.fn(), saveBlobAsFile: vi.fn() }));

describe('ActionApp', () => {
    let server: { process: (...args: unknown[]) => Promise<void> };
    const upload = () => server.process('filepond', new File(['x'], 'photo.png'), {}, vi.fn(), vi.fn(), vi.fn(), vi.fn());

    beforeAll(async () => {
        const input = { dataset: { action: 'grayscale' } };
        vi.stubGlobal('document', {
            querySelector: (selector: string) => (selector === 'input.filepond' ? input : null),
        });
        await import('./appaction.js');
        server = create.mock.calls[0][1].server as typeof server;
    });

    afterAll(() => {
        vi.unstubAllGlobals();
    });

    beforeEach(() => {
        removeFiles.mockClear();
        vi.mocked(saveBlobAsFile).mockClear();
    });

    it('keeps the chosen file after an error', async () => {
        vi.mocked(processFileAction).mockResolvedValue(null);
        await upload();

        expect(removeFiles).not.toHaveBeenCalled();
        expect(saveBlobAsFile).not.toHaveBeenCalled();
    });

    it('removes the chosen file and saves the result after success', async () => {
        const result = { blob: new Blob(['ok']), filename: 'photo.png' };
        vi.mocked(processFileAction).mockResolvedValue(result);
        await upload();

        expect(removeFiles).toHaveBeenCalledOnce();
        expect(saveBlobAsFile).toHaveBeenCalledExactlyOnceWith(result);
    });
});
