import type { ComponentProps } from "react";
import { Link } from "react-router-dom";
import { useDetailNavigationState } from "./detail-navigation-state";

export function DetailLink(props: ComponentProps<typeof Link>) {
  const state = useDetailNavigationState();
  return <Link state={state} {...props} />;
}
