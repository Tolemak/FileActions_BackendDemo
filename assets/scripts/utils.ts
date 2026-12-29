import Swal from 'sweetalert2';
import 'sweetalert2/dist/sweetalert2.min.css';
import { filenameFromContentDisposition } from './filename.js';
import { showResult } from './bar.js';

/** Matches both a native File and FilePond's looser ActualFileObject. */
export type NamedBlob = Blob & { readonly name: string };

export interface ProcessedFile {
    blob: Blob;
    filename: string;
}

export function saveBlobAsFile({ blob, filename }: ProcessedFile): void {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
}

export async function sweetAlertErrorRequest(res: Response): Promise<void> {
    const text = await res.text();
    Swal.fire({
        icon: 'error',
        title: `Error ${res.status}`,
        text: text || res.statusText,
    });
}

export interface Translations {
    cancel: string;
    cancelledTitle: string;
    cancelledText: string;
    networkErrorTitle: string;
    networkErrorText: string;
}

export function getTranslations(): Translations {
    const dataset = document.body.dataset;

    return {
        cancel: dataset.i18nCancel ?? 'Cancel',
        cancelledTitle: dataset.i18nCancelledTitle ?? 'Cancelled',
        cancelledText: dataset.i18nCancelledText ?? 'Cancelled',
        networkErrorTitle: dataset.i18nNetworkErrorTitle ?? 'Network Error',
        networkErrorText: dataset.i18nNetworkErrorText ?? 'Could not reach the server. Please check your connection and try again.',
    };
}

/**
 * Uploads a file to a processing endpoint and reports the outcome back to
 * FilePond's `load`/`error` callbacks, so an item never gets stuck spinning
 * (e.g. on a dropped connection) and shows FilePond's built-in error state.
 */
export async function processFileAction(
    url: string,
    fieldName: string,
    file: NamedBlob,
    load: (uniqueFileId: string) => void,
    error: (errorText: string) => void,
): Promise<ProcessedFile | null> {
    const formData = new FormData();
    formData.append(fieldName, file, file.name);

    let response: Response;
    let blob: Blob;
    try {
        response = await fetch(new Request(url, { method: 'POST', body: formData }));
        if (response.status !== 200) {
            error(`HTTP ${response.status}`);
            await sweetAlertErrorRequest(response);
            return null;
        }
        blob = await response.blob();
    } catch {
        const { networkErrorTitle, networkErrorText } = getTranslations();
        error(networkErrorTitle);
        Swal.fire({ icon: 'error', title: networkErrorTitle, text: networkErrorText });
        return null;
    }

    load(String(response.status));
    showResult(blob);

    return {
        blob,
        filename: filenameFromContentDisposition(response.headers.get('Content-Disposition'), file.name),
    };
}
