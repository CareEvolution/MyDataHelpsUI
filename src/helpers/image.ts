export async function createThumbnailIfNecessary(file: File, thumbnailSize: number = 300): Promise<File | undefined> {
    const image = await loadImageFromFile(file);
    const scaleFactor = thumbnailSize / Math.max(image.height, image.width);
    return scaleFactor < 1 ? createNewFileFromImage(image, file.name, file.type, scaleFactor) : undefined;
}

export async function stripExifTags(file: File): Promise<File> {
    const image = await loadImageFromFile(file);
    return createNewFileFromImage(image, file.name, file.type);
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = function (event) {
            const image = new Image();
            image.onload = () => resolve(image);
            image.onerror = () => reject();
            image.src = event.target?.result as string;
        };
        reader.onerror = reject;

        reader.readAsDataURL(file);
    });
}

function createNewFileFromImage(image: HTMLImageElement, fileName: string, fileType: string, scaleFactor: number = 1): Promise<File> {
    const canvas = document.createElement('canvas');
    canvas.width = image.width * scaleFactor;
    canvas.height = image.height * scaleFactor;

    canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);

    return new Promise(resolve => canvas.toBlob(blob => {
        resolve(new File([blob!], fileName, { type: fileType }));
    }, fileType, 1));
}

export interface ResizedCroppedImage {
    dataUrl: string;
    sourceWidth: number;
    sourceHeight: number;
    cropX: number;
    cropY: number;
    cropSize: number;
}

/** Crops to a square using a 0-100 position along the overlong axis (50 centers), then sizes for device pixels without upscaling. */
export async function createResizedCroppedImage(
    imageUrl: string,
    targetSize: number,
    position: number = 50
): Promise<ResizedCroppedImage> {
    if (!Number.isFinite(targetSize) || targetSize <= 0) {
        throw new Error('Image target size must be a positive number.');
    }

    const image = new Image();
    image.crossOrigin = 'anonymous';

    try {
        await new Promise<void>((resolve, reject) => {
            image.onload = () => resolve();
            image.onerror = () => reject(new Error('Unable to load image.'));
            image.src = imageUrl;
        });

        const sourceWidth = image.naturalWidth;
        const sourceHeight = image.naturalHeight;
        if (!sourceWidth || !sourceHeight) {
            throw new Error('Unable to read image dimensions.');
        }

        const cropSize = Math.min(sourceWidth, sourceHeight);
        const devicePixelTargetSize = Math.ceil(targetSize * (window.devicePixelRatio || 1));
        const outputSize = Math.max(1, Math.min(cropSize, devicePixelTargetSize));
        const cropPosition = Number.isFinite(position) ? Math.max(0, Math.min(position, 100)) / 100 : 0.5;
        const cropX = (sourceWidth - cropSize) * cropPosition;
        const cropY = (sourceHeight - cropSize) * cropPosition;
        const canvas = document.createElement('canvas');
        canvas.width = outputSize;
        canvas.height = outputSize;

        const context = canvas.getContext('2d');
        if (!context) {
            throw new Error('Unable to create a 2D canvas for image resizing.');
        }

        context.drawImage(image, cropX, cropY, cropSize, cropSize, 0, 0, outputSize, outputSize);
        return {
            dataUrl: canvas.toDataURL('image/png'),
            sourceWidth,
            sourceHeight,
            cropX,
            cropY,
            cropSize
        };
    } finally {
        image.onload = null;
        image.onerror = null;
    }
}
