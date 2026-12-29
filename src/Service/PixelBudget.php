<?php

namespace App\Service;

use App\Exception\ImageTooLargeException;

final class PixelBudget
{
    /** Two copies at 8 bytes per pixel, which rotating or sepia needs, fit in the 256 MB limit of FileService. */
    public const int MAX_PIXELS = 16_000_000;

    public static function assertWithin(int $width, int $height): void
    {
        if ($width * $height > self::MAX_PIXELS) {
            throw new ImageTooLargeException('Image exceeds the supported pixel budget.');
        }
    }
}
