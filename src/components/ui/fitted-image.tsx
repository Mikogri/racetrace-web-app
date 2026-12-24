import { useEffect, useRef, useState } from "react";

/**
 * A decorative picture far larger than its place on the page. Browsers shrink such files quickly
 * and roughly, which leaves fine lines jagged, so once it has loaded it is redrawn over itself on a
 * canvas at exactly the pixels it covers, cropped like `object-fit: cover`. Both elements take
 * `className`, which must lay them over each other. Without canvas support the picture stays.
 */
export function FittedImage({
  src,
  className,
  onLoad,
  onError,
}: {
  src: string;
  className?: string;
  onLoad?: () => void;
  onError?: () => void;
}) {
  const imageRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loadedSource, setLoadedSource] = useState<string | null>(null);

  useEffect(() => {
    const image = imageRef.current;
    const canvas = canvasRef.current;
    if (
      loadedSource !== src ||
      !image ||
      !canvas ||
      typeof ResizeObserver === "undefined" ||
      typeof createImageBitmap === "undefined"
    )
      return;
    let latest = 0;
    const draw = async () => {
      const turn = (latest += 1);
      const width = Math.round(canvas.clientWidth * devicePixelRatio);
      const height = Math.round(canvas.clientHeight * devicePixelRatio);
      if (width === 0 || height === 0) return;
      const scale = Math.max(
        width / image.naturalWidth,
        height / image.naturalHeight,
      );
      const cropWidth = width / scale;
      const cropHeight = height / scale;
      try {
        const bitmap = await createImageBitmap(
          image,
          (image.naturalWidth - cropWidth) / 2,
          (image.naturalHeight - cropHeight) / 2,
          cropWidth,
          cropHeight,
          { resizeWidth: width, resizeHeight: height, resizeQuality: "high" },
        );
        if (turn === latest) {
          canvas.width = width;
          canvas.height = height;
          canvas.getContext("2d")?.drawImage(bitmap, 0, 0);
        }
        bitmap.close();
      } catch {
        // The picture itself is still there underneath.
      }
    };
    const observer = new ResizeObserver(() => void draw());
    observer.observe(canvas);
    return () => {
      latest += 1;
      observer.disconnect();
    };
  }, [loadedSource, src]);

  return (
    <>
      <img
        ref={imageRef}
        className={className}
        src={src}
        alt=""
        loading="lazy"
        onLoad={() => {
          setLoadedSource(src);
          onLoad?.();
        }}
        onError={onError}
      />
      <canvas ref={canvasRef} className={className} aria-hidden="true" />
    </>
  );
}
