import { Link, NavLink, useLocation } from "react-router-dom";
import { DecryptedText } from "../effects/decrypted-text";
import logoMark from "../../assets/logos/racetrace-mark.png";
import { navigationItems } from "../../config/routes";
import { joinClassNames } from "../../utils/join-class-names";
import {
  getRiderNavigationState,
  isNavigationSectionActive,
} from "./rider-navigation-state";
import styles from "./top-navigation.module.css";

export function TopNavigation() {
  const location = useLocation();
  const riderSourceSection = getRiderNavigationState(
    location.state,
  )?.sourceSection;

  return (
    <nav className={styles.navigation} aria-label="Primary navigation">
      <div className={styles.inner}>
        <NavLink
          to="/"
          className={styles.brand}
          aria-label="Race Trace MTB home"
        >
          <span className={styles.logoViewport}>
            <img src={logoMark} alt="" className={styles.logo} />
          </span>
        </NavLink>
        <div className={styles.links}>
          {navigationItems.map((item) => {
            const isActive = isNavigationSectionActive(
              location.pathname,
              item.to,
              riderSourceSection,
            );
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-label={"title" in item ? item.title : undefined}
                title={"title" in item ? item.title : undefined}
                aria-current={isActive ? "page" : undefined}
                className={joinClassNames(
                  styles.link,
                  isActive && styles.active,
                  "featured" in item && styles.featured,
                )}
              >
                {"featured" in item ? (
                  <DecryptedText
                    text={item.label}
                    animateOn="hover"
                    repeatEvery={6000}
                    sequential
                    speed={85}
                    maxIterations={12}
                    characters="ABCDEFGHIJKLMNOPQRSTUVWXYZ"
                    encryptedClassName={styles.featuredScramble}
                  />
                ) : (
                  item.label
                )}
              </Link>
            );
          })}
        </div>
        <span className={styles.balance} aria-hidden="true" />
      </div>
    </nav>
  );
}
