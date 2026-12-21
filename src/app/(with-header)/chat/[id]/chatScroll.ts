type ScrollBox = Pick<HTMLElement, "scrollHeight" | "scrollTop" | "clientHeight">;

export function nearLatest(box: ScrollBox): boolean {
  return box.scrollHeight - box.scrollTop - box.clientHeight <= 100;
}

export function preserveReadingPosition(box: ScrollBox, before: number, after: number) {
  // Only compensate for movement of the original row, not new content below it.
  box.scrollTop += after - before;
}
