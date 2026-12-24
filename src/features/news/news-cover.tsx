import { joinClassNames } from "../../utils/join-class-names";
import type { NewsImage } from "./news-content";
import styles from "./news.module.css";

/**
 * A 16:9 news image: an authorised picture or, until there is one, a quiet placeholder that names
 * the intended image, so no unlicensed photo is ever republished.
 */
export function NewsCover({
  image,
  className,
  priority = false,
  showPlaceholderNote = true,
  sizes,
}: {
  image: NewsImage;
  className?: string;
  priority?: boolean;
  showPlaceholderNote?: boolean;
  /** The width the image is shown at, for picking a file from its `srcSet`. */
  sizes: string;
}) {
  if (image.src) {
    return (
      <img
        className={joinClassNames(styles.cover, className)}
        srcSet={image.srcSet}
        sizes={sizes}
        src={image.src}
        alt={image.alt}
        loading={priority ? "eager" : "lazy"}
        style={image.position ? { objectPosition: image.position } : undefined}
      />
    );
  }
  return (
    <div
      className={joinClassNames(styles.cover, styles.placeholder, className)}
      role="img"
      aria-label={image.alt}
    >
      {showPlaceholderNote ? (
        <span className={styles.placeholderNote}>
          <span className={styles.placeholderLabel}>Image placeholder</span>
          {image.placeholder}
        </span>
      ) : null}
    </div>
  );
}
