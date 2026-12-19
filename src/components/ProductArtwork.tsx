type ProductArtworkProps = {
  imageBase: string;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
};

export function ProductArtwork({ imageBase, alt, sizes, className, priority = false }: ProductArtworkProps) {
  return <picture className={className}>
    <source type="image/avif" srcSet={`${imageBase}-360.avif 360w, ${imageBase}-720.avif 720w, ${imageBase}-1080.avif 1080w`} sizes={sizes} />
    <source type="image/webp" srcSet={`${imageBase}-360.webp 360w, ${imageBase}-720.webp 720w, ${imageBase}-1080.webp 1080w`} sizes={sizes} />
    <img
      src={`${imageBase}-720.webp`}
      width={1080}
      height={1344}
      alt={alt}
      sizes={sizes}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
    />
  </picture>;
}
