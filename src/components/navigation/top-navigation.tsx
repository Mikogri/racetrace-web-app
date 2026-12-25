import { getDetailNavigationState } from "./detail-navigation-state";
import { prefetchAnalytics } from "../../features/analytics/api/prefetch-analytics";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import { Link, NavLink, useLocation } from "react-router-dom";
import { DecryptedText } from "../effects/decrypted-text";
import { FilterPopover } from "../filters/filter-popover";
import logoMark from "../../assets/logos/racetrace-mark.png";
import {
  isNavigationGroup,
  navigationItems,
  routes,
  type NavigationGroup,
  type NavigationLink,
} from "../../config/routes";
import { joinClassNames } from "../../utils/join-class-names";
import { isNavigationSectionActive } from "./rider-navigation-state";
import styles from "./top-navigation.module.css";

function NavigationLinkItem({
  item,
  active,
  className,
}: {
  item: NavigationLink;
  active: boolean;
  className?: string;
}) {
  return (
    <Link
      to={item.to}
      onPointerEnter={() => void prefetchAnalytics(item.to)}
      onFocus={() => void prefetchAnalytics(item.to)}
      aria-label={item.title}
      title={item.title}
      aria-current={active ? "page" : undefined}
      className={joinClassNames(
        className ?? styles.link,
        active && styles.active,
        item.featured && styles.featured,
      )}
    >
      {item.featured ? (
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
}

type MenuAnchor = { top: number; left: number };

/**
 * A menu entry that does not navigate (“More”): a button with a chevron that opens a context menu
 * of its links, the same as the filters' menus (`FilterPopover`, the options' rows, the current page
 * in brighter text). A mouse opens it on hover (a short delay lets the pointer cross the gap to the
 * menu); a click or a tap toggles it. Leaving both, a click outside, Escape, focus leaving it,
 * scrolling, resizing or following a link closes it. The menu is portalled to `<body>` and fixed
 * under the button: the bar's own `backdrop-filter` would otherwise stop it from blurring the page.
 */
function NavigationMenu({
  group,
  isActive,
}: {
  group: NavigationGroup;
  isActive: (to: string) => boolean;
}) {
  const [anchor, setAnchor] = useState<MenuAnchor | null>(null);
  const open = anchor != null;
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const active = group.items.some((item) => isActive(item.to));
  // A link is current unless a more specific link of the menu matches the page.
  const isCurrent = (to: string) =>
    isActive(to) &&
    !group.items.some(
      (other) =>
        other.to !== to && other.to.startsWith(`${to}/`) && isActive(other.to),
    );

  const closeTimer = useRef<number | undefined>(undefined);
  const hoverOpenedAt = useRef(0);
  const cancelClose = () => window.clearTimeout(closeTimer.current);
  const close = () => {
    cancelClose();
    setAnchor(null);
  };
  const show = () => {
    cancelClose();
    const rect = buttonRef.current?.getBoundingClientRect();
    if (rect) setAnchor({ top: rect.bottom + 8, left: rect.left });
  };
  const toggle = () => {
    // A click right after the hover opened it keeps it open.
    if (open && Date.now() - hoverOpenedAt.current < 600) return;
    if (open) return close();
    show();
  };
  const onHoverEnter = (event: ReactPointerEvent) => {
    if (event.pointerType !== "mouse") return;
    cancelClose();
    if (!open) {
      hoverOpenedAt.current = Date.now();
      show();
    }
  };
  const onHoverLeave = (event: ReactPointerEvent) => {
    if (event.pointerType !== "mouse") return;
    cancelClose();
    closeTimer.current = window.setTimeout(close, 180);
  };
  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        !menuRef.current?.contains(target) &&
        !buttonRef.current?.contains(target)
      ) {
        setAnchor(null);
      }
    };
    const dismiss = () => setAnchor(null);
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("resize", dismiss);
    window.addEventListener("scroll", dismiss, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("resize", dismiss);
      window.removeEventListener("scroll", dismiss);
    };
  }, [open]);

  return (
    <div
      className={styles.menu}
      onPointerEnter={onHoverEnter}
      onPointerLeave={onHoverLeave}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          close();
          buttonRef.current?.focus();
        }
      }}
      onBlur={(event) => {
        const next = event.relatedTarget as Node | null;
        if (
          next &&
          !menuRef.current?.contains(next) &&
          !buttonRef.current?.contains(next)
        ) {
          close();
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        className={joinClassNames(
          styles.link,
          styles.menuButton,
          active && styles.active,
        )}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={toggle}
      >
        {group.label}
        <svg
          className={styles.menuChevron}
          data-open={open || undefined}
          viewBox="0 0 12 12"
          aria-hidden="true"
        >
          <path d="M3 4.5 6 7.5 9 4.5" />
        </svg>
      </button>
      {anchor
        ? createPortal(
            <div
              ref={menuRef}
              className={styles.menuLayer}
              style={{ top: anchor.top, left: anchor.left }}
              onPointerEnter={onHoverEnter}
              onPointerLeave={onHoverLeave}
              onClick={(event) => {
                if ((event.target as Element).closest("a")) close();
              }}
            >
              <FilterPopover
                id={menuId}
                role="menu"
                aria-label={group.label}
                className={styles.menuPopover}
              >
                <div className={styles.menuItems}>
                  {group.items.map((item) => {
                    const current = isCurrent(item.to);
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        onPointerEnter={() => void prefetchAnalytics(item.to)}
                        onFocus={() => void prefetchAnalytics(item.to)}
                        role="menuitem"
                        aria-current={current ? "page" : undefined}
                        className={styles.menuItem}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              </FilterPopover>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

export function TopNavigation() {
  const location = useLocation();
  const riderSourceSection = getDetailNavigationState(
    location.state,
  )?.sourceSection;
  const isActive = (to: string) =>
    isNavigationSectionActive(location.pathname, to, riderSourceSection);

  return (
    <nav className={styles.navigation} aria-label="Primary navigation">
      <div className={styles.inner}>
        <NavLink
          to={routes.news}
          className={styles.brand}
          aria-label="Race Trace MTB home"
        >
          <span className={styles.logoViewport}>
            <img src={logoMark} alt="" className={styles.logo} />
          </span>
        </NavLink>
        <div className={styles.links}>
          {navigationItems.map((item) =>
            isNavigationGroup(item) ? (
              <NavigationMenu
                key={item.label}
                group={item}
                isActive={isActive}
              />
            ) : (
              <NavigationLinkItem
                key={item.to}
                item={item}
                active={isActive(item.to)}
              />
            ),
          )}
        </div>
        <span className={styles.balance} aria-hidden="true" />
      </div>
    </nav>
  );
}
