import { useState } from "react";
import { DecryptedText } from "../effects/decrypted-text";
import { Link, NavLink, useLocation } from "react-router-dom";
import logoMark from "../../assets/logos/racetrace-mark.png";
import { navigationItems } from "../../config/routes";
import { joinClassNames } from "../../utils/join-class-names";
import { IconButton } from "../ui/button";
import {
  getRiderNavigationState,
  isNavigationSectionActive,
} from "./rider-navigation-state";
import styles from "./mobile-navigation.module.css";

export function MobileNavigation() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const riderSourceSection = getRiderNavigationState(
    location.state,
  )?.sourceSection;

  return (
    <>
      <nav className={styles.navigation} aria-label="Mobile navigation">
        <NavLink
          to="/"
          className={styles.brand}
          aria-label="Race Trace MTB home"
        >
          <span className={styles.logoViewport}>
            <img src={logoMark} alt="" className={styles.logo} />
          </span>
        </NavLink>
        <IconButton
          label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
          aria-controls="mobile-navigation-list"
          onClick={() => setOpen((current) => !current)}
          size="small"
        >
          <span aria-hidden="true">{open ? "×" : "≡"}</span>
        </IconButton>
      </nav>
      {/* Side panel lives outside the blurred bar so its fixed position is relative to the viewport. */}
      <div
        className={styles.scrim}
        data-open={open || undefined}
        aria-hidden="true"
        onClick={() => setOpen(false)}
      />
      <div
        id="mobile-navigation-list"
        className={styles.menu}
        data-open={open || undefined}
        inert={!open}
      >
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
              className={joinClassNames(
                styles.link,
                isActive && styles.active,
                "featured" in item && styles.featured,
              )}
              aria-current={isActive ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {/* The full menu has room for the full name. */}
              {"featured" in item ? (
                <DecryptedText
                  text={item.title}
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
    </>
  );
}
