import { ImageOff } from "lucide-react";
import { imageUrl } from "../../services/api/client";

interface ProductImageProps {
  path?: string;
  alt?: string;
  className?: string;
}

// Image d'annonce, ou un cadre neutre quand l'annonce n'a pas de photo
function ProductImage({ path, alt = "", className = "" }: ProductImageProps) {
  const src = imageUrl(path);
  if (!src) {
    return (
      <div className={`flex items-center justify-center bg-alice-blue text-space-cadet/30 ${className}`}>
        <ImageOff size={28} aria-hidden="true" />
      </div>
    );
  }
  return <img src={src} alt={alt} loading="lazy" className={`object-cover ${className}`} />;
}

export default ProductImage;
