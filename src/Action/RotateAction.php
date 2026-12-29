<?php

namespace App\Action;

use App\Service\PixelBudget;
use Imagick;
use ImagickPixel;
use Symfony\Component\DependencyInjection\Attribute\AsTaggedItem;

#[AsTaggedItem(priority: 20)]
final class RotateAction implements FileAction
{
    public function name(): string
    {
        return 'rotate';
    }

    public function spec(): string
    {
        return '0–360°';
    }

    public function option(): ActionOption
    {
        return ActionOption::range(0, 360, 5, 90);
    }

    public function process(Imagick $image, int|string|null $value): void
    {
        $width = $image->getImageWidth();
        $height = $image->getImageHeight();
        $sin = abs(sin(deg2rad((int) $value)));
        $cos = abs(cos(deg2rad((int) $value)));
        // ImageMagick leaves up to 3 extra pixels around the result, except at right angles.
        $margin = (int) $value % 90 === 0 ? 0 : 4;
        PixelBudget::assertWithin(
            (int) round($width * $cos + $height * $sin) + $margin,
            (int) round($width * $sin + $height * $cos) + $margin,
        );

        $image->rotateImage(new ImagickPixel('white'), (int) $value);
    }
}
