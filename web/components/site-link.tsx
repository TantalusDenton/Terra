import { createElement, type ComponentProps } from "react";

// Use the browser's native navigation even when the client router fails to
// initialize. Keep native focus, modifier-clicks, and the server-rendered href.
export default function SiteLink(props: ComponentProps<"a"> & { href: string }) {
  return createElement("a", props);
}
