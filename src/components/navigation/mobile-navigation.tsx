import { getDetailNavigationState } from "./detail-navigation-state";
import { prefetchAnalytics } from "../../features/analytics/api/prefetch-analytics";
import { useState } from "react";
import { DecryptedText } from "../effects/decrypted-text";
import { Link, NavLink, useLocation } from "react-router-dom";
import logoMark from "../../assets/logos/racetrace-mark.png";
import {
  isNavigationGroup,
  navigationItems,
  routes,
  type NavigationLink,
} from "../../config/routes";
import { joinClassNames } from "../../utils/join-class-names";
import { IconButton } from "../ui/button";
import { isNavigationSectionActive } from "./rider-navigation-state";
import styles from "./mobile-navigation.module.css";

export function MobileNavigation() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const riderSourceSection = getDetailNavigationState(
    location.state,
  )?.sourceSection;

  const renderLink = (item: NavigationLink, className?: string) => {
    const isActive = isNavigationSectionActive(
      location.pathname,
      item.to,
      riderSourceSection,
    );
    return (
      <Link
        key={item.to}
        to={item.to}
        onPointerEnter={() => void prefetchAnalytics(item.to)}
        onFocus={() => void prefetchAnalytics(item.to)}
        className={joinClassNames(
          styles.link,
          className,
          isActive && styles.active,
          item.featured && styles.featured,
        )}
        aria-current={isActive ? "page" : undefined}
        onClick={() => setOpen(false)}
      >
        {/* The full menu has room for the full name. */}
        {item.featured ? (
          <DecryptedText
            text={item.title ?? item.label}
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
  };

  return (
    <>
      <nav className={styles.navigation} aria-label="Mobile navigation">
        <NavLink
          to={routes.news}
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
        {navigationItems.map((item) =>
          isNavigationGroup(item) ? (
            // On touch screens a group is a heading with its links indented below.
            <div key={item.label} className={styles.group}>
              <span className={styles.groupLabel}>{item.label}</span>
              {item.items.map((link) => renderLink(link, styles.groupLink))}
            </div>
          ) : (
            renderLink(item)
          ),
        )}
      </div>
    </>
  );
}
