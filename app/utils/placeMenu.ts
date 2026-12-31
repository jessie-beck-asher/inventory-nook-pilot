/**
 * Puts a menu right under its button and at least as wide, just before it opens. The browser opens and closes the menu
 * (popover), but it doesn't know where the button is. The menu has to come right after its button in the page.
 * onLeft: The button is closer to the left side of the screen, so the menu lines up on that side. Otherwise a menu wider
 *   than its button could run off the screen.
 * scrollY: Measured from the top of the page, so the menu scrolls along with the button.
 */
export function placeMenu(event: Event) {
  const menu = event.target as HTMLElement;
  const button = menu.previousElementSibling!.getBoundingClientRect();
  menu.style.top = `${button.bottom + window.scrollY + 4}px`;
  const pageWidth = document.documentElement.clientWidth;
  const onLeft = button.left < pageWidth - button.right;
  menu.style.left = onLeft ? `${button.left}px` : "auto";
  menu.style.right = onLeft ? "auto" : `${pageWidth - button.right}px`;
  menu.style.minWidth = `${button.width}px`;
}
