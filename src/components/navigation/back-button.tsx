import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "../ui/button";
import { detailParent } from "./detail-navigation-state";
import styles from "./back-button.module.css";

export function BackButton({ fallback }: { fallback: string }) {
  const navigate = useNavigate();
  const location = useLocation();
  const goBack = () => {
    const source = detailParent(location);
    navigate(source?.returnTo ?? fallback, {
      replace: true,
      state: source?.parent ?? null,
    });
  };

  return (
    <Button className={styles.backButton} variant="ghost" onClick={goBack}>
      <svg className={styles.backIcon} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M10 5 3 12l7 7M4 12h17" />
      </svg>
      <span>Back</span>
    </Button>
  );
}
